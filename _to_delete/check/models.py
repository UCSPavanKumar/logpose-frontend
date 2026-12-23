import uuid
from datetime import datetime
from sqlalchemy import String,ForeignKey,TIMESTAMP,Integer,text,UniqueConstraint,Float,Date,Boolean
import sqlalchemy.dialects.postgresql as pg
from datetime import datetime, timezone
from sqlalchemy.orm import Mapped, mapped_column,DeclarativeBase
from typing import Optional
from sqlmodel import SQLModel,Field,Column,Relationship
from pydantic import ConfigDict
from sqlalchemy import DateTime, Enum as SAEnum, SmallInteger, Text, func
from sqlmodel import Field, SQLModel

from enum import Enum
from decimal import Decimal

class Base(DeclarativeBase):
    pass

class FoodType(str, Enum):
    # Must match the labels of the Postgres enum `food_type`.
    # Check with:  SELECT enum_range(NULL::food_type);
    veg = "veg"
    egg = "egg"
    non_veg = "non_veg"

def utcnow() -> datetime:
    return datetime.now(timezone.utc)

class Menu(SQLModel,table=True):
    __tablename__='menu'
    id:uuid.UUID=Field(
        sa_column=Column(
            pg.UUID(as_uuid=True),
            nullable=False,
            primary_key=True,
            default=uuid.uuid4
        )
    )
    section_id: int=Field(sa_column=Column(Integer,nullable=False)) # FK -> menu_sections.id (add foreign_key=... if you want it declared)
    name: str = Field(sa_column=Column(String,nullable=False)) 
    subtitle:str = Field(sa_column=Column(String,nullable=False))
    description: str = Field(sa_column=Column(String,nullable=False))
    price: float=Field(sa_column=Column(Float,nullable=False))
    food_type: Optional[FoodType] = Field(
        default=FoodType.veg,
        sa_type=SAEnum(
            FoodType,
            name="food_type",
            create_type=False,  # enum already exists in Postgres
            values_callable=lambda e: [m.value for m in e],
        ),
        sa_column_kwargs={"server_default": "veg"},
    )
    spice_level: int=Field(sa_column=Column(Integer,nullable=False))
    image_url: str = Field(sa_column=Column(String,nullable=True))
    is_available: bool=Field(sa_column=Column(Boolean,nullable=False),default=True)
    sort_order: int=Field(sa_column=Column(Integer,nullable=False),default=0)
    is_chefs_special: bool=Field(sa_column=Column(Boolean,nullable=False),default=True)
    createdat: datetime = Field(
            sa_column=Column(TIMESTAMP(timezone=True), nullable=False, server_default=text('now()'))
        )
    updatedat: datetime = Field(
            sa_column=Column(TIMESTAMP(timezone=True), nullable=False, server_default=text('now()'))
        )


    


