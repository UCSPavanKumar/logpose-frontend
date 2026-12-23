from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import IntegrityError
from .models import Inventory
from fastapi import HTTPException
from sqlmodel import select,and_
from src.recipe.models import Recipe,RecipeItems
from sqlalchemy.dialects.postgresql import insert
import uuid
from enum import Enum

class InventoryService:

    async def check_if_inv_exists_by_name(self,name:str,session:AsyncSession):
        statement = select(Inventory).where(name==name)
        result = await session.exec(statement)
        return result
    
    async def check_if_inv_exists_by_id(self,inv_id:uuid.UUID,session:AsyncSession):
            statement = select(Inventory).where(Inventory.inv_id==inv_id)
            result = await session.exec(statement)
            return result.first()

    async def update_inventory(self,inv_id:uuid.UUID,quantity:int,session:AsyncSession):
        row_exists = await self.check_if_inv_exists_by_id(inv_id,session)
        if row_exists:
            stmt = select(Inventory).where(Inventory.inv_id==inv_id)
            inv = (await session.exec(stmt)).first()
            print(inv)
            inv.avl_qty = inv.avl_qty-quantity
            session.add(inv)
            await session.commit()
            await session.refresh(inv)



    async def increment_inventory(self,name:str,quantity:int,metric:str,session:AsyncSession):
        statement= insert(Inventory).values(name=name,avl_qty=quantity,metric=metric)

        upsert_stmt = statement.on_conflict_do_update(
            index_elements = ["inv_id"],
            set_ = {"avl_qty":Inventory.avl_qty+quantity}
        ).returning(Inventory)

        result = await session.execute(upsert_stmt)
        item = result.scalar_one()
        await session.commit()
        return {"name":item.name,"avl_qty":item.avl_qty,"metric":metric}


    async def decrement_inventory(self,menu_id:str,session:AsyncSession):
        """
        Fetch recipe_id from recipe using menu_id and pass the recipe id to recipeitems  to get inv_id
        """
        stmt = (select(RecipeItems.inv_id,RecipeItems.quantity).join(Recipe,and_(Recipe.menu_id==menu_id,RecipeItems.recipe_id ==Recipe.recipe_id)))
        result = await session.exec(stmt)
        data =  result.all()
        for row in data:
            await self.update_inventory(row.inv_id,row.quantity,session)
        return {"detail":f'Menu ID {menu_id} inventory updated'}


    

    async def get_all_inventory(self,session:AsyncSession):
         try:
            stmt = select(Inventory)
            result = await session.exec(stmt)
            return result.all()
         except Exception as e:
              await session.rollback()
              return HTTPException(status_code=404,detail=str(e))


    


