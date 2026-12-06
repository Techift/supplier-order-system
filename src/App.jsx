import { useEffect, useMemo, useState } from 'react'
import {
  Activity, ArrowDownToLine, ArrowUpRight, Bell, Boxes, BriefcaseBusiness,
  CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, CircleDollarSign,
  ClipboardList, Clock3, Download, Eye, FileBarChart, LayoutDashboard, LogOut, Menu,
  MoreHorizontal, PackageCheck, Plus, Search, Settings, ShieldCheck, Truck,
  UsersRound, Wallet, X,
} from 'lucide-react'
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { loadStore, saveStore, deleteRecord, supabase, hasSupabase } from './data.js'
import './App.css'

const pages = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'suppliers', label: 'Suppliers', icon: BriefcaseBusiness },
  { id: 'orders', label: 'Purchase orders', icon: ClipboardList, badge: 'orders' },
  { id: 'deliveries', label: 'Deliveries', icon: Truck, badge: 'deliveries' },
  { id: 'payments', label: 'Payments', icon: Wallet },
  { id: 'reports', label: 'Reports', icon: FileBarChart },
]
const initialForm = { supplierId: '', orderDate: new Date().toISOString().slice(0, 10), expectedDate: '', status: 'Pending', notes: '', items: [{ product: '', description: '', quantity: 1, price: '' }] }
const money = (value) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(Number(value || 0))
const dateLabel = (value) => value ? new Date(`${value}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Not set'

function App() {
  const [store, setStore] = useState({ suppliers: [], orders: [], deliveries: [], payments: [], activities: [] })
  const [page, setPage] = useState('dashboard')
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(null)
  const [toast, setToast] = useState('')
  const [collapsed, setCollapsed] = useState(false)
  const [mobileMenu, setMobileMenu] = useState(false)
  const [loading, setLoading] = useState(true)
  const [session, setSession] = useState(null)
  const [loginError, setLoginError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    loadStore().then((data) => { if (active) { setStore(data); setLoading(false) } }).catch(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [session])

  useEffect(() => {
    if (hasSupabase) {
      supabase.auth.getSession().then(({ data }) => setSession(data.session))
      const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession))
      return () => listener.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!loading) saveStore(store).catch(() => notify('Could not sync with Supabase. Check your connection.'))
  }, [store, loading])

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(''), 3000)
    return () => window.clearTimeout(timer)
  }, [toast])

  const notify = (message) => setToast(message)
  const activePage = pages.find((item) => item.id === page)
  const overdue = store.orders.filter((order) => !['Delivered', 'Cancelled'].includes(order.status) && order.expectedDate && order.expectedDate < new Date().toISOString().slice(0, 10)).length
  const pending = store.orders.filter((order) => ['Pending', 'Approved', 'Processing', 'Shipped'].includes(order.status)).length
  const isAdmin = !hasSupabase || store.role === 'admin'
  const pageTitle = page === 'dashboard' ? 'Dashboard' : activePage?.label
  const filteredSuppliers = store.suppliers.filter((supplier) => `${supplier.name} ${supplier.contact} ${supplier.email} ${supplier.code}`.toLowerCase().includes(search.toLowerCase()))
  const filteredOrders = store.orders.filter((order) => {
    const supplier = store.suppliers.find((item) => item.id === order.supplierId)?.name || ''
    return `${order.number} ${supplier} ${order.status}`.toLowerCase().includes(search.toLowerCase())
  })

  async function commit(nextStore, message) {
    setStore(nextStore)
    if (!hasSupabase) saveStore(nextStore).catch(() => notify('Could not save your changes.'))
    setModal(null)
    notify(message)
  }

  async function remove(kind, record) {
    if (kind === 'suppliers' && store.orders.some((order) => order.supplierId === record.id)) {
      notify('This supplier is linked to purchase orders and cannot be deleted.')
      return
    }
    if (!window.confirm(`Delete ${kind === 'suppliers' ? record.name : record.number || 'this record'}? This cannot be undone.`)) return
    try {
      await deleteRecord(kind, record.id)
      const next = { ...store, [kind]: store[kind].filter((item) => item.id !== record.id) }
      if (kind === 'orders') {
        next.deliveries = store.deliveries.filter((item) => item.orderId !== record.id)
        next.payments = store.payments.filter((item) => item.orderId !== record.id)
      }
      setStore(next)
      notify('Record deleted')
    } catch { notify('Unable to delete record') }
  }

  async function login(event) {
    event.preventDefault()
    setLoginError('')
    const form = new FormData(event.currentTarget)
    const { error } = await supabase.auth.signInWithPassword({ email: form.get('email'), password: form.get('password') })
    if (error) setLoginError(error.message)
  }

  function exportCsv() {
    const rows = page === 'suppliers' ? store.suppliers.map((s) => [s.code, s.name, s.contact, s.phone, s.email, s.address]) : store.orders.map((o) => [o.number, store.suppliers.find((s) => s.id === o.supplierId)?.name || '', o.status, o.orderDate, o.expectedDate, o.total, paymentStatus(o, store.payments)])
    const headers = page === 'suppliers' ? ['Supplier ID', 'Company', 'Contact', 'Phone', 'Email', 'Address'] : ['Order number', 'Supplier', 'Status', 'Order date', 'Expected delivery', 'Total', 'Payment status']
    const csv = [headers, ...rows].map((row) => row.map((field) => `"${String(field ?? '').replaceAll('"', '""')}"`).join(',')).join('\n')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    link.download = `${page}-report.csv`
    link.click()
    URL.revokeObjectURL(link.href)
  }

  if (hasSupabase && !session) return <main className="login-wrap"><form className="login-panel" onSubmit={login}><div className="brand-mark"><Boxes size={22} /></div><p className="eyebrow">SUPPLIER OPERATIONS</p><h1>Welcome back</h1><p className="muted">Sign in to your organization's workspace.</p><label>Email address<input name="email" type="email" required autoComplete="username" /></label><label>Password<input name="password" type="password" required autoComplete="current-password" /></label>{loginError && <p className="form-error">{loginError}</p>}<button className="button primary full" type="submit">Sign in</button><p className="login-note"><ShieldCheck size={14} /> Secured with Supabase Auth</p></form></main>

  return <div className={`app-shell ${collapsed ? 'is-collapsed' : ''} ${mobileMenu ? 'mobile-open' : ''}`}>
    <aside className="sidebar">
      <a className="brand" href="#dashboard" onClick={() => setPage('dashboard')}><span className="brand-mark"><Boxes size={21} /></span><span className="brand-copy"><strong>Northstar</strong><small>PROCUREMENT</small></span></a>
      <div className="workspace-switch"><span className="workspace-icon">N</span><span className="workspace-copy"><strong>Northstar Group</strong><small>Operations workspace</small></span><ChevronDown size={15} /></div>
      <div className="nav-caption">WORKSPACE</div>
      <nav className="main-nav">{pages.map(({ id, label, icon: Icon, badge }) => <button key={id} className={`nav-item ${page === id ? 'selected' : ''}`} onClick={() => { setPage(id); setMobileMenu(false) }}><Icon size={18} /><span>{label}</span>{badge && <span className="nav-count">{badge === 'orders' ? pending : overdue || ''}</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><Activity size={17} /></div><strong>Need a hand?</strong><p>Visit the operations help center.</p><button onClick={() => notify('Help center is not configured yet')}>Open help center <ArrowUpRight size={14} /></button></div><button className="nav-item settings-link" onClick={() => setModal({ type: 'profile' })}><Settings size={18} /><span>Settings</span></button><div className="user-card"><div className="avatar">{session?.user?.email?.[0]?.toUpperCase() || 'A'}</div><div className="user-details"><strong>{session?.user?.email?.split('@')[0] || 'Alex Morgan'}</strong><small>{hasSupabase ? store.role === 'admin' ? 'Administrator' : 'Staff member' : 'Admin · Demo workspace'}</small></div><button className="icon-button" title="Sign out" onClick={async () => { if (hasSupabase) await supabase.auth.signOut(); else setModal({ type: 'profile' }) }}><LogOut size={16} /></button></div></div>
    </aside>
    <div className="main-column">
      <header className="topbar"><button className="icon-button mobile-toggle" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Toggle navigation"><Menu size={19} /></button><div className="breadcrumb"><span>Workspace</span><ChevronRight size={14} /><strong>{pageTitle}</strong></div><div className="topbar-actions"><label className="global-search"><Search size={16} /><input placeholder="Search anything..." value={search} onChange={(event) => setSearch(event.target.value)} /><kbd>⌘ K</kbd></label><button className="icon-button notification-button" title="Notifications" onClick={() => setPage('deliveries')}><Bell size={18} />{overdue > 0 && <i />}</button><span className="topbar-divider" /><button className="top-profile" onClick={() => setModal({ type: 'profile' })}><span className="avatar">{session?.user?.email?.[0]?.toUpperCase() || 'A'}</span><ChevronDown size={14} /></button></div></header>
      <main className="page-content">
        {loading ? <div className="loading-state"><span className="spinner" /> Loading workspace</div> : page === 'dashboard' ? <Dashboard store={store} setPage={setPage} setModal={setModal} search={search} /> : page === 'suppliers' ? <SupplierPage suppliers={filteredSuppliers} setModal={setModal} remove={remove} exportCsv={exportCsv} isAdmin={isAdmin} /> : page === 'orders' ? <OrdersPage orders={filteredOrders} store={store} setModal={setModal} remove={remove} exportCsv={exportCsv} isAdmin={isAdmin} /> : page === 'deliveries' ? <DeliveriesPage store={store} setModal={setModal} search={search} /> : page === 'payments' ? <PaymentsPage store={store} setModal={setModal} search={search} /> : <ReportsPage store={store} search={search} />}
      </main>
    </div>
    {collapsed && <button className="expand-sidebar" title="Expand sidebar" onClick={() => setCollapsed(false)}><ChevronRight size={17} /></button>}
    <button className="collapse-toggle" title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed(!collapsed)}>{collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}</button>
    {mobileMenu && <button className="mobile-scrim" onClick={() => setMobileMenu(false)} aria-label="Close navigation" />}
    {modal && <Modal modal={modal} store={store} session={session} close={() => setModal(null)} commit={commit} notify={notify} />}
    {toast && <div className="toast"><span><Check size={15} /></span>{toast}</div>}
  </div>
}

function Dashboard({ store, setPage, setModal, search }) {
  const orders = store.orders
  const total = orders.filter((order) => order.status !== 'Cancelled').reduce((sum, order) => sum + Number(order.total || 0), 0)
  const chartData = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const date = new Date(); date.setMonth(date.getMonth() - 6 + index)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    return { month: date.toLocaleDateString('en-US', { month: 'short' }), amount: orders.filter((order) => order.status !== 'Cancelled' && order.orderDate?.startsWith(key)).reduce((sum, order) => sum + Number(order.total || 0), 0) }
  }), [orders])
  const recent = [...orders].filter((order) => `${order.number} ${store.suppliers.find((supplier) => supplier.id === order.supplierId)?.name || ''} ${order.status}`.toLowerCase().includes(search.toLowerCase())).sort((a, b) => b.orderDate.localeCompare(a.orderDate)).slice(0, 5)
  const metrics = [
    { title: 'Total suppliers', value: store.suppliers.length, detail: 'Registered partners', icon: UsersRound, tone: 'blue' },
    { title: 'Total orders', value: orders.length, detail: 'All purchase orders', icon: ClipboardList, tone: 'teal' },
    { title: 'Pending orders', value: orders.filter((o) => o.status === 'Pending').length, detail: 'Awaiting approval', icon: Clock3, tone: 'amber' },
    { title: 'Completed orders', value: orders.filter((o) => o.status === 'Delivered').length, detail: 'Successfully delivered', icon: PackageCheck, tone: 'teal' },
    { title: 'Cancelled orders', value: orders.filter((o) => o.status === 'Cancelled').length, detail: 'Cancelled purchase orders', icon: X, tone: 'rose' },
    { title: 'Purchase amount', value: money(total), detail: 'Total order value', icon: CircleDollarSign, tone: 'blue' },
  ]
  return <>
    <div className="page-heading"><div><p className="eyebrow">MONDAY, {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).toUpperCase()}</p><h1>Good morning, Alex <span>✦</span></h1><p className="muted">Here’s what’s happening across your procurement operations.</p></div><button className="button primary" onClick={() => setModal({ type: 'order' })}><Plus size={17} /> New purchase order</button></div>
    <section className="metric-grid">{metrics.map(({ title, value, detail, icon: Icon, tone }) => <div className="metric-card" key={title}><div className={`metric-icon ${tone}`}><Icon size={19} /></div><span className="metric-menu"><MoreHorizontal size={18} /></span><p>{title}</p><strong>{value}</strong><small>{detail}</small></div>)}</section>
    <section className="dashboard-grid"><article className="panel chart-panel"><div className="panel-heading"><div><h2>Purchase overview</h2><p className="muted">Order value over the last 7 months</p></div><button className="select-button">Last 7 months <ChevronDown size={14} /></button></div><div className="chart-summary"><strong>{money(total)}</strong><span><ArrowUpRight size={14} /> All-time purchase value</span></div><div className="chart-area"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}><defs><linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2f6fed" stopOpacity={0.2} /><stop offset="95%" stopColor="#2f6fed" stopOpacity={0} /></linearGradient></defs><CartesianGrid vertical={false} stroke="#eef1f5" /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#8b94a3', fontSize: 12 }} dy={10} /><YAxis axisLine={false} tickLine={false} tick={{ fill: '#8b94a3', fontSize: 11 }} tickFormatter={(value) => value ? `$${value / 1000}k` : '$0'} /><Tooltip formatter={(value) => money(value)} contentStyle={{ border: '1px solid #e8ebf0', borderRadius: 8, fontSize: 12 }} /><Area type="monotone" dataKey="amount" stroke="#2f6fed" strokeWidth={2.5} fill="url(#chartFill)" /></AreaChart></ResponsiveContainer></div></article>
      <article className="panel activity-panel"><div className="panel-heading"><div><h2>Activity</h2><p className="muted">Latest updates from your team</p></div><button className="icon-button" aria-label="Activity options"><MoreHorizontal size={18} /></button></div><ActivityList store={store} /></article></section>
    <section className="panel recent-panel"><div className="panel-heading"><div><h2>Recent purchase orders</h2><p className="muted">Keep track of your latest supplier orders.</p></div><button className="text-button" onClick={() => setPage('orders')}>View all orders <ArrowUpRight size={15} /></button></div><OrderTable orders={recent} store={store} compact /></section>
  </>
}

function SupplierPage({ suppliers, setModal, remove, exportCsv, isAdmin }) {
  return <><PageHeader eyebrow="PARTNERS" title="Suppliers" detail="Manage your suppliers and keep partner details up to date." action={<><button className="button secondary" onClick={exportCsv}><Download size={16} /> Export</button>{isAdmin && <button className="button primary" onClick={() => setModal({ type: 'supplier' })}><Plus size={17} /> Add supplier</button>}</>} /><div className="section-toolbar"><span>{suppliers.length} suppliers</span></div><div className="panel table-panel"><table><thead><tr><th>SUPPLIER</th><th>CONTACT</th><th>PRODUCTS</th><th>REGISTERED</th><th /></tr></thead><tbody>{suppliers.map((supplier) => <tr key={supplier.id}><td><div className="supplier-cell"><span className="company-avatar">{supplier.name.slice(0, 1)}</span><div><strong>{supplier.name}</strong><small>{supplier.code}</small></div></div></td><td><strong className="normal-weight">{supplier.contact}</strong><small className="table-subline">{supplier.email}</small></td><td><span className="product-label">{supplier.products || 'Not specified'}</span></td><td>{dateLabel(supplier.registeredAt)}</td><td><RowActions view={() => setModal({ type: 'supplierDetails', record: supplier })} edit={isAdmin ? () => setModal({ type: 'supplier', record: supplier }) : undefined} remove={isAdmin ? () => remove('suppliers', supplier) : undefined} canDelete={isAdmin} /></td></tr>)}</tbody></table>{suppliers.length === 0 && <Empty icon={BriefcaseBusiness} title="No suppliers found" detail="Add a supplier to start building your partner directory." action={isAdmin && <button className="button primary" onClick={() => setModal({ type: 'supplier' })}><Plus size={16} /> Add supplier</button>} />}</div></>
}

function OrdersPage({ orders, store, setModal, remove, exportCsv, isAdmin }) {
  const [status, setStatus] = useState('All statuses')
  const filtered = orders.filter((order) => status === 'All statuses' || order.status === status)
  return <><PageHeader eyebrow="PROCUREMENT" title="Purchase orders" detail="Create and track orders across your supplier network." action={<><button className="button secondary" onClick={exportCsv}><Download size={16} /> Export</button><button className="button primary" onClick={() => setModal({ type: 'order' })}><Plus size={17} /> New order</button></>} /><div className="section-toolbar"><span>{filtered.length} orders</span><select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter order status"><option>All statuses</option>{['Pending', 'Approved', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map((value) => <option key={value}>{value}</option>)}</select></div><div className="panel table-panel"><OrderTable orders={filtered} store={store} actions={{ edit: (order) => setModal({ type: 'order', record: order }), remove: (order) => remove('orders', order), canDelete: isAdmin }} /></div></>
}

function OrderTable({ orders, store, compact = false, actions }) {
  return <><div className="responsive-table"><table><thead><tr><th>ORDER</th><th>SUPPLIER</th><th>ORDER DATE</th><th>DELIVERY DATE</th><th>AMOUNT</th><th>STATUS</th>{!compact && <th />}</tr></thead><tbody>{orders.map((order) => <tr key={order.id}><td><strong className="order-number">{order.number}</strong></td><td>{store.suppliers.find((supplier) => supplier.id === order.supplierId)?.name || 'Unknown supplier'}</td><td>{dateLabel(order.orderDate)}</td><td>{dateLabel(order.expectedDate)}</td><td className="amount-cell">{money(order.total)}</td><td><Status status={order.status} /></td>{!compact && <td><RowActions edit={() => actions?.edit(order)} remove={() => actions?.remove(order)} canDelete={actions?.canDelete} /></td>}</tr>)}</tbody></table></div>{orders.length === 0 && <Empty icon={ClipboardList} title="No purchase orders yet" detail="Your orders will show here as soon as they are created." />}</>
}

function DeliveriesPage({ store, setModal, search }) {
  const orders = store.orders.filter((order) => {
    const supplier = store.suppliers.find((item) => item.id === order.supplierId)?.name || ''
    return !['Delivered', 'Cancelled'].includes(order.status) && `${order.number} ${supplier} ${order.status}`.toLowerCase().includes(search.toLowerCase())
  })
  return <><PageHeader eyebrow="LOGISTICS" title="Deliveries" detail="Monitor incoming shipments and keep expected dates on track." /><div className="delivery-summary"><div><span className="summary-dot blue-dot" /><strong>{orders.length}</strong><span>Open deliveries</span></div><div><span className="summary-dot amber-dot" /><strong>{orders.filter((o) => o.expectedDate && o.expectedDate < new Date().toISOString().slice(0, 10)).length}</strong><span>Potentially delayed</span></div><div><span className="summary-dot green-dot" /><strong>{store.orders.filter((o) => o.status === 'Delivered').length}</strong><span>Delivered orders</span></div></div><div className="delivery-list">{orders.map((order) => { const supplier = store.suppliers.find((s) => s.id === order.supplierId); const delayed = order.expectedDate && order.expectedDate < new Date().toISOString().slice(0, 10); const delivery = store.deliveries.find((d) => d.orderId === order.id); return <article className="delivery-row" key={order.id}><div className={`delivery-icon ${delayed ? 'delayed' : ''}`}><Truck size={19} /></div><div className="delivery-main"><div className="delivery-title"><strong>{order.number}</strong><Status status={delayed ? 'Delayed' : order.status} /></div><p>{supplier?.name || 'Unknown supplier'} <span>·</span> {order.items.length} product{order.items.length === 1 ? '' : 's'}</p><div className="delivery-progress"><span style={{ width: `${({ Pending: 18, Approved: 30, Processing: 50, Shipped: 78 }[order.status] || 18)}%` }} /></div><small>{delivery?.remarks || 'No delivery remarks added'}</small></div><div className="delivery-date"><small>EXPECTED DELIVERY</small><strong>{dateLabel(order.expectedDate)}</strong>{delayed && <span>Past due</span>}</div><button className="button secondary small-button" onClick={() => setModal({ type: 'delivery', record: { ...delivery, orderId: order.id } })}>Update delivery</button></article> })}{orders.length === 0 && <div className="panel"><Empty icon={PackageCheck} title="All caught up" detail="There are no pending deliveries right now." /></div>}</div></>
}

function PaymentsPage({ store, setModal, search }) {
  const total = store.orders.filter((order) => order.status !== 'Cancelled').reduce((sum, order) => sum + Number(order.total || 0), 0)
  const paid = store.payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0)
  const outstanding = store.orders.reduce((sum, order) => sum + balance(order, store.payments), 0)
  const openOrders = store.orders.filter((order) => {
    const supplier = store.suppliers.find((item) => item.id === order.supplierId)?.name || ''
    return balance(order, store.payments) > 0 && `${order.number} ${supplier} ${paymentStatus(order, store.payments)}`.toLowerCase().includes(search.toLowerCase())
  })
  const recentPayments = [...store.payments].filter((payment) => {
    const order = store.orders.find((item) => item.id === payment.orderId)
    const supplier = store.suppliers.find((item) => item.id === order?.supplierId)?.name || ''
    return `${order?.number || ''} ${supplier} ${payment.method}`.toLowerCase().includes(search.toLowerCase())
  }).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8)
  return <><PageHeader eyebrow="ACCOUNTS PAYABLE" title="Payments" detail="Record supplier payments and monitor outstanding balances." action={<button className="button primary" onClick={() => setModal({ type: 'payment' })}><Plus size={17} /> Record payment</button>} /><div className="payment-metrics"><MiniMetric title="Total purchases" amount={money(total)} icon={Boxes} /><MiniMetric title="Paid to date" amount={money(paid)} icon={Check} /><MiniMetric title="Outstanding" amount={money(outstanding)} icon={CircleDollarSign} /></div><div className="section-toolbar"><span>Orders with balances</span><span>{openOrders.length} outstanding</span></div><div className="panel table-panel"><div className="responsive-table"><table><thead><tr><th>ORDER</th><th>SUPPLIER</th><th>ORDER TOTAL</th><th>PAID</th><th>BALANCE</th><th>PAYMENT STATUS</th><th /></tr></thead><tbody>{openOrders.map((order) => { const paidForOrder = store.payments.filter((p) => p.orderId === order.id).reduce((sum, payment) => sum + Number(payment.amount || 0), 0); return <tr key={order.id}><td><strong className="order-number">{order.number}</strong></td><td>{store.suppliers.find((s) => s.id === order.supplierId)?.name || 'Unknown supplier'}</td><td>{money(order.total)}</td><td>{money(paidForOrder)}</td><td className="amount-cell">{money(balance(order, store.payments))}</td><td><Status status={paymentStatus(order, store.payments)} /></td><td><button className="button secondary small-button" onClick={() => setModal({ type: 'payment', record: order })}>Add payment</button></td></tr> })}</tbody></table></div>{openOrders.length === 0 && <Empty icon={Wallet} title="No outstanding balances" detail="Orders with a balance due will appear here." />}</div><h2 className="subheading">Recent payments</h2><div className="panel table-panel"><div className="responsive-table"><table><thead><tr><th>DATE</th><th>ORDER</th><th>METHOD</th><th>AMOUNT</th></tr></thead><tbody>{recentPayments.map((payment) => <tr key={payment.id}><td>{dateLabel(payment.date)}</td><td>{store.orders.find((o) => o.id === payment.orderId)?.number || 'Order removed'}</td><td>{payment.method}</td><td className="amount-cell">{money(payment.amount)}</td></tr>)}</tbody></table></div>{recentPayments.length === 0 && <Empty icon={Wallet} title="No payments found" detail="Recorded supplier payments will appear here." />}</div></>
}

function ReportsPage({ store, search }) {
  const [report, setReport] = useState('Purchase orders')
  const [supplier, setSupplier] = useState('All suppliers')
  const [status, setStatus] = useState('All statuses')
  const [paymentFilter, setPaymentFilter] = useState('All payment statuses')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const includesDate = (date) => (!fromDate || date >= fromDate) && (!toDate || date <= toDate)
  const matchesSupplier = (order) => supplier === 'All suppliers' || order.supplierId === supplier
  const matchesStatus = (order) => status === 'All statuses' || order.status === status
  const matchesPayment = (order) => paymentFilter === 'All payment statuses' || paymentStatus(order, store.payments) === paymentFilter
  const filteredOrders = store.orders.filter((order) => {
    const supplierName = store.suppliers.find((item) => item.id === order.supplierId)?.name || ''
    const date = report === 'Deliveries' ? order.expectedDate : order.orderDate
    return matchesSupplier(order) && matchesStatus(order) && matchesPayment(order) && includesDate(date || '') && `${order.number} ${supplierName} ${order.status}`.toLowerCase().includes(search.toLowerCase())
  })
  const filteredSuppliers = store.suppliers.filter((item) => (supplier === 'All suppliers' || item.id === supplier) && includesDate(item.registeredAt || '') && `${item.name} ${item.contact} ${item.email} ${item.code}`.toLowerCase().includes(search.toLowerCase()))
  const filteredPayments = store.payments.filter((payment) => {
    const order = store.orders.find((item) => item.id === payment.orderId)
    const supplierName = store.suppliers.find((item) => item.id === order?.supplierId)?.name || ''
    return includesDate(payment.date) && (!order || matchesSupplier(order) && matchesPayment(order)) && (!order || matchesStatus(order)) && `${order?.number || ''} ${supplierName} ${payment.method}`.toLowerCase().includes(search.toLowerCase())
  })
  const dataset = report === 'Suppliers' ? filteredSuppliers : report === 'Payments' ? filteredPayments : filteredOrders
  const reportOrders = report === 'Payments' ? filteredPayments.map((payment) => store.orders.find((order) => order.id === payment.orderId)).filter(Boolean) : filteredOrders
  const purchaseTotal = report === 'Payments' ? filteredPayments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0) : reportOrders.reduce((sum, order) => sum + Number(order.total || 0), 0)
  const outstandingTotal = filteredOrders.reduce((sum, order) => sum + balance(order, store.payments), 0)
  function exportReport() {
    let headers
    let rows
    if (report === 'Suppliers') {
      headers = ['Supplier ID', 'Company', 'Contact', 'Phone', 'Email', 'Address']
      rows = filteredSuppliers.map((item) => [item.code, item.name, item.contact, item.phone, item.email, item.address])
    } else if (report === 'Payments') {
      headers = ['Payment date', 'Order number', 'Supplier', 'Method', 'Amount']
      rows = filteredPayments.map((payment) => { const order = store.orders.find((item) => item.id === payment.orderId); return [payment.date, order?.number, store.suppliers.find((item) => item.id === order?.supplierId)?.name, payment.method, payment.amount] })
    } else {
      headers = ['Order number', 'Supplier', 'Status', 'Order date', 'Expected delivery', 'Total', 'Payment status']
      rows = filteredOrders.map((order) => [order.number, store.suppliers.find((item) => item.id === order.supplierId)?.name, order.status, order.orderDate, order.expectedDate, order.total, paymentStatus(order, store.payments)])
    }
    const csv = [headers, ...rows].map((row) => row.map((field) => `"${String(field ?? '').replaceAll('"', '""')}"`).join(',')).join('\n')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    link.download = `${report.toLowerCase().replaceAll(' ', '-')}-report.csv`
    link.click()
    URL.revokeObjectURL(link.href)
  }
  return <><PageHeader eyebrow="INSIGHTS" title="Reports" detail="Explore procurement activity and export filtered records." action={<><button className="button secondary" onClick={() => window.print()}><ArrowDownToLine size={16} /> Print</button><button className="button primary" onClick={exportReport}><Download size={16} /> Export CSV</button></>} /><div className="report-tabs">{['Purchase orders', 'Suppliers', 'Deliveries', 'Payments'].map((item) => <button key={item} className={report === item ? 'active' : ''} onClick={() => setReport(item)}>{item}</button>)}</div><div className="report-filters"><label>Supplier<select value={supplier} onChange={(event) => setSupplier(event.target.value)}><option>All suppliers</option>{store.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label><label>Status<select value={status} onChange={(event) => setStatus(event.target.value)}><option>All statuses</option>{['Pending', 'Approved', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map((s) => <option key={s}>{s}</option>)}</select></label><label>Payment status<select value={paymentFilter} onChange={(event) => setPaymentFilter(event.target.value)}><option>All payment statuses</option>{['Paid', 'Partially paid', 'Unpaid'].map((s) => <option key={s}>{s}</option>)}</select></label><label>From<input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} /></label><label>To<input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} /></label></div><div className="report-summary"><div><small>{report} in view</small><strong>{dataset.length}</strong></div><div><small>{report === 'Payments' ? 'Payment total' : 'Total order value'}</small><strong>{money(purchaseTotal)}</strong></div><div><small>Outstanding balance</small><strong>{money(outstandingTotal)}</strong></div></div><div className="panel table-panel">{report === 'Suppliers' ? <div className="responsive-table"><table><thead><tr><th>SUPPLIER</th><th>CONTACT</th><th>PHONE</th><th>EMAIL</th><th>REGISTERED</th></tr></thead><tbody>{filteredSuppliers.map((item) => <tr key={item.id}><td>{item.name}</td><td>{item.contact}</td><td>{item.phone}</td><td>{item.email}</td><td>{dateLabel(item.registeredAt)}</td></tr>)}</tbody></table>{!filteredSuppliers.length && <Empty icon={BriefcaseBusiness} title="No suppliers in this report" detail="Adjust the filters to see matching supplier records." />}</div> : report === 'Payments' ? <div className="responsive-table"><table><thead><tr><th>DATE</th><th>ORDER</th><th>SUPPLIER</th><th>METHOD</th><th>AMOUNT</th></tr></thead><tbody>{filteredPayments.map((payment) => { const order = store.orders.find((item) => item.id === payment.orderId); return <tr key={payment.id}><td>{dateLabel(payment.date)}</td><td>{order?.number || 'Order removed'}</td><td>{store.suppliers.find((item) => item.id === order?.supplierId)?.name || 'Unknown supplier'}</td><td>{payment.method}</td><td className="amount-cell">{money(payment.amount)}</td></tr> })}</tbody></table>{!filteredPayments.length && <Empty icon={Wallet} title="No payments in this report" detail="Adjust the filters or record a payment." />}</div> : <OrderTable orders={filteredOrders} store={store} compact />}</div></>
}

function Modal({ modal, store, session, close, commit, notify }) {
  const record = modal.record
  const isEdit = Boolean(record?.id)
  const [items, setItems] = useState(record?.items || initialForm.items)
  const [busy, setBusy] = useState(false)
  const total = items.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.price || 0), 0)
  const title = { supplier: isEdit ? 'Edit supplier' : 'Add supplier', supplierDetails: 'Supplier details', order: isEdit ? 'Edit purchase order' : 'Create purchase order', delivery: 'Update delivery', payment: 'Record payment', profile: 'Your profile' }[modal.type]

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    const form = new FormData(event.currentTarget)
    const value = (key) => String(form.get(key) || '').trim()
    try {
      if (modal.type === 'supplier') {
        const supplier = { id: record?.id || crypto.randomUUID(), code: record?.code || `SUP-${String(Date.now()).slice(-5)}`, name: value('name'), contact: value('contact'), phone: value('phone'), email: value('email'), address: value('address'), products: value('products'), registeredAt: record?.registeredAt || new Date().toISOString().slice(0, 10) }
        await commit({ ...store, suppliers: isEdit ? store.suppliers.map((s) => s.id === supplier.id ? supplier : s) : [supplier, ...store.suppliers] }, isEdit ? 'Supplier updated' : 'Supplier added')
      } else if (modal.type === 'order') {
        const orderItems = items.filter((item) => item.product.trim())
        if (!orderItems.length || orderItems.some((item) => Number(item.quantity) <= 0 || item.price === '' || !Number.isFinite(Number(item.price)) || Number(item.price) < 0)) { notify('Add products with a quantity and valid unit price'); setBusy(false); return }
        const order = { id: record?.id || crypto.randomUUID(), number: record?.number || `PO-${new Date().getFullYear()}-${crypto.randomUUID().slice(-6).toUpperCase()}`, supplierId: value('supplierId'), orderDate: value('orderDate'), expectedDate: value('expectedDate'), status: value('status'), notes: value('notes'), assignedTo: record?.assignedTo, items: orderItems.map((item) => ({ ...item, quantity: Number(item.quantity), price: Number(item.price), id: item.id || crypto.randomUUID() })), total }
        await commit({ ...store, orders: isEdit ? store.orders.map((o) => o.id === order.id ? order : o) : [order, ...store.orders] }, isEdit ? 'Purchase order updated' : 'Purchase order created')
      } else if (modal.type === 'delivery') {
        const delivery = { id: record?.id || crypto.randomUUID(), orderId: record.orderId, status: value('status'), actualDate: value('actualDate'), remarks: value('remarks') }
        await commit({ ...store, deliveries: [...store.deliveries.filter((d) => d.orderId !== delivery.orderId), delivery], orders: store.orders.map((o) => o.id === delivery.orderId ? { ...o, status: delivery.status } : o) }, 'Delivery details updated')
      } else if (modal.type === 'payment') {
        const payment = { id: crypto.randomUUID(), orderId: value('orderId'), date: value('date'), method: value('method'), amount: Number(value('amount')) }
        if (payment.amount <= 0) { notify('Enter a payment amount greater than zero'); setBusy(false); return }
        if (payment.amount > balance(store.orders.find((order) => order.id === payment.orderId), store.payments)) { notify('Payment cannot exceed the outstanding balance'); setBusy(false); return }
        await commit({ ...store, payments: [payment, ...store.payments] }, 'Payment recorded')
      } else { close() }
    } catch (error) { notify(error.message || 'Unable to save record') }
    setBusy(false)
  }

  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && close()}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-header"><div><p className="eyebrow">{modal.type === 'order' ? 'PROCUREMENT' : 'WORKSPACE'}</p><h2 id="modal-title">{title}</h2></div><button className="icon-button" onClick={close} aria-label="Close dialog"><X size={19} /></button></div>
    {modal.type === 'profile' ? <div className="profile-content"><div className="avatar large-avatar">{session?.user?.email?.[0]?.toUpperCase() || 'A'}</div><div><strong>{session?.user?.email || 'Alex Morgan'}</strong><p className="muted">{hasSupabase ? store.role === 'admin' ? 'Administrator' : 'Staff member' : 'Admin · Demo workspace'}</p></div><button className="button secondary full" onClick={async () => { if (hasSupabase) await supabase.auth.signOut(); close() }}><LogOut size={16} /> Sign out</button><p className="login-note"><ShieldCheck size={15} /> Profile and access are managed by your workspace.</p></div> : modal.type === 'supplierDetails' ? <div className="supplier-detail-list">{[['Supplier ID', record.code], ['Company', record.name], ['Contact person', record.contact], ['Phone', record.phone], ['Email', record.email], ['Business address', record.address], ['Products supplied', record.products], ['Date registered', dateLabel(record.registeredAt)]].map(([label, value]) => <div key={label}><small>{label}</small><strong>{value || 'Not provided'}</strong></div>)}<div className="modal-footer"><button type="button" className="button secondary" onClick={close}>Close</button></div></div> : <form onSubmit={submit}>
      {modal.type === 'supplier' && <div className="form-grid"><Field name="name" label="Company name" required defaultValue={record?.name} /><Field name="contact" label="Contact person" required defaultValue={record?.contact} /><Field name="phone" label="Phone number" defaultValue={record?.phone} /><Field name="email" label="Email address" type="email" defaultValue={record?.email} /><Field name="address" label="Business address" wide defaultValue={record?.address} /><Field name="products" label="Products supplied" wide defaultValue={record?.products} placeholder="e.g. Office supplies, packaging" /></div>}
      {modal.type === 'order' && <><div className="form-grid"><label className="field wide">Supplier<select name="supplierId" required defaultValue={record?.supplierId || ''}><option value="" disabled>Select a supplier</option>{store.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label><Field name="orderDate" label="Order date" type="date" required defaultValue={record?.orderDate || initialForm.orderDate} /><Field name="expectedDate" label="Expected delivery" type="date" defaultValue={record?.expectedDate} /><label className="field wide">Order status<select name="status" defaultValue={record?.status || 'Pending'}>{['Pending', 'Approved', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map((s) => <option key={s}>{s}</option>)}</select></label></div><div className="items-editor"><div className="items-heading"><strong>Order items</strong><button type="button" className="text-button" onClick={() => setItems([...items, { product: '', description: '', quantity: 1, price: '' }])}><Plus size={14} /> Add item</button></div>{items.map((item, index) => <div className="item-edit-row" key={index}><input aria-label="Product name" placeholder="Product name" value={item.product} onChange={(e) => setItems(items.map((v, i) => i === index ? { ...v, product: e.target.value } : v))} /><input aria-label="Description" placeholder="Description" value={item.description} onChange={(e) => setItems(items.map((v, i) => i === index ? { ...v, description: e.target.value } : v))} /><input aria-label="Quantity" type="number" min="1" placeholder="Qty" value={item.quantity} onChange={(e) => setItems(items.map((v, i) => i === index ? { ...v, quantity: e.target.value } : v))} /><input aria-label="Unit price" type="number" min="0" step="0.01" placeholder="Unit price" value={item.price} onChange={(e) => setItems(items.map((v, i) => i === index ? { ...v, price: e.target.value } : v))} />{items.length > 1 && <button type="button" className="icon-button remove-item" onClick={() => setItems(items.filter((_, i) => i !== index))} aria-label="Remove item"><X size={15} /></button>}</div>)}<div className="order-total"><span>Order total</span><strong>{money(total)}</strong></div></div><label className="field notes-field">Order notes<textarea name="notes" rows="2" defaultValue={record?.notes} placeholder="Add details for this order..." /></label></>}
      {modal.type === 'delivery' && <div className="form-grid"><label className="field wide">Delivery status<select name="status" defaultValue={record?.status || 'Shipped'}>{['Pending', 'Approved', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map((s) => <option key={s}>{s}</option>)}</select></label><Field name="actualDate" label="Actual delivery date" type="date" defaultValue={record?.actualDate} /><label className="field wide">Delivery remarks<textarea name="remarks" rows="3" defaultValue={record?.remarks} placeholder="Add tracking information or delivery notes" /></label></div>}
      {modal.type === 'payment' && <div className="form-grid"><label className="field wide">Purchase order<select name="orderId" required defaultValue={record?.id || ''}><option value="" disabled>Select an order</option>{store.orders.filter((order) => balance(order, store.payments) > 0).map((order) => <option key={order.id} value={order.id}>{order.number} · {money(balance(order, store.payments))} due</option>)}</select></label><Field name="amount" label="Amount paid" type="number" min="0.01" step="0.01" required /><Field name="date" label="Payment date" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} /><label className="field wide">Payment method<select name="method"><option>Bank Transfer</option><option>Cash</option><option>Cheque</option><option>Other</option></select></label></div>}
      <div className="modal-footer"><button type="button" className="button secondary" onClick={close}>Cancel</button><button className="button primary" disabled={busy}>{busy && <span className="button-spinner" />}{modal.type === 'supplier' ? isEdit ? 'Save changes' : 'Add supplier' : modal.type === 'order' ? isEdit ? 'Save order' : 'Create order' : modal.type === 'payment' ? 'Record payment' : 'Save updates'}</button></div>
    </form>}</section></div>
}

function Field({ name, label, type = 'text', required, defaultValue, wide, placeholder }) { return <label className={`field ${wide ? 'wide' : ''}`}>{label}<input name={name} type={type} required={required} defaultValue={defaultValue} placeholder={placeholder} /></label> }
function PageHeader({ eyebrow, title, detail, action }) { return <div className="page-heading module-heading"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="muted">{detail}</p></div><div className="heading-actions">{action}</div></div> }
function MiniMetric({ title, amount, icon: Icon }) { return <div className="mini-metric"><span className="mini-icon"><Icon size={18} /></span><div><small>{title}</small><strong>{amount}</strong></div></div> }
function RowActions({ view, edit, remove, canDelete = true }) { return <div className="row-actions">{view && <button className="icon-button" title="View details" onClick={view}><Eye size={16} /></button>}{edit && <button className="icon-button" title="Edit record" onClick={edit}><MoreHorizontal size={17} /></button>}{canDelete && remove && <button className="icon-button delete-action" title="Delete record" onClick={remove}><X size={16} /></button>}</div> }
function Status({ status }) { return <span className={`status status-${String(status).toLowerCase().replaceAll(' ', '-')}`}><i />{status}</span> }
function Empty({ icon: Icon, title, detail, action }) { return <div className="empty-state"><span><Icon size={23} /></span><strong>{title}</strong><p>{detail}</p>{action}</div> }
function ActivityList({ store }) { const events = [...store.orders.slice(0, 3).map((order) => ({ icon: ClipboardList, title: `Purchase order ${order.number} created`, detail: `${store.suppliers.find((s) => s.id === order.supplierId)?.name || 'Supplier'} · ${dateLabel(order.orderDate)}`, tone: 'blue' })), ...store.payments.slice(0, 2).map((payment) => ({ icon: CircleDollarSign, title: `Payment of ${money(payment.amount)} recorded`, detail: `${payment.method} · ${dateLabel(payment.date)}`, tone: 'green' }))].slice(0, 5); return events.length ? <div className="activity-list">{events.map((event, index) => <div className="activity-item" key={`${event.title}-${index}`}><span className={`activity-icon ${event.tone}`}><event.icon size={15} /></span><div><strong>{event.title}</strong><small>{event.detail}</small></div></div>)}</div> : <Empty icon={Activity} title="No activity yet" detail="Recent changes will show here." /> }
function balance(order, payments) { if (!order || order.status === 'Cancelled') return 0; return Math.max(0, Number(order.total || 0) - payments.filter((payment) => payment.orderId === order.id).reduce((sum, payment) => sum + Number(payment.amount || 0), 0)) }
function paymentStatus(order, payments) { if (order.status === 'Cancelled') return 'Cancelled'; const paid = payments.filter((payment) => payment.orderId === order.id).reduce((sum, payment) => sum + Number(payment.amount || 0), 0); return paid <= 0 ? 'Unpaid' : paid >= Number(order.total) ? 'Paid' : 'Partially paid' }

export default App