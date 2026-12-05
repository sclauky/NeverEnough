from datetime import date, timedelta
from decimal import Decimal
import calendar

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_current_user
from app.db.session import get_session
from app.models.user import User
from app.models.user_budget import UserBudget
from app.models.meal_plan import MealPlan
from app.models.meal_plan_entry import MealPlanEntry
from app.schemas.user_budget import (
    UserBudgetCreate,
    UserBudgetPublic,
    UserBudgetUpdate,
    UserBudgetOverview,
)
from app.services.recipe_cost import calculate_recipe_cost


router = APIRouter(
    prefix="/budgets",
    tags=["Budgets"],
)


@router.post(
    "",
    response_model=UserBudgetPublic,
    status_code=status.HTTP_201_CREATED,
)
async def create_budget(
    budget_data: UserBudgetCreate,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> UserBudget:
    existing_budget = await session.scalar(
        select(UserBudget).where(
            UserBudget.user_id == current_user.id,
        )
    )

    if existing_budget is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A budget already exists for this user.",
        )

    budget = UserBudget(
        user_id=current_user.id,
        **budget_data.model_dump(),
    )

    session.add(budget)
    await session.commit()
    await session.refresh(budget)

    return budget


@router.get(
    "/me",
    response_model=UserBudgetPublic,
)
async def get_my_budget(
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> UserBudget:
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

    return budget


@router.get(
    "/me/overview",
    response_model=UserBudgetOverview,
)
async def get_my_budget_overview(
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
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

    if budget.period_type == "week":
        period_start = today - timedelta(days=today.weekday())
        period_end = period_start + timedelta(days=6)
    else:
        period_start = today.replace(day=1)
        last_day = calendar.monthrange(today.year, today.month)[1]
        period_end = today.replace(day=last_day)

    entries = (
        await session.scalars(
            select(MealPlanEntry)
            .join(
                MealPlan,
                MealPlanEntry.meal_plan_id == MealPlan.id,
            )
            .where(
                MealPlan.user_id == current_user.id,
                MealPlanEntry.scheduled_date >= period_start,
                MealPlanEntry.scheduled_date <= period_end,
            )
        )
    ).all()

    consumed_spending = Decimal("0.00")
    purchase_spending = Decimal("0.00")

    for entry in entries:
        try:
            recipe_cost = await calculate_recipe_cost(
                session=session,
                recipe_id=entry.recipe_id,
                servings=entry.servings,
            )
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(exc),
            ) from exc

        consumed_totals = [
            store["consumed_optimization"]["total"]
            for store in recipe_cost["stores"]
            if store["consumed_optimization"]["complete"]
        ]

        purchase_totals = [
            store["purchase_optimization"]["total"]
            for store in recipe_cost["stores"]
            if store["purchase_optimization"]["complete"]
        ]

        if consumed_totals:
            consumed_spending += min(consumed_totals)

        if purchase_totals:
            purchase_spending += min(purchase_totals)

    consumed_spending = consumed_spending.quantize(Decimal("0.01"))
    purchase_spending = purchase_spending.quantize(Decimal("0.01"))

    return UserBudgetOverview(
        amount=budget.amount,
        period_type=budget.period_type,
        people_count=budget.people_count,
        period_start=period_start,
        period_end=period_end,
        consumed_spending=consumed_spending,
        purchase_spending=purchase_spending,
        consumed_remaining_budget=budget.amount - consumed_spending,
        purchase_remaining_budget=budget.amount - purchase_spending,
        consumed_is_over_budget=consumed_spending > budget.amount,
        purchase_is_over_budget=purchase_spending > budget.amount,
    )


@router.patch(
    "/me",
    response_model=UserBudgetPublic,
)
async def update_my_budget(
    budget_data: UserBudgetUpdate,
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> UserBudget:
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

    update_data = budget_data.model_dump(exclude_unset=True)

    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No fields provided for update.",
        )

    for field, value in update_data.items():
        if value is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"{field} cannot be null.",
            )
        setattr(budget, field, value)

    await session.commit()
    await session.refresh(budget)

    return budget


@router.delete(
    "/me",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_my_budget(
    current_user: User = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> Response:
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

    await session.delete(budget)
    await session.commit()

    return Response(status_code=status.HTTP_204_NO_CONTENT)