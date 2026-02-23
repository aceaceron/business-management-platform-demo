"use client";

import { useState, useEffect, useMemo, Fragment } from "react";
// Import dummy data generator instead of supabase
import { generateDummyData } from "@/lib/dummyData";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Plus,
  Edit2,
  Trash2,
  Archive,
  ArchiveX,
  Loader2,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  AlertTriangle,
  FileText,
  CheckCircle2,
  Clock,
  Search,
  Check,
  X,
  Users,
  ChevronDown,
  Tag,
  RefreshCw,
  Calendar,
  Copy,
  Receipt,
  Truck,
  Zap,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { motion, AnimatePresence, Variants } from "framer-motion";

// --- Interfaces ---
type ExpenseType = "expense" | "bill" | "purchase_order";

interface Expense {
  id: string;
  description: string;
  category: string;
  amount: number | string;
  date: string;
  submitted_by: string;
  status: "approved" | "pending" | "rejected" | "paid" | "overdue";
  type: ExpenseType;
  archived: boolean;
}

interface Employee {
  id: string;
  full_name: string;
  department: string;
  position: string;
  archived: boolean;
}

// --- Animations ---
const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants: Variants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { type: "spring", stiffness: 100 },
  },
};

const tabVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.2, when: "beforeChildren", staggerChildren: 0.1 },
  },
  exit: { opacity: 0, y: -20, transition: { duration: 0.2 } },
};

const modalVariants: Variants = {
  hidden: { opacity: 0, scale: 0.95, y: "-50%", x: "-50%" },
  visible: {
    opacity: 1,
    scale: 1,
    y: "-50%",
    x: "-50%",
    transition: { duration: 0.2 },
  },
  exit: { opacity: 0, scale: 0.95, y: "-50%", transition: { duration: 0.1 } },
};

const backdropVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

export function ExpensesClaims() {
  // --- Tab State ---
  const [activeTab, setActiveTab] = useState<ExpenseType>("expense");

  // --- State ---
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    description: "",
    category: "",
    amount: "",
    date: "",
    submitted_by: "",
    type: "expense" as ExpenseType,
  });

  // Filters & Selection
  const [searchTerm, setSearchTerm] = useState("");
  const [viewArchived, setViewArchived] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date()); // Added Month State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Sorting State
  const [sortConfig, setSortConfig] = useState<{
    key: keyof Expense;
    direction: "asc" | "desc";
  }>({ key: "date", direction: "desc" });

  // Confirmation Dialog State
  const [alertConfig, setAlertConfig] = useState<{
    isOpen: boolean;
    ids: string[];
    type: "archive" | "unarchive" | "delete" | null;
  }>({ isOpen: false, ids: [], type: null });

  // Submitter/Category Selector UI State
  const [isSubmitterSelectorOpen, setIsSubmitterSelectorOpen] = useState(false);
  const [submitterSearchTerm, setSubmitterSearchTerm] = useState("");
  const [isCategorySelectorOpen, setIsCategorySelectorOpen] = useState(false);
  const [categorySearchTerm, setCategorySearchTerm] = useState("");

  // --- Logic ---

  const fetchData = async () => {
    setLoading(true);

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 600));

    const dummy = generateDummyData();
    const todayStr = new Date().toISOString().slice(0, 7);

    // Enrich dummy employees
    const mappedEmployees = dummy.employees.map((emp: any, i: number) => ({
      id: String(emp.id),
      full_name: emp.name,
      department: i % 2 === 0 ? "Operations" : "Sales",
      position: i === 0 ? "Manager" : "Staff",
      archived: emp.archived || false,
    }));
    setEmployees(mappedEmployees);

    // Enrich dummy expenses to match the specific properties needed for this component
    const mappedExpenses: Expense[] = dummy.expenses.map((exp: any, i: number) => ({
      id: String(exp.id),
      description: i === 0 ? "Office Supplies" : i === 1 ? "Internet Bill" : "Raw Materials",
      category: i === 0 ? "Supplies" : i === 1 ? "Utilities" : "Materials",
      amount: exp.amount,
      date: exp.date,
      submitted_by: mappedEmployees[i % mappedEmployees.length]?.full_name || "Unknown",
      status: exp.status,
      type: (i === 0 ? "expense" : i === 1 ? "bill" : "purchase_order") as ExpenseType,
      archived: false,
    }));

    // Add a few more mock records so the tabs look populated
    const extraExpenses: Expense[] = [
      { id: "e1", description: "Team Lunch", category: "Meals", amount: 2500, date: `${todayStr}-10`, submitted_by: "Alice", status: "pending", type: "expense", archived: false },
      { id: "e2", description: "Meralco", category: "Utilities", amount: 8500, date: `${todayStr}-15`, submitted_by: "Meralco Inc", status: "overdue", type: "bill", archived: false },
      { id: "e3", description: "Packaging Bulk", category: "Supplies", amount: 15000, date: `${todayStr}-02`, submitted_by: "Supplier A", status: "approved", type: "purchase_order", archived: false }
    ];

    setExpenses([...mappedExpenses, ...extraExpenses]);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Clear selections when tab changes
  useEffect(() => {
    setSelectedIds([]);
    setSearchTerm("");
    setViewArchived(false);
  }, [activeTab]);

  // --- Date Handlers ---
  const handlePrevMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1),
    );
  };

  const handleNextMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1),
    );
  };

  // --- Alert Counts Calculation ---
  const expenseAlertCount = useMemo(() => 
    expenses.filter(e => e.type === "expense" && !e.archived && (e.status === "pending" || e.status === "overdue")).length,
  [expenses]);

  const billAlertCount = useMemo(() => 
    expenses.filter(e => e.type === "bill" && !e.archived && (e.status === "pending" || e.status === "overdue")).length,
  [expenses]);

  const poAlertCount = useMemo(() => 
    expenses.filter(e => e.type === "purchase_order" && !e.archived && (e.status === "pending" || e.status === "overdue")).length,
  [expenses]);

  // Filter & Sort Logic
  const filteredData = useMemo(() => {
    return expenses.filter((exp) => {
      // 1. Tab Filter
      if (exp.type !== activeTab) return false;

      // 2. Search Filter
      const term = searchTerm.toLowerCase();
      const matchesSearch =
        exp.description.toLowerCase().includes(term) ||
        exp.category.toLowerCase().includes(term) ||
        exp.submitted_by.toLowerCase().includes(term) ||
        exp.amount.toString().includes(term);

      // 3. Archive Filter
      const matchesArchive = viewArchived ? exp.archived : !exp.archived;

      // 4. Month Filter (Replaces Year Filter)
      // Construct YYYY-MM string for comparison
      const targetMonthStr = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}`;
      const matchesDate = exp.date ? exp.date.startsWith(targetMonthStr) : false;

      return matchesSearch && matchesArchive && matchesDate;
    });
  }, [expenses, activeTab, searchTerm, viewArchived, currentMonth]);

  const sortedData = useMemo(() => {
    return [...filteredData].sort((a, b) => {
      let valA = a[sortConfig.key];
      let valB = b[sortConfig.key];

      // Safe numeric sort for amount
      if (sortConfig.key === "amount") {
        valA = Number(valA);
        valB = Number(valB);
      }

      if (valA < valB) {
        return sortConfig.direction === "asc" ? -1 : 1;
      }
      if (valA > valB) {
        return sortConfig.direction === "asc" ? 1 : -1;
      }
      return 0;
    });
  }, [filteredData, sortConfig]);

  const requestSort = (key: keyof Expense) => {
    let direction: "asc" | "desc" = "asc";
    if (sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  const getSortIcon = (columnKey: keyof Expense) => {
    if (sortConfig.key !== columnKey)
      return <ArrowUpDown className="ml-2 h-4 w-4" />;
    return sortConfig.direction === "asc" ? (
      <ArrowUp className="ml-2 h-4 w-4" />
    ) : (
      <ArrowDown className="ml-2 h-4 w-4" />
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
      case "paid":
        return "bg-green-100 text-green-700 border-green-200";
      case "pending":
        return "bg-yellow-100 text-yellow-700 border-yellow-200";
      case "rejected":
      case "overdue":
        return "bg-red-100 text-red-700 border-red-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const getHeaderTitle = () => {
    switch (activeTab) {
      case "expense":
        return "Expenses";
      case "bill":
        return "Bills";
      case "purchase_order":
        return "Purchase Orders";
      default:
        return "Expenses";
    }
  };

  const getPayeeLabel = () => {
    switch (activeTab) {
      case "expense":
        return "Submitted By";
      case "bill":
        return "Payee / Provider";
      case "purchase_order":
        return "Supplier";
      default:
        return "Payee";
    }
  };

  // Helper to format date as "Feb. 01, 2026"
  const formatDate = (dateString: string) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;

    const months = [
      "Jan.", "Feb.", "Mar.", "Apr.", "May", "Jun.",
      "Jul.", "Aug.", "Sep.", "Oct.", "Nov.", "Dec."
    ];
    
    const m = months[date.getMonth()];
    const d = date.getDate().toString().padStart(2, "0");
    const y = date.getFullYear();

    return `${m} ${d}, ${y}`;
  };

  // --- Form Logic ---
  const resetForm = () => {
    setFormData({
      description: "",
      category: "",
      amount: "",
      date: "",
      submitted_by: "",
      type: activeTab, // IMPORTANT: Sets the type to the current tab when creating new
    });
    setEditingId(null);
    setShowForm(false);
    setValidationError(null);
    setCategorySearchTerm("");
    setSubmitterSearchTerm("");
  };

  const handleSave = async () => {
    setValidationError(null);
    if (!formData.description || !formData.amount || !formData.category) {
      setValidationError("Description, Category, and Amount are required.");
      return;
    }

    const baseData = {
      description: formData.description,
      category: formData.category,
      amount: parseFloat(formData.amount),
      date: formData.date || new Date().toISOString().split("T")[0],
      submitted_by: formData.submitted_by || "Unknown",
      type: formData.type, 
    };

    if (editingId) {
      setExpenses((prev) =>
        prev.map((e) => (e.id === editingId ? { ...e, ...baseData } : e))
      );
    } else {
      const newExpenseData: Expense = { 
        ...baseData, 
        id: Date.now().toString(), 
        status: "pending", 
        archived: false 
      };
      setExpenses([newExpenseData, ...expenses]);
    }
    resetForm();
  };

  const handleEdit = (exp: Expense) => {
    setValidationError(null);
    setEditingId(exp.id);
    setFormData({
      description: exp.description,
      category: exp.category,
      amount: exp.amount.toString(),
      date: exp.date,
      submitted_by: exp.submitted_by,
      type: exp.type, // Load existing type
    });
    setShowForm(true);
  };

  const handleDuplicate = (exp: Expense) => {
    setValidationError(null);
    setEditingId(null);
    setFormData({
      description: `${exp.description} (Copy)`,
      category: exp.category,
      amount: exp.amount.toString(),
      date: new Date().toISOString().split("T")[0],
      submitted_by: exp.submitted_by,
      type: exp.type,
    });
    setShowForm(true);
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    setExpenses((prev) => 
      prev.map((e) => (e.id === id ? { ...e, status: status as any } : e))
    );
  };

  // --- Selection & Bulk Actions ---
  const handleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };
  const handleSelectAll = () => setSelectedIds(sortedData.map((e) => e.id));
  const handleUnselectAll = () => setSelectedIds([]);

  const initiateAction = (
    ids: string[],
    type: "archive" | "unarchive" | "delete"
  ) => {
    setAlertConfig({ isOpen: true, ids, type });
  };

  const handleConfirmAction = async () => {
    const { ids, type } = alertConfig;
    if (ids.length === 0 || !type) return;

    if (type === "delete") {
      setExpenses((prev) => prev.filter((e) => !ids.includes(e.id)));
    } else {
      const archived = type === "archive";
      setExpenses((prev) =>
        prev.map((e) => (ids.includes(e.id) ? { ...e, archived } : e))
      );
    }
    setAlertConfig({ isOpen: false, ids: [], type: null });
    setSelectedIds([]);
  };

  // --- Stats Calculations ---
  const stats = useMemo(() => {
    const targetMonthStr = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}`;
    
    const currentData = expenses.filter((e) => 
      e.type === activeTab && 
      e.date && e.date.startsWith(targetMonthStr)
    );

    return {
      total: currentData.reduce((sum, e) => sum + Number(e.amount), 0),
      paid: currentData
        .filter((e) => e.status === "paid" || e.status === "approved")
        .reduce((sum, e) => sum + Number(e.amount), 0),
      pending: currentData
        .filter((e) => e.status === "pending" || e.status === "overdue")
        .reduce((sum, e) => sum + Number(e.amount), 0),
      count: currentData.length,
    };
  }, [expenses, activeTab, currentMonth]);

  // --- Submitter/Category Helpers ---
  const distinctCategories = useMemo(() => {
    const cats = new Set(expenses.map((e) => e.category).filter(Boolean));
    return Array.from(cats).sort();
  }, [expenses]);

  const filteredCategoryOptions = useMemo(() => {
    const term = categorySearchTerm.toLowerCase();
    return distinctCategories.filter((c) => c.toLowerCase().includes(term));
  }, [distinctCategories, categorySearchTerm]);

  const filteredSubmitterOptions = useMemo(() => {
    const term = submitterSearchTerm.toLowerCase();
    return {
      employees: employees.filter((e) =>
        e.full_name.toLowerCase().includes(term)
      ),
    };
  }, [employees, submitterSearchTerm]);

  const handleSelectCategory = (name: string) => {
    setFormData({ ...formData, category: name });
    setIsCategorySelectorOpen(false);
    setCategorySearchTerm("");
  };

  const toggleSubmitter = (name: string) => {
    setFormData({ ...formData, submitted_by: name });
    setIsSubmitterSelectorOpen(false);
  };

  const isAllSelected =
    sortedData.length > 0 && selectedIds.length === sortedData.length;

  if (loading)
    return (
      <div className="p-8 flex justify-center">
        <Loader2 className="animate-spin" />
      </div>
    );

  return (
    <motion.div
      className="h-screen flex flex-col p-8 overflow-hidden relative"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      {/* 1. Header */}
      <div className="mb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-bold">{getHeaderTitle()}</h1>
        </div>
        <Button
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          className="gap-2"
        >
          <Plus className="h-4 w-4" />
          New{" "}
          {activeTab === "expense"
            ? "Expense"
            : activeTab === "bill"
            ? "Bill"
            : "PO"}
        </Button>
      </div>

      {/* 2. Tabs */}
      <div className="mb-4 flex gap-4 overflow-x-auto shrink-0 border-border pb-1">
        <button
          onClick={() => setActiveTab("expense")}
          className={`pb-3 px-2 font-medium transition-colors flex items-center whitespace-nowrap ${
            activeTab === "expense"
              ? "border-b-2 border-primary text-primary"
              : "text-foreground/60 hover:text-foreground"
          }`}
        >
          <Receipt className="w-4 h-4 inline mr-2" />
          Expenses
          {expenseAlertCount > 0 && (
            <span className="ml-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-100 text-xs font-bold text-red-600">
              {expenseAlertCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab("bill")}
          className={`pb-3 px-2 font-medium transition-colors flex items-center whitespace-nowrap ${
            activeTab === "bill"
              ? "border-b-2 border-primary text-primary"
              : "text-foreground/60 hover:text-foreground"
          }`}
        >
          <Zap className="w-4 h-4 inline mr-2" />
          Bills
          {billAlertCount > 0 && (
            <span className="ml-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-100 text-xs font-bold text-red-600">
              {billAlertCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab("purchase_order")}
          className={`pb-3 px-2 font-medium transition-colors flex items-center whitespace-nowrap ${
            activeTab === "purchase_order"
              ? "border-b-2 border-primary text-primary"
              : "text-foreground/60 hover:text-foreground"
          }`}
        >
          <Truck className="w-4 h-4 inline mr-2" />
          Purchase Orders
          {poAlertCount > 0 && (
            <span className="ml-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-100 text-xs font-bold text-red-600">
              {poAlertCount}
            </span>
          )}
        </button>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          variants={tabVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="flex flex-col flex-1 min-h-0"
        >
          {/* 3. Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 shrink-0">
            <motion.div variants={itemVariants}>
              <Card>
                <CardContent className="px-4 py-0.1 flex items-center justify-between">
                  <div className="flex flex-col justify-center">
                    <p className="text-xs font-medium text-muted-foreground leading-tight">
                      Total {getHeaderTitle()} (Month)
                    </p>
                    <p className="text-lg font-bold leading-none mt-0.5">
                      ₱{stats.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center">
                    <FileText className="h-3 w-3 text-primary" />
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div variants={itemVariants}>
              <Card>
                <CardContent className="px-4 py-0.1 flex items-center justify-between">
                  <div className="flex flex-col justify-center">
                    <p className="text-xs font-medium text-muted-foreground leading-tight">
                      Paid / Approved
                    </p>
                    <p className="text-lg font-bold text-green-600 leading-none mt-0.5">
                      ₱{stats.paid.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div className="h-6 w-6 rounded-full bg-green-100 flex items-center justify-center">
                    <CheckCircle2 className="h-3 w-3 text-green-600" />
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div variants={itemVariants}>
              <Card>
                <CardContent className="px-4 py-0.1 flex items-center justify-between">
                  <div className="flex flex-col justify-center">
                    <p className="text-xs font-medium text-muted-foreground leading-tight">
                      Pending
                    </p>
                    <p className="text-lg font-bold text-yellow-600 leading-none mt-0.5">
                      ₱{stats.pending.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div className="h-6 w-6 rounded-full bg-yellow-100 flex items-center justify-center">
                    <Clock className="h-3 w-3 text-yellow-600" />
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* 4. Main Table Card */}
          <motion.div
            variants={itemVariants}
            className="flex-1 flex flex-col min-h-0"
          >
            <Card className="flex flex-col flex-1 border-primary/20 shadow-sm overflow-hidden gap-0 py-1.5">
              {/* Toolbar */}
              <div className="px-4 py-2 flex flex-col xl:flex-row gap-4 justify-between items-center shrink-0 border-b">
                <div className="flex flex-col md:flex-row items-center gap-4 w-full xl:w-auto">
                    {/* Search Input */}
                    <div className="relative w-full md:w-72">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <input
                            type="text"
                            placeholder={`Search ${activeTab.replace("_", " ")}s...`}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                    </div>

                    {/* Month Selector (Copied from Attendance) */}
                    <div className="flex items-center gap-2">
                         <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="outline"
                                size="icon"
                                onClick={handlePrevMonth}
                              >
                                <ChevronLeft className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Previous Month</TooltipContent>
                          </Tooltip>
                        </TooltipProvider>

                        <h2 className="text-sm font-semibold min-w-32 text-center whitespace-nowrap">
                          {currentMonth.toLocaleDateString("en-US", {
                            month: "long",
                            year: "numeric",
                          })}
                        </h2>

                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="outline"
                                size="icon"
                                onClick={handleNextMonth}
                              >
                                <ChevronRight className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Next Month</TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                </div>

                <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                  <AnimatePresence>
                    {selectedIds.length > 0 && (
                      <motion.div
                        layout
                        initial={{ width: 0, opacity: 0, x: 20 }}
                        animate={{ width: "auto", opacity: 1, x: 0 }}
                        exit={{ width: 0, opacity: 0, x: 20 }}
                        className="flex items-center gap-2 overflow-hidden mr-2"
                      >
                        {/* Single Item Actions */}
                        <AnimatePresence>
                          {selectedIds.length === 1 && (
                            <motion.div
                              initial={{ width: 0, opacity: 0, scale: 0.9 }}
                              animate={{ width: "auto", opacity: 1, scale: 1 }}
                              exit={{ width: 0, opacity: 0, scale: 0.9 }}
                              transition={{ duration: 0.2 }}
                              className="flex items-center gap-2 overflow-hidden"
                            >
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => {
                                  const exp = expenses.find(
                                    (e) => e.id === selectedIds[0]
                                  );
                                  if (exp) handleEdit(exp);
                                }}
                                className="gap-2"
                              >
                                <Edit2 className="w-4 h-4" /> Edit
                              </Button>
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => {
                                  const exp = expenses.find(
                                    (e) => e.id === selectedIds[0]
                                  );
                                  if (exp) handleDuplicate(exp);
                                }}
                                className="gap-2"
                              >
                                <Copy className="w-4 h-4" /> Copy
                              </Button>
                              <div className="h-6 w-px bg-border mx-2" />
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* Bulk Actions */}
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            initiateAction(
                              selectedIds,
                              viewArchived ? "unarchive" : "archive"
                            )
                          }
                          className="gap-2"
                        >
                          <Archive className="w-4 h-4" />
                          {viewArchived ? "Unarchive" : "Archive"}
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => initiateAction(selectedIds, "delete")}
                          className="gap-2"
                        >
                          <Trash2 className="w-4 h-4" /> Delete
                        </Button>
                        <div className="h-6 w-px bg-border mx-2" />
                        <span className="text-sm text-muted-foreground mr-2 whitespace-nowrap">
                          {selectedIds.length} Selected
                        </span>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setViewArchived(!viewArchived)}
                          className={
                            viewArchived
                              ? "bg-amber-100 text-amber-900 hover:bg-amber-200 dark:bg-amber-900 dark:text-amber-100 dark:hover:bg-amber-800"
                              : ""
                          }
                        >
                          <Archive
                            className={`w-4 h-4 ${
                              viewArchived
                                ? "text-amber-900 dark:text-amber-100"
                                : "text-muted-foreground"
                            }`}
                          />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>{viewArchived ? "View Active" : "View Archived"}</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>

                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="icon" onClick={fetchData}>
                          <RefreshCw className="w-4 h-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Refresh Table</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
              </div>

              {/* Table */}
              <CardContent className="flex-1 p-0 overflow-hidden relative">
                <div className="h-full overflow-y-auto overflow-x-auto [&::-webkit-scrollbar]:w-0 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-muted-foreground/30 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:hover:bg-muted-foreground/50">
                  <Table>
                    <TableHeader>
                      <TableRow className="sticky top-0 z-20 bg-card shadow-sm hover:bg-card">
                        <TableHead className="w-12 py-1 pl-4 whitespace-nowrap">
                          <input
                            type="checkbox"
                            className="accent-primary h-4 w-4 rounded border-gray-300"
                            checked={isAllSelected}
                            onChange={
                              isAllSelected ? handleUnselectAll : handleSelectAll
                            }
                          />
                        </TableHead>
                        <TableHead className="font-bold py-1 px-2 whitespace-nowrap text-left w-[1%]">
                          <Button
                            variant="ghost"
                            onClick={() => requestSort("description")}
                            className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                          >
                            Description {getSortIcon("description")}
                          </Button>
                        </TableHead>
                        <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                          <Button
                            variant="ghost"
                            onClick={() => requestSort("category")}
                            className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                          >
                            Category {getSortIcon("category")}
                          </Button>
                        </TableHead>
                        <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                          <Button
                            variant="ghost"
                            onClick={() => requestSort("amount")}
                            className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                          >
                            Amount {getSortIcon("amount")}
                          </Button>
                        </TableHead>
                        <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                          <Button
                            variant="ghost"
                            onClick={() => requestSort("date")}
                            className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                          >
                            Date {getSortIcon("date")}
                          </Button>
                        </TableHead>
                        <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                          <Button
                            variant="ghost"
                            onClick={() => requestSort("submitted_by")}
                            className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                          >
                            {getPayeeLabel()}{" "}
                            {getSortIcon("submitted_by")}
                          </Button>
                        </TableHead>
                        <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                          <Button
                            variant="ghost"
                            onClick={() => requestSort("status")}
                            className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                          >
                            Status {getSortIcon("status")}
                          </Button>
                        </TableHead>
                        <TableHead />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <AnimatePresence mode="popLayout">
                        {sortedData.map((exp) => {
                          const isSelected = selectedIds.includes(exp.id);
                          return (
                            <motion.tr
                              key={exp.id}
                              layout
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              className={`border-b transition-colors cursor-pointer ${
                                isSelected
                                  ? "bg-primary/5 hover:bg-primary/10"
                                  : "hover:bg-muted/50"
                              }`}
                              onClick={() => handleEdit(exp)}
                            >
                              <TableCell
                                className="py-1 pl-4"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => handleSelect(exp.id)}
                                  className="accent-primary h-4 w-4 rounded border-gray-300"
                                />
                              </TableCell>
                              <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                                <span className="font-medium">
                                  {exp.description}
                                </span>
                              </TableCell>
                              <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground">
                                  {exp.category}
                                </span>
                              </TableCell>
                              <TableCell className="py-1 px-2 whitespace-nowrap text-left font-medium">
                                ₱
                                {Number(exp.amount).toLocaleString(undefined, {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}
                              </TableCell>
                              <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                                <div className="flex items-center gap-2">
                                  {formatDate(exp.date)}
                                  {(exp.status === "pending" ||
                                    exp.status === "overdue") && (
                                    <TooltipProvider>
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <AlertTriangle className="w-4 h-4 text-yellow-500" />
                                        </TooltipTrigger>
                                        <TooltipContent>
                                          <p>Attention Required</p>
                                        </TooltipContent>
                                      </Tooltip>
                                    </TooltipProvider>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                                {exp.submitted_by}
                              </TableCell>
                              <TableCell
                                className="py-1 px-2 whitespace-nowrap text-left"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <select
                                  value={exp.status}
                                  onChange={(e) =>
                                    handleUpdateStatus(exp.id, e.target.value)
                                  }
                                  className={`px-2 py-1 rounded text-sm ${getStatusColor(
                                    exp.status
                                  )} cursor-pointer border-0 ring-1 ring-inset ring-gray-200`}
                                >
                                  <option value="pending">Pending</option>
                                  <option value="approved">Approved</option>
                                  <option value="rejected">Rejected</option>
                                  <option value="paid">Paid</option>
                                  <option value="overdue">Overdue</option>
                                </select>
                              </TableCell>
                              <TableCell />
                            </motion.tr>
                          );
                        })}
                      </AnimatePresence>
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>
      </AnimatePresence>

      {/* Expense Form Modal (Pop-up) */}
      <AnimatePresence>
        {showForm && (
          <>
            <motion.div
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-black/20 z-50 backdrop-blur-sm"
              onClick={resetForm}
            />
            <motion.div
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed left-1/2 top-1/2 w-full max-w-2xl z-50"
            >
              <Card className="border-primary/20 shadow-2xl relative max-h-[90vh] flex flex-col overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between border-b space-y-0">
                  <CardTitle className="text-lg font-semibold">
                    {editingId ? "Edit" : "New"}{" "}
                    {activeTab === "expense"
                      ? "Expense"
                      : activeTab === "bill"
                      ? "Bill"
                      : "Purchase Order"}
                  </CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-full"
                    onClick={resetForm}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </CardHeader>
                <CardContent className="overflow-y-auto space-y-4">
                  <AnimatePresence>
                    {validationError && (
                      <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        className="p-3 bg-red-50 text-red-700 rounded-md flex items-center gap-2 border border-red-200"
                      >
                        <AlertTriangle className="w-4 h-4" />
                        <span className="text-sm font-medium">
                          {validationError}
                        </span>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Description - Full Width */}
                    <div className="col-span-1 md:col-span-2 flex flex-col gap-2">
                      <label className="text-sm font-medium">Description</label>
                      <input
                        className="px-4 py-2 border border-input rounded-lg bg-background"
                        placeholder="e.g. Office Supplies / Meralco Bill"
                        value={formData.description}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            description: e.target.value,
                          })
                        }
                      />
                    </div>

                    {/* Category Selector (Custom Window) */}
                    <div className="flex flex-col gap-2 relative">
                      <label className="text-sm font-medium">Category</label>

                      <div
                        className="min-h-10.5 px-3 py-2 border border-input rounded-lg bg-background cursor-pointer flex items-center hover:border-primary/50 transition-colors"
                        onClick={() => setIsCategorySelectorOpen(true)}
                      >
                        {formData.category ? (
                          <span className="bg-primary/10 text-primary text-xs px-2 py-1 rounded-md flex items-center gap-1 font-medium border border-primary/20">
                            {formData.category}
                            <X
                              className="w-3 h-3 cursor-pointer hover:text-red-500"
                              onClick={(e) => {
                                e.stopPropagation();
                                setFormData({ ...formData, category: "" });
                              }}
                            />
                          </span>
                        ) : (
                          <span className="text-muted-foreground text-sm">
                            Select or create category...
                          </span>
                        )}
                        <div className="ml-auto">
                          <ChevronDown className="w-4 h-4 text-muted-foreground" />
                        </div>
                      </div>
                    </div>

                    {/* Amount */}
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">Amount (₱)</label>
                      <input
                        className="px-4 py-2 border border-input rounded-lg bg-background"
                        type="number"
                        placeholder="e.g. 1500.00"
                        value={formData.amount}
                        onChange={(e) =>
                          setFormData({ ...formData, amount: e.target.value })
                        }
                      />
                    </div>

                    {/* Date - Full Width */}
                    <div className="col-span-1 md:col-span-2 flex flex-col gap-2">
                      <label className="text-sm font-medium">Date</label>
                      <input
                        className="px-4 py-2 border border-input rounded-lg bg-background"
                        type="date"
                        value={formData.date}
                        onChange={(e) =>
                          setFormData({ ...formData, date: e.target.value })
                        }
                      />
                    </div>

                    {/* Submitted By / Payee - Custom Multi-Select */}
                    <div className="col-span-1 md:col-span-2 flex flex-col gap-2 relative">
                      <label className="text-sm font-medium">
                        {getPayeeLabel()}
                      </label>

                      <div
                        className="min-h-10.5 px-3 py-2 border border-input rounded-lg bg-background cursor-pointer flex flex-wrap gap-2 items-center hover:border-primary/50 transition-colors"
                        onClick={() => setIsSubmitterSelectorOpen(true)}
                      >
                        {formData.submitted_by ? (
                          <span className="bg-primary/10 text-primary text-xs px-2 py-1 rounded-md flex items-center gap-1 font-medium border border-primary/20">
                            {formData.submitted_by}
                            <X
                              className="w-3 h-3 cursor-pointer hover:text-red-500"
                              onClick={(e) => {
                                e.stopPropagation();
                                setFormData({ ...formData, submitted_by: "" });
                              }}
                            />
                          </span>
                        ) : (
                          <span className="text-muted-foreground text-sm">
                            Select...
                          </span>
                        )}
                        <div className="ml-auto">
                          <ChevronDown className="w-4 h-4 text-muted-foreground" />
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
                <div className="p-4 pb-0 border-t flex items-center justify-start gap-3 bg-card mt-auto">
                  <Button onClick={handleSave}>
                    {editingId ? "Update" : "Submit"}
                  </Button>
                  <Button variant="ghost" onClick={resetForm}>
                    Cancel
                  </Button>
                </div>
              </Card>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* --- Category Selection Modal (Fixed Position, High Z-Index) --- */}
      <AnimatePresence>
        {isCategorySelectorOpen && (
          <>
            <motion.div
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-black/20 z-[60] backdrop-blur-sm"
              onClick={() => setIsCategorySelectorOpen(false)}
            />
            <motion.div
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed left-1/2 top-1/2 w-[400px] max-w-[90vw] z-[70] bg-background border rounded-xl shadow-2xl flex flex-col max-h-125"
            >
              <div className="p-3 border-b flex items-center justify-between">
                <h3 className="font-semibold text-sm">Select Category</h3>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => setIsCategorySelectorOpen(false)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <div className="p-3 border-b bg-muted/30">
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <input
                    autoFocus
                    type="text"
                    placeholder="Search or create..."
                    value={categorySearchTerm}
                    onChange={(e) => setCategorySearchTerm(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        if (categorySearchTerm.trim())
                          handleSelectCategory(categorySearchTerm);
                      }
                    }}
                    className="w-full pl-8 pr-4 py-2 text-sm bg-background border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>
              <div className="overflow-y-auto flex-1 p-2 space-y-4">
                {categorySearchTerm &&
                  !distinctCategories.some(
                    (c) =>
                      c.toLowerCase() === categorySearchTerm.toLowerCase()
                  ) && (
                    <div>
                      <h4 className="px-2 text-xs font-semibold text-muted-foreground uppercase mb-1">
                        Create New
                      </h4>
                      <div
                        className="flex items-center gap-2 px-2 py-1.5 hover:bg-muted rounded-md cursor-pointer text-sm"
                        onClick={() => {
                          handleSelectCategory(categorySearchTerm);
                          setIsCategorySelectorOpen(false);
                        }}
                      >
                        <div className="flex items-center justify-center w-4 h-4">
                          <Plus className="w-4 h-4 text-muted-foreground" />
                        </div>
                        <span>
                          Create "<strong>{categorySearchTerm}</strong>"
                        </span>
                      </div>
                    </div>
                  )}
                <div>
                  <h4 className="px-2 text-xs font-semibold text-muted-foreground uppercase mb-1">
                    Existing Categories
                  </h4>
                  {filteredCategoryOptions.length === 0 ? (
                    <div className="px-2 text-sm text-muted-foreground italic">
                      {categorySearchTerm
                        ? "No matching categories found."
                        : "No categories yet."}
                    </div>
                  ) : (
                    filteredCategoryOptions.map((cat) => (
                      <div
                        key={cat}
                        className="flex items-center justify-between px-2 py-1.5 hover:bg-muted rounded-md cursor-pointer text-sm"
                        onClick={() => handleSelectCategory(cat)}
                      >
                        <div className="flex items-center gap-2">
                          <Tag className="w-4 h-4 text-muted-foreground" />
                          <span>{cat}</span>
                        </div>
                        {formData.category === cat && (
                          <Check className="w-4 h-4 text-primary" />
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* --- Submitter Selection Modal --- */}
      <AnimatePresence>
        {isSubmitterSelectorOpen && (
          <>
            <motion.div
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-black/20 z-[60] backdrop-blur-sm"
              onClick={() => setIsSubmitterSelectorOpen(false)}
            />
            <motion.div
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed left-1/2 top-1/2 w-[400px] max-w-[90vw] z-[70] bg-background border rounded-xl shadow-2xl flex flex-col max-h-125"
            >
              <div className="p-3 border-b flex items-center justify-between">
                <h3 className="font-semibold text-sm">Select {getPayeeLabel()}</h3>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => setIsSubmitterSelectorOpen(false)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <div className="p-3 border-b bg-muted/30">
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <input
                    autoFocus
                    type="text"
                    placeholder="Search..."
                    value={submitterSearchTerm}
                    onChange={(e) => setSubmitterSearchTerm(e.target.value)}
                    className="w-full pl-8 pr-4 py-2 text-sm bg-background border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>
              <div className="overflow-y-auto flex-1 p-2 space-y-4">
                {activeTab === "expense" && (
                  <div>
                    <h4 className="px-2 text-xs font-semibold text-muted-foreground uppercase mb-1">
                      Employees
                    </h4>
                    {filteredSubmitterOptions.employees.map((emp) => (
                      <div
                        key={emp.id}
                        className="flex items-center gap-2 px-2 py-1.5 hover:bg-muted rounded-md cursor-pointer text-sm"
                        onClick={() => toggleSubmitter(emp.full_name)}
                      >
                        <div className="flex flex-col">
                          <span className="font-medium">{emp.full_name}</span>
                          <span className="text-xs text-muted-foreground">
                            {emp.position}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                
                {/* Fallback allowing manual entry if needed or simple list */}
                {submitterSearchTerm && !filteredSubmitterOptions.employees.some(e => e.full_name.toLowerCase() === submitterSearchTerm.toLowerCase()) && (
                   <div
                        className="flex items-center gap-2 px-2 py-1.5 hover:bg-muted rounded-md cursor-pointer text-sm"
                        onClick={() => toggleSubmitter(submitterSearchTerm)}
                      >
                        <Plus className="w-4 h-4 text-muted-foreground" />
                        <span>Use "<strong>{submitterSearchTerm}</strong>"</span>
                      </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Confirmation Dialog */}
      <AlertDialog
        open={alertConfig.isOpen}
        onOpenChange={(open) => {
          if (!open) setAlertConfig({ ...alertConfig, isOpen: false });
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {alertConfig.type === "delete"
                ? `Delete ${alertConfig.ids.length} Item(s)?`
                : alertConfig.type === "archive"
                ? `Archive ${alertConfig.ids.length} Item(s)?`
                : `Unarchive ${alertConfig.ids.length} Item(s)?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {alertConfig.type === "delete"
                ? "This action cannot be undone. This will permanently remove the record."
                : "This will update the archive status."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmAction}
              className={
                alertConfig.type === "delete"
                  ? "bg-destructive text-white hover:bg-destructive/90"
                  : ""
              }
            >
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
}