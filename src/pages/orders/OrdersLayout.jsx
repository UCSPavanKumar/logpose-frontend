import { NavLink, Outlet } from 'react-router-dom'

const TABS = [['/orders', 'Create', true], ['/orders/list', 'View orders'], ['/orders/confirm', 'Confirm orders']]

export default function OrdersLayout() {
  return (
    <>
      <div className="tabs" role="tablist">
        {TABS.map(([to, label, end]) => (
          <NavLink key={to} to={to} end={end} role="tab" className={({ isActive }) => (isActive ? 'tab active' : 'tab')}>{label}</NavLink>
        ))}
      </div>
      <Outlet />
    </>
  )
}
