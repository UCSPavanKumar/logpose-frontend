from pydantic import BaseModel
import uuid
from typing import List,Optional
from src.inventory.schemas import InventorySchema,InventoryListSchema

class RecipeCreateSchema(BaseModel):
    menu_id:uuid.UUID
    inv_ids:List[InventoryListSchema]
    qtys:List[int]

class RecipeListSchema(BaseModel):
    """One ingredient line of a recipe, with the dish and item names joined in."""
    recipe_id:uuid.UUID
    menu_id:uuid.UUID
    menu_name:Optional[str]=None
    inv_id:uuid.UUID
    inv_name:Optional[str]=None
    metric:Optional[str]=None
    quantity:int

class RecipeSavedSchema(BaseModel):
    detail:str
    recipe_id:uuid.UUID

class RecipeUpdateSchema(BaseModel):
    inv_id:uuid.UUID
    quantity:int