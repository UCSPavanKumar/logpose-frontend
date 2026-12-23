import { NavLink, Outlet } from 'react-router-dom'

const TABS = [['/menu', 'View menus', true], ['/menu/add', 'Add menu'], ['/menu/update', 'Update menu']]

export default function MenuLayout() {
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
