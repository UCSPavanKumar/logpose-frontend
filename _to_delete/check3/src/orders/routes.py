from fastapi import APIRouter,Depends
from sqlalchemy.ext.asyncio.session import AsyncSession
from src.db.main import get_session
from .schemas import OrderAddSchema,OrderSavedSchema,OrderListSchema,OrderConfirmSchema
from .service import OrderService
from datetime import date
order_router = APIRouter()
order_service = OrderService()

@order_router.post("/addOrder",response_model=OrderSavedSchema,status_code=201)
async def add_order(orders:OrderAddSchema,session:AsyncSession=Depends(get_session)):
    result = await order_service.add_order(orders,session)
    return result


@order_router.get('/allOrders',response_model=list[OrderListSchema])
async def get_orders(session:AsyncSession=Depends(get_session)):
    result = await order_service.show_all_orders(session)
    return result


@order_router.get('/allOrders/{order_date}/',response_model=list[OrderListSchema])
async def get_orders(order_date:date,session:AsyncSession=Depends(get_session)):
    result = await order_service.show_orders(order_date,session)
    return result


@order_router.post('/confirmOrders/{order_id}/{order_date}/')
async def confirm_order(order_id:int,
                        order_date:date,
                        session:AsyncSession=Depends(get_session)):

    result = await order_service.confirm_orders(order_id,order_date,session)
    return result
    
    


