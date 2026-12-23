from pydantic import BaseModel
import uuid
from typing import Optional,List
from datetime import date

class OrderAddSchema(BaseModel):
    menu_id:List[uuid.UUID]
    quantity:List[int]
    order_dt:date
    flat:uuid.UUID



class OrderModifySchema(BaseModel):
    order_id:int
    item_id:uuid.UUID
    quantity:Optional[int]=None
    cost:Optional[int]=None


class OrderSavedSchema(BaseModel):
    detail:str
    order_id:int

class OrderListSchema(BaseModel):
    """One dish line of an order, with the dish and flat joined in."""
    order_id:int
    order_dt:Optional[date]=None
    menu_id:uuid.UUID
    name:Optional[str]=None      # None if the dish was removed from the menu
    price:Optional[float]=None   # menu price is a float (e.g. 249.5)
    quantity:int
    tower:Optional[str]=None
    floor:Optional[int]=None
    house_no:Optional[int]=None

class OrderConfirmSchema(BaseModel):
    no_of_orders:int
    total_items:int
    total_amount:float
    status:str