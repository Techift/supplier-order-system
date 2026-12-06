import { hasSupabase, supabase } from './services/supabase.js'
export { hasSupabase, supabase }
const storageKey = 'northstar-supplier-records-v1'

const demoData = {
  suppliers: [
    { id: 'supplier-1', code: 'SUP-10428', name: 'Meridian Office Co.', contact: 'Priya Shah', phone: '+1 (415) 555-0182', email: 'priya@meridianoffice.co', address: '18 Market Street, San Francisco, CA', products: 'Office supplies, paper goods', registeredAt: '2025-11-18' },
    { id: 'supplier-2', code: 'SUP-10391', name: 'Atlas Packaging', contact: 'Daniel Kim', phone: '+1 (212) 555-0144', email: 'daniel@atlaspackaging.com', address: '220 West 35th St, New York, NY', products: 'Packaging, shipping materials', registeredAt: '2025-10-06' },
    { id: 'supplier-3', code: 'SUP-10277', name: 'Greenline Technologies', contact: 'Maya Patel', phone: '+1 (312) 555-0127', email: 'maya@greenlinetech.io', address: '401 North Morgan, Chicago, IL', products: 'IT hardware, accessories', registeredAt: '2025-08-22' },
    { id: 'supplier-4', code: 'SUP-10156', name: 'Pacific Industrial Supply', contact: 'Owen Brooks', phone: '+1 (206) 555-0168', email: 'owen@pacificindustrial.com', address: '80 Pine Street, Seattle, WA', products: 'Tools, industrial supplies', registeredAt: '2025-06-14' },
  ],
  orders: [
    { id: 'order-1', number: 'PO-2026-0048', supplierId: 'supplier-1', orderDate: '2026-12-03', expectedDate: '2026-12-14', status: 'Processing', notes: '', total: 4850, items: [{ product: 'Printer paper', description: 'A4 recycled paper', quantity: 50, price: 42 }, { product: 'Desk organizers', description: 'Bamboo organizer', quantity: 20, price: 137 }] },
    { id: 'order-2', number: 'PO-2026-0047', supplierId: 'supplier-3', orderDate: '2026-12-01', expectedDate: '2026-12-10', status: 'Shipped', notes: '', total: 12360, items: [{ product: 'Monitor stands', description: 'Adjustable dual stand', quantity: 24, price: 515 }] },
    { id: 'order-3', number: 'PO-2026-0046', supplierId: 'supplier-2', orderDate: '2026-11-27', expectedDate: '2026-12-05', status: 'Pending', notes: '', total: 2875, items: [{ product: 'Shipping cartons', description: 'Double wall, assorted', quantity: 250, price: 11.5 }] },
    { id: 'order-4', number: 'PO-2026-0045', supplierId: 'supplier-4', orderDate: '2026-11-24', expectedDate: '2026-12-02', status: 'Delivered', notes: '', total: 6380, items: [{ product: 'Safety equipment', description: 'Protective equipment kit', quantity: 20, price: 319 }] },
    { id: 'order-5', number: 'PO-2026-0044', supplierId: 'supplier-1', orderDate: '2026-11-18', expectedDate: '2026-11-29', status: 'Delivered', notes: '', total: 1680, items: [{ product: 'Notebooks', description: 'Hardcover ruled notebooks', quantity: 120, price: 14 }] },
    { id: 'order-6', number: 'PO-2026-0043', supplierId: 'supplier-2', orderDate: '2026-11-12', expectedDate: '2026-11-20', status: 'Cancelled', notes: '', total: 930, items: [{ product: 'Mailers', description: 'Recyclable mailers', quantity: 300, price: 3.1 }] },
  ],
  deliveries: [{ id: 'delivery-1', orderId: 'order-4', status: 'Delivered', actualDate: '2026-12-01', remarks: 'Received in full' }],
  payments: [
    { id: 'payment-1', orderId: 'order-4', date: '2026-12-02', method: 'Bank Transfer', amount: 6380 },
    { id: 'payment-2', orderId: 'order-1', date: '2026-12-04', method: 'Bank Transfer', amount: 1500 },
    { id: 'payment-3', orderId: 'order-2', date: '2026-12-03', method: 'Cheque', amount: 3000 },
  ],
  activities: [],
}

function localLoad() {
  try { return JSON.parse(localStorage.getItem(storageKey)) || demoData } catch { return demoData }
}

function localSave(store) { localStorage.setItem(storageKey, JSON.stringify(store)) }

function supplierFromRow(row) { return { id: row.id, code: row.supplier_code, name: row.name, contact: row.contact_person || '', phone: row.phone || '', email: row.email || '', address: row.address || '', products: row.products_supplied || '', registeredAt: row.registered_at } }
function orderFromRow(row, items) { return { id: row.id, number: row.order_number, supplierId: row.supplier_id, assignedTo: row.assigned_to, orderDate: row.order_date, expectedDate: row.expected_delivery_date, status: row.status, notes: row.notes || '', total: Number(row.total_amount || 0), items: items.filter((item) => item.order_id === row.id).map((item) => ({ id: item.id, product: item.product_name, description: item.description || '', quantity: Number(item.quantity), price: Number(item.unit_price) })) } }

export async function loadStore() {
  if (!hasSupabase) return localLoad()
  const { data: sessionData } = await supabase.auth.getSession()
  if (!sessionData.session) return { suppliers: [], orders: [], deliveries: [], payments: [], activities: [] }
  const [profile, suppliers, orders, items, deliveries, payments] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', sessionData.session.user.id).maybeSingle(),
    supabase.from('suppliers').select('*').order('created_at', { ascending: false }),
    supabase.from('purchase_orders').select('*').order('created_at', { ascending: false }),
    supabase.from('order_items').select('*'),
    supabase.from('deliveries').select('*'),
    supabase.from('payments').select('*').order('payment_date', { ascending: false }),
  ])
  for (const result of [profile, suppliers, orders, items, deliveries, payments]) if (result.error) throw result.error
  return {
    role: profile.data?.role || 'staff',
    suppliers: suppliers.data.map(supplierFromRow),
    orders: orders.data.map((row) => orderFromRow(row, items.data)),
    deliveries: deliveries.data.map((row) => ({ id: row.id, orderId: row.order_id, status: row.status, actualDate: row.actual_delivery_date, remarks: row.remarks || '' })),
    payments: payments.data.map((row) => ({ id: row.id, orderId: row.order_id, date: row.payment_date, method: row.method, amount: Number(row.amount) })),
    activities: [],
  }
}

export async function saveStore(store, previous = { suppliers: [], orders: [], deliveries: [], payments: [] }) {
  if (!hasSupabase) { localSave(store); return }
  const changed = (items, oldItems) => items.filter((item) => JSON.stringify(item) !== JSON.stringify(oldItems.find((oldItem) => oldItem.id === item.id)))
  if (store.role === 'admin') {
    const supplierRows = changed(store.suppliers, previous.suppliers).map((s) => ({ id: s.id, supplier_code: s.code, name: s.name, contact_person: s.contact, phone: s.phone, email: s.email, address: s.address, products_supplied: s.products, registered_at: s.registeredAt }))
    if (supplierRows.length) { const result = await supabase.from('suppliers').upsert(supplierRows); if (result.error) throw result.error }
  }
  const { data: userData, error: userError } = await supabase.auth.getUser()
  if (userError) throw userError
  const changedOrders = changed(store.orders, previous.orders)
  const orderRows = changedOrders.map((o) => ({ id: o.id, order_number: o.number, supplier_id: o.supplierId, assigned_to: o.assignedTo || userData.user?.id, order_date: o.orderDate, expected_delivery_date: o.expectedDate || null, status: o.status, notes: o.notes, total_amount: o.total }))
  if (orderRows.length) { const result = await supabase.from('purchase_orders').upsert(orderRows); if (result.error) throw result.error }
  for (const order of changedOrders) {
    const removed = await supabase.from('order_items').delete().eq('order_id', order.id)
    if (removed.error) throw removed.error
    if (order.items.length) {
      const itemRows = order.items.map((item) => ({ id: item.id || crypto.randomUUID(), order_id: order.id, product_name: item.product, description: item.description || '', quantity: Number(item.quantity), unit_price: Number(item.price) }))
      const inserted = await supabase.from('order_items').insert(itemRows)
      if (inserted.error) throw inserted.error
    }
  }
  const deliveryRows = changed(store.deliveries, previous.deliveries).map((d) => ({ id: d.id, order_id: d.orderId, status: d.status, actual_delivery_date: d.actualDate || null, remarks: d.remarks }))
  if (deliveryRows.length) { const result = await supabase.from('deliveries').upsert(deliveryRows); if (result.error) throw result.error }
  const paymentRows = changed(store.payments, previous.payments).map((p) => ({ id: p.id, order_id: p.orderId, payment_date: p.date, method: p.method, amount: p.amount }))
  if (paymentRows.length) { const result = await supabase.from('payments').upsert(paymentRows); if (result.error) throw result.error }
}

export async function deleteRecord(kind, id) {
  if (!hasSupabase) {
    const store = localLoad()
    store[kind] = store[kind].filter((record) => record.id !== id)
    if (kind === 'orders') {
      store.deliveries = store.deliveries.filter((record) => record.orderId !== id)
      store.payments = store.payments.filter((record) => record.orderId !== id)
    }
    localSave(store)
    return
  }
  const table = { suppliers: 'suppliers', orders: 'purchase_orders', deliveries: 'deliveries', payments: 'payments' }[kind]
  const result = await supabase.from(table).delete().eq('id', id)
  if (result.error) throw result.error
}