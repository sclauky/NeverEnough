from calendar import monthrange
from datetime import date, timedelta
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from collections import defaultdict

from app.core.dependencies import get_current_user

from app.db.session import get_session

from app.models.meal_plan import MealPlan
from app.models.meal_plan_entry import MealPlanEntry
from app.models.recipe import Recipe
from app.models.recipe_ingredient import RecipeIngredient
from app.models.user import User
from app.models.user_budget import UserBudget
from app.models.ingredient import Ingredient
from app.models.product import Product
from app.models.product_price import ProductPrice

from app.services.recipe_cost import (
    BASE_UNITS,
    UNIT_CONVERSIONS,
    build_selection,
    convert_quantity,
    normalize_unit,
)

from app.schemas.meal_plan import MealPlanCreate, MealPlanPublic
from app.schemas.meal_plan_entry import (
    MealPlanEntryCreate,
    MealPlanEntryPublic,
)
from app.schemas.user_budget import UserBudgetOverview


router = APIRouter(prefix="/meal-plans", tags=["Meal Plans"])
entries_router = APIRouter(
    prefix="/meal-plan-entries",
    tags=["Meal Plan Entries"],
)


async def get_owned_meal_plan(
    meal_plan_id,
    session: AsyncSession,
    current_user: User,
) -> MealPlan:
    meal_plan = await session.scalar(
        select(MealPlan).where(
            MealPlan.id == meal_plan_id,
            MealPlan.user_id == current_user.id,
        )
    )

    if meal_plan is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Meal plan not found.",
        )

    return meal_plan


def get_budget_period(
    today: date,
    period_type: str,
) -> tuple[date, date]:
    if period_type == "week":
        start = today - timedelta(days=today.weekday())
        return start, start + timedelta(days=6)

    start = today.replace(day=1)
    end = today.replace(day=monthrange(today.year, today.month)[1])

    return start, end


@router.get(
    "/budget-overview",
    response_model=UserBudgetOverview,
)
async def get_budget_overview(
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
) -> UserBudgetOverview:
    budget = await session.scalar(
        select(UserBudget).where(
            UserBudget.user_id == current_user.id,
        )
    )

    if budget is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No budget found for this user.",
        )

    today = date.today()
    period_start, period_end = get_budget_period(
        today,
        budget.period_type,
    )

    rows = (
        await session.execute(
            select(
                RecipeIngredient.ingredient_id,
                RecipeIngredient.quantity,
                RecipeIngredient.unit,
                Recipe.servings,
                MealPlanEntry.servings,
                Ingredient.name,
            )
            .select_from(MealPlanEntry)
            .join(
                MealPlan,
                MealPlan.id == MealPlanEntry.meal_plan_id,
            )
            .join(
                Recipe,
                Recipe.id == MealPlanEntry.recipe_id,
            )
            .join(
                RecipeIngredient,
                RecipeIngredient.recipe_id == Recipe.id,
            )
            .join(
                Ingredient,
                Ingredient.id == RecipeIngredient.ingredient_id,
            )
            .where(
                MealPlan.user_id == current_user.id,
                MealPlanEntry.scheduled_date.between(
                    period_start,
                    period_end,
                ),
            )
        )
    ).all()

    ingredient_totals = {}
    missing_ingredients = set()

    for (
        ingredient_id,
        quantity,
        unit,
        recipe_servings,
        planned_servings,
        ingredient_name,
    ) in rows:
        if (
            quantity is None
            or unit is None
            or recipe_servings <= 0
        ):
            missing_ingredients.add(str(ingredient_id))
            continue

        unit_data = UNIT_CONVERSIONS.get(
            normalize_unit(unit)
        )

        if unit_data is None:
            missing_ingredients.add(str(ingredient_id))
            continue

        dimension, conversion_factor = unit_data

        if ingredient_id not in ingredient_totals:
            ingredient_totals[ingredient_id] = {
                "quantity": Decimal("0"),
                "dimension": dimension,
                "unit": BASE_UNITS[dimension],
                "name": ingredient_name,
            }

        total = ingredient_totals[ingredient_id]

        if total["dimension"] != dimension:
            missing_ingredients.add(str(ingredient_id))
            continue

        scale = (
            Decimal(planned_servings)
            / Decimal(recipe_servings)
        )

        total["quantity"] += (
            quantity * scale * conversion_factor
        )

    ingredient_ids = list(ingredient_totals)

    products = defaultdict(list)

    if ingredient_ids:
        latest_prices = (
            select(
                ProductPrice.product_id.label("product_id"),
                ProductPrice.store_id.label("store_id"),
                ProductPrice.price.label("price"),
                ProductPrice.currency_code.label("currency_code"),
                func.row_number()
                .over(
                    partition_by=(
                        ProductPrice.product_id,
                        ProductPrice.store_id,
                    ),
                    order_by=(
                        ProductPrice.observed_at.desc(),
                        ProductPrice.created_at.desc(),
                    ),
                )
                .label("row_number"),
            )
            .subquery()
        )

        results = (
            await session.execute(
                select(
                    Product,
                    latest_prices.c.price,
                    latest_prices.c.currency_code,
                )
                .join(
                    latest_prices,
                    latest_prices.c.product_id == Product.id,
                )
                .where(
                    Product.ingredient_id.in_(ingredient_ids),
                    latest_prices.c.row_number == 1,
                )
            )
        ).all()

        currencies = {
            currency_code
            for _, _, currency_code in results
        }

        if len(currencies) == 1:
            for product, price, currency_code in results:
                ingredient_id = product.ingredient_id
                required = ingredient_totals.get(ingredient_id)

                if required is None:
                    continue

                package_quantity = convert_quantity(
                    product.package_quantity,
                    product.package_unit,
                    required["unit"],
                )

                if package_quantity is None or package_quantity <= 0:
                    continue

                products[ingredient_id].append(
                    {
                        "product_id": product.id,
                        "product_name": product.name,
                        "brand": product.brand,
                        "package_quantity": product.package_quantity,
                        "package_unit": product.package_unit,
                        "package_price": price,
                        "currency_code": currency_code,
                        "unit_price": price / package_quantity,
                        "package_base_quantity": package_quantity,
                    }
                )

    consumed_selection = build_selection(
        ingredient_totals,
        products,
        "consumed",
    )

    purchase_selection = build_selection(
        ingredient_totals,
        products,
        "purchase",
    )

    missing_ingredients.update(
        consumed_selection["missing_ingredients"]
    )

    missing_ingredients.update(
        purchase_selection["missing_ingredients"]
    )

    consumed_spending = consumed_selection["total"]
    purchase_spending = purchase_selection["total"]

    consumed_remaining = budget.amount - consumed_spending
    purchase_remaining = budget.amount - purchase_spending

    complete = not missing_ingredients

    return UserBudgetOverview(
        amount=budget.amount,
        period_type=budget.period_type,
        people_count=budget.people_count,
        period_start=period_start,
        period_end=period_end,
        consumed_spending=consumed_spending,
        purchase_spending=purchase_spending,
        consumed_remaining_budget=consumed_remaining,
        purchase_remaining_budget=purchase_remaining,
        consumed_is_over_budget=consumed_remaining < 0,
        purchase_is_over_budget=purchase_remaining < 0,
        consumed_complete=complete,
        purchase_complete=complete,
        missing_ingredients=sorted(missing_ingredients),
    )


@router.post(
    "",
    response_model=MealPlanPublic,
    status_code=status.HTTP_201_CREATED,
)
async def create_meal_plan(
    meal_plan_data: MealPlanCreate,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
) -> MealPlanPublic:
    meal_plan = MealPlan(
        **meal_plan_data.model_dump(),
        user_id=current_user.id,
    )

    session.add(meal_plan)

    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The meal plan could not be created.",
        )

    await session.refresh(meal_plan)

    return MealPlanPublic.model_validate(meal_plan)


@router.get("", response_model=list[MealPlanPublic])
async def get_meal_plans(
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
) -> list[MealPlanPublic]:
    result = await session.execute(
        select(MealPlan)
        .where(MealPlan.user_id == current_user.id)
        .order_by(MealPlan.start_date.desc())
    )

    return [
        MealPlanPublic.model_validate(meal_plan)
        for meal_plan in result.scalars().all()
    ]


@router.get("/{meal_plan_id}", response_model=MealPlanPublic)
async def get_meal_plan(
    meal_plan_id,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
) -> MealPlanPublic:
    meal_plan = await get_owned_meal_plan(
        meal_plan_id,
        session,
        current_user,
    )

    return MealPlanPublic.model_validate(meal_plan)


@router.get(
    "/{meal_plan_id}/entries",
    response_model=list[MealPlanEntryPublic],
)
async def get_meal_plan_entries(
    meal_plan_id,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
) -> list[MealPlanEntryPublic]:
    await get_owned_meal_plan(
        meal_plan_id,
        session,
        current_user,
    )

    result = await session.execute(
        select(MealPlanEntry)
        .where(MealPlanEntry.meal_plan_id == meal_plan_id)
        .order_by(
            MealPlanEntry.scheduled_date,
            MealPlanEntry.meal_type,
        )
    )

    return [
        MealPlanEntryPublic.model_validate(entry)
        for entry in result.scalars().all()
    ]


@entries_router.post(
    "",
    response_model=MealPlanEntryPublic,
    status_code=status.HTTP_201_CREATED,
)
async def create_meal_plan_entry(
    entry_data: MealPlanEntryCreate,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
) -> MealPlanEntryPublic:
    meal_plan = await get_owned_meal_plan(
        entry_data.meal_plan_id,
        session,
        current_user,
    )

    if not (
        meal_plan.start_date
        <= entry_data.scheduled_date
        <= meal_plan.end_date
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="The scheduled date must be inside the meal plan date range.",
        )

    recipe = await session.scalar(
        select(Recipe).where(
            Recipe.id == entry_data.recipe_id,
            (
                (Recipe.is_public.is_(True))
                | (Recipe.author_id == current_user.id)
            ),
        )
    )

    if recipe is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Recipe not found.",
        )

    entry = MealPlanEntry(**entry_data.model_dump())

    session.add(entry)

    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The meal plan entry could not be created.",
        )

    await session.refresh(entry)

    return MealPlanEntryPublic.model_validate(entry)


@entries_router.delete(
    "/{entry_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_meal_plan_entry(
    entry_id,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
) -> None:
    entry = await session.scalar(
        select(MealPlanEntry)
        .join(
            MealPlan,
            MealPlan.id == MealPlanEntry.meal_plan_id,
        )
        .where(
            MealPlanEntry.id == entry_id,
            MealPlan.user_id == current_user.id,
        )
    )

    if entry is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Meal plan entry not found.",
        )

    await session.delete(entry)
    await session.commit()


@router.delete(
    "/{meal_plan_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_meal_plan(
    meal_plan_id,
    session: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
) -> None:
    meal_plan = await get_owned_meal_plan(
        meal_plan_id,
        session,
        current_user,
    )

    await session.delete(meal_plan)
    await session.commit()