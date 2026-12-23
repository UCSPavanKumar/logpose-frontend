from fastapi import APIRouter,Depends
from sqlalchemy.ext.asyncio.session import AsyncSession
from src.db.main import get_session
from .service import RecipeService
from .schemas import RecipeCreateSchema,RecipeListSchema,RecipeSavedSchema
recipe_router = APIRouter()
recipe_service = RecipeService()
@recipe_router.post('/addRecipe',response_model=RecipeSavedSchema,status_code=201)
async def add_recipe(recipe:RecipeCreateSchema,session:AsyncSession=Depends(get_session)):
    result = await recipe_service.add_recipe(recipe,session)
    return result



@recipe_router.get('/allRecipes',response_model=list[RecipeListSchema])
async def get_all_recipes(session:AsyncSession=Depends(get_session)):
    result = await recipe_service.get_all_recipes(session)
    return result