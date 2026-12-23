from fastapi import HTTPException
from sqlalchemy.exc import SQLAlchemyError
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession
import uuid

from src.inventory.models import Inventory
from src.menu.models import Menu
from .models import Recipe,RecipeItems
from .schemas import RecipeCreateSchema


class RecipeService:
    async def add_recipe(self,recipe:RecipeCreateSchema,session:AsyncSession):
        """
        Save menu_id in `recipe`, then one `recipe_items` row per inventory item
        (inv_ids[i] with qtys[i]), all in one transaction.
        """
        if not recipe.inv_ids:
            raise HTTPException(status_code=422,detail="A recipe needs at least one inventory item")
        if len(recipe.inv_ids)!=len(recipe.qtys):
            raise HTTPException(status_code=422,detail="inv_ids and qtys must have the same length")
        try:
            r = Recipe(recipe_id=uuid.uuid4(),menu_id=recipe.menu_id)
            session.add(r)
            await session.flush()   # recipe row first, so recipe_items can reference it
            for item,qty in zip(recipe.inv_ids,recipe.qtys):
                session.add(RecipeItems(id=uuid.uuid4(),recipe_id=r.recipe_id,inv_id=item.inv_id,quantity=qty))
            await session.commit()
            return {"detail":"Recipe saved successfully","recipe_id":r.recipe_id}
        except SQLAlchemyError as e:
            await session.rollback()
            raise HTTPException(status_code=500, detail=str(e.orig) if hasattr(e, "orig") else str(e))


    async def get_all_recipes(self,session:AsyncSession):
        """Every recipe line with the dish name and inventory item name."""
        stmt = (
            select(
                RecipeItems.recipe_id,
                Recipe.menu_id,
                Menu.name.label('menu_name'),
                RecipeItems.inv_id,
                Inventory.name.label('inv_name'),
                Inventory.metric,
                RecipeItems.quantity,
            )
            .join(Recipe,Recipe.recipe_id==RecipeItems.recipe_id)
            .outerjoin(Menu,Menu.id==Recipe.menu_id)
            .outerjoin(Inventory,Inventory.inv_id==RecipeItems.inv_id)
            .order_by(Menu.name,Inventory.name)
        )
        result = await session.exec(stmt)
        return [dict(row._mapping) for row in result.all()]
