from sqlmodel import SQLModel
import uuid
import sqlalchemy.dialects.postgresql as pg
from sqlalchemy import String,ForeignKey,TIMESTAMP,Integer,text,UniqueConstraint,Float
from sqlmodel import Column,Field
from src.inventory.models import Inventory
from src.menu.models import Menu



class Recipe(SQLModel,table=True):
    __tablename__='recipe'
    recipe_id:uuid.UUID=Field(
                sa_column=Column(
                    pg.UUID(as_uuid=True),
                    nullable=False,
                    primary_key=True,
                    default=uuid.uuid4
                )
            )
    menu_id:uuid.UUID=Field(sa_column=Column(pg.UUID(as_uuid=True),ForeignKey('menu.id'),nullable=False))


class RecipeItems(SQLModel,table=True):
    __tablename__='recipe_items'
    __table_args__= (UniqueConstraint('recipe_id','inv_id'),)
    id:uuid.UUID=Field(
                sa_column=Column(
                    pg.UUID(as_uuid=True),
                    nullable=False,
                    primary_key=True,
                    default=uuid.uuid4
                )
            )
    recipe_id:uuid.UUID=Field(sa_column=Column(pg.UUID(as_uuid=True),ForeignKey('recipe.recipe_id'),nullable=False))
    inv_id:uuid.UUID=Field(sa_column=Column(pg.UUID(as_uuid=True),ForeignKey('inventory.inv_id'),nullable=False,))
    quantity:int=Field(sa_column=Column(Integer,nullable=False))
