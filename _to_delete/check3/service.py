from .schemas import OrderAddSchema
from sqlalchemy.ext.asyncio.session import AsyncSession
from fastapi import HTTPException
from sqlmodel import Session, SQLModel, create_engine, select
from .models import Orders,OrderItems
from src.menu.models import Menu
from src.address.models import Address
from datetime import date
from datetime import datetime
from sqlalchemy.exc import SQLAlchemyError
from src.inventory.service import InventoryService
from src.inventory.models import Inventory
from src.recipe.models import Recipe,RecipeItems
from sqlalchemy import func,update

inv_service = InventoryService()

class OrderService:
    async def add_order(self,orders:OrderAddSchema,session:AsyncSession):
        """
        Save one order for a flat, then one orderitems row per dish
        (menu_id[i] with quantity[i]), all in one transaction.
        """
        if len(orders.menu_id)==0:
            raise HTTPException(status_code=422,detail='Menu IDs are missing')
        if len(orders.menu_id)!=len(orders.quantity):
            raise HTTPException(status_code=422,detail='menu_id and quantity must have the same length')
        if any(q<=0 for q in orders.quantity):
            raise HTTPException(status_code=422,detail='Every quantity must be greater than 0')
        try:
            ordr = Orders(flat=orders.flat,order_dt=orders.order_dt)
            session.add(ordr)
            await session.flush()   # inserts the order so the database assigns order_id
            for menu_id,qty in zip(orders.menu_id,orders.quantity):
                session.add(OrderItems(order_id=ordr.order_id,menu_id=menu_id,quantity=qty))

            await session.commit()
            return {"detail":"Order saved successfully","order_id":ordr.order_id}
        except SQLAlchemyError as e:
            await session.rollback()
            raise HTTPException(status_code=500, detail=str(getattr(e, "orig", None) or e))


    async def show_all_orders(self,session:AsyncSession):
        stmt = (
            select(
                    Orders.order_id,
                    Orders.order_dt,
                    OrderItems.menu_id,
                    Menu.name,
                    Menu.price,
                    OrderItems.quantity,
                    Address.tower,
                    Address.floor,
                    Address.house_no)
                    .join(Orders,Orders.order_id==OrderItems.order_id)
                    .outerjoin(Menu,Menu.id==OrderItems.menu_id)
                    .outerjoin(Address,Address.addr_id==Orders.flat)
                    .order_by(Orders.order_dt.asc())
                    )
        result = await session.exec(stmt)
        return result.all()

    async def show_orders(self,order_date:date,session:AsyncSession):
            stmt = (
                select(
                        Orders.order_id,
                        Orders.order_dt,
                        OrderItems.menu_id,
                        Menu.name,
                        Menu.price,
                        OrderItems.quantity,
                        Address.tower,
                        Address.floor,
                        Address.house_no)
                        .where(Orders.order_dt==order_date,Orders.confirm_status=='N')
                        .join(Orders,Orders.order_id==OrderItems.order_id)
                        .outerjoin(Menu,Menu.id==OrderItems.menu_id)
                        .outerjoin(Address,Address.addr_id==Orders.flat)
                        .order_by(Orders.order_dt.asc())
                        )
            result = await session.exec(stmt)
            return result.all()

    
    async def confirm_orders(self,order_id:int,order_date:date,session:AsyncSession):
        """
        Confirm one order at end of day, in a single transaction:
        1. For every dish in the order, look up its recipe and work out
           recipe quantity x ordered quantity for each inventory item (summed per item).
        2. Deduct those totals from inventory.avl_qty.
        3. Set the order's confirm_status to 'Y'.
        If anything fails, nothing is deducted and the order stays unconfirmed.
        """
        order = (await session.exec(
            select(Orders).where(Orders.order_id==order_id,Orders.order_dt==order_date)
        )).first()
        if not order:
            raise HTTPException(status_code=404,detail=f'Order {order_id} on {order_date} not found')
        if order.confirm_status=='Y':
            raise HTTPException(status_code=409,detail=f'Order {order_id} is already confirmed')

        try:
            # Total amount of each inventory item used by this order
            usage_stmt = (
                select(
                    RecipeItems.inv_id,
                    func.sum(RecipeItems.quantity*OrderItems.quantity).label('used'),
                )
                .select_from(OrderItems)
                .join(Recipe,Recipe.menu_id==OrderItems.menu_id)
                .join(RecipeItems,RecipeItems.recipe_id==Recipe.recipe_id)
                .where(OrderItems.order_id==order_id)
                .group_by(RecipeItems.inv_id)
            )
            usage = (await session.exec(usage_stmt)).all()

            deducted = []
            for row in usage:
                res = await session.exec(
                    update(Inventory)
                    .where(Inventory.inv_id==row.inv_id)
                    .values(avl_qty=Inventory.avl_qty-row.used)
                    .returning(Inventory.name,Inventory.avl_qty,Inventory.metric)
                )
                inv = res.first()
                if inv:
                    deducted.append({"inv_id":str(row.inv_id),"name":inv.name,"used":int(row.used),
                                     "metric":inv.metric,"avl_qty":inv.avl_qty})

            # Dishes in this order that have no recipe, so nothing was deducted for them
            no_recipe = (await session.exec(
                select(Menu.name)
                .select_from(OrderItems)
                .join(Menu,Menu.id==OrderItems.menu_id)
                .outerjoin(Recipe,Recipe.menu_id==OrderItems.menu_id)
                .where(OrderItems.order_id==order_id,Recipe.recipe_id.is_(None))
            )).all()

            order.confirm_status='Y'
            session.add(order)
            await session.commit()
            return {
                "detail":f"Order {order_id} confirmed",
                "order_id":order_id,
                "deducted":deducted,
                "dishes_without_recipe":list(no_recipe),
            }
        except SQLAlchemyError as e:
            await session.rollback()
            raise HTTPException(status_code=500, detail=str(getattr(e, "orig", None) or e))

    async def get_menu_items_for_order(self,order_id:int,session:AsyncSession):
        stmt = select(OrderItems.menu_id).where(OrderItems.order_id==order_id)
        result = await session.exec(stmt)
        return result.all()

