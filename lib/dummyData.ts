export const generateDummyData = () => {
  const today = new Date();
  
  // --- Date Helper Functions ---
  const formatDate = (date: Date) => date.toISOString().slice(0, 10);
  const formatMonth = (date: Date) => date.toISOString().slice(0, 7);

  // --- Date References ---
  const currentMonthStr = formatMonth(today);
  
  const prevDate = new Date(today.getFullYear(), today.getMonth() - 1, 15);
  const prevMonthStr = formatMonth(prevDate);
  
  const twoMonthsAgoDate = new Date(today.getFullYear(), today.getMonth() - 2, 15);
  const twoMonthsAgoStr = formatMonth(twoMonthsAgoDate);

  const threeMonthsAgoDate = new Date(today.getFullYear(), today.getMonth() - 3, 15);
  const threeMonthsAgoStr = formatMonth(threeMonthsAgoDate);

  // Future dates
  const nextMonthDate = new Date(today.getFullYear(), today.getMonth() + 1, 15);
  const nextMonthStr = formatDate(nextMonthDate);
  const nextWeekDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7);
  const nextWeekStr = formatDate(nextWeekDate);

  // --- Generate Procedural Attendance Data (Last 90 Days) ---
  const generateAttendance = () => {
    const attendanceRecords: { id: string; employee_id: string; date: string; status: string; time_in: string | null; time_out: string | null; breaks: never[] | { id: string; start: string; end: string; }[]; }[] = [];
    const empIds = ['1', '2', '3']; // Alice, Bob, Charlie
    
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - 90);
    const endDate = new Date(today);

    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const dayOfWeek = d.getDay();
      const dateStr = formatDate(d);
      
      if (dayOfWeek === 0) continue;

      empIds.forEach(empId => {
        const rand = Math.random();
        
        if (rand < 0.05) return; 
        if (rand < 0.10) {
           attendanceRecords.push({ id: `att-${dateStr}-${empId}`, employee_id: empId, date: dateStr, status: 'on_leave', time_in: null, time_out: null, breaks: [] });
           return;
        }

        let timeIn = '';
        let timeOut = '';
        let breakStart = '';
        let breakEnd = '';

        const jitter = Math.floor(Math.random() * 15);
        const isLate = Math.random() > 0.8;

        if (empId === '1') { 
          const h = isLate ? 8 : 7;
          const m = isLate ? jitter : 60 - jitter;
          timeIn = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
          timeOut = `17:${jitter.toString().padStart(2, '0')}`;
          breakStart = '12:00'; breakEnd = '13:00';
        } else if (empId === '2') { 
          const h = isLate ? 13 : 12;
          const m = isLate ? jitter : 60 - jitter;
          timeIn = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
          timeOut = `22:${jitter.toString().padStart(2, '0')}`;
          breakStart = '17:00'; breakEnd = '18:00';
        } else { 
          const h = isLate ? 22 : 21;
          const m = isLate ? jitter : 60 - jitter;
          timeIn = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
          timeOut = `07:${jitter.toString().padStart(2, '0')}`;
          breakStart = '02:00'; breakEnd = '03:00';
        }

        attendanceRecords.push({
          id: `att-${dateStr}-${empId}`,
          employee_id: empId,
          date: dateStr,
          status: isLate ? 'late' : 'present',
          time_in: timeIn,
          time_out: timeOut,
          breaks: [{ id: `bk-${dateStr}-${empId}`, start: breakStart, end: breakEnd }]
        });
      });
    }
    return attendanceRecords;
  };

  const attendanceData = generateAttendance();

  return {
    companyInfo: {
      company_name: "Mock Company Ltd.",
      address: "123 Mockingbird Lane, Fake City",
      proprietor: "John Doe",
      tin: "000-000-000-000",
      phone: "+1 555-0198",
      email: "contact@mockcompany.com",
      logo_url: "",
      show_company_name_pdf: true,
      show_address_pdf: true,
      show_proprietor_pdf: true,
      show_tin_pdf: true,
      show_phone_pdf: true,
      show_email_pdf: true,
      show_logo_pdf: false,
    },

    settings: { key: 'monthly_sales_target', value: '250000' },
    
    invoices: [
      { id: 'inv-1', invoice_number: 'INV-001', date: `${currentMonthStr}-10`, due_date: `${currentMonthStr}-25`, amount: 45000, status: 'paid', client_id: 'c1', client: 'Mock Client 1', currency: 'PHP', tax_status: 'none', tax_amount: 0, prepared_by_id: '1', checked_by_id: '3', items: [{ id: 1, name: 'Premium Beans', quantity: 90, price: 500, total: 45000, unit: 'kg' }] },
      { id: 'inv-2', invoice_number: 'INV-002', date: `${currentMonthStr}-15`, due_date: `${currentMonthStr}-30`, amount: 35000, status: 'paid', client_id: 'c2', client: 'Mock Client 2', currency: 'PHP', tax_status: 'inclusive', tax_amount: 3750, prepared_by_id: '2', checked_by_id: '1', items: [{ id: 1, name: 'Premium Beans', quantity: 70, price: 500, total: 35000, unit: 'kg' }] },
      { id: 'inv-3', invoice_number: 'INV-003', date: `${currentMonthStr}-18`, due_date: nextMonthStr, amount: 15000, status: 'pending', client_id: 'c3', client: 'Mock Client 3', currency: 'PHP', tax_status: 'none', tax_amount: 0, prepared_by_id: '1', checked_by_id: '2', items: [{ id: 1, name: 'Premium Beans', quantity: 30, price: 500, total: 15000, unit: 'kg' }] },
      { id: 'inv-4', invoice_number: 'INV-004', date: `${currentMonthStr}-20`, due_date: nextMonthStr, amount: 25000, status: 'paid', client_id: 'c1', client: 'Mock Client 1', currency: 'PHP', tax_status: 'exclusive', tax_amount: 3000, prepared_by_id: '3', checked_by_id: '1', items: [{ id: 1, name: 'Premium Beans', quantity: 50, price: 500, total: 25000, unit: 'kg' }] }, 
      { id: 'inv-5', invoice_number: 'INV-005', date: `${prevMonthStr}-05`, due_date: `${prevMonthStr}-20`, amount: 50000, status: 'paid', client_id: 'c1', client: 'Mock Client 1', currency: 'PHP', tax_status: 'none', tax_amount: 0, prepared_by_id: '1', checked_by_id: '3', items: [{ id: 1, name: 'Premium Beans', quantity: 100, price: 500, total: 50000, unit: 'kg' }] },
      { id: 'inv-6', invoice_number: 'INV-006', date: `${prevMonthStr}-12`, due_date: `${prevMonthStr}-27`, amount: 40000, status: 'paid', client_id: 'c4', client: 'Mock Client 4', currency: 'PHP', tax_status: 'none', tax_amount: 0, prepared_by_id: '2', checked_by_id: '1', items: [{ id: 1, name: 'Premium Beans', quantity: 80, price: 500, total: 40000, unit: 'kg' }] }, 
      { id: 'inv-7', invoice_number: 'INV-007', date: `${twoMonthsAgoStr}-20`, due_date: `${prevMonthStr}-05`, amount: 30000, status: 'paid', client_id: 'c1', client: 'Mock Client 1', currency: 'PHP', tax_status: 'none', tax_amount: 0, prepared_by_id: '1', checked_by_id: '2', items: [{ id: 1, name: 'Premium Beans', quantity: 60, price: 500, total: 30000, unit: 'kg' }] },
      { id: 'inv-8', invoice_number: 'INV-008', date: `${currentMonthStr}-01`, due_date: `${currentMonthStr}-16`, amount: 12000, status: 'overdue', client_id: 'c5', client: 'Mock Client 5', currency: 'PHP', tax_status: 'none', tax_amount: 0, prepared_by_id: '3', checked_by_id: '1', items: [{ id: 1, name: 'Premium Beans', quantity: 20, price: 500, total: 10000, unit: 'kg' }, { id: 2, name: 'Paper Cups', quantity: 400, price: 5, total: 2000, unit: 'pcs' }] },
      { id: 'inv-9', invoice_number: 'INV-009', date: `${currentMonthStr}-25`, due_date: nextMonthStr, amount: 8000, status: 'pending', client_id: 'c2', client: 'Mock Client 2', currency: 'PHP', tax_status: 'none', tax_amount: 0, prepared_by_id: '1', checked_by_id: '2', items: [{ id: 1, name: 'Premium Beans', quantity: 10, price: 500, total: 5000, unit: 'kg' }, { id: 5, name: 'Stirrers (Box)', quantity: 100, price: 30, total: 3000, unit: 'box' }] },
    ],

    deliveryReceipts: [
      { id: 'dr-1', dr_number: 'DR26-0001', date: `${currentMonthStr}-11`, client_id: 'c1', client: 'Mock Client 1', status: 'delivered', amount: 90, business_type: 'Consignment', prepared_by_id: '1', checked_by_id: '3', items: [{ id: 1, name: 'Premium Beans', quantity: 90, price: 500, total: 45000, unit: 'kg' }] },
      { id: 'dr-2', dr_number: 'DR26-0002', date: `${currentMonthStr}-16`, client_id: 'c2', client: 'Mock Client 2', status: 'delivered', amount: 70, business_type: 'Outright', prepared_by_id: '2', checked_by_id: '1', items: [{ id: 1, name: 'Premium Beans', quantity: 70, price: 500, total: 35000, unit: 'kg' }] },
      { id: 'dr-3', dr_number: 'DR26-0003', date: `${currentMonthStr}-02`, client_id: 'c5', client: 'Mock Client 5', status: 'delivered', amount: 420, business_type: 'Consignment', prepared_by_id: '3', checked_by_id: '1', items: [{ id: 1, name: 'Premium Beans', quantity: 20, price: 500, total: 10000, unit: 'kg' }, { id: 2, name: 'Paper Cups', quantity: 400, price: 5, total: 2000, unit: 'pcs' }] },
      { id: 'dr-4', dr_number: 'DR26-0004', date: `${currentMonthStr}-26`, client_id: 'c2', client: 'Mock Client 2', status: 'pending', amount: 110, business_type: 'Consignment', prepared_by_id: '1', checked_by_id: '2', items: [{ id: 1, name: 'Premium Beans', quantity: 10, price: 500, total: 5000, unit: 'kg' }, { id: 5, name: 'Stirrers (Box)', quantity: 100, price: 30, total: 3000, unit: 'box' }] },
    ],

    acknowledgementReceipts: [
      { id: 'ar-1', ar_number: 'SR26-0001', dr_number: 'SR26-0001', manual_receipt_number: 'M-001', client_id: 'c1', client: 'Mock Client 1', amount: 45000, date: `${currentMonthStr}-12`, status: 'paid', receipt_type: 'Sales Report', currency: 'PHP', business_type: 'Consignment', linked_invoices: ['inv-1'], prepared_by_id: '1', checked_by_id: '3' },
      { id: 'ar-2', ar_number: 'SR26-0002', dr_number: 'SR26-0002', manual_receipt_number: 'M-002', client_id: 'c2', client: 'Mock Client 2', amount: 35000, date: `${currentMonthStr}-17`, status: 'paid', receipt_type: 'Acknowledgement Receipt', currency: 'PHP', business_type: 'Outright', linked_invoices: ['inv-2'], prepared_by_id: '2', checked_by_id: '1' },
      { id: 'ar-3', ar_number: 'SR26-0003', dr_number: 'SR26-0003', manual_receipt_number: null, client_id: 'c1', client: 'Mock Client 1', amount: 25000, date: `${currentMonthStr}-21`, status: 'pending', receipt_type: 'Collection Receipt', currency: 'PHP', business_type: 'Consignment', linked_invoices: ['inv-4'], prepared_by_id: '3', checked_by_id: '1' },
      { id: 'ar-4', ar_number: 'SR26-0004', dr_number: 'SR26-0004', manual_receipt_number: null, client_id: 'c5', client: 'Mock Client 5', amount: 12000, date: `${currentMonthStr}-16`, status: 'pending', receipt_type: 'Sales Report', currency: 'PHP', business_type: 'Consignment', linked_invoices: ['inv-8'], prepared_by_id: '3', checked_by_id: '1' },
    ],

    expenses: [
      { id: 101, description: 'Office Rent - Tower A', category: 'Rent & Lease', amount: 45000, date: `${currentMonthStr}-01`, submitted_by: 'Admin', status: 'paid', type: 'bill' },
      { id: 102, description: 'Fiber Internet Plan 500Mbps', category: 'Internet & Comm', amount: 3500, date: `${currentMonthStr}-03`, submitted_by: 'Admin', status: 'pending', type: 'bill' },
      { id: 103, description: 'Electric Bill - Meralco', category: 'Utilities (Electricity/Water)', amount: 12450.50, date: `${currentMonthStr}-05`, submitted_by: 'Admin', status: 'pending', type: 'bill' },
      { id: 104, description: 'Water Bill - Maynilad', category: 'Utilities (Electricity/Water)', amount: 850, date: `${currentMonthStr}-05`, submitted_by: 'Admin', status: 'paid', type: 'bill' },
      { id: 105, description: 'Business Permit Renewal', category: 'Taxes & Licenses', amount: 15000, date: `${prevMonthStr}-15`, submitted_by: 'Admin', status: 'paid', type: 'bill' },
      { id: 106, description: 'Office Rent - Tower A', category: 'Rent & Lease', amount: 45000, date: `${prevMonthStr}-01`, submitted_by: 'Admin', status: 'paid', type: 'bill' },
      { id: 107, description: 'Electric Bill - Meralco', category: 'Utilities (Electricity/Water)', amount: 11200, date: `${prevMonthStr}-05`, submitted_by: 'Admin', status: 'paid', type: 'bill' },
      { id: 1, description: 'Team Lunch', category: 'Meals & Entertainment', amount: 4500, date: `${currentMonthStr}-12`, submitted_by: 'Alice', status: 'approved', type: 'expense' },
      { id: 2, description: 'Taxi to Client Meeting', category: 'Travel & Transportation', amount: 350, date: `${currentMonthStr}-14`, submitted_by: 'Bob', status: 'pending', type: 'expense' },
      { id: 3, description: 'Printer Ink Cartridges', category: 'Office Supplies', amount: 2800, date: `${currentMonthStr}-10`, submitted_by: 'Charlie', status: 'approved', type: 'expense' },
      { id: 4, description: 'Client Dinner', category: 'Meals & Entertainment', amount: 6200, date: `${prevMonthStr}-22`, submitted_by: 'Alice', status: 'paid', type: 'expense' },
      { id: 5, description: 'Adobe Creative Cloud', category: 'Software Subscriptions', amount: 2600, date: `${currentMonthStr}-01`, submitted_by: 'Dave', status: 'approved', type: 'expense' },
      { id: 6, description: 'Office Chair Repair', category: 'Maintenance & Repairs', amount: 1500, date: `${prevMonthStr}-10`, submitted_by: 'Admin', status: 'paid', type: 'expense' },
    ],

    purchaseOrders: [
      { 
        id: 'po-001', 
        po_number: 'PO23-1001', 
        supplier_name: 'Global Roasters Co.', 
        supplier_contact: 'John Doe', 
        supplier_address: '123 Coffee St., Makati City',
        date: `${currentMonthStr}-02`, 
        amount: 30000, 
        status: 'pending', 
        prepared_by_id: '1', 
        checked_by_id: '3',
        items: [
           { name: 'Premium Arabica Beans', quantity: 50, unit: 'kg', price: 500, total: 25000 },
           { name: 'Robusta Blend', quantity: 10, unit: 'kg', price: 500, total: 5000 }
        ]
      },
      { 
        id: 'po-002', 
        po_number: 'PO23-1002', 
        supplier_name: 'EcoPack Solutions', 
        supplier_contact: 'Sarah Connor', 
        supplier_address: '101 Green Blvd, Taguig',
        date: `${currentMonthStr}-05`, 
        amount: 8500, 
        status: 'approved', 
        prepared_by_id: '2', 
        checked_by_id: '1',
        items: [
           { name: 'Bio-degradable Cups (12oz)', quantity: 1000, unit: 'pcs', price: 5, total: 5000 },
           { name: 'Paper Straws', quantity: 2000, unit: 'pcs', price: 0.50, total: 1000 },
           { name: 'Takeout Carriers', quantity: 500, unit: 'pcs', price: 5, total: 2500 }
        ]
      },
      { 
        id: 'po-003', 
        po_number: 'PO23-0998', 
        supplier_name: 'Local Dairy Farms', 
        supplier_contact: 'Jane Smith', 
        supplier_address: '456 Milk Rd., Quezon City',
        date: `${prevMonthStr}-20`, 
        amount: 5100, 
        status: 'completed', 
        prepared_by_id: '3', 
        checked_by_id: '1',
        items: [
           { name: 'Fresh Whole Milk', quantity: 60, unit: 'L', price: 85, total: 5100 }
        ]
      },
      { 
        id: 'po-004', 
        po_number: 'PO23-0995', 
        supplier_name: 'Sweet Sweets Inc.', 
        supplier_contact: 'Mike Johnson', 
        supplier_address: '789 Sugar Ave., Pasig City',
        date: `${twoMonthsAgoStr}-15`, 
        amount: 12000, 
        status: 'completed', 
        prepared_by_id: '1', 
        checked_by_id: '2',
        items: [
           { name: 'Caramel Syrup', quantity: 10, unit: 'btl', price: 350, total: 3500 },
           { name: 'Vanilla Syrup', quantity: 10, unit: 'btl', price: 350, total: 3500 },
           { name: 'White Sugar (50kg Sack)', quantity: 2, unit: 'sack', price: 2500, total: 5000 }
        ]
      }
    ],

    payroll: [
      { id: 101, payment_date: `${currentMonthStr}-15`, net_pay: 20500, status: 'paid' }, 
      { id: 102, payment_date: `${currentMonthStr}-15`, net_pay: 18750, status: 'paid' }, 
      { id: 103, payment_date: `${currentMonthStr}-15`, net_pay: 19200, status: 'paid' }, 
      { id: 201, payment_date: `${prevMonthStr}-30`, net_pay: 21000, status: 'paid' }, 
      { id: 202, payment_date: `${prevMonthStr}-30`, net_pay: 19000, status: 'paid' }, 
      { id: 203, payment_date: `${prevMonthStr}-30`, net_pay: 19500, status: 'paid' }, 
      { id: 204, payment_date: `${prevMonthStr}-15`, net_pay: 20500, status: 'paid' }, 
      { id: 205, payment_date: `${prevMonthStr}-15`, net_pay: 18500, status: 'paid' }, 
      { id: 206, payment_date: `${prevMonthStr}-15`, net_pay: 19000, status: 'paid' }, 
      { id: 301, payment_date: `${twoMonthsAgoStr}-30`, net_pay: 20800, status: 'paid' }, 
      { id: 302, payment_date: `${twoMonthsAgoStr}-30`, net_pay: 18800, status: 'paid' }, 
      { id: 303, payment_date: `${twoMonthsAgoStr}-30`, net_pay: 19100, status: 'paid' }, 
      { id: 304, payment_date: `${twoMonthsAgoStr}-15`, net_pay: 20200, status: 'paid' }, 
      { id: 305, payment_date: `${twoMonthsAgoStr}-15`, net_pay: 18200, status: 'paid' }, 
      { id: 306, payment_date: `${twoMonthsAgoStr}-15`, net_pay: 18900, status: 'paid' }, 
      { id: 401, payment_date: `${threeMonthsAgoStr}-30`, net_pay: 20500, status: 'paid' }, 
      { id: 402, payment_date: `${threeMonthsAgoStr}-30`, net_pay: 18500, status: 'paid' }, 
      { id: 403, payment_date: `${threeMonthsAgoStr}-30`, net_pay: 18800, status: 'paid' }, 
    ],

    inventory: [
      { id: 1, name: 'Premium Beans', price: 500, quantity: 120, min_stock: 20, archived: false },
      { id: 2, name: 'Paper Cups', price: 5, quantity: 15, min_stock: 50, archived: false }, 
      { id: 3, name: 'Syrup Bottles', price: 350, quantity: 8, min_stock: 10, archived: false },
      { id: 4, name: 'Napkins (Pack)', price: 45, quantity: 200, min_stock: 50, archived: false },
      { id: 5, name: 'Stirrers (Box)', price: 30, quantity: 45, min_stock: 10, archived: false },
      { id: 6, name: 'Takeout Carriers', price: 15, quantity: 80, min_stock: 100, archived: false },
    ],

    materials: [
      { id: 1, name: 'Raw Coffee Beans', cost: 300, quantity: 50, min_stock: 20, unit: 'kg', category: 'Raw Materials', supplier: 'Global Roasters Co.', expiry_date: nextMonthStr, archived: false },
      { id: 2, name: 'Whole Milk', cost: 85, quantity: 12, min_stock: 15, unit: 'L', category: 'Dairy', supplier: 'Local Dairy Farms', expiry_date: nextWeekStr, archived: false },
      { id: 3, name: 'Sugar Packets', cost: 1.5, quantity: 2000, min_stock: 500, unit: 'pcs', category: 'Consumables', supplier: 'Sweet Sweets Inc.', expiry_date: null, archived: false },
      { id: 4, name: 'Vanilla Extract', cost: 450, quantity: 3, min_stock: 5, unit: 'L', category: 'Flavorings', supplier: 'Sweet Sweets Inc.', expiry_date: nextMonthStr, archived: false },
      { id: 5, name: 'Caramel Sauce', cost: 380, quantity: 4, min_stock: 5, unit: 'L', category: 'Flavorings', supplier: 'Sweet Sweets Inc.', expiry_date: nextMonthStr, archived: false },
      { id: 6, name: 'Oat Milk', cost: 120, quantity: 20, min_stock: 10, unit: 'L', category: 'Dairy', supplier: 'Local Dairy Farms', expiry_date: nextMonthStr, archived: false },
    ],

    suppliers: [
      { id: 1, name: 'Global Roasters Co.', contact_person: 'John Doe', email: 'john@globalroasters.com', phone: '+639171234567', address: '123 Coffee St., Makati City', category: 'Coffee Beans', archived: false },
      { id: 2, name: 'Local Dairy Farms', contact_person: 'Jane Smith', email: 'jane@localdairy.com', phone: '+639189876543', address: '456 Milk Rd., Quezon City', category: 'Dairy', archived: false },
      { id: 3, name: 'Sweet Sweets Inc.', contact_person: 'Mike Johnson', email: 'mike@sweetsweets.com', phone: '+639191122334', address: '789 Sugar Ave., Pasig City', category: 'Consumables & Flavorings', archived: false },
      { id: 4, name: 'EcoPack Solutions', contact_person: 'Sarah Connor', email: 'sarah@ecopack.com', phone: '+639205551234', address: '101 Green Blvd, Taguig', category: 'Packaging', archived: false },
    ],

    employees: [
      { id: 1, name: 'Alice', status: 'active', start_date: `${threeMonthsAgoStr}-01`, shift: 'morning', archived: false, full_name: 'Alice Manager', department: 'Sales', position: 'Sales Lead' },
      { id: 2, name: 'Bob', status: 'active', start_date: `${threeMonthsAgoStr}-05`, shift: 'afternoon', archived: false, full_name: 'Bob Operator', department: 'Operations', position: 'Ops Staff' },
      { id: 3, name: 'Charlie', status: 'active', start_date: `${twoMonthsAgoStr}-10`, shift: 'night', archived: false, full_name: 'Charlie Admin', department: 'Administration', position: 'Admin Officer' },
      { id: 4, name: 'Dave', status: 'inactive', start_date: `${threeMonthsAgoStr}-01`, end_date: `${prevMonthStr}-28`, shift: 'morning', archived: false, full_name: 'Dave Former', department: 'Sales', position: 'Sales Staff' },
    ],

    attendance: attendanceData,

    notes: [
      { id: 1, content: 'Restock paper cups by Friday', created_at: today.toISOString() },
      { id: 2, content: 'Review new vendor contracts', created_at: prevDate.toISOString() },
      { id: 3, content: 'Schedule maintenance for Espresso Machine', created_at: twoMonthsAgoDate.toISOString() },
    ]
  };
};