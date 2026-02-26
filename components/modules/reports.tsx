"use client"

import { useState, useEffect, useRef } from "react"
// REMOVED: import { supabase } from "@/lib/supabase"
// ADDED: Import dummy data generator
import { generateDummyData } from "@/lib/dummyData" 
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { 
  BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LabelList 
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
  UserCheck,
  Calendar as CalendarIcon,
  ShoppingBag,
  Download,
  Printer
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { 
  Tooltip as ShadTooltip, 
  TooltipContent, 
  TooltipProvider, 
  TooltipTrigger 
} from "@/components/ui/tooltip"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { format } from "date-fns"
import { DateRange } from "react-day-picker"
import { cn } from "@/lib/utils"
import { motion, Variants, AnimatePresence } from "framer-motion"

// --- Print stylesheet logic ---
const PRINT_STYLE_ID = "report-print-styles";
function ensurePrintStyles() {
  if (document.getElementById(PRINT_STYLE_ID)) return;
  const s = document.createElement("style");
  s.id = PRINT_STYLE_ID;
  s.textContent = `
    @media print {
      html, body {
        margin: 0 !important;
        padding: 0 !important;
        background: #fff !important;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      body > * { display: none !important; }
      #__report_print_clone__ {
        display: block !important;
        position: absolute !important;
        top: 0 !important;
        left: 0 !important;
        width: 100% !important;
        margin: 0 !important;
        box-shadow: none !important;
        background: transparent !important;
        padding: 0 !important;
        box-sizing: border-box !important;
      }
      #__report_print_clone__ .pdf-page {
        page-break-after: always !important;
        break-after: page !important;
        page-break-inside: avoid !important;
        box-shadow: none !important;
        margin: 0 !important;
        height: 297mm !important; 
        max-height: 297mm !important;
      }
      #__report_print_clone__ .pdf-page:last-child {
        page-break-after: auto !important;
        break-after: auto !important;
      }
      #__report_print_clone__ .print-grey-row {
        background-color: #f3f4f6 !important;
      }
      @page { size: A4 portrait; margin: 0; }
    }
  `;
  document.head.appendChild(s);
}

function handlePrint(sourceId: string) {
  ensurePrintStyles();
  const src = document.getElementById(sourceId);
  if (!src) return;
  const clone = src.cloneNode(true) as HTMLElement;
  clone.id = "__report_print_clone__";
  clone.removeAttribute("data-source-id");
  document.body.appendChild(clone);
  requestAnimationFrame(() => {
    window.print();
    const done = () => {
      clone.remove();
      window.removeEventListener("afterprint", done);
    };
    window.addEventListener("afterprint", done);
    setTimeout(() => clone.remove(), 2000); 
  });
}

// --- Animation Variants ---
const backdropVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

const modalVariants: Variants = {
  hidden: { opacity: 0, scale: 0.95, y: 20 },
  visible: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.2 } },
  exit: { opacity: 0, scale: 0.95, y: 20, transition: { duration: 0.1 } },
};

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
    payroll: [],
    purchaseOrders: [] 
  })
  const [loading, setLoading] = useState(true)
  const [dateRange, setDateRange] = useState("6months") 
  const [showReportPreview, setShowReportPreview] = useState(false)
  const [pageGroups, setPageGroups] = useState<number[][]>([])
  const sectionRefs = useRef<(HTMLDivElement | null)[]>([])
  const measureContainerRef = useRef<HTMLDivElement>(null)
  
  const [targetMargin, setTargetMargin] = useState<number>(20) 
  const [isEditingTarget, setIsEditingTarget] = useState(false)
  const [tempTarget, setTempTarget] = useState<string>("20")
  const [salesTarget, setSalesTarget] = useState<number>(100000)

  const [companyInfo, setCompanyInfo] = useState({
    company_name: "",
    address: "",
    proprietor: "",
    tin: "",
  })

  const today = new Date()
  const lastMonth = new Date(new Date().setMonth(today.getMonth() - 1))
  
  const [customDateRange, setCustomDateRange] = useState<DateRange | undefined>({
    from: lastMonth,
    to: today,
  })

  // 2. Data Fetching - MODIFIED TO USE DUMMY DATA
  useEffect(() => {
    async function loadReportData() {
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 800));

        const dummy = generateDummyData();
        
        // --- Synthesize missing relational data based on dummy data ---
        
        // 1. Clients
        const syntheticClients = [
            { id: 'c1', name: 'Acme Corp' },
            { id: 'c2', name: 'Global Tech Solutions' },
            { id: 'c3', name: 'Local Coffee Shop' },
            { id: 'c4', name: 'Jane Doe Enterprise' },
        ];

        // 2. Invoice Items (for "Sold Items" table)
        // Create random items for each invoice to populate the graph
        const syntheticInvoiceItems: any[] = [];
        dummy.invoices.forEach((inv: any) => {
             syntheticInvoiceItems.push({ 
                invoice_id: inv.id, 
                name: 'Consulting Service', 
                quantity: 1, 
                total: Number(inv.amount) * 0.7, 
                unit: 'hr' 
             });
             syntheticInvoiceItems.push({ 
                invoice_id: inv.id, 
                name: 'Product Support', 
                quantity: 1, 
                total: Number(inv.amount) * 0.3, 
                unit: 'session' 
             });
        });

        // 3. Attendance (for "Attendance" table)
        // Generate dummy attendance for active employees for the current month
        const syntheticAttendance: any[] = [];
        const currentYear = new Date().getFullYear();
        const currentMonth = new Date().getMonth() + 1;
        
        dummy.employees.forEach((emp: any) => {
            if (emp.status === 'active') {
                for (let day = 1; day <= 20; day++) {
                     // 80% chance of being present
                     if (Math.random() > 0.2) {
                         const dayStr = day.toString().padStart(2, '0');
                         const monthStr = currentMonth.toString().padStart(2, '0');
                         syntheticAttendance.push({
                             employee_id: emp.id,
                             date: `${currentYear}-${monthStr}-${dayStr}`,
                             status: 'present',
                             time_in: '09:00',
                             time_out: '17:00',
                             breaks: [] // assuming no breaks for simplicity
                         });
                     }
                }
            }
        });

        setData({
            invoices: dummy.invoices || [],
            invoiceItems: syntheticInvoiceItems,
            expenses: dummy.expenses || [],
            employees: dummy.employees || [],
            inventory: dummy.inventory || [],
            attendance: syntheticAttendance,
            clients: syntheticClients,
            payroll: dummy.payroll || [],
            purchaseOrders: [] // Empty in dummy data
        })

        if (dummy.settings) {
            // Dummy settings is a single object { key: 'monthly_sales_target', value: '150000' }
            setSalesTarget(Number(dummy.settings.value))
            // Default target margin since it's missing in dummy
            setTargetMargin(20) 
            setTempTarget("20")
        }

        // Set default company info 
        if (dummy.companyInfo) {
            setCompanyInfo(dummy.companyInfo);
        }

        setLoading(false)
    }
    loadReportData()
  }, [])

  useEffect(() => {
    if (!showReportPreview) {
      setPageGroups([])
      return
    }
    const timer = setTimeout(() => {
      const container = measureContainerRef.current
      if (!container) return

      const mmToPx = container.offsetWidth / 210
      const pageHeightPx    = Math.round(297 * mmToPx)
      const paddingTopPx    = Math.round(20  * mmToPx)
      const paddingBottomPx = Math.round(14  * mmToPx)
      const footerHeightPx  = Math.round(14  * mmToPx) + 36 
      const availablePx     = pageHeightPx - paddingTopPx - paddingBottomPx - footerHeightPx

      const groups: number[][] = []
      let currentGroup: number[] = []
      let currentHeight = 0

      sectionRefs.current.forEach((ref, idx) => {
        if (!ref) return
        const h = ref.offsetHeight
        if (currentGroup.length > 0 && currentHeight + h > availablePx) {
          groups.push([...currentGroup])
          currentGroup = [idx]
          currentHeight = h
        } else {
          currentGroup.push(idx)
          currentHeight += h
        }
      })

      if (currentGroup.length > 0) groups.push([...currentGroup])
      setPageGroups(groups)
    }, 80)

    return () => clearTimeout(timer)
  }, [showReportPreview])
  
  const handleSaveTarget = async () => {
    const val = parseFloat(tempTarget)
    if (isNaN(val)) return

    setTargetMargin(val)
    setIsEditingTarget(false)
    
    // REMOVED SUPABASE SAVE
    console.log("Local Update: Target margin set to", val)
  }

  const formatPHP = (amount: number) => {
    return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount)
  }

  const formatPdfCurrency = (amount: number) => {
    return "₱ " + new Intl.NumberFormat('en-PH', { 
        minimumFractionDigits: 2, 
        maximumFractionDigits: 2 
    }).format(amount)
  }

  const getDateRangeBounds = () => {
    const now = new Date()
    let start = new Date(0) 
    let end = new Date()    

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

  const filteredPayroll = data.payroll.filter((p: any) => {
    const d = new Date(p.payment_date || p.created_at)
    return p.status === 'paid' && d >= currentStart && d <= currentEnd
  })

  // Filter Purchase Orders
  const filteredPurchaseOrders = data.purchaseOrders.filter((po: any) => {
    const d = new Date(po.date)
    return d >= currentStart && d <= currentEnd && (po.status === 'approved' || po.status === 'completed')
  })

  // KPI Calculations (Current Period)
  const totalRevenue = filteredInvoices
    .filter((i:any) => i.status === 'paid')
    .reduce((acc: number, curr: any) => acc + Number(curr.amount), 0)
  
  const opExpenses = filteredExpenses
    .filter((e:any) => e.status === 'approved')
    .reduce((acc: number, curr: any) => acc + Number(curr.amount), 0)

  const laborExpenses = filteredPayroll
    .reduce((acc: number, curr: any) => acc + Number(curr.net_pay), 0)

  // Calculate Purchase Order Expenses
  const poExpenses = filteredPurchaseOrders
    .reduce((acc: number, curr: any) => acc + Number(curr.amount), 0)

  // Combined Total Expenses
  const totalExpenses = opExpenses + laborExpenses + poExpenses

  const totalProfit = totalRevenue - totalExpenses
  
  const profitMarginNum = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0
  const profitMargin = profitMarginNum.toFixed(1)

  const paidInvoicesCount = filteredInvoices.filter((inv: any) => inv.status === 'paid').length
  const pendingInvoicesCount = filteredInvoices.filter((inv: any) => inv.status === 'pending').length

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

  const prevPOExpenses = data.purchaseOrders
    .filter((po: any) => {
        const d = new Date(po.date)
        return d >= prevStart && d < prevEnd && (po.status === 'approved' || po.status === 'completed')
    })
    .reduce((acc: number, curr: any) => acc + Number(curr.amount), 0)

  const prevExpenses = prevOpExpenses + prevPayroll + prevPOExpenses

  const prevProfit = prevRevenue - prevExpenses

  const calculateChangeAmount = (current: number, previous: number) => {
    if (previous === 0) return current > 0 ? 100 : 0
    return ((current - previous) / previous) * 100
  }

  const revenueChange = calculateChangeAmount(totalRevenue, prevRevenue)
  const expenseChange = calculateChangeAmount(totalExpenses, prevExpenses)
  const profitChange = calculateChangeAmount(totalProfit, prevProfit)

  const clientFirstSeen: Record<string, number> = {};
  const sortedAllInvoices = [...data.invoices].sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
  sortedAllInvoices.forEach((inv: any) => {
    const clientId = inv.client_id || inv.clientId || inv.client;
    if (clientId && !clientFirstSeen[clientId]) {
      clientFirstSeen[clientId] = new Date(inv.date).getTime();
    }
  });

  const currentActiveClients = new Set<string>();
  const currentClientFrequency: Record<string, number> = {};
  
  filteredInvoices.forEach((inv: any) => {
    const clientId = inv.client_id || inv.clientId || inv.client;
    if (clientId) {
        currentActiveClients.add(clientId);
        currentClientFrequency[clientId] = (currentClientFrequency[clientId] || 0) + 1;
    }
  });

  const newAccountsCount = Array.from(currentActiveClients).filter(clientId => {
      const firstSeenTime = clientFirstSeen[clientId];
      return firstSeenTime >= currentStart.getTime() && firstSeenTime <= currentEnd.getTime();
  }).length;

  const repeatClients = Object.values(currentClientFrequency).filter(count => count > 1).length;
  // const repeatPurchaseRate = currentActiveClients.size > 0 ? (repeatClients / currentActiveClients.size) * 100 : 0;

  const prevActiveClients = new Set<string>();
  data.invoices.forEach((inv: any) => {
    const d = new Date(inv.date).getTime();
    if (d >= prevStart.getTime() && d < prevEnd.getTime()) {
       const clientId = inv.client_id || inv.clientId || inv.client;
       if (clientId) prevActiveClients.add(clientId);
    }
  });

  let lostClients = 0;
  prevActiveClients.forEach(id => {
      if (!currentActiveClients.has(id)) lostClients++;
  });
  // const churnRate = prevActiveClients.size > 0 ? (lostClients / prevActiveClients.size) * 100 : 0;
  
  const targetAchievement = salesTarget > 0 ? Math.min((totalRevenue / salesTarget) * 100, 100) : 0;

  const validInvoiceIds = new Set(
    filteredInvoices
      .filter((inv: any) => inv.status === 'paid')
      .map((inv: any) => inv.id)
  );

  const soldItemsMap = data.invoiceItems.reduce((acc: any, item: any) => {
    if (validInvoiceIds.has(item.invoice_id)) {
        const key = item.name; 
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

  const allExpenseCategoryKeys = Array.from(
    new Set(
      filteredExpenses
        .filter((e: any) => e.status === 'approved')
        .map((e: any) => (e.category || 'Uncategorized') as string)
    )
  ).sort() as string[]

  type MonthStat = { revenue: number; expenses: number; opExpenses: number; laborExpenses: number; poExpenses: number; profit: number; [key: string]: number }
  const monthlyStats: Record<string, MonthStat> = {}

  const getMonthYear = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('default', { month: 'short', year: 'numeric' })
  }

  const ensureMonth = (key: string) => {
    if (!monthlyStats[key]) {
      const base: MonthStat = { revenue: 0, expenses: 0, opExpenses: 0, laborExpenses: 0, poExpenses: 0, profit: 0 }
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

  filteredPurchaseOrders.forEach((po: any) => {
      const monthYear = getMonthYear(po.date)
      ensureMonth(monthYear)
      const amt = Number(po.amount)
      monthlyStats[monthYear].expenses += amt
      monthlyStats[monthYear].poExpenses = (monthlyStats[monthYear].poExpenses || 0) + amt
      monthlyStats[monthYear].profit -= amt
  })

  const trendData = Object.keys(monthlyStats)
    .map(month => ({
      month,
      revenue: monthlyStats[month].revenue,
      expenses: monthlyStats[month].expenses,
      opExpenses: monthlyStats[month].opExpenses,
      laborExpenses: monthlyStats[month].laborExpenses,
      poExpenses: monthlyStats[month].poExpenses,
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

  const expensesByCategoryMap = filteredExpenses.reduce((acc: any, exp: any) => {
    if (exp.status === 'approved') {
        const cat = exp.category || "Uncategorized"
        acc[cat] = (acc[cat] || 0) + Number(exp.amount)
    }
    return acc
  }, {})

  const detailedFinancialData = [
    { name: "Total Revenue", value: totalRevenue, fill: "#10b981" }, 
    ...(laborExpenses > 0 ? [{ name: "Payroll / Labor", value: laborExpenses, fill: "#6366f1" }] : []), 
    ...(poExpenses > 0 ? [{ name: "Purchase Orders", value: poExpenses, fill: "#f59e0b" }] : []), // Amber for POs
    ...Object.keys(expensesByCategoryMap).map((cat, idx) => ({
      name: cat,
      value: expensesByCategoryMap[cat],
      fill: EXPENSE_CATEGORY_COLORS[idx % EXPENSE_CATEGORY_COLORS.length]
    }))
  ].sort((a, b) => b.value - a.value);

  const calculateHours = (start: string, end: string, breaks: any[]) => {
    if(!start || !end) return 0;
    
    const d1 = new Date(`1970-01-01T${start}`);
    const d2 = new Date(`1970-01-01T${end}`);
    let diffMs = d2.getTime() - d1.getTime();

    if (Array.isArray(breaks) && breaks.length > 0) {
        breaks.forEach(brk => {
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
  // Helper to force YYYY-MM-DD strings into local timezone midnights
  const parseDateLocal = (dateStr: string) => {
    if (!dateStr) return new Date();
    const [y, m, d] = dateStr.split('T')[0].split('-').map(Number);
    return new Date(y, m - 1, d); 
  };

 const employeeMetrics = data.employees
  .filter((e: any) => !e.archived && e.status === 'active')
  .map((emp: any) => {
    let workDaysConfig: any = {};
    try {
         workDaysConfig = typeof emp.work_days === 'string' ? JSON.parse(emp.work_days) : emp.work_days;
    } catch(e) { workDaysConfig = {} }
    if(!workDaysConfig) workDaysConfig = {};

    // 1. Set strict boundaries for the Report Range
    const reportStart = new Date(currentStart);
    reportStart.setHours(0,0,0,0);
    const reportEnd = new Date(currentEnd);
    reportEnd.setHours(23,59,59,999);

    // 2. Safely parse Employee start/end dates locally
    const empStart = emp.start_date ? parseDateLocal(emp.start_date) : new Date(0); 
    const empEnd = emp.end_date ? parseDateLocal(emp.end_date) : new Date("2100-01-01");
    empEnd.setHours(23,59,59,999);

    // 3. Establish strict calculation boundaries
    const calcStart = new Date(Math.max(reportStart.getTime(), empStart.getTime()));
    calcStart.setHours(0,0,0,0); 
    
    const now = new Date();
    const effectiveEndLimit = new Date(Math.min(reportEnd.getTime(), empEnd.getTime(), now.getTime()));
    const calcEnd = new Date(effectiveEndLimit);
    calcEnd.setHours(23,59,59,999);

    let expectedDays = 0;
    
    // In dummy mode, we might not have detailed work configs, so we assume 5 days a week for estimation if config is empty
    if (Object.keys(workDaysConfig).length === 0) {
        workDaysConfig = { monday: true, tuesday: true, wednesday: true, thursday: true, friday: true };
    }

    if (calcStart <= calcEnd) {
        let loopDate = new Date(calcStart);
        const loopEndDate = new Date(calcEnd);

        while (loopDate <= loopEndDate) {
            const dayName = loopDate.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
            if (workDaysConfig[dayName] === true) {
                expectedDays++;
            }
            loopDate.setDate(loopDate.getDate() + 1);
        }
    }

    // 4. Safely parse the attendance records locally!
    const empAttendance = data.attendance.filter((att: any) => {
        const d = parseDateLocal(att.date);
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

    const calcStartStr = calcStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const calcEndStr = calcEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    
    // Safely parse tooltip dates locally too
    const workedDates = empAttendance
      .map((att: any) => parseDateLocal(att.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }))
      .filter((value: any, index: any, self: any) => self.indexOf(value) === index); 

    return {
      name: emp.name || emp.full_name,
      daysPresent,
      expectedDays,
      totalHours: totalHours.toFixed(2), 
      attendanceRate: Math.min(100, attendanceRate),
      calcStart: calcStartStr,
      calcEnd: calcEndStr,
      workedDates
    }
  })
  .sort((a: any, b: any) => b.attendanceRate - a.attendanceRate)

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
    // Dummy inventory might not have category, default to 'General'
    const cat = item.category || 'General';
    const value = item.quantity * item.price
    acc[cat] = (acc[cat] || 0) + value
    return acc
  }, {})
  
  const rawInventoryChartData = Object.keys(inventoryByCategory)
    .map(cat => ({
      name: cat,
      value: inventoryByCategory[cat]
    }))
    .filter(item => item.value > 0)
    .sort((a, b) => b.value - a.value);

  const totalInventoryValue = rawInventoryChartData.reduce((sum, item) => sum + item.value, 0);

  const inventoryChartData = rawInventoryChartData.map(item => ({
    ...item,
    percent: totalInventoryValue > 0 ? ((item.value / totalInventoryValue) * 100).toFixed(1) : "0.0"
  }));

  const topPendingInvoices = filteredInvoices
        .filter((i: any) => i.status === 'pending')
        .sort((a: any, b: any) => Number(b.amount) - Number(a.amount))
        .slice(0, 5);

  const COLORS = ["#4DB6AC", "#5C85D6", "#B0BEC5", "#4A90A4", "#7986CB"]
  
  const customTooltipStyle = {
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0', 
    color: '#1e293b',
    borderRadius: 'calc(var(--radius) - 2px)',
    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)'
  }

  const customTooltipItemStyle = {
      color: '#1e293b' 
  }

  const dateOptions: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' }
  let formalPeriod = "All Time"
  const { start: printStart, end: printEnd } = getDateRangeBounds()

  if (dateRange === "custom") {
      if (customDateRange?.from && customDateRange?.to) {
          formalPeriod = `${format(printStart, "MMM dd, yyyy")} - ${format(printEnd, "MMM dd, yyyy")}`
      } else if (customDateRange?.from) {
          formalPeriod = `Since ${format(printStart, "MMM dd, yyyy")}`
      } else {
          formalPeriod = "Custom Range"
      }
  } else if (dateRange === "6months") {
      formalPeriod = "Last 6 Months"
  } else if (dateRange === "3months") {
      formalPeriod = "Last 3 Months"
  } else if (dateRange === "1month") {
      formalPeriod = "Last Month"
  }

  const allPendingInvoices = filteredInvoices
      .filter((i: any) => i.status === 'pending')
      .sort((a: any, b: any) => Number(b.amount) - Number(a.amount))
  
  const totalPendingAmount = allPendingInvoices.reduce((acc: number, curr: any) => acc + Number(curr.amount), 0);

  const allRevenueSources = Object.keys(clientRevenue)
      .map(client => ({ name: client, value: clientRevenue[client] }))
      .sort((a, b) => b.value - a.value)

  const expensesByCategoryPreview = filteredExpenses.reduce((acc: any, exp: any) => {
      const cat = exp.category || "Uncategorized"
      acc[cat] = (acc[cat] || 0) + Number(exp.amount)
      return acc
  }, {})

  if (laborExpenses > 0) {
      expensesByCategoryPreview["Payroll / Salaries"] = laborExpenses
  }

  if (poExpenses > 0) {
      expensesByCategoryPreview["Purchase Orders"] = poExpenses
  }

  const allExpenseCategories = Object.keys(expensesByCategoryPreview)
      .map(cat => ({ name: cat, value: expensesByCategoryPreview[cat] }))
      .sort((a, b) => b.value - a.value)

  const totalExpensesValue = totalExpenses 

  const sanitizeFileName = (str: string): string =>
  (str || "")
    .replace(/[/\\?%*:|"<>]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  const handleExportReport = () => {
    const element = document.getElementById("report-modal-content");
    if (!element) return;

    const safeCompanyName = sanitizeFileName(
      companyInfo.company_name || "Company"
    );

    const finalFileName = `${safeCompanyName}-PerformanceReport-${new Date()
      .toISOString()
      .split("T")[0]}`;

    const printContents = element.innerHTML;

    const iframe = document.createElement("iframe");
    iframe.style.position = "absolute";
    iframe.style.width = "210mm"; 
    iframe.style.height = "0px";
    iframe.style.border = "none";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(`
        <html>
          <head>
            <title>${finalFileName}</title>
            <script src="https://cdn.tailwindcss.com"></script>
            <script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js"></script>
            <style>
              body {
                margin: 0;
                padding: 0;
                background: #ffffff;
              }
              @page {
                size: A4 portrait;
                margin: 0;
              }
              #report-modal-content {
                width: 210mm;
              }
              #report-modal-content .pdf-page {
                margin: 0 !important;
                padding: 20mm 18mm 14mm !important;
                box-shadow: none !important;
                height: 296mm !important; 
                max-height: 296mm !important;
                overflow: hidden !important; 
                page-break-after: always !important;
                page-break-inside: avoid !important;
                box-sizing: border-box !important;
              }
              #report-modal-content .pdf-page:last-child {
                page-break-after: auto !important;
              }
              .print-grey-row {
                background-color: #f3f4f6 !important;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }
            </style>
          </head>
          <body>
            <div id="report-modal-content">
               ${printContents}
            </div>
            <script>
              window.onload = function() {
                const element = document.getElementById('report-modal-content');
                const opt = {
                  margin: 0,
                  filename: '${finalFileName}.pdf',
                  image: { type: 'jpeg', quality: 0.98 },
                  html2canvas: { scale: 2, scrollY: 0 },
                  jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
                  pagebreak: { mode: ['css'] } 
                };
                html2pdf().set(opt).from(element).save();
              };
            </script>
          </body>
        </html>
      `);
      doc.close();

      setTimeout(() => {
        document.body.removeChild(iframe);
      }, 8000); 
    }
  };

  
  const reportSections: React.ReactNode[] = [

    <div key="header" className="flex justify-between items-start" style={{ paddingBottom: "8mm" }}>
      <div style={{ width: "50%" }}>
        <h1 className="font-bold" style={{ fontSize: "16pt", lineHeight: "1.2", marginBottom: "4px" }}>
          {companyInfo.company_name || "Company Name"}
        </h1>
      </div>
      <div className="text-right" style={{ width: "50%" }}>
        <h2 style={{ fontSize: "16pt", fontWeight: "bold", lineHeight: "1.2", marginBottom: "4px" }}>
          Performance Report
        </h2>
        <table style={{ fontSize: "10pt", float: "right", border: "none", marginTop: "4px" }}>
          <tbody>
            <tr>
              <td className="font-bold" style={{ paddingRight: "12px", textAlign: "left", border: "none" }}>Period:</td>
              <td style={{ textAlign: "right", border: "none", minWidth: "140px" }}>{formalPeriod}</td>
            </tr>
            <tr>
              <td className="font-bold" style={{ paddingRight: "12px", textAlign: "left", border: "none" }}>Date:</td>
              <td style={{ textAlign: "right", border: "none" }}>{format(new Date(), "MMM dd, yyyy")}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>,

    <div key="financial" style={{ paddingBottom: "6mm" }}>
      <h3 className="font-bold text-[12pt] mb-2">FINANCIAL OVERVIEW</h3>
      <table className="w-full text-[9pt] border-collapse border border-black">
        <thead>
          <tr className="border-b-2 border-black bg-white">
            <th className="font-bold text-left p-[5px] border-r border-black w-[70%]">METRIC</th>
            <th className="font-bold text-right p-[5px] border-black w-[30%]">VALUE</th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-black">
            <td className="font-bold p-[5px] border-r border-black">Total Revenue</td>
            <td className="text-right p-[5px]">{formatPdfCurrency(totalRevenue)}</td>
          </tr>
          <tr className="print-grey-row bg-[#f3f4f6] border-b border-black">
            <td className="font-bold p-[5px] border-r border-black">Total Expenses</td>
            <td className="text-right p-[5px]">{formatPdfCurrency(totalExpenses)}</td>
          </tr>
          <tr className="border-b border-black">
            <td className="font-bold p-[5px] border-r border-black">Net Profit</td>
            <td className="text-right p-[5px]">{formatPdfCurrency(totalProfit)}</td>
          </tr>
          <tr className="print-grey-row bg-[#f3f4f6]">
            <td className="font-bold p-[5px] border-r border-black">Profit Margin</td>
            <td className="text-right p-[5px]">
                {profitMargin}%
                <span className="text-[7pt] text-gray-600 block">(Target: {targetMargin}%)</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>,

    <div key="sales-performance" style={{ paddingBottom: "6mm" }}>
      <h3 className="font-bold text-[12pt] mb-2">SALES PERFORMANCE</h3>
      <table className="w-full text-[9pt] border-collapse border border-black">
        <thead>
          <tr className="border-b-2 border-black bg-white">
            <th className="font-bold text-left p-[5px] border-r border-black w-[70%]">METRIC</th>
            <th className="font-bold text-right p-[5px] border-black w-[30%]">VALUE</th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-black">
            <td className="p-[5px] border-r border-black">Sales Target Achievement</td>
            <td className="text-right p-[5px]">{targetAchievement.toFixed(1)}% <span className="text-[7pt] text-gray-600 block">(Target: {formatPdfCurrency(salesTarget)})</span></td>
          </tr>
          <tr className="print-grey-row bg-[#f3f4f6] border-b border-black">
            <td className="p-[5px] border-r border-black">Repeat Purchases</td>
            <td className="text-right p-[5px]">{repeatClients}</td>
          </tr>
          <tr className="border-b border-black">
            <td className="p-[5px] border-r border-black">Churned Clients</td>
            <td className="text-right p-[5px]">{lostClients}</td>
          </tr>
          <tr className="print-grey-row bg-[#f3f4f6]">
            <td className="p-[5px] border-r border-black">New Accounts Acquired</td>
            <td className="text-right p-[5px]">{newAccountsCount}</td>
          </tr>
        </tbody>
      </table>
    </div>,

    <div key="operational" style={{ paddingBottom: "6mm" }}>
      <h3 className="font-bold text-[12pt] mb-2">OPERATIONAL METRICS</h3>
      <table className="w-full text-[9pt] border-collapse border border-black">
        <thead>
          <tr className="border-b-2 border-black bg-white">
            <th className="font-bold text-left p-[5px] border-r border-black">OPERATIONAL METRIC</th>
            <th className="font-bold text-right p-[5px] border-r border-black">COUNT / VALUE</th>
            <th className="font-bold text-center p-[5px] border-black">STATUS</th>
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-black">
            <td className="p-[5px] border-r border-black">Invoices Issued</td>
            <td className="text-right p-[5px] border-r border-black">{filteredInvoices.length}</td>
            <td className="text-center p-[5px]">100% Volume</td>
          </tr>
          <tr className="print-grey-row bg-[#f3f4f6] border-b border-black">
            <td className="p-[5px] border-r border-black">Paid Invoices</td>
            <td className="text-right p-[5px] border-r border-black">
              {paidInvoicesCount} ({((paidInvoicesCount / (filteredInvoices.length || 1)) * 100).toFixed(1)}%)
            </td>
            <td className="text-center p-[5px]">Completed</td>
          </tr>
          <tr className="border-b border-black">
            <td className="p-[5px] border-r border-black">Pending Invoices</td>
            <td className="text-right p-[5px] border-r border-black">
              {pendingInvoicesCount} ({((pendingInvoicesCount / (filteredInvoices.length || 1)) * 100).toFixed(1)}%)
            </td>
            <td className="text-center p-[5px]">Action Required</td>
          </tr>
          <tr className="print-grey-row bg-[#f3f4f6] border-b border-black">
            <td className="p-[5px] border-r border-black">Expense Claims (Approved)</td>
            <td className="text-right p-[5px] border-r border-black">{filteredExpenses.length}</td>
            <td className="text-center p-[5px]">Processed</td>
          </tr>
          <tr className="border-b border-black">
            <td className="p-[5px] border-r border-black">Payroll Records (Paid)</td>
            <td className="text-right p-[5px] border-r border-black">{filteredPayroll.length}</td>
            <td className="text-center p-[5px]">Processed</td>
          </tr>
          <tr className="print-grey-row bg-[#f3f4f6]">
            <td className="p-[5px] border-r border-black">Purchase Orders (Processed)</td>
            <td className="text-right p-[5px] border-r border-black">{filteredPurchaseOrders.length}</td>
            <td className="text-center p-[5px]">Processed</td>
          </tr>
        </tbody>
      </table>
    </div>,

    <div key="attendance" style={{ paddingBottom: "6mm" }}>
      <h3 className="font-bold text-[12pt] mb-2">EMPLOYEE ATTENDANCE & HOURS</h3>
      <table className="w-full text-[9pt] border-collapse border border-black">
        <thead>
          <tr className="border-b-2 border-black bg-white">
            <th className="font-bold text-left p-[5px] border-r border-black">EMPLOYEE</th>
            <th className="font-bold text-left p-[5px] border-r border-black">DAYS PRESENT</th>
            <th className="font-bold text-right p-[5px] border-r border-black">TOTAL HOURS</th>
            <th className="font-bold text-center p-[5px] border-black">ATTENDANCE RATE</th>
          </tr>
        </thead>
        <tbody>
          {employeeMetrics.slice(0, 15).map((e: any, i: number) => (
            <tr key={i} className={`border-b border-black ${i % 2 !== 0 ? 'print-grey-row bg-[#f3f4f6]' : ''}`}>
              <td className="p-[5px] border-r border-black">{e.name}</td>
              <td className="p-[5px] border-r border-black">{e.daysPresent} days</td>
              <td className="text-right p-[5px] border-r border-black">{e.totalHours} hrs</td>
              <td className="text-center p-[5px]">{e.attendanceRate}%</td>
            </tr>
          ))}
          {employeeMetrics.length === 0 && (
            <tr>
              <td colSpan={4} className="p-[5px] text-center text-gray-500 italic">No attendance data found for this period.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>,

    <div key="sold-items" style={{ paddingBottom: "6mm" }}>
      <h3 className="font-bold text-[12pt] mb-2">SOLD ITEMS PERFORMANCE</h3>
      <table className="w-full text-[9pt] border-collapse border border-black">
        <thead>
          <tr className="border-b-2 border-black bg-white">
            <th className="font-bold text-left p-[5px] border-r border-black">PRODUCT NAME</th>
            <th className="font-bold text-right p-[5px] border-r border-black">QTY SOLD</th>
            <th className="font-bold text-right p-[5px] border-black">TOTAL REVENUE</th>
          </tr>
        </thead>
        <tbody>
          {soldItemsList.map((item: any, i: number) => (
            <tr key={i} className={`border-b border-black ${i % 2 !== 0 ? 'print-grey-row bg-[#f3f4f6]' : ''}`}>
              <td className="p-[5px] border-r border-black">{item.name}</td>
              <td className="text-right p-[5px] border-r border-black">{item.quantity} {item.unit}</td>
              <td className="text-right p-[5px]">{formatPdfCurrency(item.total)}</td>
            </tr>
          ))}
          {soldItemsList.length === 0 && (
            <tr className="border-b border-black">
              <td colSpan={3} className="p-[5px] text-center text-gray-500 italic">No items sold.</td>
            </tr>
          )}
          <tr>
            <td className="font-bold p-[5px] border-r border-black">TOTAL</td>
            <td className="font-bold text-right p-[5px] border-r border-black">
              {soldItemsList.reduce((acc: number, item: any) => acc + item.quantity, 0)}
            </td>
            <td className="font-bold text-right p-[5px]">
              {formatPdfCurrency(soldItemsList.reduce((acc: number, item: any) => acc + item.total, 0))}
            </td>
          </tr>
        </tbody>
      </table>
    </div>,

    <div key="insights-heading" style={{ paddingBottom: "4mm", paddingTop: "4mm" }}>
      <h3 className="font-bold text-[12pt]">KEY BUSINESS INSIGHTS</h3>
    </div>,

    <div key="pending-invoices" style={{ paddingBottom: "6mm" }}>
      <p className="text-[10pt] mb-2">1. All Pending Invoices</p>
      <table className="w-full text-[9pt] border-collapse border border-black">
        <thead>
          <tr className="border-b-2 border-black bg-white">
            <th className="font-bold text-left p-[5px] border-r border-black">ACCOUNT NAME</th>
            <th className="font-bold text-right p-[5px] border-r border-black">INVOICE AMOUNT</th>
            <th className="font-bold text-center p-[5px] border-black">DUE DATE</th>
          </tr>
        </thead>
        <tbody>
          {allPendingInvoices.map((inv: any, i: number) => {
            const clientId = inv.client_id || inv.clientId || inv.client;
            const clientObj = data.clients.find((c: any) => String(c.id) === String(clientId));
            const clientName = clientObj ? clientObj.name : (inv.client_name || "Unknown Account");
            return (
              <tr key={i} className={`border-b border-black ${i % 2 !== 0 ? 'print-grey-row bg-[#f3f4f6]' : ''}`}>
                <td className="p-[5px] border-r border-black">{clientName}</td>
                <td className="text-right p-[5px] border-r border-black font-bold">{formatPdfCurrency(Number(inv.amount))}</td>
                <td className="text-center p-[5px]">{new Date(inv.date).toLocaleDateString()}</td>
              </tr>
            );
          })}
          {allPendingInvoices.length === 0 && (
            <tr className="border-b border-black">
              <td className="p-[5px] border-r border-black">No pending invoices</td>
              <td className="text-right p-[5px] border-r border-black font-bold">-</td>
              <td className="text-center p-[5px]">-</td>
            </tr>
          )}
          {allPendingInvoices.length > 0 && (
            <tr>
              <td className="font-bold p-[5px] border-r border-black">TOTAL PENDING</td>
              <td className="font-bold text-right p-[5px] border-r border-black">{formatPdfCurrency(totalPendingAmount)}</td>
              <td className="p-[5px]"></td>
            </tr>
          )}
        </tbody>
      </table>
    </div>,

    <div key="revenue-sources" style={{ paddingBottom: "6mm" }}>
      <p className="text-[10pt] mb-2">2. All Revenue Sources</p>
      <table className="w-full text-[9pt] border-collapse border border-black">
        <thead>
          <tr className="border-b-2 border-black bg-white">
            <th className="font-bold text-left p-[5px] border-r border-black">ACCOUNT NAME</th>
            <th className="font-bold text-right p-[5px] border-r border-black">TOTAL REVENUE</th>
            <th className="font-bold text-right p-[5px] border-black">CONTRIBUTION</th>
          </tr>
        </thead>
        <tbody>
          {allRevenueSources.map((c: any, i: number) => {
            const pct = totalRevenue > 0 ? ((c.value / totalRevenue) * 100).toFixed(1) : "0";
            return (
              <tr key={i} className={`border-b border-black ${i % 2 !== 0 ? 'print-grey-row bg-[#f3f4f6]' : ''}`}>
                <td className="p-[5px] border-r border-black">{c.name}</td>
                <td className="text-right p-[5px] border-r border-black">{formatPdfCurrency(c.value)}</td>
                <td className="text-right p-[5px] font-bold">{pct}%</td>
              </tr>
            );
          })}
          {allRevenueSources.length === 0 && (
            <tr className="border-b border-black">
              <td className="p-[5px] border-r border-black">No account data</td>
              <td className="text-right p-[5px] border-r border-black">-</td>
              <td className="text-right p-[5px] font-bold">-</td>
            </tr>
          )}
          {allRevenueSources.length > 0 && (
            <tr>
              <td className="font-bold p-[5px] border-r border-black">TOTAL REVENUE</td>
              <td className="text-right p-[5px] border-r border-black">{formatPdfCurrency(totalRevenue)}</td>
              <td className="font-bold text-right p-[5px]">100.0%</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>,

    <div key="expense-categories" style={{ paddingBottom: "6mm" }}>
      <p className="text-[10pt] mb-2">3. All Expense Categories</p>
      <table className="w-full text-[9pt] border-collapse border border-black">
        <thead>
          <tr className="border-b-2 border-black bg-white">
            <th className="font-bold text-left p-[5px] border-r border-black">CATEGORY</th>
            <th className="font-bold text-right p-[5px] border-r border-black">TOTAL SPENT</th>
            <th className="font-bold text-right p-[5px] border-black">SHARE OF EXPENSES</th>
          </tr>
        </thead>
        <tbody>
          {allExpenseCategories.map((item: any, i: number) => {
            const pct = totalExpensesValue > 0 ? ((item.value / totalExpensesValue) * 100).toFixed(1) : "0";
            return (
              <tr key={i} className={`border-b border-black ${i % 2 !== 0 ? 'print-grey-row bg-[#f3f4f6]' : ''}`}>
                <td className="p-[5px] border-r border-black">{item.name}</td>
                <td className="text-right p-[5px] border-r border-black">{formatPdfCurrency(item.value)}</td>
                <td className="text-right p-[5px] font-bold">{pct}%</td>
              </tr>
            );
          })}
          {allExpenseCategories.length === 0 && (
            <tr className="border-b border-black">
              <td className="p-[5px] border-r border-black">No expense data</td>
              <td className="text-right p-[5px] border-r border-black">-</td>
              <td className="text-right p-[5px] font-bold">-</td>
            </tr>
          )}
          {allExpenseCategories.length > 0 && (
            <tr>
              <td className="font-bold p-[5px] border-r border-black">TOTAL EXPENSES</td>
              <td className="text-right p-[5px] border-r border-black">{formatPdfCurrency(totalExpensesValue)}</td>
              <td className="font-bold text-right p-[5px]">100.0%</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>,
  ]

  if(loading) return (
    <div className="p-8 flex justify-center">
      <Loader2 className="animate-spin" />
    </div>
  )

  return (
    <div className="p-8">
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
            <Button className="gap-2" onClick={() => setShowReportPreview(true)}>
                <FileText className="w-4 h-4" /> Export Report
            </Button>
        </div>
      </div>
      
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Business Insights Summary</CardTitle>
          <CardDescription>Automated analysis of current period performance</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 ">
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-start justify-between pb-2">
            <div>
              <CardTitle>Financial Breakdown</CardTitle>
              <CardDescription>Total Revenue and specific expense categories</CardDescription>
            </div>
            <div className="flex flex-col items-end gap-1 text-sm mt-1">
                <span className="text-green-600 dark:text-green-400 font-semibold bg-green-500/10 px-2 py-0.5 rounded">
                    Total Revenue: {formatPHP(totalRevenue)}
                </span>
                <span className="text-red-500 dark:text-red-400 font-semibold bg-red-500/10 px-2 py-0.5 rounded">
                    Total Expenses: {formatPHP(totalExpenses)}
                </span>
            </div>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart layout="vertical" data={detailedFinancialData} margin={{ left: 20, right: 30, top: 20, bottom: 0 }}>
                <XAxis 
                  type="number" 
                  hide 
                  domain={[0, (dataMax: number) => (dataMax * 1.2)]} 
                />
                <YAxis 
                  dataKey="name" 
                  type="category" 
                  width={110} 
                  tick={{fontSize: 11, fill: 'var(--foreground)'}} 
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip 
                  formatter={(value) => formatPHP(Number(value))} 
                  contentStyle={customTooltipStyle}
                  itemStyle={customTooltipItemStyle}
                />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={16}>
                  {detailedFinancialData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                  <LabelList 
                    dataKey="value" 
                    position="right" 
                    formatter={(val: number) => formatPHP(val)} 
                    style={{ fontSize: '11px', fill: 'var(--foreground)', fontWeight: 500 }}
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
                  label={({ x, y, value }: { x: number; y: number; value: number | null | undefined }) => {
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader>
                <CardTitle>Top Revenue Sources</CardTitle>
                <CardDescription>Top 5 Clients by Revenue</CardDescription>
            </CardHeader>
            <CardContent>
                <ResponsiveContainer width="100%" height={350}>
                  <BarChart layout="vertical" data={topClientsData} margin={{ left: 20, right: 30, top: 20, bottom: 0 }}>
                    <XAxis 
                      type="number" 
                      hide 
                      domain={[0, (dataMax: number) => (dataMax * 1.2)]} 
                    />
                    
                    <YAxis 
                      dataKey="name" 
                      type="category" 
                      width={100} 
                      tick={{fontSize: 11, fill: 'var(--foreground)'}} 
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip 
                        formatter={(value) => formatPHP(Number(value))} 
                        contentStyle={customTooltipStyle}
                        itemStyle={customTooltipItemStyle}
                    />
                    <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={16}>
                          {topClientsData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                          <LabelList 
                            dataKey="value" 
                            position="right" 
                            formatter={(val: number) => formatPHP(val)} 
                            style={{ fontSize: '11px', fill: 'var(--foreground)', fontWeight: 500 }}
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
                <div className="flex flex-col md:flex-row items-center gap-6 h-[350px]">
                   <div className="w-full md:w-[45%] h-[200px] md:h-full">
                     <ResponsiveContainer width="100%" height="100%">
                       <PieChart>
                         <Pie
                           data={inventoryChartData}
                           cx="50%"
                           cy="50%"
                           innerRadius="60%"
                           outerRadius="85%"
                           paddingAngle={2}
                           dataKey="value"
                           stroke="none"
                         >
                           {inventoryChartData.map((entry, index) => (
                             <Cell
                               key={`cell-${index}`}
                               fill={COLORS[index % COLORS.length]}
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
                   </div>

                   <div className="w-full md:w-[55%] flex flex-col h-full">
                      <div className="mb-4 pb-4 border-b border-border shrink-0">
                        <p className="text-sm text-muted-foreground">Total Capital Value</p>
                        <p className="text-2xl font-bold text-foreground">{formatPHP(totalInventoryValue)}</p>
                      </div>
                      <div className="flex-1 overflow-y-auto pr-2 space-y-3 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-muted-foreground/30 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:hover:bg-muted-foreground/50">
                        {inventoryChartData.map((item, idx) => (
                          <div key={idx} className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                               <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                               <span className="text-sm font-medium truncate max-w-[120px] lg:max-w-[150px]" title={item.name}>{item.name}</span>
                            </div>
                            <div className="flex flex-col items-end shrink-0">
                               <span className="text-sm font-semibold">{formatPHP(item.value)}</span>
                               <span className="text-xs text-muted-foreground">{item.percent}%</span>
                            </div>
                          </div>
                        ))}
                        {inventoryChartData.length === 0 && (
                          <div className="text-center text-sm text-muted-foreground py-4">No data available</div>
                        )}
                      </div>
                   </div>
                </div>
            </CardContent>
          </Card>
      </div>
      
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">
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
                        <td className="py-3 font-medium text-sm">
                          <TooltipProvider>
                            <ShadTooltip delayDuration={200}>
                              <TooltipTrigger asChild>
                                <div className="flex items-center gap-2 cursor-help w-max">
                                  <UserCheck className="w-3.5 h-3.5 text-muted-foreground" />
                                  {emp.name}
                                </div>
                              </TooltipTrigger>
                              <TooltipContent className="max-w-xs space-y-2 z-[60]" side="right" align="start">
                                <p className="font-semibold text-sm border-b pb-1 mb-1">Attendance Calculation</p>
                                <p className="text-xs"><span className="font-medium text-muted-foreground">Period:</span> {emp.calcStart} - {emp.calcEnd}</p>
                                <p className="text-xs"><span className="font-medium text-muted-foreground">Expected Work Days:</span> {emp.expectedDays}</p>
                                <div className="text-xs">
                                  <span className="font-medium text-muted-foreground">Dates Worked ({emp.daysPresent}):</span>
                                  <div className="max-h-32 overflow-y-auto mt-1 flex flex-wrap gap-1 pr-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-muted-foreground/30 [&::-webkit-scrollbar-thumb]:rounded-full">
                                    {emp.workedDates.length > 0 ? emp.workedDates.map((d: string, i: number) => (
                                      <span key={i} className="bg-muted text-muted-foreground px-1.5 py-0.5 rounded text-[10px] whitespace-nowrap">{d}</span>
                                    )) : <span className="text-muted-foreground italic">No dates logged</span>}
                                  </div>
                                </div>
                              </TooltipContent>
                            </ShadTooltip>
                          </TooltipProvider>
                        </td>
                        <td className="text-right py-3 text-xs">
                          {emp.daysPresent} days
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

      <AnimatePresence>
        {showReportPreview && (
          <>
            <motion.div
              key="view-report-backdrop"
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-black/60 z-50 backdrop-blur-sm"
              onClick={() => setShowReportPreview(false)}
            />
            <motion.div
              key="view-report-modal"
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 z-50 flex flex-col items-center justify-start overflow-y-auto py-4 md:py-8"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-[210mm] max-w-full bg-background border border-border rounded-lg shadow-lg mb-4 p-3 flex items-center justify-between shrink-0">
                <h3 className="font-semibold text-lg flex items-center gap-2 text-foreground">
                  <FileText className="w-5 h-5 text-primary" /> Report Preview
                </h3>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2"
                    onClick={() => handlePrint("report-modal-content")}
                  >
                    <Printer className="w-4 h-4" /> Print PDF
                  </Button>
                  <Button
                    variant="default"
                    size="sm"
                    className="gap-2"
                    onClick={handleExportReport}
                  >
                    <Download className="w-4 h-4" /> Download PDF
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => setShowReportPreview(false)}>
                    <X className="w-5 h-5" />
                  </Button>
                </div>
              </div>

              {pageGroups.length === 0 && (
                <div
                  ref={measureContainerRef}
                  style={{
                    position: "fixed",
                    visibility: "hidden",
                    pointerEvents: "none",
                    width: "210mm",
                    padding: "0 18mm",
                    boxSizing: "border-box",
                    top: 0,
                    left: "-9999px",
                    zIndex: -1,
                  }}
                >
                  {reportSections.map((section, idx) => (
                    <div key={idx} ref={(el) => { sectionRefs.current[idx] = el }}>
                      {section}
                    </div>
                  ))}
                </div>
              )}

              {pageGroups.length === 0 ? (
                <div className="bg-white shadow-2xl flex items-center justify-center"
                  style={{ width: "210mm", height: "297mm" }}>
                  <Loader2 className="animate-spin text-gray-400 w-8 h-8" />
                </div>
              ) : (
                <div
                  id="report-modal-content"
                  className="text-black font-sans shrink-0"
                  style={{ width: "210mm" }}
                >
                  {pageGroups.map((group, pageIdx) => {
                    const totalPages = pageGroups.length
                    return (
                      <div
                        key={pageIdx}
                        className="bg-white shadow-2xl pdf-page" 
                        style={{
                          width: "210mm",
                          height: "297mm",
                          padding: "20mm 18mm 14mm",
                          boxSizing: "border-box",
                          position: "relative", 
                          marginTop: pageIdx > 0 ? "8px" : 0,
                        }}
                      >
                        <div style={{ overflow: "hidden" }}>
                          {group.map((sectionIdx) => (
                            <div key={sectionIdx}>
                              {reportSections[sectionIdx]}
                            </div>
                          ))}
                        </div>

                        <div style={{ 
                            position: "absolute",
                            bottom: "14mm",
                            left: "18mm",
                            right: "18mm",
                            borderTop: "1px solid #000", 
                            paddingTop: "4mm", 
                            textAlign: "center" 
                        }}>
                          <div className="text-[8pt] font-bold">
                            "THIS DOCUMENT IS FOR INTERNAL BUSINESS ANALYSIS ONLY"
                          </div>
                          <div className="text-[8pt] mt-[2mm] text-right">
                            Page {pageIdx + 1} out of {totalPages}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

    </div>
  )
}