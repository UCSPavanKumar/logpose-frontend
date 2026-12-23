# LogPose Kitchen: purchases, inventory, menu and addresses

React (Vite) frontend for the purchases part of the FastAPI backend in `../LogPose/src`.

## Run it

```bash
cd logpose-frontend
cp .env.example .env     # VITE_API_URL defaults to http://api.logposekitchen.com/api/v1
npm install
npm run dev              # http://localhost:5174
```

Start the backend first, from `LogPose/`: `uvicorn src:app --reload`. The backend URL can also be changed
at runtime on the **Settings** page (saved in this browser). The sidebar dot shows whether the backend answers.

## What it does

| Action | Backend route |
|---|---|
| Dashboard: revenue and orders per day (line charts) | `GET /api/v1/dash/dayWiseOrders` |
| Dashboard: items and amount per flat (paired bars) | `GET /api/v1/dash/flatWiseOrders` |
| Record a purchase | `POST /api/v1/purchases/addPurchase` |
| Latest 10 purchases, newest first | `GET /api/v1/purchases/getLatestPurchases/` |
| List purchases between two dates (with total spend) | `GET /api/v1/purchases/dateWisePurchases/{from}/{to}` |
| Inventory: all items, searched in the browser | `GET /api/v1/inventory/avInventory` |
| Menu → View menus (search/filter in the browser) | `GET /api/v1/menu/all` |
| Menu → Add menu | `POST /api/v1/menu/add_menu` |
| Menu → Update menu (name, description, price, availability) | `PATCH /api/v1/menu/update_menu` |
| Order → Create (one flat, several dishes) | `POST /api/v1/orders/addOrder` |
| Order → View orders (filter by tower/floor, search) | `GET /api/v1/orders/allOrders` |
| Order → Confirm orders (pending for a date; confirm deducts stock) | `GET /api/v1/orders/allOrders/{date}/`, `POST /api/v1/orders/confirmOrders/{order_id}/{date}/` |
| Recipe → Add recipe (dish + inventory items with quantities) | `POST /api/v1/recipe/addRecipe` |
| Recipe → View recipes (dish, ingredient names, quantities) | `GET /api/v1/recipe/allRecipes` |
| Recipe → Edit (change quantities, add missed items; one call per item) | `PATCH /api/v1/recipe/updateRecipe/{recipe_id}` |
| Address → Add address | `POST /api/v1/address/addAddress` |
| Address → List addresses (filter by tower/floor in the browser) | `GET /api/v1/address/addresses` |
| Update a purchase (Edit on a row, or "Update by ID") | `PATCH /api/v1/purchases/updatePurchase/{u_id}` |

Update sends only the fields that changed. Quantities are whole numbers because `Purchases.quantity` is an `int`.

## Backend changes made for this (in `LogPose/src/purchases`)

- `routes.py`: the `dateWisePurchases` route was uncommented.
- `schemas.py`: new `PurchaseResponseSchema` (includes `u_id`, `purchased_on` as a date), used by all three routes,
  so the frontend gets the ID it needs for updates.

Originals are in `LogPose/.claude-backup/`.

## Backend issues still open (not touched)

1. `InventoryService.increment_inventory` upserts on `inv_id`, which is always a fresh UUID, so every purchase inserts a new
   inventory row instead of adding to the existing one.
2. Updating a purchase's quantity doesn't adjust inventory.
3. `Purchases.metric` is typed `int` in the model but stored as a string; quantity can't be fractional (0.5 kg).
4. `db/main.py` `init_db` uses `Base`, which isn't imported, and `lifespan` isn't passed to `FastAPI(...)`.
5. No auth on any route.

## Code layout

```
src/
  api/config.js       API base URL (.env, overridable on Settings)
  api/http.js         fetch wrapper; turns FastAPI {detail} into readable errors
  api/purchases.js    add, update, between, latest
  components/ui.jsx   banner, buttons, fields, toasts
  pages/Purchases.jsx entry form, date-range list, edit dialog
  pages/Inventory.jsx inventory table with search
  api/inventory.js    list
  pages/menu/         MenuLayout (tabs), MenuView, MenuAdd, MenuUpdate
  api/menu.js         list, add, update
  pages/address/      AddressLayout (tabs), AddressAdd, AddressList
  api/address.js      add, list
  pages/orders/       OrdersLayout (tabs), OrderCreate, OrderList, OrderConfirm
  api/orders.js       create, list, pending, confirm
  pages/recipe/       RecipeLayout (tabs), RecipeView, RecipeEdit, RecipeAdd
  api/recipe.js       add, list, updateItem
  pages/Dashboard.jsx stat tiles + day-wise line charts
  components/LineChart.jsx  SVG line chart with hover tooltip
  components/PairedBars.jsx two measures per row, each with its own scale
  pages/Settings.jsx  backend URL
```
