// lib/dummyData.ts

export const generateDummyData = () => {
  const today = new Date()
  const currentMonthStr = today.toISOString().slice(0, 7) // YYYY-MM
  
  const prevDate = new Date(today.getFullYear(), today.getMonth() - 1, 15)
  const prevMonthStr = prevDate.toISOString().slice(0, 7) // YYYY-MM
  
  const twoMonthsAgoDate = new Date(today.getFullYear(), today.getMonth() - 2, 15)
  const twoMonthsAgoStr = twoMonthsAgoDate.toISOString().slice(0, 7)

  return {
    settings: { key: 'monthly_sales_target', value: '150000' },
    invoices: [
      { id: 1, date: `${currentMonthStr}-10`, amount: 45000, status: 'paid', client_id: 'c1' },
      { id: 2, date: `${currentMonthStr}-15`, amount: 35000, status: 'paid', client_id: 'c2' },
      { id: 3, date: `${currentMonthStr}-18`, amount: 15000, status: 'pending', client_id: 'c3' },
      { id: 4, date: `${currentMonthStr}-20`, amount: 25000, status: 'paid', client_id: 'c1' }, 
      { id: 5, date: `${prevMonthStr}-05`, amount: 50000, status: 'paid', client_id: 'c1' },
      { id: 6, date: `${prevMonthStr}-12`, amount: 40000, status: 'paid', client_id: 'c4' }, 
      { id: 7, date: `${twoMonthsAgoStr}-20`, amount: 30000, status: 'paid', client_id: 'c1' },
    ],
    expenses: [
      { id: 1, date: `${currentMonthStr}-05`, amount: 12000, status: 'approved' },
      { id: 2, date: `${currentMonthStr}-12`, amount: 5000, status: 'pending' },
      { id: 3, date: `${prevMonthStr}-10`, amount: 15000, status: 'approved' },
    ],
    payroll: [
      { id: 1, payment_date: `${currentMonthStr}-01`, net_pay: 40000, status: 'paid' },
      { id: 2, payment_date: `${prevMonthStr}-01`, net_pay: 38000, status: 'paid' },
    ],
    inventory: [
      { id: 1, name: 'Premium Beans', price: 500, quantity: 120, min_stock: 20, archived: false },
      { id: 2, name: 'Paper Cups', price: 5, quantity: 15, min_stock: 50, archived: false }, 
      { id: 3, name: 'Syrup Bottles', price: 350, quantity: 8, min_stock: 10, archived: false }, 
    ],
    employees: [
      { id: 1, name: 'Alice', status: 'active', start_date: `${twoMonthsAgoStr}-01`, shift: 'morning', archived: false },
      { id: 2, name: 'Bob', status: 'active', start_date: `${prevMonthStr}-01`, shift: 'afternoon', archived: false },
      { id: 3, name: 'Charlie', status: 'active', start_date: `${currentMonthStr}-05`, shift: 'night', archived: false },
      { id: 4, name: 'Dave', status: 'inactive', start_date: `${twoMonthsAgoStr}-01`, end_date: `${prevMonthStr}-28`, shift: 'morning', archived: false },
    ],
    notes: [
      { id: 1, content: 'Restock paper cups by Friday', created_at: today.toISOString() },
      { id: 2, content: 'Review new vendor contracts', created_at: prevDate.toISOString() },
    ]
  }
}