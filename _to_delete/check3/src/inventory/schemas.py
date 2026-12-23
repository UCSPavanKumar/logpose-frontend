from pydantic import BaseModel,Field
from datetime import datetime,date
import uuid
class InventorySchema(BaseModel):
    inv_id: uuid.UUID
    name:str=Field(min_length=1,max_length=50)
    avl_qty:int=Field(gt=0) 
    metric:str

class InventoryListSchema(BaseModel):
    inv_id:uuid.UUID
    quantity:int



