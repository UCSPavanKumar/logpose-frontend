from sqlmodel import SQLModel,Field,Column
import uuid
from typing import Optional
from datetime import datetime
import sqlalchemy.dialects.postgresql as pg
from sqlalchemy import String,ForeignKey,TIMESTAMP,Integer,text,UniqueConstraint,Float

class Address(SQLModel,table=True):
    __tablename__='address'
    addr_id:uuid.UUID=Field(
            sa_column=Column(
                pg.UUID(as_uuid=True),
                nullable=False,
                primary_key=True,
                default=uuid.uuid4
            )
        )
    name:str=Field(sa_column=Column(String,nullable=False)) 
    tower:str=Field(sa_column=Column(String,nullable=False))
    floor:int=Field(sa_column=Column(Integer,nullable=False))
    house_no:int=Field(sa_column=Column(Integer,nullable=False))
    contact_no:Optional[str]=Field(default=None,sa_column=Column(String,nullable=True))
    created_date:datetime = Field(
            sa_column=Column(TIMESTAMP(timezone=True), nullable=False, server_default=text('now()'))
        )