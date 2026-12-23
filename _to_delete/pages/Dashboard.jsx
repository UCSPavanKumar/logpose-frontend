import { Link } from 'react-router-dom'
import { useLocal } from '../api/localStore.js'
import { menuApi } from '../api/menu.js'
import { PageHeader, Stat, useAsync } from '../components/ui.jsx'
import { rupees, todayISO } from '../lib.js'

export default function Dashboard() {
  const sales = useLocal('sales')
  const purchases = useLocal('purchases')
  const wastage = useLocal('wastage')
  const menu = useAsync(() => menuApi.list())

  const today = todayISO()
  const month = today.slice(0, 7)
  const sum = (rows, f) => rows.reduce((s, r) => s + f(r), 0)
  const salesToday = sum(sales.filter((s) => s.sold_on === today), (s) => s.qty * s.unit_price)
  const salesMonth = sum(sales.filter((s) => s.sold_on.startsWith(month)), (s) => s.qty * s.unit_price)
  const buyMonth = sum(purchases.filter((p) => String(p.purchased_on).startsWith(month)), (p) => Number(p.price))
  const wasteMonth = sum(wastage.filter((w) => w.wasted_on.startsWith(month)), (w) => w.est_cost || 0)
  const available = menu.data?.filter((m) => m.is_available).length

  return (
    <>
      <PageHeader title="Today in the kitchen">
        Sales, purchases and wastage figures come from entries made in this browser until the backend has list routes for them.
      </PageHeader>
      <div className="stats">
        <Stat label="Sales today" value={rupees(salesToday)} />
        <Stat label="Sales this month" value={rupees(salesMonth)} />
        <Stat label="Purchases this month" value={rupees(buyMonth)} />
        <Stat label="Wastage this month" value={rupees(wasteMonth)} sub="estimated" />
        <Stat label="Dishes available" value={menu.error ? '–' : available ?? '…'} sub={menu.error ? 'Menu not reachable' : `of ${menu.data?.length ?? '…'} on the menu`} />
        <Stat label="Food cost ratio" value={salesMonth ? `${Math.round(((buyMonth + wasteMonth) / salesMonth) * 100)}%` : '–'} sub="(purchases + wastage) ÷ sales, this month" />
      </div>
      <div className="quick">
        <Link className="btn btn-primary" to="/purchases">Record a purchase</Link>
        <Link className="btn btn-ghost" to="/sales">Record a sale</Link>
        <Link className="btn btn-ghost" to="/wastage">Log wastage</Link>
      </div>
    </>
  )
}
