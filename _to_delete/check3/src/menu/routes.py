from fastapi import APIRouter,Depends
from sqlalchemy.ext.asyncio.session import AsyncSession
from src.db.main import get_session
from .service import MenuService
from .schemas import ItemUpdateSchema,ItemSchema,ItemAddSchema
menu_router = APIRouter()
menu_service = MenuService()
from .schemas import ItemSchema,IngredientCreateSchema,IngredientSchema

@menu_router.get('/all',response_model=list[ItemSchema])
async def get_all_items(session:AsyncSession=Depends(get_session)):
    """Get all menu items"""
    items = await menu_service.get_items(session)
    print(items)
    return items

@menu_router.patch('/update_menu',response_model=ItemSchema)
async def update_item(itemupdate:ItemUpdateSchema,session:AsyncSession=Depends(get_session)):

    """Update Menu Item"""


    row = await menu_service.update_item(itemupdate,session)
    return row


@menu_router.post('/add_menu',response_model=ItemSchema)
async def add_menu(item:ItemAddSchema,session:AsyncSession=Depends(get_session)):
    result = await menu_service.add_item(item,session)
    return result

