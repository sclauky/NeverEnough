from datetime import date, datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class UserBudgetCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    amount: Decimal = Field(
        gt=0,
        max_digits=10,
        decimal_places=2,
    )

    period_type: Literal["week", "month"]

    people_count: int = Field(
        default=1,
        ge=1,
        le=50,
    )


class UserBudgetUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    amount: Decimal | None = Field(
        default=None,
        gt=0,
        max_digits=10,
        decimal_places=2,
    )

    period_type: Literal["week", "month"] | None = None

    people_count: int | None = Field(
        default=None,
        ge=1,
        le=50,
    )


class UserBudgetPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    amount: Decimal
    period_type: Literal["week", "month"]
    people_count: int
    created_at: datetime
    updated_at: datetime


class UserBudgetOverview(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    amount: Decimal
    period_type: Literal["week", "month"]
    people_count: int
    period_start: date
    period_end: date
    consumed_spending: Decimal
    purchase_spending: Decimal
    consumed_remaining_budget: Decimal
    purchase_remaining_budget: Decimal
    consumed_is_over_budget: bool
    purchase_is_over_budget: bool
    consumed_complete: bool
    purchase_complete: bool
    missing_ingredients: list[str]