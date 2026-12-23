from .schemas import AddressAddSchema
from sqlalchemy.ext.asyncio import AsyncSession
from .models import Address
from sqlalchemy.exc import SQLAlchemyError
from fastapi import HTTPException
from sqlmodel import select
class AddressService:
    async def add_address(self,addr:AddressAddSchema,session:AsyncSession):
        addr_dump = addr.model_dump()
        try:
            address = Address(**addr_dump)
            session.add(address)
            await session.commit()
            await session.refresh(address)
            return address
        except SQLAlchemyError as e:
            await session.rollback()
            # Surface the real database error instead of returning None.
            raise HTTPException(status_code=500, detail=str(getattr(e, "orig", None) or e))
        

    async def get_all_addresses(self,session:AsyncSession):
        try:
            stmt = select(Address)
            result = await session.exec(stmt)
            return result.all()
        except SQLAlchemyError as e:
            await session.rollback()
            # Surface the real database error instead of returning None.
            raise HTTPException(status_code=500, detail=str(getattr(e, "orig", None) or e))
                    