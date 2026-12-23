import { NavLink, Outlet } from 'react-router-dom'

const TABS = [['/address', 'Add address', true], ['/address/list', 'List addresses'], ['/address/update', 'Update address']]

export default function AddressLayout() {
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
