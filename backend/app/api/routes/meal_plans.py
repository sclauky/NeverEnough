from calendar import monthrange
from datetime import date, timedelta
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_current_user
from app.db.session import get_session
from app.models.meal_plan import MealPlan
from app.models.meal_plan_entry import MealPlanEntry
from app.models.recipe import Recipe
from app.models.recipe_ingredient import RecipeIngredient
from app.models.user import User
from app.models.user_budget import UserBudget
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

    planned_spending = await session.scalar(
        select(
            func.coalesce(
                func.sum(
                    RecipeIngredient.quantity
                    * MealPlanEntry.servings
                    / Recipe.servings
                ),
                0,
            )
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
        .where(
            MealPlan.user_id == current_user.id,
            MealPlanEntry.scheduled_date.between(
                period_start,
                period_end,
            ),
        )
    )

    planned_spending = Decimal(str(planned_spending or 0))
    remaining_budget = budget.amount - planned_spending

    return UserBudgetOverview(
        amount=budget.amount,
        period_type=budget.period_type,
        people_count=budget.people_count,
        period_start=period_start,
        period_end=period_end,
        planned_spending=planned_spending,
        remaining_budget=remaining_budget,
        is_over_budget=remaining_budget < 0,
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