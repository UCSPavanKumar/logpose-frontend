import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { ping } from './api/http.js'
import { getApiBase } from './api/config.js'
import Purchases from './pages/Purchases.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Inventory from './pages/Inventory.jsx'
import MenuLayout from './pages/menu/MenuLayout.jsx'
import MenuView from './pages/menu/MenuView.jsx'
import MenuAdd from './pages/menu/MenuAdd.jsx'
import MenuUpdate from './pages/menu/MenuUpdate.jsx'
import Settings from './pages/Settings.jsx'
import Costing from './pages/Costing.jsx'
import OrdersLayout from './pages/orders/OrdersLayout.jsx'
import OrderCreate from './pages/orders/OrderCreate.jsx'
import OrderList from './pages/orders/OrderList.jsx'
import OrderConfirm from './pages/orders/OrderConfirm.jsx'
import RecipeLayout from './pages/recipe/RecipeLayout.jsx'
import RecipeAdd from './pages/recipe/RecipeAdd.jsx'
import RecipeView from './pages/recipe/RecipeView.jsx'
import AddressLayout from './pages/address/AddressLayout.jsx'
import AddressAdd from './pages/address/AddressAdd.jsx'
import AddressList from './pages/address/AddressList.jsx'
import AddressUpdate from './pages/address/AddressUpdate.jsx'

function ConnectionDot() {
  const [ok, setOk] = useState(null)
  useEffect(() => {
    let alive = true
    const check = () => ping().then((r) => alive && setOk(r), () => alive && setOk(false))
    check()
    const t = setInterval(check, 15000)
    return () => { alive = false; clearInterval(t) }
  }, [])
  return (
    <div className="conn" title={getApiBase()}>
      <span className={`dot ${ok == null ? '' : ok ? 'dot-ok' : 'dot-bad'}`} />
      {ok == null ? 'Checking backend…' : ok ? 'Backend online' : 'Backend offline'}
    </div>
  )
}

export default function App() {
  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">
          <img src="/favicon.svg" alt="" width="28" height="28" />
          <div>
            <div className="brand-name">LogPose</div>
            <div className="brand-sub">Kitchen back office</div>
          </div>
        </div>
        <nav>
          <NavLink to="/dashboard" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>Dashboard</NavLink>
          <NavLink to="/purchases" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>Purchases</NavLink>
          <NavLink to="/inventory" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>Inventory</NavLink>
          <NavLink to="/menu" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>Menu</NavLink>
          <div className="subnav">
            <NavLink to="/menu" end className={({ isActive }) => (isActive ? 'nav sub active-sub' : 'nav sub')}>View menus</NavLink>
            <NavLink to="/menu/add" className={({ isActive }) => (isActive ? 'nav sub active-sub' : 'nav sub')}>Add menu</NavLink>
            <NavLink to="/menu/update" className={({ isActive }) => (isActive ? 'nav sub active-sub' : 'nav sub')}>Update menu</NavLink>
          </div>
          <NavLink to="/orders" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>Order</NavLink>
          <div className="subnav">
            <NavLink to="/orders" end className={({ isActive }) => (isActive ? 'nav sub active-sub' : 'nav sub')}>Create</NavLink>
            <NavLink to="/orders/list" className={({ isActive }) => (isActive ? 'nav sub active-sub' : 'nav sub')}>View orders</NavLink>
            <NavLink to="/orders/confirm" className={({ isActive }) => (isActive ? 'nav sub active-sub' : 'nav sub')}>Confirm orders</NavLink>
          </div>
          <NavLink to="/recipe" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>Recipe</NavLink>
          <div className="subnav">
            <NavLink to="/recipe" end className={({ isActive }) => (isActive ? 'nav sub active-sub' : 'nav sub')}>View recipes</NavLink>
            <NavLink to="/recipe/add" className={({ isActive }) => (isActive ? 'nav sub active-sub' : 'nav sub')}>Add recipe</NavLink>
          </div>
          <NavLink to="/costing" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>Costing</NavLink>
          <NavLink to="/address" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>Address</NavLink>
          <div className="subnav">
            <NavLink to="/address" end className={({ isActive }) => (isActive ? 'nav sub active-sub' : 'nav sub')}>Add address</NavLink>
            <NavLink to="/address/list" className={({ isActive }) => (isActive ? 'nav sub active-sub' : 'nav sub')}>List addresses</NavLink>
            <NavLink to="/address/update" className={({ isActive }) => (isActive ? 'nav sub active-sub' : 'nav sub')}>Update address</NavLink>
          </div>
          <NavLink to="/settings" className={({ isActive }) => (isActive ? 'nav active' : 'nav')}>Settings</NavLink>
        </nav>
        <ConnectionDot />
      </aside>
      <main className="main">
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/purchases" element={<Purchases />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/menu" element={<MenuLayout />}>
            <Route index element={<MenuView />} />
            <Route path="add" element={<MenuAdd />} />
            <Route path="update" element={<MenuUpdate />} />
          </Route>
          <Route path="/orders" element={<OrdersLayout />}>
            <Route index element={<OrderCreate />} />
            <Route path="list" element={<OrderList />} />
            <Route path="confirm" element={<OrderConfirm />} />
          </Route>
          <Route path="/recipe" element={<RecipeLayout />}>
            <Route index element={<RecipeView />} />
            <Route path="add" element={<RecipeAdd />} />
          </Route>
          <Route path="/address" element={<AddressLayout />}>
            <Route index element={<AddressAdd />} />
            <Route path="list" element={<AddressList />} />
            <Route path="update" element={<AddressUpdate />} />
          </Route>
          <Route path="/costing" element={<Costing />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<p>Page not found.</p>} />
        </Routes>
      </main>
    </div>
  )
}
