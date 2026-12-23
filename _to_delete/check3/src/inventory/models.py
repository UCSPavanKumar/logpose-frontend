import uuid
from datetime import datetime
from sqlalchemy import String,ForeignKey,TIMESTAMP,Integer,text,UniqueConstraint,Float
import sqlalchemy.dialects.postgresql as pg
from sqlmodel import SQLModel,Field,Column




class Inventory(SQLModel,table=True):
    __tablename__='inventory'
    inv_id:uuid.UUID=Field(
        sa_column=Column(
            pg.UUID(as_uuid=True),
            nullable=False,
            primary_key=True,
            default=uuid.uuid4
        )
    )
    name:str=Field(sa_column=Column(String,nullable=False))
    avl_qty:int=Field(sa_column=Column(Integer,nullable=False))
    metric:int=Field(sa_column=Column(String,nullable=True))
    last_updated_date:datetime = Field(
        sa_column=Column(TIMESTAMP(timezone=True), nullable=False, server_default=text('now()'))
    )

    