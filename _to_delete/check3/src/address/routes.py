from fastapi import APIRouter,Depends
from src.db.main import get_session
from sqlalchemy.ext.asyncio.session import AsyncSession
from .service import AddressService
from .schemas import AddressSchema,AddressAddSchema,AddressUpdateSchema
addr_router = APIRouter()
addr_service = AddressService()

@addr_router.post('/addAddress',response_model=AddressSchema)
async def add_address(addr:AddressAddSchema,session:AsyncSession=Depends(get_session)):
    result = await addr_service.add_address(addr,session)
    return result    

@addr_router.get('/addresses',response_model=list[AddressSchema])
async def get_all_addresses(session:AsyncSession=Depends(get_session)):
    result = await addr_service.get_all_addresses(session)
    return result

