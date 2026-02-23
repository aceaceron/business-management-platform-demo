"use client"

import { useState, useEffect } from "react"
// REMOVED: import { supabase } from "@/lib/supabase"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { 
  BarChart, Bar, LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LabelList 
} from "recharts"
import { 
  Loader2, 
  TrendingUp, 
  Filter, 
  FileText, 
  ArrowUpRight, 
  Pencil,
  Check,
  X,
  Calendar as CalendarIcon,
  UserCheck,
  ShoppingBag
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"
import { format, subDays, subMonths } from "date-fns"
import { DateRange } from "react-day-picker"
import { cn } from "@/lib/utils"

// --- INTERNAL DUMMY DATA GENERATOR ---
// This replaces the backend fetch to ensure the UI works immediately
const generateDummyData = () => {
  const today = new Date()
  const subMonthsDate = (n: number) => subMonths(today, n).toISOString()
  const daysAgo = (n: number) => subDays(today, n).toISOString()
  
  // 1. Clients
  const clients = [
    { id: '1', name: 'Starbucks Ind.' },
    { id: '2', name: 'Coffee Bean & Tea' },
    { id: '3', name: 'Dunkin Donuts' },
    { id: '4', name: 'Tim Hortons' },
    { id: '5', name: 'Local Cafe Chain' }
  ]

  // 2. Employees
  const employees = [
    { 
        id: 1, 
        full_name: 'Alice Santos', 
        status: 'active', 
        start_date: '2023-01-01', 
        work_days: JSON.stringify({ monday: true, tuesday: true, wednesday: true, thursday: true, friday: true }) 
    },
    { 
        id: 2, 
        full_name: 'Bob Cruz', 
        status: 'active', 
        start_date: '2023-03-15', 
        work_days: JSON.stringify({ monday: true, tuesday: true, wednesday: true, thursday: true, friday: true }) 
    },
    { 
        id: 3, 
        full_name: 'Charlie Dantes', 
        status: 'active', 
        start_date: '2023-06-01', 
        work_days: JSON.stringify({ monday: true, wednesday: true, friday: true }) 
    }
  ]

  // 3. Inventory
  const inventory = [
    { id: 1, category: 'Raw Ingredients', name: 'Premium Coffee Beans', price: 800, quantity: 150, min_stock: 20 },
    { id: 2, category: 'Packaging', name: 'Paper Cups (12oz)', price: 5, quantity: 5000, min_stock: 1000 },
    { id: 3, category: 'Raw Ingredients', name: 'Sugar Syrup', price: 250, quantity: 40, min_stock: 10 },
    { id: 4, category: 'Packaging', name: 'Cup Lids', price: 2, quantity: 4500, min_stock: 1000 },
    { id: 5, category: 'Equipment', name: 'Espresso Machine Parts', price: 1500, quantity: 5, min_stock: 2 }
  ]

  // 4. Invoices & Items
  const invoices = []
  const invoiceItems = []
  
  // Generate invoices for the last 6 months
  for (let i = 0; i < 50; i++) {
    const isPaid = Math.random() > 0.2
    const date = subDays(today, Math.floor(Math.random() * 180)).toISOString()
    const invId = `inv_${i}`
    const client = clients[Math.floor(Math.random() * clients.length)]
    
    // Items for this invoice
    const numItems = Math.floor(Math.random() * 3) + 1
    let invTotal = 0
    
    for (let j = 0; j < numItems; j++) {
        const itemPrice = Math.floor(Math.random() * 500) + 100
        const qty = Math.floor(Math.random() * 50) + 10
        const total = itemPrice * qty
        invTotal += total
        
        invoiceItems.push({
            id: `item_${i}_${j}`,
            invoice_id: invId,
            name: ['Premium Beans', 'Paper Cups', 'Syrup', 'Pastry Box'][Math.floor(Math.random() * 4)],
            quantity: qty,
            total: total,
            unit: 'pcs'
        })
    }

    invoices.push({
        id: invId,
        date: date,
        amount: invTotal,
        status: isPaid ? 'paid' : 'pending',
        client_id: client.id,
        client_name: client.name
    })
  }

  // 5. Expenses
  const expenses = []
  const categories = ['Utilities', 'Rent', 'Raw Materials', 'Marketing', 'Maintenance']
  for (let i = 0; i < 30; i++) {
      expenses.push({
          id: `exp_${i}`,
          date: subDays(today, Math.floor(Math.random() * 180)).toISOString(),
          amount: Math.floor(Math.random() * 5000) + 500,
          category: categories[Math.floor(Math.random() * categories.length)],
          status: 'approved'
      })
  }

  // 6. Payroll
  const payroll = [
      { id: 'p1', payment_date: subMonthsDate(0), net_pay: 45000, status: 'paid' },
      { id: 'p2', payment_date: subMonthsDate(1), net_pay: 45000, status: 'paid' },
      { id: 'p3', payment_date: subMonthsDate(2), net_pay: 42000, status: 'paid' },
      { id: 'p4', payment_date: subMonthsDate(3), net_pay: 42000, status: 'paid' },
  ]

  // 7. Attendance
  const attendance = []
  // Generate attendance for employees for last 30 days
  employees.forEach(emp => {
      for(let i=0; i<30; i++) {
          const d = subDays(today, i)
          // Skip weekends randomly to simulate schedule
          if (d.getDay() !== 0 && d.getDay() !== 6) { 
              attendance.push({
                  id: `att_${emp.id}_${i}`,
                  employee_id: emp.id,
                  date: d.toISOString(),
                  time_in: '08:00',
                  time_out: '17:00',
                  status: 'present',
                  breaks: JSON.stringify([{start: '12:00', end: '13:00'}])
              })
          }
      }
  })

  return {
      invoices,
      invoiceItems,
      expenses,
      employees,
      inventory,
      attendance,
      clients,
      payroll,
      settings: { value: '25' } // Target margin
  }
}

export function Reports() {
  // 1. State Management
  const [data, setData] = useState<any>({ 
    invoices: [], 
    invoiceItems: [], 
    expenses: [], 
    employees: [], 
    inventory: [], 
    attendance: [], 
    clients: [],
    payroll: [] 
  })
  const [loading, setLoading] = useState(true)
  const [dateRange, setDateRange] = useState("6months") 
  
  // Target Margin State
  const [targetMargin, setTargetMargin] = useState<number>(20) // Default 20%
  const [isEditingTarget, setIsEditingTarget] = useState(false)
  const [tempTarget, setTempTarget] = useState<string>("20")

  // Initialize custom dates (default to last 30 days)
  const today = new Date()
  const lastMonth = new Date(new Date().setMonth(today.getMonth() - 1))
  
  // Use DateRange object state instead of separate strings
  const [customDateRange, setCustomDateRange] = useState<DateRange | undefined>({
    from: lastMonth,
    to: today,
  })

  // 2. Data Fetching (MODIFIED to use dummy data)
  useEffect(() => {
    async function loadReportData() {
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 800))
        
        const dummyData = generateDummyData()
        
        setData({
            invoices: dummyData.invoices,
            invoiceItems: dummyData.invoiceItems,
            expenses: dummyData.expenses,
            employees: dummyData.employees,
            inventory: dummyData.inventory,
            attendance: dummyData.attendance,
            clients: dummyData.clients,
            payroll: dummyData.payroll
        })

        if (dummyData.settings && dummyData.settings.value) {
            setTargetMargin(Number(dummyData.settings.value))
            setTempTarget(dummyData.settings.value)
        }

        setLoading(false)
    }
    loadReportData()
  }, [])

  // --- Helper Functions ---
  
  const handleSaveTarget = async () => {
    const val = parseFloat(tempTarget)
    if (isNaN(val)) return

    // Optimistic Update
    setTargetMargin(val)
    setIsEditingTarget(false)

    // Note: In a real app, you would save this to the backend here
    console.log("Saved target margin:", val)
  }

  const formatPHP = (amount: number) => {
    return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount)
  }

  const formatPdfCurrency = (amount: number) => {
    return "PHP " + new Intl.NumberFormat('en-PH', { 
        minimumFractionDigits: 2, 
        maximumFractionDigits: 2 
    }).format(amount)
  }

  // Updated Date Logic to handle Range (Start & End)
  const getDateRangeBounds = () => {
    const now = new Date()
    let start = new Date(0) // Default All Time Start
    let end = new Date()    // Default End is Now

    if (dateRange === "custom") {
        if (customDateRange?.from) start = customDateRange.from
        if (customDateRange?.to) end = customDateRange.to
        end.setHours(23, 59, 59, 999)
    } else if (dateRange === "1month") {
        start = new Date(now.setMonth(now.getMonth() - 1))
    } else if (dateRange === "3months") {
        start = new Date(now.setMonth(now.getMonth() - 3))
    } else if (dateRange === "6months") {
        start = new Date(now.setMonth(now.getMonth() - 6))
    }
    // "all" leaves start at epoch (1970) and end at now

    return { start, end }
  }

  // --- Data Processing ---
  const { start: currentStart, end: currentEnd } = getDateRangeBounds()

  const filteredInvoices = data.invoices.filter((i: any) => {
    const d = new Date(i.date)
    return d >= currentStart && d <= currentEnd
  })
  
  const filteredExpenses = data.expenses.filter((e: any) => {
    const d = new Date(e.date)
    return d >= currentStart && d <= currentEnd
  })

  // Filter Payroll (Labor Expenses)
  const filteredPayroll = data.payroll.filter((p: any) => {
    const d = new Date(p.payment_date || p.created_at) // Fallback to created_at if payment_date missing
    return p.status === 'paid' && d >= currentStart && d <= currentEnd
  })

  // KPI Calculations (Current Period)
  const totalRevenue = filteredInvoices
    .filter((i:any) => i.status === 'paid')
    .reduce((acc: number, curr: any) => acc + Number(curr.amount), 0)
  
  // Operational Expenses
  const opExpenses = filteredExpenses
    .filter((e:any) => e.status === 'approved')
    .reduce((acc: number, curr: any) => acc + Number(curr.amount), 0)

  // Labor Expenses (Payroll)
  const laborExpenses = filteredPayroll
    .reduce((acc: number, curr: any) => acc + Number(curr.net_pay), 0)

  const totalExpenses = opExpenses + laborExpenses

  const totalProfit = totalRevenue - totalExpenses
  
  // Calculate Profit Margin
  const profitMarginNum = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0
  const profitMargin = profitMarginNum.toFixed(1)

  const paidInvoicesCount = filteredInvoices.filter((inv: any) => inv.status === 'paid').length
  const pendingInvoicesCount = filteredInvoices.filter((inv: any) => inv.status === 'pending').length

  // --- SOLD ITEMS CALCULATIONS ---
  // Create a Set of filtered invoice IDs that are PAID
  const validInvoiceIds = new Set(
    filteredInvoices
      .filter((inv: any) => inv.status === 'paid')
      .map((inv: any) => inv.id)
  );

  const soldItemsMap = data.invoiceItems.reduce((acc: any, item: any) => {
    // Only include items from the filtered paid invoices
    if (validInvoiceIds.has(item.invoice_id)) {
        const key = item.name; // Group by name
        if (!acc[key]) {
            acc[key] = { 
                name: item.name, 
                quantity: 0, 
                total: 0, 
                unit: item.unit || 'pcs' 
            };
        }
        acc[key].quantity += Number(item.quantity);
        acc[key].total += Number(item.total);
    }
    return acc;
  }, {});

  const soldItemsList = Object.values(soldItemsMap).sort((a: any, b: any) => b.total - a.total);

  // --- Comparative Logic ---
  const getPreviousPeriodThresholds = () => {
    if (dateRange === "all") return { prevStart: new Date(0), prevEnd: new Date(0) }
    
    const duration = currentEnd.getTime() - currentStart.getTime()
    const prevEnd = currentStart
    const prevStart = new Date(currentStart.getTime() - duration)
    
    return { prevStart, prevEnd }
  }

  const { prevStart, prevEnd } = getPreviousPeriodThresholds()

  const prevRevenue = data.invoices
    .filter((i: any) => {
        const d = new Date(i.date)
        return d >= prevStart && d < prevEnd && i.status === 'paid'
    })
    .reduce((acc: number, curr: any) => acc + Number(curr.amount), 0)

  const prevOpExpenses = data.expenses
    .filter((e: any) => {
        const d = new Date(e.date)
        return d >= prevStart && d < prevEnd && e.status === 'approved'
    })
    .reduce((acc: number, curr: any) => acc + Number(curr.amount), 0)

  const prevPayroll = data.payroll
    .filter((p: any) => {
        const d = new Date(p.payment_date || p.created_at)
        return p.status === 'paid' && d >= prevStart && d < prevEnd
    })
    .reduce((acc: number, curr: any) => acc + Number(curr.net_pay), 0)

  const prevExpenses = prevOpExpenses + prevPayroll

  const prevProfit = prevRevenue - prevExpenses

  const calculateChange = (current: number, previous: number) => {
    if (previous === 0) return current > 0 ? 100 : 0
    return ((current - previous) / previous) * 100
  }

  const revenueChange = calculateChange(totalRevenue, prevRevenue)
  const expenseChange = calculateChange(totalExpenses, prevExpenses)
  const profitChange = calculateChange(totalProfit, prevProfit)

  // Trend Indicator Component
  const TrendIndicator = ({ value, inverse = false }: { value: number, inverse?: boolean }) => {
    if (dateRange === "all") return null;
    const isPositive = value >= 0;
    const colorClass = inverse 
      ? (isPositive ? "text-red-500" : "text-green-600") 
      : (isPositive ? "text-green-600" : "text-red-500");

    return (
      <div className={`flex items-center gap-1 text-xs font-medium mt-1 ${colorClass}`}>
        {isPositive ? "+" : "-"}{Math.abs(value).toFixed(1)}%
        <span className="text-muted-foreground font-normal ml-0.5">vs prev. period</span>
      </div>
    );
  };

  // Collect all unique expense categories from filtered expenses
  const allExpenseCategoryKeys = Array.from(
    new Set(
      filteredExpenses
        .filter((e: any) => e.status === 'approved')
        .map((e: any) => (e.category || 'Uncategorized') as string)
    )
  ).sort() as string[]

  // Monthly Trend Data
  type MonthStat = { revenue: number; expenses: number; opExpenses: number; laborExpenses: number; profit: number; [key: string]: number }
  const monthlyStats: Record<string, MonthStat> = {}

  const getMonthYear = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('default', { month: 'short', year: 'numeric' })
  }

  const ensureMonth = (key: string) => {
    if (!monthlyStats[key]) {
      const base: MonthStat = { revenue: 0, expenses: 0, opExpenses: 0, laborExpenses: 0, profit: 0 }
      allExpenseCategoryKeys.forEach(cat => { base[`cat_${cat}`] = 0 })
      monthlyStats[key] = base
    }
  }

  filteredInvoices.forEach((inv: any) => {
    if (inv.status === 'paid') {
        const monthYear = getMonthYear(inv.date)
        ensureMonth(monthYear)
        monthlyStats[monthYear].revenue += Number(inv.amount)
        monthlyStats[monthYear].profit += Number(inv.amount)
    }
  })

  // Add Operational Expenses to Monthly Stats (per category)
  filteredExpenses.forEach((exp: any) => {
    if (exp.status === 'approved') {
        const monthYear = getMonthYear(exp.date)
        ensureMonth(monthYear)
        const cat = exp.category || 'Uncategorized'
        const amt = Number(exp.amount)
        monthlyStats[monthYear].expenses += amt
        monthlyStats[monthYear].opExpenses += amt
        monthlyStats[monthYear][`cat_${cat}`] = (monthlyStats[monthYear][`cat_${cat}`] || 0) + amt
        monthlyStats[monthYear].profit -= amt
    }
  })

  // Add Payroll to Monthly Stats
  filteredPayroll.forEach((pay: any) => {
    if (pay.payment_date) {
        const monthYear = getMonthYear(pay.payment_date)
        ensureMonth(monthYear)
        const amt = Number(pay.net_pay)
        monthlyStats[monthYear].expenses += amt
        monthlyStats[monthYear].laborExpenses += amt
        monthlyStats[monthYear].profit -= amt
    }
  })

  const trendData = Object.keys(monthlyStats)
    .map(month => ({
      month,
      revenue: monthlyStats[month].revenue,
      expenses: monthlyStats[month].expenses,
      opExpenses: monthlyStats[month].opExpenses,
      laborExpenses: monthlyStats[month].laborExpenses,
      profit: monthlyStats[month].profit,
      ...allExpenseCategoryKeys.reduce((acc, cat) => {
        acc[`cat_${cat}`] = monthlyStats[month][`cat_${cat}`] || 0
        return acc
      }, {} as Record<string, number>)
    }))
    .sort((a, b) => new Date(a.month).getTime() - new Date(b.month).getTime())

  const EXPENSE_CATEGORY_COLORS = [
    "#f87171", "#fb923c", "#fbbf24", "#a3e635", "#34d399",
    "#22d3ee", "#818cf8", "#e879f9", "#f472b6", "#94a3b8"
  ]

  // --- Employee Attendance & Metrics Logic ---
  const calculateHours = (start: string, end: string, breaks: any[]) => {
    if(!start || !end) return 0;
    
    // We use an arbitrary date to compare times
    const d1 = new Date(`1970-01-01T${start}`);
    const d2 = new Date(`1970-01-01T${end}`);
    let diffMs = d2.getTime() - d1.getTime();

    // Subtract Breaks
    if (Array.isArray(breaks) && breaks.length > 0) {
        breaks.forEach(brk => {
             // Ensure break strings are formatted correctly, assume HH:MM or HH:MM:SS
             const breakStartStr = brk.start.length === 5 ? `${brk.start}:00` : brk.start;
             const breakEndStr = brk.end.length === 5 ? `${brk.end}:00` : brk.end;

             const bStart = new Date(`1970-01-01T${breakStartStr}`);
             const bEnd = new Date(`1970-01-01T${breakEndStr}`);
             
             if(!isNaN(bStart.getTime()) && !isNaN(bEnd.getTime())) {
                diffMs -= (bEnd.getTime() - bStart.getTime());
             }
        });
    }

    const hours = diffMs / (1000 * 60 * 60);
    return Math.max(0, hours);
  }

  const employeeMetrics = data.employees
  .filter((e: any) => !e.archived && e.status === 'active')
  .map((emp: any) => {
    let workDaysConfig: any = {};
    try {
         workDaysConfig = typeof emp.work_days === 'string' ? JSON.parse(emp.work_days) : emp.work_days;
    } catch(e) { workDaysConfig = {} }
    if(!workDaysConfig) workDaysConfig = {};

    const reportStart = currentStart;
    const reportEnd = currentEnd;
    const empStart = emp.start_date ? new Date(emp.start_date) : new Date(0); 
    const empEnd = emp.end_date ? new Date(emp.end_date) : new Date("2100-01-01");

    const calcStart = new Date(Math.max(reportStart.getTime(), empStart.getTime()));
    
    const now = new Date();
    const effectiveEndLimit = new Date(Math.min(reportEnd.getTime(), empEnd.getTime(), now.getTime()));
    const calcEnd = effectiveEndLimit;

    let expectedDays = 0;
    
    if (calcStart <= calcEnd) {
        let loopDate = new Date(calcStart);
        loopDate.setHours(0,0,0,0);
        
        const loopEndDate = new Date(calcEnd);
        loopEndDate.setHours(23,59,59,999);

        while (loopDate <= loopEndDate) {
            const dayName = loopDate.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
            if (workDaysConfig[dayName] === true) {
                expectedDays++;
            }
            loopDate.setDate(loopDate.getDate() + 1);
        }
    }

    const empAttendance = data.attendance.filter((att: any) => {
        const d = new Date(att.date);
        return att.employee_id === emp.id && 
               d.getTime() >= calcStart.getTime() && 
               d.getTime() <= calcEnd.getTime() && 
               att.status === 'present';
    });

    const daysPresent = empAttendance.length;

    let totalHours = 0;
    empAttendance.forEach((att: any) => {
        let breaks = [];
        try {
            breaks = typeof att.breaks === 'string' ? JSON.parse(att.breaks) : att.breaks;
        } catch (e) { breaks = [] }
        
        totalHours += calculateHours(att.time_in, att.time_out, breaks);
    });

    let attendanceRate = 0;
    if (expectedDays > 0) {
        attendanceRate = Math.round((daysPresent / expectedDays) * 100);
    } else if (daysPresent > 0) {
        attendanceRate = 100; 
    }

    return {
      name: emp.full_name,
      daysPresent,
      expectedDays,
      totalHours: totalHours.toFixed(2), 
      attendanceRate: Math.min(100, attendanceRate)
    }
  })
  .sort((a: any, b: any) => b.attendanceRate - a.attendanceRate)

  // --- Client Revenue Calculation ---
  const clientRevenue = filteredInvoices.reduce((acc: any, inv: any) => {
    if (inv.status === 'paid') {
      const clientId = inv.client_id || inv.clientId || inv.client;
      const clientObj = data.clients.find((c: any) => String(c.id) === String(clientId));
      const clientName = clientObj ? clientObj.name : (inv.client_name || "Unknown Client");
      
      acc[clientName] = (acc[clientName] || 0) + Number(inv.amount);
    }
    return acc;
  }, {});

  const topClientsData = Object.keys(clientRevenue)
    .map(client => ({ name: client, value: clientRevenue[client] }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);

  const inventoryByCategory = data.inventory.reduce((acc: any, item: any) => {
    const value = item.quantity * item.price
    acc[item.category] = (acc[item.category] || 0) + value
    return acc
  }, {})
  
  // MODIFIED: Filter out categories with 0 value
  const inventoryChartData = Object.keys(inventoryByCategory)
    .map(cat => ({
      name: cat,
      value: inventoryByCategory[cat]
    }))
    .filter(item => item.value > 0);

  const topPendingInvoices = filteredInvoices
        .filter((i: any) => i.status === 'pending')
        .sort((a: any, b: any) => Number(b.amount) - Number(a.amount))
        .slice(0, 5);

  const COLORS = ["#4DB6AC", "#5C85D6", "#B0BEC5", "#4A90A4", "#7986CB"]
  
  // Custom Tooltip Style (White Background Override)
  const customTooltipStyle = {
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0', 
    color: '#1e293b',
    borderRadius: 'calc(var(--radius) - 2px)',
    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)'
  }

  const customTooltipItemStyle = {
      color: '#1e293b' // Dark text for white background
  }

  // --- EXPORT FUNCTION (Styled like Receipts) ---
  const handleExportReport = () => {
    const doc = new jsPDF("p", "pt", "a4")
    const pageWidth = doc.internal.pageSize.getWidth()
    const pageHeight = doc.internal.pageSize.getHeight()

    // Determine Period Text
    let formalPeriod = "All Time"
    const { start, end } = getDateRangeBounds()

    if (dateRange === "custom") {
        formalPeriod = "Custom Range"
    } else if (dateRange === "6months") {
        formalPeriod = "Last 6 Months"
    } else if (dateRange === "3months") {
        formalPeriod = "Last 3 Months"
    } else if (dateRange === "1month") {
        formalPeriod = "Last Month"
    }

    const dateOptions: Intl.DateTimeFormatOptions = { month: 'long', day: 'numeric', year: 'numeric' }
    const dateDuration = dateRange === "all" 
        ? "" 
        : `${start.toLocaleDateString('en-US', dateOptions)} - ${end.toLocaleDateString('en-US', dateOptions)}`
    
    // --- 1. HEADER (Official Style) ---
    doc.setTextColor(0, 0, 0)
    doc.setFont("helvetica", "bold")
    doc.setFontSize(14)
    doc.text("CrownFoods Food Products Manufacturing", 40, 50)
    
    doc.setFont("helvetica", "italic")
    doc.setFontSize(9)
    doc.text("Blk 8 Lot 13 Roseville Subd. Brgy. San Juan, Taytay, Rizal, 1920", 40, 62)
    doc.text("REX R. Landa - Prop", 40, 72)
    doc.text("VAT Reg TIN 121-212-536-00000", 40, 82)

    doc.setFont("helvetica", "normal")
    doc.setFontSize(24)
    doc.text("Performance Report", pageWidth - 40, 50, { align: "right" })
    
    doc.setFontSize(10)
    const rightInfoX = pageWidth - 40
    let currentRightY = 75
    
    doc.setFont("helvetica", "bold")
    doc.text("Period:", rightInfoX - 200, currentRightY)
    doc.setFont("helvetica", "normal")
    doc.text(dateDuration || "All Time", rightInfoX, currentRightY, { align: "right" })
    currentRightY += 12

    doc.setFont("helvetica", "bold")
    doc.text("Date:", rightInfoX - 200, currentRightY)
    doc.setFont("helvetica", "normal")
    doc.text(new Date().toLocaleDateString('en-US', dateOptions), rightInfoX, currentRightY, { align: "right" })

    // --- TABLE STYLES ---
    const tableThemeStyles = {
        theme: "plain" as const, 
        styles: { 
            font: "helvetica", 
            fontSize: 9, 
            cellPadding: 5,
            lineColor: [0, 0, 0] as [number, number, number],
            lineWidth: 0.5,
            textColor: [0, 0, 0] as [number, number, number]
        },
        headStyles: { 
            fillColor: [255, 255, 255] as [number, number, number], 
            textColor: [0, 0, 0] as [number, number, number], 
            fontStyle: 'bold' as const,
            lineWidth: 0.5,
            lineColor: [0, 0, 0] as [number, number, number]
        },
        bodyStyles: {
             textColor: [0, 0, 0] as [number, number, number],
             lineWidth: 0.5,
             lineColor: [0, 0, 0] as [number, number, number]
        },
        alternateRowStyles: { 
            fillColor: [243, 244, 246] as [number, number, number] 
        }, 
    }

    // --- SECTION 1: FINANCIAL OVERVIEW ---
    let finalY = 110
    doc.setFontSize(12)
    doc.setFont("helvetica", "bold")
    doc.text("FINANCIAL OVERVIEW", 40, finalY)

    autoTable(doc, {
        startY: finalY + 10,
        ...tableThemeStyles,
        head: [["METRIC", "VALUE"]],
        body: [
        ["Total Revenue", formatPdfCurrency(totalRevenue)],
        ["Total Expenses", formatPdfCurrency(totalExpenses)],
        ["Net Profit", formatPdfCurrency(totalProfit)],
        ["Profit Margin", `${profitMargin}%`],
        ],
        columnStyles: { 
            0: { fontStyle: 'bold' as const, cellWidth: 200 }, 
            1: { halign: 'right' } 
        },
    })

    // --- SECTION 2: OPERATIONAL METRICS ---
    finalY = (doc as any).lastAutoTable.finalY + 30
    doc.text("OPERATIONAL METRICS", 40, finalY)

    const totalInv = filteredInvoices.length || 1
    const paidPct = ((paidInvoicesCount / totalInv) * 100).toFixed(1)
    const pendingPct = ((pendingInvoicesCount / totalInv) * 100).toFixed(1)

    autoTable(doc, {
        startY: finalY + 10,
        ...tableThemeStyles,
        head: [["OPERATIONAL METRIC", "COUNT / VALUE", "STATUS"]],
        body: [
        ["Invoices Issued", filteredInvoices.length, "100% Volume"],
        ["Paid Invoices", `${paidInvoicesCount} (${paidPct}%)`, "Completed"],
        ["Pending Invoices", `${pendingInvoicesCount} (${pendingPct}%)`, "Action Required"],
        ["Expense Claims (Approved)", filteredExpenses.length, "Processed"],
        ["Payroll Records (Paid)", filteredPayroll.length, "Processed"],
        ],
        columnStyles: { 1: { halign: 'right' }, 2: { halign: 'center' } }
    })

    // --- SECTION 3: EMPLOYEE ATTENDANCE ---
    finalY = (doc as any).lastAutoTable.finalY + 30
    
    if (finalY > pageHeight - 100) {
        doc.addPage()
        finalY = 40
    }
    
    doc.text("EMPLOYEE ATTENDANCE & HOURS", 40, finalY)

    autoTable(doc, {
        startY: finalY + 10,
        ...tableThemeStyles,
        head: [["EMPLOYEE", "DAYS PRESENT", "TOTAL HOURS", "ATTENDANCE RATE"]],
        body: employeeMetrics.slice(0, 15).map((e: any) => [
        e.name,
        `${e.daysPresent} / ${e.expectedDays}`,
        `${e.totalHours} hrs`,
        `${e.attendanceRate}%`
        ]),
        columnStyles: { 2: { halign: 'right' }, 3: { halign: 'center' } }
    })

    // --- SECTION 4: SOLD ITEMS PERFORMANCE (New Section) ---
    finalY = (doc as any).lastAutoTable.finalY + 30
    if (finalY > pageHeight - 100) {
        doc.addPage()
        finalY = 40
    }

    doc.text("SOLD ITEMS PERFORMANCE", 40, finalY)

    // Calculate Totals
    const totalSoldQty = soldItemsList.reduce((acc: number, item: any) => acc + item.quantity, 0)
    const totalSoldRevenue = soldItemsList.reduce((acc: number, item: any) => acc + item.total, 0)

    const soldItemsBody = soldItemsList.map((item: any) => [
        item.name,
        `${item.quantity} ${item.unit}`,
        formatPdfCurrency(item.total)
    ])

    // Add Total Row
    soldItemsBody.push([
        "TOTAL",
        totalSoldQty.toString(),
        formatPdfCurrency(totalSoldRevenue)
    ])

    autoTable(doc, {
        startY: finalY + 10,
        ...tableThemeStyles,
        head: [["PRODUCT NAME", "QTY SOLD", "TOTAL REVENUE"]],
        body: soldItemsBody,
        columnStyles: { 
            1: { halign: 'right' }, 
            2: { halign: 'right' } 
        },
        didParseCell: function(data) {
            // Bold the last row (Total)
            if (data.row.index === soldItemsBody.length - 1) {
                data.cell.styles.fontStyle = 'bold' as const;
            }
        }
    })

    // --- KEY BUSINESS INSIGHTS ---
    // NO forced new page here. We calculate current Y based on previous table.
    let currentY = (doc as any).lastAutoTable.finalY + 30

    // Only add a page if we are too close to the bottom
    if (currentY > pageHeight - 100) {
        doc.addPage()
        currentY = 40
    }

    doc.setFontSize(12)
    doc.setFont("helvetica", "bold")
    doc.text("KEY BUSINESS INSIGHTS", 40, currentY)
    currentY += 20 

    // --- 1. OUTSTANDING INVOICES ---
    const allPendingInvoices = filteredInvoices
        .filter((i: any) => i.status === 'pending')
        .sort((a: any, b: any) => Number(b.amount) - Number(a.amount))
    
    const totalPendingAmount = allPendingInvoices.reduce((acc: number, curr: any) => acc + Number(curr.amount), 0);

    const pendingBody = allPendingInvoices.length > 0 
        ? allPendingInvoices.map((i: any) => {
            const clientId = i.client_id || i.clientId || i.client;
            const clientObj = data.clients.find((c: any) => String(c.id) === String(clientId));
            const clientName = clientObj ? clientObj.name : (i.client_name || "Unknown Account");

            return [
              clientName, 
              formatPdfCurrency(Number(i.amount)), 
              new Date(i.date).toLocaleDateString()
            ]
          })
        : [["No pending invoices", "-", "-"]];

    if(allPendingInvoices.length > 0) {
        pendingBody.push(["TOTAL PENDING", formatPdfCurrency(totalPendingAmount), ""]);
    }

    doc.setFontSize(10)
    doc.text("1. All Pending Invoices", 40, currentY)

    autoTable(doc, {
        startY: currentY + 10,
        ...tableThemeStyles,
        head: [["ACCOUNT NAME", "INVOICE AMOUNT", "DUE DATE"]],
        body: pendingBody,
        columnStyles: { 1: { halign: 'right', fontStyle: 'bold' as const } },
        didParseCell: function(data) {
            if (allPendingInvoices.length > 0 && data.row.index === pendingBody.length - 1) {
                data.cell.styles.fontStyle = 'bold' as const;
            }
        }
    })

    // --- 2. REVENUE SOURCES ---
    const allRevenueSources = Object.keys(clientRevenue)
        .map(client => ({ name: client, value: clientRevenue[client] }))
        .sort((a, b) => b.value - a.value)

    const revenueBody = allRevenueSources.length > 0
        ? allRevenueSources.map((c: any) => {
            const pct = totalRevenue > 0 ? ((c.value / totalRevenue) * 100).toFixed(1) : "0"
            return [c.name, formatPdfCurrency(c.value), `${pct}%`]
          })
        : [["No account data", "-", "-"]]

    if (allRevenueSources.length > 0) {
        revenueBody.push(["TOTAL REVENUE", formatPdfCurrency(totalRevenue), "100.0%"]);
    }

    currentY = (doc as any).lastAutoTable.finalY + 25 
    if (currentY > pageHeight - 100) {
        doc.addPage();
        currentY = 40;
    }

    doc.text("2. All Revenue Sources", 40, currentY)

    autoTable(doc, {
        startY: currentY + 10,
        ...tableThemeStyles,
        head: [["ACCOUNT NAME", "TOTAL REVENUE", "CONTRIBUTION"]],
        body: revenueBody,
        columnStyles: { 
            1: { halign: 'right' },
            2: { halign: 'right', fontStyle: 'bold' as const } 
        },
        didParseCell: function(data) {
             if (allRevenueSources.length > 0 && data.row.index === revenueBody.length - 1) {
                data.cell.styles.fontStyle = 'bold' as const;
            }
        }
    })

    // --- 3. EXPENSE CATEGORIES ---
    const expensesByCategory = filteredExpenses.reduce((acc: any, exp: any) => {
        const cat = exp.category || "Uncategorized"
        acc[cat] = (acc[cat] || 0) + Number(exp.amount)
        return acc
    }, {})

    if (laborExpenses > 0) {
        expensesByCategory["Payroll / Salaries"] = laborExpenses
    }

    const allExpenseCategories = Object.keys(expensesByCategory)
        .map(cat => ({ name: cat, value: expensesByCategory[cat] }))
        .sort((a, b) => b.value - a.value)

    const totalExpensesValue = totalExpenses 
    
    const expenseBody = allExpenseCategories.length > 0
        ? allExpenseCategories.map((item: any) => {
            const pct = totalExpensesValue > 0 ? ((item.value / totalExpensesValue) * 100).toFixed(1) : "0"
            return [item.name, formatPdfCurrency(item.value), `${pct}%`]
          })
        : [["No expense data", "-", "-"]]

     if (allExpenseCategories.length > 0) {
        expenseBody.push(["TOTAL EXPENSES", formatPdfCurrency(totalExpensesValue), "100.0%"]);
    }

    currentY = (doc as any).lastAutoTable.finalY + 25
    if (currentY > pageHeight - 100) {
        doc.addPage()
        currentY = 40
    }

    doc.text("3. All Expense Categories", 40, currentY)

    autoTable(doc, {
        startY: currentY + 10,
        ...tableThemeStyles,
        head: [["CATEGORY", "TOTAL SPENT", "SHARE OF EXPENSES"]],
        body: expenseBody,
        columnStyles: { 
            1: { halign: 'right' },
            2: { halign: 'right', fontStyle: 'bold' as const } 
        },
        didParseCell: function(data) {
             if (allExpenseCategories.length > 0 && data.row.index === expenseBody.length - 1) {
                data.cell.styles.fontStyle = 'bold' as const;
            }
        }
    })

    // --- FOOTER ---
    const pageCount = (doc as any).internal.getNumberOfPages()
    doc.setFontSize(8)
    doc.setTextColor(0, 0, 0)
    
    for(let i = 1; i <= pageCount; i++) {
        doc.setPage(i)
        doc.setFont("helvetica", "bold")
        doc.text('"THIS DOCUMENT IS FOR INTERNAL BUSINESS ANALYSIS ONLY"', pageWidth / 2, pageHeight - 30, { align: "center" })
        
        doc.setFont("helvetica", "normal")
        doc.text(`Page ${i} of ${pageCount}`, pageWidth - 40, pageHeight - 15, { align: "right" })
    }

    doc.save(`CrownFoods_PerformanceReport_${new Date().toISOString().split("T")[0]}.pdf`)
  }

  
  if(loading) return (
    <div className="p-8 flex justify-center">
      <Loader2 className="animate-spin" />
    </div>
  )

  return (
    <div className="p-8">
      {/* Header & Controls */}
      <div className="mb-8 flex flex-col md:flex-row md:justify-between md:items-start gap-4">
        <div>
            <h1 className="text-3xl font-bold">Analytics</h1>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
            {dateRange === 'custom' && (
                <div className="grid gap-2 mr-2">
                    <Popover>
                        <PopoverTrigger asChild>
                        <Button
                            id="date"
                            variant={"outline"}
                            size="sm"
                            className={cn(
                            "w-[260px] justify-start text-left font-normal bg-background dark:border-zinc-800",
                            !customDateRange && "text-muted-foreground"
                            )}
                        >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {customDateRange?.from ? (
                            customDateRange.to ? (
                                <>
                                {format(customDateRange.from, "LLL dd, y")} -{" "}
                                {format(customDateRange.to, "LLL dd, y")}
                                </>
                            ) : (
                                format(customDateRange.from, "LLL dd, y")
                            )
                            ) : (
                            <span>Pick a date range</span>
                            )}
                        </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="end">
                        <Calendar
                            initialFocus
                            mode="range"
                            defaultMonth={customDateRange?.from}
                            selected={customDateRange}
                            onSelect={setCustomDateRange}
                            numberOfMonths={2}
                        />
                        </PopoverContent>
                    </Popover>
                </div>
            )}

            <div className="flex items-center gap-2 bg-background border rounded-lg px-3 py-2 dark:border-zinc-800">
                <select 
                    value={dateRange} 
                    onChange={(e) => setDateRange(e.target.value)}
                    className="bg-transparent border-none focus:ring-0 text-sm cursor-pointer outline-none text-foreground dark:bg-background"
                >
                    <option value="6months" className="dark:bg-zinc-950">Last 6 Months</option>
                    <option value="3months" className="dark:bg-zinc-950">Last 3 Months</option>
                    <option value="1month" className="dark:bg-zinc-950">Last Month</option>
                    <option value="all" className="dark:bg-zinc-950">All Time</option>
                    <option value="custom" className="dark:bg-zinc-950">Custom Range</option>
                </select>
            </div>
            <Button className="gap-2" onClick={handleExportReport}>
                <FileText className="w-4 h-4" /> Export Report
            </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card>
            <CardContent className="p-4 py-0">
                <p className="text-sm text-foreground/60">Total Revenue</p>
                <p className="text-2xl font-bold text-green-600 mt-2">{formatPHP(totalRevenue)}</p>
                <TrendIndicator value={revenueChange} />
            </CardContent>
        </Card>
        <Card>
            <CardContent className="p-4 py-0">
                <p className="text-sm text-foreground/60">Total Expenses</p>
                <p className="text-2xl font-bold text-red-500 mt-2">{formatPHP(totalExpenses)}</p>
                <TrendIndicator value={expenseChange} inverse />
            </CardContent>
        </Card>
        <Card>
            <CardContent className="p-4 py-0">
                <p className="text-sm text-foreground/60">Net Profit</p>
                <div className="flex items-center gap-2 mt-2">
                    <p className={`text-2xl font-bold ${totalProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {formatPHP(totalProfit)}
                    </p>
                    {totalProfit > 0 && <TrendingUp className="w-4 h-4 text-green-600" />}
                </div>
                <TrendIndicator value={profitChange} />
            </CardContent>
        </Card>
        <Card>
            <CardContent className="p-4 py-0">
                <div className="flex justify-between items-start">
                    <p className="text-sm text-foreground/60">Profit Margin</p>
                    {!isEditingTarget && (
                        <button 
                            onClick={() => setIsEditingTarget(true)} 
                            className="text-muted-foreground hover:text-primary transition-colors"
                        >
                            <Pencil className="w-4 h-4" />
                        </button>
                    )}
                </div>

                {isEditingTarget ? (
                    <div className="mt-2">
                        <div className="flex items-center gap-2">
                            <Input 
                                type="number" 
                                value={tempTarget} 
                                onChange={(e) => setTempTarget(e.target.value)}
                                className="h-8"
                                autoFocus
                            />
                            <Button size="icon" className="h-8 w-8" onClick={handleSaveTarget}>
                                <Check className="w-4 h-4" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setIsEditingTarget(false)}>
                                <X className="w-4 h-4" />
                            </Button>
                        </div>
                        <p className="text-xs text-muted-foreground mt-2">Set target %</p>
                    </div>
                ) : (
                    <>
                         <p className={`text-2xl font-bold mt-2 ${
                            profitMarginNum >= targetMargin ? "text-green-600" : "text-red-600"
                         }`}>
                            {profitMargin}%
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                            Target: {targetMargin}%
                        </p>
                    </>
                )}
            </CardContent>
        </Card>
      </div>

      {/* Row 1: Revenue vs Expenses & Profit Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <Card>
          <CardHeader>
            <CardTitle>Revenue vs Expenses</CardTitle>
            <CardDescription>Revenue vs stacked expense categories per month</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={trendData} margin={{ top: 25, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip
                  formatter={(val, name) => {
                    const label = String(name).startsWith('cat_')
                      ? String(name).replace('cat_', '')
                      : name === 'laborExpenses' ? 'Payroll / Labor' : String(name)
                    return [formatPHP(Number(val)), label]
                  }}
                  contentStyle={customTooltipStyle}
                  itemStyle={customTooltipItemStyle}
                />
                <Legend
                  formatter={(value) => {
                    if (String(value).startsWith('cat_')) return String(value).replace('cat_', '')
                    if (value === 'laborExpenses') return 'Payroll / Labor'
                    return value
                  }}
                />
                <Bar dataKey="revenue" fill="#4ade80" name="Revenue" radius={[4, 4, 0, 0]}>
                  <LabelList
                    dataKey="revenue"
                    position="top"
                    formatter={(val: number) => formatPHP(val)}
                    style={{ fontSize: '10px', fill: '#64748b', fontWeight: 600 }}
                  />
                </Bar>
                {allExpenseCategoryKeys.map((cat, idx) => (
                  <Bar
                    key={`cat_${cat}`}
                    dataKey={`cat_${cat}`}
                    stackId="expenses"
                    fill={EXPENSE_CATEGORY_COLORS[idx % EXPENSE_CATEGORY_COLORS.length]}
                    name={`cat_${cat}`}
                    radius={[0, 0, 0, 0]}
                  >
                    <LabelList
                      dataKey={`cat_${cat}`}
                      position="inside"
                      formatter={(val: number) => val > 0 ? formatPHP(val) : ''}
                      style={{ fontSize: '9px', fill: '#fff', fontWeight: 600 }}
                    />
                  </Bar>
                ))}
                <Bar dataKey="laborExpenses" stackId="expenses" fill="#7c3aed" name="laborExpenses" radius={[4, 4, 0, 0]}>
                  <LabelList
                    dataKey="laborExpenses"
                    position="inside"
                    formatter={(val: number) => val > 0 ? formatPHP(val) : ''}
                    style={{ fontSize: '9px', fill: '#fff', fontWeight: 600 }}
                  />
                  <LabelList
                    dataKey="expenses"
                    position="top"
                    formatter={(val: number) => formatPHP(val)}
                    style={{ fontSize: '10px', fill: '#64748b', fontWeight: 600 }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Profit Trend</CardTitle>
            <CardDescription>Net Income Over Time</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={trendData} margin={{ top: 30, right: 20, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="profitGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4A6FA5" stopOpacity={0.85} />
                    <stop offset="100%" stopColor="#4A6FA5" stopOpacity={0.15} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis 
                  dataKey="month" 
                  tick={{ fontSize: 11, fill: "#94a3b8" }} 
                  axisLine={false} 
                  tickLine={false} 
                />
                <YAxis hide />
                <Tooltip 
                    formatter={(val) => formatPHP(Number(val))} 
                    contentStyle={customTooltipStyle}
                    itemStyle={customTooltipItemStyle}
                />
                <Area
                  type="linear"
                  dataKey="profit"
                  stroke="#4A6FA5"
                  strokeWidth={2.5}
                  fill="url(#profitGradient)"
                  name="Net Profit"
                  dot={{ r: 4, fill: "#1e3a5f", strokeWidth: 0 }}
                  activeDot={{ r: 6, fill: "#1e3a5f" }}
                  label={({ x, y, value }) => {
                    if (value === undefined || value === null) return null;
                    const formatted = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(value);
                    return (
                      <text
                        x={x}
                        y={y - 12}
                        textAnchor="middle"
                        fill="#1e3a5f"
                        fontSize={11}
                        fontWeight={600}
                      >
                        {formatted}
                      </text>
                    );
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Analysis Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader>
                <CardTitle>Top Revenue Sources</CardTitle>
                <CardDescription>Top 5 Clients by Revenue</CardDescription>
            </CardHeader>
            <CardContent>
                <ResponsiveContainer width="100%" height={350}>
                  {/* layout="vertical" makes the X-axis the value axis */}
                  <BarChart layout="vertical" data={topClientsData} margin={{ left: 20, right: 30 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                    
                    {/* MODIFIED: Added domain prop to create 20% padding at the end */}
                    <XAxis 
                      type="number" 
                      hide 
                      domain={[0, (dataMax: number) => (dataMax * 1.2)]} 
                    />
                    
                    <YAxis dataKey="name" type="category" width={100} tick={{fontSize: 12}} />
                    <Tooltip 
                        formatter={(value) => formatPHP(Number(value))} 
                        contentStyle={customTooltipStyle}
                        itemStyle={customTooltipItemStyle}
                    />
                    <Bar dataKey="value" fill="#6366f1" radius={[0, 4, 4, 0]} barSize={20}>
                          <LabelList 
                            dataKey="value" 
                            position="right" 
                            formatter={(val: number) => formatPHP(val)} 
                            style={{ fontSize: '12px', fill: 'var(--foreground)' }}
                          />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
                <CardTitle>Inventory Capital</CardTitle>
                <CardDescription>Value distribution by category</CardDescription>
            </CardHeader>
            <CardContent>
                <ResponsiveContainer width="100%" height={350}>
                <PieChart>
                    <Pie
                      data={inventoryChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={70}
                      outerRadius={110}
                      dataKey="value"
                      labelLine={{
                        stroke: "#94a3b8",
                        strokeWidth: 1,
                      }}
                      label={({ name, value, cx, cy, midAngle, outerRadius }) => {
                        const RADIAN = Math.PI / 180;
                        const radius = outerRadius + 30;
                        const x = cx + radius * Math.cos(-midAngle * RADIAN);
                        const y = cy + radius * Math.sin(-midAngle * RADIAN);
                        const formattedVal = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(value);
                        return (
                          <text
                            x={x}
                            y={y}
                            fill="#64748b"
                            textAnchor={x > cx ? "start" : "end"}
                            dominantBaseline="central"
                            fontSize={11}
                            fontWeight={500}
                          >
                            {`${name} ${formattedVal}`}
                          </text>
                        );
                      }}
                    >
                      {inventoryChartData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                          stroke="white"
                          strokeWidth={2}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => formatPHP(Number(value))}
                      contentStyle={customTooltipStyle}
                      itemStyle={customTooltipItemStyle}
                    />
                </PieChart>
                </ResponsiveContainer>
            </CardContent>
          </Card>
      </div>
      
      {/* Employee Attendance & Sold Items Performance */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">
        {/* Left Column: Employee Attendance */}
        <Card className="h-full flex flex-col">
          <CardHeader>
            <CardTitle>Employee Attendance & Hours</CardTitle>
            <CardDescription>Based on Tenure & Roster</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 overflow-auto max-h-[290px] [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b text-sm text-muted-foreground sticky top-0 bg-background/95 backdrop-blur z-10">
                    <th className="text-left py-3 font-medium">Employee</th>
                    <th className="text-right py-3 font-medium">Present</th>
                    <th className="text-right py-3 font-medium">Hours</th>
                    <th className="text-right py-3 font-medium">Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {employeeMetrics.length > 0 ? (
                    employeeMetrics.map((emp: any) => (
                      <tr key={emp.name} className="border-b hover:bg-muted/50 transition-colors">
                        <td className="py-3 font-medium text-sm flex items-center gap-2">
                          <UserCheck className="w-3.5 h-3.5 text-muted-foreground" />
                          {emp.name}
                        </td>
                        <td className="text-right py-3 text-xs">
                          {emp.daysPresent}/{emp.expectedDays}
                        </td>
                        <td className="text-right py-3 text-xs">
                           {emp.totalHours}
                        </td>
                        <td className="text-right py-3">
                          <div className="flex items-center justify-end gap-2">
                             <div className="w-16 h-1.5 bg-secondary rounded-full overflow-hidden">
                                  <div 
                                      className={`h-full ${emp.attendanceRate >= 90 ? 'bg-green-500' : emp.attendanceRate >= 75 ? 'bg-yellow-500' : 'bg-red-500'}`} 
                                      style={{ width: `${emp.attendanceRate}%` }} 
                                  />
                             </div>
                             <span className="text-xs font-medium">{emp.attendanceRate}%</span>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr><td colSpan={4} className="py-4 text-center text-muted-foreground text-sm">No data</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Right Column: Sold Items Performance */}
        <Card className="h-full flex flex-col">
          <CardHeader>
            <CardTitle>Sold Items Performance</CardTitle>
            <CardDescription>Top selling products by revenue</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 overflow-auto max-h-[290px] [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b text-sm text-muted-foreground sticky top-0 bg-background/95 backdrop-blur z-10">
                    <th className="text-left py-3 font-medium">Product Name</th>
                    <th className="text-right py-3 font-medium">Qty Sold</th>
                    <th className="text-right py-3 font-medium">Total Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {soldItemsList.length > 0 ? (
                    soldItemsList.map((item: any, idx: number) => (
                      <tr key={idx} className="border-b hover:bg-muted/50 transition-colors">
                          <td className="py-3 font-medium text-sm flex items-center gap-2">
                            <ShoppingBag className="w-3.5 h-3.5 text-muted-foreground" />
                            <span className="truncate max-w-[180px] sm:max-w-none" title={item.name}>
                                {item.name}
                            </span>
                          </td>
                          <td className="text-right py-3 text-xs">
                            {item.quantity} <span className="text-muted-foreground">{item.unit}</span>
                          </td>
                          <td className="text-right py-3 text-sm font-semibold">
                            {formatPHP(item.total)}
                          </td>
                      </tr>
                    ))
                  ) : (
                      <tr><td colSpan={3} className="py-4 text-center text-muted-foreground text-sm">No sales data for this period</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Dynamic Business Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Business Insights Summary</CardTitle>
          <CardDescription>Automated analysis of current period performance</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* 1. Key Achievements */}
            <div>
              <h3 className="font-semibold mb-3 text-green-700 dark:text-green-400 flex items-center gap-2">
                <ArrowUpRight className="w-4 h-4" /> Performance Highlights
              </h3>
              <ul className="space-y-2 text-sm text-foreground/70">
                <li className="flex gap-2">✓ <span className="font-medium">Profitability:</span> {profitMargin}% margin achieved this period.</li>
                <li className="flex gap-2">
                  ✓ <span className="font-medium">Revenue Growth:</span> 
                  <span className={revenueChange >= 0 ? "text-green-600 dark:text-green-400 ml-1" : "text-red-600 dark:text-red-400 ml-1"}>
                    ({revenueChange >= 0 ? "+" : "-"}{Math.abs(revenueChange).toFixed(1)}%)
                  </span> vs previous period.
                </li>
                <li className="flex gap-2">✓ <span className="font-medium">Attendance:</span> {employeeMetrics.filter((e:any) => e.attendanceRate >= 95).length} employees have perfect or near-perfect attendance.</li>
                {totalProfit > prevProfit && (
                    <li className="flex gap-2">✓ <span className="font-medium">Net Income:</span> Surpassed previous period's profit by {formatPHP(totalProfit - prevProfit)}.</li>
                )}
              </ul>
            </div>

            {/* 2. Areas to Monitor */}
            <div>
              <h3 className="font-semibold mb-3 text-orange-700 dark:text-orange-400 flex items-center gap-2">
                <Filter className="w-4 h-4" /> Operational Attention
              </h3>
              <ul className="space-y-2 text-sm text-foreground/70">
                {pendingInvoicesCount > 0 ? (
                    <li className="text-orange-800 dark:text-orange-300 font-medium">• {pendingInvoicesCount} invoices ({formatPHP(filteredInvoices.filter((i:any) => i.status === 'pending').reduce((a:number, b:any) => a + Number(b.amount), 0))}) currently pending payment.</li>
                ) : (
                    <li>• No pending invoices; collections are up to date.</li>
                )}
                
                {data.inventory.filter((i:any) => i.quantity <= i.min_stock).length > 0 && (
                    <li className="text-red-700 dark:text-red-400 font-medium">• {data.inventory.filter((i:any) => i.quantity <= i.min_stock).length} inventory items are at or below minimum stock levels.</li>
                )}

                {expenseChange !== 0 && (
                    <li>
                      • Operational expenses 
                      <span className={expenseChange > 0 ? "text-red-600 dark:text-red-400 mx-1" : "text-green-600 dark:text-green-400 mx-1"}>
                        ({expenseChange > 0 ? "+" : "-"}{Math.abs(expenseChange).toFixed(1)}%)
                      </span> 
                      compared to the previous period.
                    </li>
                )}

                {employeeMetrics.some((e:any) => e.attendanceRate < 80) && (
                    <li>• Low attendance rates (&lt;80%) detected for {employeeMetrics.filter((e:any) => e.attendanceRate < 80).length} employee(s).</li>
                )}
              </ul>
            </div>

            {/* 3. Recommended Actions */}
            <div>
              <h3 className="font-semibold mb-3 text-blue-700 dark:text-blue-400 flex items-center gap-2">
                <TrendingUp className="w-4 h-4" /> Strategic Recommendations
              </h3>
              <ul className="space-y-2 text-sm text-foreground/70">
                {pendingInvoicesCount > 3 ? (
                    <li className="font-medium text-blue-800 dark:text-blue-300">→ Prioritize collection for {topPendingInvoices.length} high-value outstanding accounts.</li>
                ) : (
                    <li>→ Explore new client acquisition to further increase revenue.</li>
                )}

                {data.inventory.some((i:any) => i.quantity <= i.min_stock) && (
                    <li className="font-medium text-blue-800 dark:text-blue-300">→ Immediate restock required for critical inventory categories.</li>
                )}

                {profitMarginNum < targetMargin ? (
                    <li>→ Review expense categories to improve margin to target ({targetMargin}%).</li>
                ) : (
                    <li>→ Current margins are healthy (above target); consider reinvesting surplus.</li>
                )}

                {employeeMetrics.some((e:any) => e.attendanceRate < 75) && (
                    <li>→ Schedule check-ins for employees with frequent absences/schedule deviations.</li>
                )}
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
      
    </div>
  )
}