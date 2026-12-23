from fastapi import APIRouter,Depends
from src.db.main import get_session
from sqlalchemy.ext.asyncio.session import AsyncSession
from .service import InventoryService
from .schemas import InventorySchema,InventoryListSchema
inv_router = APIRouter()
inv_service = InventoryService()


@inv_router.get('/avInventory',response_model=list[InventorySchema])
async def get_all_inventory(session:AsyncSession=Depends(get_session)):
    result = await inv_service.get_all_inventory(session)
    return result

@inv_router.get('/getmenu/{menu_id}/',response_model=InventoryListSchema)
async def get_all_inventory(menu_id:str,session:AsyncSession=Depends(get_session)):
    result = await inv_service.decrement_inventory(menu_id,session)
    return result



    
    

