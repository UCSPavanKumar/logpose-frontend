from pydantic import BaseModel,Field
from datetime import date
from typing import Optional
import uuid
from .models import FoodType

class ItemSchema(BaseModel):
    id:uuid.UUID
    name:str=Field(min_length=4)
    description:str
    price:Optional[float]=None
    is_available:bool
    subtitle:str
    is_chefs_special:bool

class ItemAddSchema(BaseModel):
    name:str=Field(min_length=4)
    description:str
    price:float=Field(ge=0)
    is_available:bool=Field(default=True)
    subtitle:str
    is_chefs_special:bool=Field(default=False)
    # Columns the menu table requires (NOT NULL) or that the app shows
    section_id:int
    food_type:FoodType=FoodType.veg
    spice_level:int=Field(default=0,ge=0)
    image_url:Optional[str]=None
    sort_order:int=Field(default=0)


class ItemUpdateSchema(BaseModel):
    id:uuid.UUID
    name:Optional[str]=None
    description:Optional[str]=None
    price:Optional[float]=None
    is_available:Optional[bool]=None
    

class IngredientSchema(BaseModel):
    id:uuid.UUID
    ingredient:str
    
class IngredientCreateSchema(BaseModel):
    ingredient:str=Field(min_length=1)

class IngredientUpdateSchema(BaseModel):
    id:uuid.UUID
    ingredient:str=Field(min_length=1)


