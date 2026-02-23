"use client"

import { useEffect, useState } from "react"
// Import your dummy data here:
import { generateDummyData } from "@/lib/dummyData" 

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Legend,
  LabelList
} from "recharts"
import { 
  Package, 
  Users, 
  Receipt, 
  Loader2, 
  ClipboardList, 
  AlertCircle, 
  ArrowRight, 
  DollarSign,
  StickyNote,
  Trash2,
  Plus,
  CreditCard,
  FileText,
  TrendingUp,
  RefreshCw,
  Target,
  Pencil,
  Check,
  X
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { motion, Variants } from "framer-motion"
import { Progress } from "@/components/ui/progress"

// --- Helper Functions ---

const getMonthYear = (dateStr: string) => {
  return new Date(dateStr).toLocaleString('en-US', { month: 'short', year: 'numeric' })
}

const formatPHP = (amount: number) => {
  return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(amount)
}

const calculateChange = (current: number, previous: number) => {
  if (previous === 0) return current > 0 ? 100 : 0
  return ((current - previous) / previous) * 100
}

// --- Components ---

const TrendIndicator = ({ value, inverse = false }: { value: number, inverse?: boolean }) => {
  const isPositive = value >= 0
  const colorClass = inverse 
    ? (isPositive ? "text-red-500" : "text-green-600") 
    : (isPositive ? "text-green-600" : "text-red-500")

  return (
    <div className={`flex items-center gap-1 text-xs font-medium mt-1 ${colorClass}`}>
      {isPositive ? "+" : "-"}{Math.abs(value).toFixed(1)}%
      <span className="text-muted-foreground font-normal ml-0.5">vs last month</span>
    </div>
  )
}

// Custom Tooltip for Recharts (Dark Mode Friendly)
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-popover border border-border text-popover-foreground rounded-xl shadow-lg p-3 text-sm animate-in fade-in-0 zoom-in-95 z-50">
        <p className="font-medium mb-2 opacity-90">{label}</p>
        {payload.map((entry: any, index: number) => (
          <div key={index} className="flex items-center gap-2 mb-1 last:mb-0">
            <div 
              className="w-2 h-2 rounded-full" 
              style={{ backgroundColor: entry.color }} 
            />
            <span className="text-muted-foreground capitalize">{entry.name}:</span>
            <span className="font-medium tabular-nums">
                {entry.value}
            </span>
          </div>
        ))}
      </div>
    )
  }
  return null
}

// --- Animation Variants ---
const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
}

const itemVariants: Variants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { type: "spring", stiffness: 100 },
  },
}

interface DashboardProps {
  setCurrentModule: (module: string) => void;
}

export function Dashboard({ setCurrentModule }: DashboardProps) {
  const [loading, setLoading] = useState(true)
  
  // Data States
  const [stats, setStats] = useState({
    monthlyRevenue: 0,
    revenueChange: 0,
    monthlyExpenses: 0,
    expenseChange: 0,
    inventoryValue: 0,
    activeEmployees: 0,
    employeeChange: 0
  })

  // Sales Performance Stats
  const [salesStats, setSalesStats] = useState({
    repeatPurchaseRate: 0,
    churnRate: 0,
    targetAchievement: 0,
  })

  // Sales Target State (User Input)
  const [salesTarget, setSalesTarget] = useState<number>(100000)
  const [isEditingTarget, setIsEditingTarget] = useState(false)
  const [tempTarget, setTempTarget] = useState<string>("100000")

  // Action Center Data
  const [actionItems, setActionItems] = useState({
    pendingInvoices: [] as any[],
    lowStockItems: [] as any[],
    pendingExpenses: [] as any[],
  })

  // Roster Data
  const [todaysShifts, setTodaysShifts] = useState<any>({ morning: [], afternoon: [], night: [] })
  
  // Notes Data
  const [notes, setNotes] = useState<any[]>([])
  const [newNote, setNewNote] = useState("")
  const [isSavingNote, setIsSavingNote] = useState(false)
  
  // Chart Data State
  const [salesData, setSalesData] = useState<any[]>([])

  useEffect(() => {
    async function fetchDashboardData() {
      // Simulate network request delay
      await new Promise(resolve => setTimeout(resolve, 600))

      const dummy = generateDummyData()
      const today = new Date()
      const todayStr = today.toISOString().split("T")[0]
      const currentMonthYear = getMonthYear(todayStr)
      
      // Calculate Date Ranges for Comparison
      const startOfCurrentMonth = new Date(today.getFullYear(), today.getMonth(), 1)
      const startOfPrevMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1)
      const endOfPrevMonth = new Date(today.getFullYear(), today.getMonth(), 0) // Last day of prev month

      // 0. Fetch Settings (Sales Target)
      const settingsData = dummy.settings
      
      let fetchedTarget = 100000
      if (settingsData && settingsData.value) {
        fetchedTarget = Number(settingsData.value)
      }
      setSalesTarget(fetchedTarget)
      setTempTarget(String(fetchedTarget))

      // 1. Fetch Invoices
      const invoices = dummy.invoices
      
      // --- SALES PERFORMANCE CALCULATIONS ---
      
      // Sort invoices by date
      const sortedInvoices = invoices?.sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime()) || []
      
      const clientFirstSeen: Record<string, string> = {}
      const monthlySalesData: Record<string, any> = {}

      // Identify first seen date for every client to calculate "New Accounts"
      sortedInvoices.forEach((inv: any) => {
        if (!clientFirstSeen[inv.client_id]) {
          clientFirstSeen[inv.client_id] = getMonthYear(inv.date)
        }
      })

      // Aggregate data per month
      sortedInvoices.forEach((inv: any) => {
        const month = getMonthYear(inv.date)
        
        if (!monthlySalesData[month]) {
          monthlySalesData[month] = {
            period: month,
            invoicesGenerated: 0,
            revenue: 0,
            activeClients: new Set(),
            clientFrequency: {} as Record<string, number>
          }
        }

        // Invoice Count
        monthlySalesData[month].invoicesGenerated++
        
        // Revenue
        if (inv.status === 'paid') {
           monthlySalesData[month].revenue += Number(inv.amount)
        }

        monthlySalesData[month].activeClients.add(inv.client_id)
        monthlySalesData[month].clientFrequency[inv.client_id] = (monthlySalesData[month].clientFrequency[inv.client_id] || 0) + 1
      })

      // Finalize Chart Data Arrays
      const processedChartData = Object.keys(monthlySalesData).map(month => {
        const data = monthlySalesData[month]
        
        // Calculate New Accounts
        const newAccountsCount = Array.from(data.activeClients as Set<string>)
            .filter((clientId: unknown) => clientFirstSeen[clientId as string] === month)
            .length

        return {
          period: month,
          invoicesGenerated: data.invoicesGenerated,
          newAccounts: newAccountsCount,
          revenue: data.revenue,
          activeClients: data.activeClients, 
          clientFrequency: data.clientFrequency 
        }
      })
      // Sort chronologically
      .sort((a, b) => new Date(a.period).getTime() - new Date(b.period).getTime())

      setSalesData(processedChartData.map(d => ({
        period: d.period,
        invoicesGenerated: d.invoicesGenerated,
        newAccounts: d.newAccounts,
        revenue: d.revenue,
      })))

      // --- CALCULATE KPI RATES (Current Month vs Previous) ---
      
      const currentMonthData = processedChartData.find(d => d.period === currentMonthYear)
      const prevMonthData = processedChartData[processedChartData.length - 2] 

      // 1. Repeat Purchase Rate (Current Month)
      let repeatRate = 0
      if (currentMonthData) {
        const repeatClients = Object.values(currentMonthData.clientFrequency as Record<string, number>)
            .filter(count => count > 1).length
        const totalActive = (currentMonthData.activeClients as Set<string>).size
        repeatRate = totalActive > 0 ? (repeatClients / totalActive) * 100 : 0
      }

      // 2. Churn Rate
      let churnRate = 0
      if (currentMonthData && prevMonthData) {
        const prevClients = prevMonthData.activeClients as Set<string>
        const currentClients = currentMonthData.activeClients as Set<string>
        let lostClients = 0
        
        prevClients.forEach(id => {
            if (!currentClients.has(id)) lostClients++
        })
        
        churnRate = prevClients.size > 0 ? (lostClients / prevClients.size) * 100 : 0
      }

      // 3. Target Sales Rate
      const currentRevenue = currentMonthData?.revenue || 0
      const targetAchievement = fetchedTarget > 0 ? Math.min((currentRevenue / fetchedTarget) * 100, 100) : 0

      setSalesStats({
        repeatPurchaseRate: repeatRate,
        churnRate: churnRate,
        targetAchievement,
      })


      // --- EXISTING LOGIC FOR TOP CARDS ---
      
      const currentRevenueTotal = invoices
        ?.filter((inv: any) => {
          const d = new Date(inv.date)
          return inv.status === 'paid' && d >= startOfCurrentMonth
        })
        .reduce((sum: number, inv: any) => sum + Number(inv.amount), 0) || 0

      const prevRevenue = invoices
        ?.filter((inv: any) => {
          const d = new Date(inv.date)
          return inv.status === 'paid' && d >= startOfPrevMonth && d <= endOfPrevMonth
        })
        .reduce((sum: number, inv: any) => sum + Number(inv.amount), 0) || 0

      // Fetch Pending Invoices
      const pendingInvoices = invoices?.filter((inv: any) => inv.status === 'pending') || []

      // 2. Fetch Expenses
      const expenses = dummy.expenses
      
      // 3. Fetch Payroll
      const payroll = dummy.payroll

      // Expense Calculations (Operations + Payroll)
      // A. Operational Expenses
      const currentOpsExpenses = expenses
        ?.filter((exp: any) => {
          const d = new Date(exp.date)
          return exp.status === 'approved' && d >= startOfCurrentMonth
        })
        .reduce((sum: number, exp: any) => sum + Number(exp.amount), 0) || 0

      const prevOpsExpenses = expenses
        ?.filter((exp: any) => {
          const d = new Date(exp.date)
          return exp.status === 'approved' && d >= startOfPrevMonth && d <= endOfPrevMonth
        })
        .reduce((sum: number, exp: any) => sum + Number(exp.amount), 0) || 0
      
      // B. Payroll Expenses
      const currentPayrollExpenses = payroll
        ?.filter((pay: any) => {
          const dateStr = pay.payment_date || pay.created_at
          const d = new Date(dateStr)
          return pay.status === 'paid' && d >= startOfCurrentMonth
        })
        .reduce((sum: number, pay: any) => sum + Number(pay.net_pay), 0) || 0

      const prevPayrollExpenses = payroll
        ?.filter((pay: any) => {
          const dateStr = pay.payment_date || pay.created_at
          const d = new Date(dateStr)
          return pay.status === 'paid' && d >= startOfPrevMonth && d <= endOfPrevMonth
        })
        .reduce((sum: number, pay: any) => sum + Number(pay.net_pay), 0) || 0

      // Combined Totals
      const currentTotalExpenses = currentOpsExpenses + currentPayrollExpenses
      const prevTotalExpenses = prevOpsExpenses + prevPayrollExpenses

      const pendingExpenses = expenses?.filter((exp: any) => exp.status === 'pending') || []

      // 3. Fetch Inventory
      const inventory = dummy.inventory
      const inventoryValue = inventory
        ?.reduce((sum: number, item: any) => sum + (item.quantity * item.price), 0) || 0
      
      // Only count low stock if item is NOT archived
      const lowStockItems = inventory?.filter((item: any) => 
        item.quantity <= item.min_stock && !item.archived
      ) || []

      // 4. Fetch Employees
      const employeesData = dummy.employees

      // Employee Calculations
      const activeNow = employeesData?.filter((e: any) => {
         return e.status === 'active' && (!e.start_date || new Date(e.start_date) <= today)
      }).length || 0

      const activePrev = employeesData?.filter((e: any) => {
        const startedBefore = !e.start_date || new Date(e.start_date) <= endOfPrevMonth
        const notEnded = !e.end_date || new Date(e.end_date) >= endOfPrevMonth
        return startedBefore && notEnded
     }).length || 0

      // Process shifts
      const shifts = { morning: [], afternoon: [], night: [] } as any
      employeesData?.forEach((emp: any) => {
        const isStarted = !emp.start_date || emp.start_date <= todayStr;
        const isNotEnded = !emp.end_date || emp.end_date >= todayStr;
        if (isStarted && isNotEnded && emp.status === 'active') {
            if (shifts[emp.shift]) {
                shifts[emp.shift].push(emp)
            }
        }
      })

      // 5. Fetch Notes
      const notesData = dummy.notes

      setNotes(notesData || [])
      setTodaysShifts(shifts)
      setActionItems({ pendingInvoices, lowStockItems, pendingExpenses })

      setStats({
        monthlyRevenue: currentRevenueTotal,
        revenueChange: calculateChange(currentRevenueTotal, prevRevenue),
        monthlyExpenses: currentTotalExpenses,
        expenseChange: calculateChange(currentTotalExpenses, prevTotalExpenses),
        inventoryValue,
        activeEmployees: activeNow,
        employeeChange: calculateChange(activeNow, activePrev)
      })
      setLoading(false)
    }

    fetchDashboardData()
  }, [])

  // Note Handlers
  const handleSaveNote = () => {
    if (!newNote.trim()) return
    setIsSavingNote(true)
    
    // Optimistic UI update for static data
    const tempId = Date.now()
    const tempNote = { id: tempId, content: newNote, created_at: new Date().toISOString() }
    
    setTimeout(() => {
        setNotes([tempNote, ...notes])
        setNewNote("")
        setIsSavingNote(false)
    }, 300) // Simulated delay
  }

  const handleDeleteNote = (id: number) => {
    setNotes(notes.filter(n => n.id !== id))
  }

  // --- Target Saving Handler ---
  const handleSaveTarget = () => {
    const val = parseFloat(tempTarget)
    if (isNaN(val)) return

    // Optimistic Update for static data
    setSalesTarget(val)
    setIsEditingTarget(false)

    // Recalculate achievement immediately for UI feedback
    const achievement = val > 0 ? Math.min((stats.monthlyRevenue / val) * 100, 100) : 0
    setSalesStats(prev => ({ ...prev, targetAchievement: achievement }))
  }

  if(loading) return (
    <div className="p-8 flex justify-center">
      <Loader2 className="animate-spin" />
    </div>
  )

  const hasActionItems = actionItems.pendingInvoices.length > 0 || actionItems.lowStockItems.length > 0 || actionItems.pendingExpenses.length > 0

  return (
    <motion.div 
      className="p-8"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-foreground/60">Welcome back to your business overview</p>
      </div>

      {/* Summary Cards */}
      <motion.div 
        className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8"
        variants={containerVariants}
      >
        {/* Monthly Revenue */}
        <motion.div variants={itemVariants}>
          <Card>
            <CardContent className="p-4 py-0 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Monthly Revenue</p>
                <p className="text-xl font-bold mt-2 text-green-600">{formatPHP(stats.monthlyRevenue)}</p>
                <TrendIndicator value={stats.revenueChange} />
              </div>
              <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
                <DollarSign className="h-6 w-6 text-green-600" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Monthly Expenses */}
        <motion.div variants={itemVariants}>
          <Card>
            <CardContent className="p-4 py-0 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Monthly Expenses</p>
                <p className="text-xl font-bold mt-2 text-red-600">{formatPHP(stats.monthlyExpenses)}</p>
                <TrendIndicator value={stats.expenseChange} inverse />
              </div>
              <div className="h-12 w-12 rounded-full bg-red-100 flex items-center justify-center">
                <Receipt className="h-6 w-6 text-red-600" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Inventory Value */}
        <motion.div variants={itemVariants}>
          <Card>
            <CardContent className="p-4 py-0 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Inventory Value</p>
                <p className="text-xl font-bold mt-2 text-orange-600">{formatPHP(stats.inventoryValue)}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {actionItems.lowStockItems.length} items low on stock
                </p>
              </div>
              <div className="h-12 w-12 rounded-full bg-orange-100 flex items-center justify-center">
                <Package className="h-6 w-6 text-orange-600" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Active Employees */}
        <motion.div variants={itemVariants}>
          <Card>
            <CardContent className="p-4 py-0 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Employees</p>
                <p className="text-xl font-bold mt-2 text-primary">{stats.activeEmployees}</p>
                <TrendIndicator value={stats.employeeChange} />
              </div>
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Users className="h-6 w-6 text-primary" />
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* Main Content Grid */}
      <motion.div 
        className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8"
        variants={itemVariants}
      >
        <Card className="h-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><AlertCircle className="w-5 h-5 text-orange-600"/> Action Center</CardTitle>
            <CardDescription>Items requiring immediate attention</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            
            {/* Pending Invoices */}
            {actionItems.pendingInvoices.length > 0 && (
              <div 
                className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg border border-yellow-100 cursor-pointer hover:bg-yellow-100 transition-colors group"
                onClick={() => setCurrentModule('invoices')}
              >
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-yellow-600" />
                  <div>
                    <p className="text-sm font-medium text-yellow-900">Pending Invoices</p>
                    <p className="text-xs text-yellow-700">{actionItems.pendingInvoices.length} waiting for payment</p>
                  </div>
                </div>
                <Button size="sm" variant="ghost" className="text-yellow-700 bg-yellow-100/50 group-hover:bg-yellow-200/50 h-8 w-8 p-0">
                  <ArrowRight className="w-4 h-4"/>
                </Button>
              </div>
            )}

            {/* Low Stock Items */}
            {actionItems.lowStockItems.length > 0 && (
              <div 
                className="flex items-center justify-between p-3 bg-orange-50 rounded-lg border border-orange-100 cursor-pointer hover:bg-orange-100 transition-colors group"
                onClick={() => setCurrentModule('inventory')}
              >
                <div className="flex items-center gap-3">
                  <Package className="w-5 h-5 text-orange-600" />
                  <div>
                    <p className="text-sm font-medium text-orange-900">Low Stock Alert</p>
                    <p className="text-xs text-orange-700">{actionItems.lowStockItems.length} items</p>
                  </div>
                </div>
                <Button size="sm" variant="ghost" className="text-orange-700 bg-orange-100/50 group-hover:bg-orange-200/50 h-8 w-8 p-0">
                  <ArrowRight className="w-4 h-4"/>
                </Button>
              </div>
            )}

             {/* Pending Expenses */}
             {actionItems.pendingExpenses.length > 0 && (
                <div 
                  className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-100 cursor-pointer hover:bg-blue-100 transition-colors group"
                  onClick={() => setCurrentModule('expenses')}
                >
                  <div className="flex items-center gap-3">
                    <CreditCard className="w-5 h-5 text-blue-600" />
                    <div>
                      <p className="text-sm font-medium text-blue-900">Pending Expenses</p>
                      <p className="text-xs text-blue-700">{actionItems.pendingExpenses.length} awaiting approval</p>
                    </div>
                  </div>
                  <Button size="sm" variant="ghost" className="text-blue-700 bg-blue-100/50 group-hover:bg-blue-200/50 h-8 w-8 p-0">
                    <ArrowRight className="w-4 h-4"/>
                  </Button>
                </div>
             )}

             {/* Fallback if Action Center is empty */}
             {!hasActionItems && (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                    <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center mb-3">
                        <ClipboardList className="h-5 w-5 text-green-600" />
                    </div>
                    <p className="text-sm font-medium text-muted-foreground">No urgent actions needed.</p>
                </div>
             )}

          </CardContent>
        </Card>

        <Card className="h-full">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-primary"/> Today's Shift
                </CardTitle>
                <CardDescription>Personnel on duty ({new Date().toLocaleDateString()})</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                {['morning', 'afternoon', 'night'].map((shift) => (
                    <div key={shift} className="flex items-center justify-between border-b pb-2 last:border-0">
                    <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${
                        shift === 'morning' ? 'bg-yellow-400' : 
                        shift === 'afternoon' ? 'bg-orange-500' : 'bg-indigo-500'
                        }`} />
                        <span className="capitalize font-medium text-sm">{shift}</span>
                    </div>
                    <div className="text-sm text-foreground/60 text-right">
                        {todaysShifts[shift].length > 0 
                        ? <span className="font-medium text-foreground">{todaysShifts[shift].length} Staff</span>
                        : <span className="text-muted-foreground italic text-xs">No staff</span>}
                    </div>
                    </div>
                ))}
                </div>
            </CardContent>
        </Card>

        <Card className="h-full flex flex-col">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <StickyNote className="w-5 h-5 text-yellow-600"/> Quick Notes
            </CardTitle>
            <CardDescription>Reminders & To-Dos</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col gap-4">
            <div className="flex gap-2">
              <input
                 className="flex-1 border rounded-md px-3 py-2 text-sm bg-background"
                 placeholder="Type a note..."
                 value={newNote}
                 onChange={(e) => setNewNote(e.target.value)}
                 onKeyDown={(e) => e.key === 'Enter' && handleSaveNote()}
              />
              <Button size="sm" onClick={handleSaveNote} disabled={isSavingNote}>
                {isSavingNote ? <Loader2 className="w-4 h-4 animate-spin"/> : <Plus className="w-4 h-4"/>}
              </Button>
            </div>
            
            <div className="flex-1 overflow-y-auto max-h-[160px] space-y-2 pr-2 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
               {notes.map(note => (
                 <div key={note.id} className="group flex items-start justify-between p-3 bg-muted/50 rounded-lg text-sm hover:bg-muted transition-colors">
                   <span className="wrap-break-word w-full pr-2">{note.content}</span>
                   <button 
                     onClick={() => handleDeleteNote(note.id)} 
                     className="text-muted-foreground hover:text-red-500 transition-colors"
                   >
                     <Trash2 className="w-4 h-4"/>
                   </button>
                 </div>
               ))}
               {notes.length === 0 && (
                 <div className="text-center text-muted-foreground text-xs py-8 border-2 border-dashed rounded-lg">
                   No notes yet
                 </div>
               )}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Sales Performance Widget */}
      <motion.div variants={itemVariants}>
        <Card className="col-span-1 md:col-span-3">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-indigo-600 dark:text-indigo-400"/> Sales Performance
              </CardTitle>
              <CardDescription>Revenue, Acquisition, and Retention Metrics</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col lg:flex-row gap-6">
                
                {/* Left Side: KPIs */}
                <div className="w-full lg:w-1/4 space-y-6">
                  
                  {/* Target Sales Rate (Editable) */}
                  <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-lg border dark:border-slate-800 transition-colors">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Target className="w-4 h-4 text-blue-600 dark:text-blue-400"/>
                        <span className="text-sm font-medium">Sales Target</span>
                      </div>
                      
                      {/* Edit Button */}
                      {!isEditingTarget && (
                        <button 
                            onClick={() => setIsEditingTarget(true)} 
                            className="text-muted-foreground hover:text-primary transition-colors"
                        >
                            <Pencil className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    {isEditingTarget ? (
                        <div className="flex items-center gap-2 mb-2">
                             <Input 
                                type="number" 
                                value={tempTarget} 
                                onChange={(e) => setTempTarget(e.target.value)}
                                className="h-8 text-xs bg-background"
                                autoFocus
                            />
                            <Button size="icon" className="h-8 w-8" onClick={handleSaveTarget}>
                                <Check className="w-3 h-3" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setIsEditingTarget(false)}>
                                <X className="w-3 h-3" />
                            </Button>
                        </div>
                    ) : (
                        <>
                            <div className="flex justify-between items-end mb-2">
                                <span className="text-2xl font-bold text-slate-700 dark:text-slate-100">{salesStats.targetAchievement.toFixed(1)}%</span>
                                <span className="text-xs text-muted-foreground mb-1">of {formatPHP(salesTarget)}</span>
                            </div>
                            <Progress value={salesStats.targetAchievement} className="h-2" />
                            <div className="flex justify-between text-xs text-muted-foreground mt-2">
                                <span>Current: {formatPHP(stats.monthlyRevenue)}</span>
                            </div>
                        </>
                    )}
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-1 gap-4">
                    {/* Repeat Purchase */}
                    <div className="p-4 bg-green-50/50 dark:bg-green-900/20 rounded-lg border border-green-100 dark:border-green-900/50 transition-colors">
                      <div className="flex items-center gap-2 mb-1">
                        <RefreshCw className="w-4 h-4 text-green-600 dark:text-green-400"/>
                        <span className="text-sm font-medium text-green-900 dark:text-green-100">Repeat Rate</span>
                      </div>
                      <p className="text-2xl font-bold text-green-700 dark:text-green-300">{salesStats.repeatPurchaseRate.toFixed(1)}%</p>
                      <p className="text-xs text-green-600/80 dark:text-green-400/80">Returning customers this month</p>
                    </div>

                    {/* Churn Rate */}
                    <div className="p-4 bg-red-50/50 dark:bg-red-900/20 rounded-lg border border-red-100 dark:border-red-900/50 transition-colors">
                      <div className="flex items-center gap-2 mb-1">
                        <Users className="w-4 h-4 text-red-600 dark:text-red-400"/>
                        <span className="text-sm font-medium text-red-900 dark:text-red-100">Churn Rate</span>
                      </div>
                      <p className="text-2xl font-bold text-red-700 dark:text-red-300">{salesStats.churnRate.toFixed(1)}%</p>
                      <p className="text-xs text-red-600/80 dark:text-red-400/80">Inactive compared to last month</p>
                    </div>
                  </div>
                </div>

                {/* Right Side: Chart */}
                <div className="w-full lg:w-3/4 min-h-[300px]">
                  <ResponsiveContainer width="100%" height={350}>
                    <BarChart data={salesData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} barCategoryGap="25%" barGap={4}>
                      <defs>
                        <linearGradient id="colorInvoices" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.9}/>
                          <stop offset="95%" stopColor="#818cf8" stopOpacity={0.6}/>
                        </linearGradient>
                        <linearGradient id="colorNewClients" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.9}/>
                          <stop offset="95%" stopColor="#34d399" stopOpacity={0.6}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.3} />
                      <XAxis 
                        dataKey="period" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{fill: '#64748b', fontSize: 12}}
                        dy={10}
                      />
                      <YAxis 
                        axisLine={false} 
                        tickLine={false}
                        allowDecimals={false}
                        tick={{fill: '#94a3b8', fontSize: 12}}
                      />
                      <Tooltip 
                        content={<CustomTooltip />}
                        cursor={{ fill: 'rgba(100,116,139,0.08)' }}
                      />
                      <Legend 
                        verticalAlign="top" 
                        height={36}
                        iconType="circle"
                      />
                      {/* Bar: Invoices Generated */}
                      <Bar 
                        dataKey="invoicesGenerated" 
                        name="Invoices Generated" 
                        fill="url(#colorInvoices)" 
                        radius={[6, 6, 0, 0]}
                      >
                        <LabelList dataKey="invoicesGenerated" position="top" fill="#6366f1" fontSize={11} fontWeight="bold" />
                      </Bar>
                      {/* Bar: New Clients */}
                      <Bar 
                        dataKey="newAccounts" 
                        name="New Clients" 
                        fill="url(#colorNewClients)" 
                        radius={[6, 6, 0, 0]}
                      >
                        <LabelList dataKey="newAccounts" position="top" fill="#10b981" fontSize={11} fontWeight="bold" />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </CardContent>
          </Card>
      </motion.div>
    </motion.div>
  )
}