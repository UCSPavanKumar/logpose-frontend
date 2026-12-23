import uuid
from sqlmodel.ext.asyncio.session import AsyncSession
from sqlmodel import Session, SQLModel, create_engine, select
from .models import Menu
from .schemas import ItemUpdateSchema,ItemAddSchema
from fastapi import HTTPException

class MenuService:
    async def get_items(self,session:AsyncSession):
        statement = select(Menu)
        menu_items = await session.exec(statement)
        return menu_items

    async def check_if_item_exists(self,item_id:uuid.UUID,session:AsyncSession)->bool:
        item_exists = await session.get(Menu,item_id)
        if not item_exists:
            raise HTTPException(status_code=404,detail="Item not found")
        return item_exists



    async def update_item(self,item:ItemUpdateSchema,session:AsyncSession):
        update_data = item.model_dump(exclude_unset=True)
        stored_item = await self.check_if_item_exists(update_data['id'],session)
        if not stored_item:
            raise HTTPException(status_code=404,detail=f"Menu Item with item id: {item['id']} not found")
        update_data = item.model_dump(exclude_unset=True,exclude={'id'})
        for field,value in update_data.items():
            setattr(stored_item,field,value)
        session.add(stored_item)
        await session.commit()
        await session.refresh(stored_item)
        return stored_item


    async def add_item(self,item:ItemAddSchema,session:AsyncSession):
        new_item = Menu(**item.model_dump())
        session.add(new_item)
        await session.commit()
        await session.refresh(new_item)
        return new_item
