
from sqlalchemy import String,Integer,ForeignKey,UniqueConstraint,text
from sqlmodel import Column,Field,SQLModel
import uuid
import sqlalchemy.dialects.postgresql as pg
from src.menu.models import Menu
from src.address.models import Address
from datetime import date
from sqlalchemy import Date

class Orders(SQLModel,table=True):
    __tablename__='orders'
    order_id: int | None = Field(default=None, primary_key=True)
    flat:uuid.UUID=Field(sa_column=Column(pg.UUID(as_uuid=True),ForeignKey('address.addr_id')))
    order_dt:date = Field(
        sa_column=Column(Date, nullable=False, server_default=text('now()'))
    )
    confirm_status:str=Field(default='N',
                                 sa_column_kwargs={"server_default": text("'N'")})

class OrderItems(SQLModel,table=True):
    __tablename__='orderitems'
    id:uuid.UUID=Field(
            sa_column=Column(
                pg.UUID(as_uuid=True),
                nullable=False,
                primary_key=True,
                default=uuid.uuid4
            )
        )
    order_id:int=Field(sa_column=Column(Integer,ForeignKey('orders.order_id'),nullable=False))
    menu_id:uuid.UUID=Field(sa_column=Column(pg.UUID(as_uuid=True),ForeignKey('menu.id'),nullable=False))
    quantity:int=Field(sa_column=Column(Integer,nullable=False))
   

