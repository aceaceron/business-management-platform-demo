"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { generateDummyData } from "@/lib/dummyData";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Plus,
  Edit2,
  Trash2,
  Archive,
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
  ChevronDown,
  RefreshCw,
  Copy,
  Receipt,
  Truck,
  Zap,
  ChevronLeft,
  ChevronRight,
  Printer,
  User,
  Users,
  AlertCircle,
  Download,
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { motion, AnimatePresence, Variants } from "framer-motion";

// --- Constants ---
const EXPENSE_CATEGORIES = [
  "Office Supplies",
  "Travel & Transportation",
  "Meals & Entertainment",
  "Maintenance & Repairs",
  "Software Subscriptions",
  "Hardware & Equipment",
  "Miscellaneous",
];

const BILL_CATEGORIES = [
  "Utilities (Electricity/Water)",
  "Internet & Comm",
  "Rent & Lease",
  "Insurance",
  "Taxes & Licenses",
  "Professional Fees",
  "Miscellaneous",
];

// --- Print Stylesheet for PO Receipt ---
const PRINT_STYLE_ID = "po-print-styles";
function ensurePrintStyles() {
  if (typeof document === "undefined") return;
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
      #__po_print_clone__ {
        display: block !important;
        position: static !important;
        width: 210mm !important;
        min-height: 297mm !important;
        margin: 0 auto !important;
        box-shadow: none !important;
        background: #fff !important;
        padding: 20mm 18mm !important;
        box-sizing: border-box !important;
      }
      #__po_print_clone__ .print-grey-row {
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
  clone.id = "__po_print_clone__";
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

// --- Interfaces ---
type TabType = "expense" | "bill" | "purchase_order";

interface Expense {
  id: string;
  description: string;
  category: string;
  amount: number | string;
  date: string;
  submitted_by: string;
  status: "approved" | "pending" | "rejected" | "paid" | "overdue";
  type: "expense" | "bill";
  archived: boolean;
}

interface PurchaseOrder {
  id: string;
  po_number: string;
  supplier_name: string;
  supplier_contact: string;
  supplier_address: string;
  date: string;
  items: POItem[];
  amount: number;
  status: "pending" | "approved" | "rejected" | "completed";
  prepared_by_id: string | null;
  checked_by_id: string | null;
  archived: boolean;
}

interface POItem {
  name: string;
  quantity: number;
  unit: string;
  price: number;
  total: number;
}

interface Employee {
  id: string;
  full_name: string;
  department: string;
  position: string;
  archived: boolean;
}

interface CompanySettings {
  company_name: string;
  address: string;
  proprietor: string;
  tin: string;
  phone: string;
  email: string;
  logo_url: string;
  show_company_name_pdf: boolean;
  show_address_pdf: boolean;
  show_proprietor_pdf: boolean;
  show_tin_pdf: boolean;
  show_phone_pdf: boolean;
  show_email_pdf: boolean;
  show_logo_pdf: boolean;
}

// --- Animations ---
const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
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

// --- Modals ---
interface CategorySelectorProps {
  isOpen: boolean;
  onClose: () => void;
  categories: string[];
  onSelect: (category: string) => void;
  selectedCategory: string | null;
  title: string;
}

function CategorySelector({
  isOpen,
  onClose,
  categories,
  onSelect,
  selectedCategory,
  title,
}: CategorySelectorProps) {
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    if (isOpen) setSearchTerm("");
  }, [isOpen]);

  const filtered = categories.filter((c) =>
    c.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const showAddCustom =
    searchTerm.trim().length > 0 &&
    !categories.some((c) => c.toLowerCase() === searchTerm.trim().toLowerCase());

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            variants={backdropVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed inset-0 bg-black/20 z-[80] backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed left-1/2 top-1/2 w-96 max-w-[90vw] z-[80] bg-background border rounded-xl shadow-2xl flex flex-col max-h-[80vh]"
          >
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="font-semibold text-sm">{title}</h3>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={onClose}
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
                  placeholder="Search or add category..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-4 py-2 text-sm bg-background border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>
            <div className="overflow-y-auto flex-1 p-2 space-y-1">
              {filtered.map((cat) => {
                const isSelected = selectedCategory === cat;
                return (
                  <div
                    key={cat}
                    className="flex items-center gap-3 px-3 py-2 hover:bg-muted rounded-md cursor-pointer text-sm group transition-colors"
                    onClick={() => {
                      onSelect(cat);
                      onClose();
                    }}
                  >
                    <div
                      className={`w-4 h-4 border rounded flex items-center justify-center ${
                        isSelected
                          ? "bg-primary border-primary text-primary-foreground"
                          : "border-muted-foreground"
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3" />}
                    </div>
                    <span className="font-medium">{cat}</span>
                  </div>
                );
              })}
              {showAddCustom && (
                <div
                  className="flex items-center gap-3 px-3 py-2 hover:bg-muted rounded-md cursor-pointer text-sm group transition-colors text-primary"
                  onClick={() => {
                    onSelect(searchTerm.trim());
                    onClose();
                  }}
                >
                  <Plus className="w-4 h-4" />
                  <span className="font-medium">
                    Add "{searchTerm.trim()}"
                  </span>
                </div>
              )}
              {filtered.length === 0 && !showAddCustom && (
                <div className="px-4 py-8 text-center text-sm text-muted-foreground italic flex flex-col items-center gap-2">
                  No categories found.
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

interface EmployeeSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  employees: Employee[];
  onSelect: (employeeId: string) => void;
  selectedId: string | null;
  title: string;
}

function EmployeeSelector({
  isOpen,
  onClose,
  employees,
  onSelect,
  selectedId,
  title,
}: EmployeeSelectorProps) {
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    if (isOpen) setSearchTerm("");
  }, [isOpen]);

  const filteredEmployees = employees.filter((e) =>
    e.full_name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const groupedEmployees = useMemo(() => {
    const groups: Record<string, typeof employees> = {};
    filteredEmployees.forEach((emp) => {
      const dept = emp.department || "Other";
      if (!groups[dept]) groups[dept] = [];
      groups[dept].push(emp);
    });
    return groups;
  }, [filteredEmployees]);

  const sortedDepartments = useMemo(
    () => Object.keys(groupedEmployees).sort(),
    [groupedEmployees],
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            variants={backdropVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed inset-0 bg-black/20 z-[80] backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed left-1/2 top-1/2 w-96 max-w-[90vw] z-[80] bg-background border rounded-xl shadow-2xl flex flex-col max-h-[80vh]"
          >
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="font-semibold text-sm">{title}</h3>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={onClose}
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
                  placeholder="Search employee..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-4 py-2 text-sm bg-background border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>
            <div className="overflow-y-auto flex-1 p-2 space-y-1">
              {filteredEmployees.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-muted-foreground italic flex flex-col items-center gap-2">
                  <Users className="w-8 h-8 opacity-20" /> No matching employees
                  found.
                </div>
              ) : (
                sortedDepartments.map((dept) => (
                  <div key={dept} className="mb-2">
                    <h4 className="px-2 text-xs font-semibold text-muted-foreground uppercase mb-1 mt-2 bg-background/95 backdrop-blur-sm sticky top-0 py-1 z-10 border-b border-border/50">
                      {dept}
                    </h4>
                    {groupedEmployees[dept].map((emp) => {
                      const isSelected = selectedId === emp.id;
                      return (
                        <div
                          key={emp.id}
                          className="flex items-center gap-3 px-3 py-2 hover:bg-muted rounded-md cursor-pointer text-sm group transition-colors"
                          onClick={() => {
                            onSelect(emp.id);
                            onClose();
                          }}
                        >
                          <div
                            className={`w-4 h-4 border rounded flex items-center justify-center ${
                              isSelected
                                ? "bg-primary border-primary text-primary-foreground"
                                : "border-muted-foreground"
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3" />}
                          </div>
                          <div className="flex flex-col">
                            <span className="font-medium">{emp.full_name}</span>
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              {emp.position}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export function ExpensesClaims() {
  // --- Tab State ---
  const [activeTab, setActiveTab] = useState<TabType>("expense");

  // --- Shared Data State ---
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [companySettings, setCompanySettings] = useState<CompanySettings>({
    company_name: "",
    address: "",
    proprietor: "",
    tin: "",
    phone: "",
    email: "",
    logo_url: "",
    show_company_name_pdf: true,
    show_address_pdf: true,
    show_proprietor_pdf: true,
    show_tin_pdf: true,
    show_phone_pdf: true,
    show_email_pdf: true,
    show_logo_pdf: true,
  });

  const [loading, setLoading] = useState(true);

  // Filters & Selection
  const [searchTerm, setSearchTerm] = useState("");
  const [viewArchived, setViewArchived] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [availableYears, setAvailableYears] = useState<number[]>([
    new Date().getFullYear(),
  ]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Sorting State
  const [sortConfig, setSortConfig] = useState<{
    key: string;
    direction: "asc" | "desc";
  }>({ key: "date", direction: "desc" });

  // Confirmation Dialog
  const [alertConfig, setAlertConfig] = useState<{
    isOpen: boolean;
    ids: string[];
    type: "archive" | "unarchive" | "delete" | null;
  }>({ isOpen: false, ids: [], type: null });

  // Forms State
  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [expenseFormData, setExpenseFormData] = useState({
    description: "",
    category: "",
    amount: "",
    date: "",
    submitted_by: "",
    type: "expense" as TabType,
  });

  const [showPOForm, setShowPOForm] = useState(false);
  const [editingPOId, setEditingPOId] = useState<string | null>(null);
  const [poFormData, setPOFormData] = useState<{
    po_number: string;
    supplier_name: string;
    supplier_contact: string;
    supplier_address: string;
    date: string;
    items: POItem[];
    prepared_by_id: string;
    checked_by_id: string;
    status: "pending" | "approved" | "rejected" | "completed";
  }>({
    po_number: "",
    supplier_name: "",
    supplier_contact: "",
    supplier_address: "",
    date: "",
    items: [],
    prepared_by_id: "",
    checked_by_id: "",
    status: "pending",
  });

  // Duplicate PO verification State
  const [poIdWarning, setPoIdWarning] = useState<string | null>(null);
  const originalPoNumberRef = useRef<string | null>(null);

  const [viewingPO, setViewingPO] = useState<PurchaseOrder | null>(null);

  // Expense Selectors State
  const [isSubmitterSelectorOpen, setIsSubmitterSelectorOpen] = useState(false);
  const [isCategorySelectorOpen, setIsCategorySelectorOpen] = useState(false);

  const [isEmployeeSelectorOpen, setIsEmployeeSelectorOpen] = useState(false);
  const [targetEmployeeField, setTargetEmployeeField] = useState<
    "prepared_by" | "checked_by" | null
  >(null);

  // --- Data Fetching ---
  const fetchData = async () => {
    setLoading(true);

    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, 500));

    const dummyData = generateDummyData();

    // Map dummy expenses to fit the interface
    const mappedExpenses: Expense[] = dummyData.expenses.map((e) => ({
      id: String(e.id),
      description: e.description,
      category: e.category,
      amount: e.amount,
      date: e.date,
      submitted_by: e.submitted_by,
      status: e.status as Expense["status"],
      type: e.type as "expense" | "bill", // Now directly from data
      archived: false,
    }));

    setExpenses(mappedExpenses);
    
    // Purchase Orders now coming from dummy data
    const mappedPOs: PurchaseOrder[] = (dummyData.purchaseOrders || []).map(po => ({
        ...po,
        id: String(po.id),
        status: po.status as PurchaseOrder['status'],
        archived: false
    }));

    setPurchaseOrders(mappedPOs);

    // Map dummy employees
    const mappedEmployees: Employee[] = dummyData.employees.map((e) => ({
      id: String(e.id),
      full_name: e.name,
      department: e.shift === "morning" ? "Morning Shift" : "Night Shift",
      position: "Staff",
      archived: e.archived || e.status === "inactive",
    }));

    setEmployees(mappedEmployees.filter((e) => !e.archived));

    // FETCH COMPANY SETTINGS DIRECTLY FROM DUMMY DATA
    setCompanySettings(dummyData.companyInfo);

    const allDates = [...mappedExpenses.map((e) => e.date), ...mappedPOs.map(po => po.date)].filter(Boolean);
    const years = Array.from(
      new Set(
        allDates.map((d) => new Date(d).getFullYear()).filter((y) => !isNaN(y)),
      ),
    );
    if (!years.includes(new Date().getFullYear()))
      years.push(new Date().getFullYear());
    setAvailableYears(years.sort((a, b) => a - b));

    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    setSelectedIds([]);
    setSearchTerm("");
    setViewArchived(false);
  }, [activeTab]);

  // --- Date Handlers ---
  const handlePrevMonth = () =>
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1),
    );
  const handleNextMonth = () =>
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1),
    );

  // --- PDF Download Handler ---
  const handleDownloadPDF = async () => {
    const element = document.getElementById("po-modal-content");
    if (!element || !viewingPO) return;

    const sanitizeFileName = (str: string): string =>
      (str || "")
        .replace(/[/\\?%*:|"<>]/g, "")
        .replace(/\s+/g, " ")
        .trim();

    const supplierName = viewingPO.supplier_name || "Supplier";
    const finalFileName = `${sanitizeFileName(viewingPO.po_number)}-${sanitizeFileName(supplierName)}-PO`;

    // Convert logo img src to base64 so it renders inside the iframe
    const cloneEl = element.cloneNode(true) as HTMLElement;
    const imgs = cloneEl.querySelectorAll("img");
    await Promise.all(
      Array.from(imgs).map(
        (img) =>
          new Promise<void>((resolve) => {
            if (!img.src) return resolve();
            const canvas = document.createElement("canvas");
            const image = new Image();
            image.crossOrigin = "anonymous";
            image.onload = () => {
              canvas.width = image.naturalWidth;
              canvas.height = image.naturalHeight;
              canvas.getContext("2d")?.drawImage(image, 0, 0);
              try {
                img.src = canvas.toDataURL("image/png");
              } catch {}
              resolve();
            };
            image.onerror = () => resolve();
            image.src = img.src;
          }),
      ),
    );

    const printContents = cloneEl.innerHTML;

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
              #po-modal-content {
                width: 210mm;
                min-height: 297mm;
                padding: 20mm 18mm !important;
                box-sizing: border-box !important;
                background: #ffffff !important;
              }
              .print-grey-row {
                background-color: #f3f4f6 !important;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }
            </style>
          </head>
          <body>
            <div id="po-modal-content">
               ${printContents}
            </div>
            <script>
              window.onload = function() {
                const element = document.getElementById('po-modal-content');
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

  // --- Alert Counts ---
  const expenseAlertCount = useMemo(
    () =>
      expenses.filter(
        (e) =>
          e.type === "expense" &&
          !e.archived &&
          (e.status === "pending" || e.status === "overdue"),
      ).length,
    [expenses],
  );
  const billAlertCount = useMemo(
    () =>
      expenses.filter(
        (e) =>
          e.type === "bill" &&
          !e.archived &&
          (e.status === "pending" || e.status === "overdue"),
      ).length,
    [expenses],
  );
  const poAlertCount = useMemo(
    () =>
      purchaseOrders.filter((e) => !e.archived && e.status === "pending")
        .length,
    [purchaseOrders],
  );

  // --- Filtering & Sorting ---
  const targetMonthStr = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, "0")}`;

  const filteredData = useMemo(() => {
    if (activeTab === "purchase_order") {
      return purchaseOrders.filter((po) => {
        const term = searchTerm.toLowerCase();
        const supplierName = po.supplier_name?.toLowerCase() || "";
        const matchesSearch =
          po.po_number.toLowerCase().includes(term) ||
          supplierName.includes(term) ||
          po.amount.toString().includes(term);
        const matchesArchive = viewArchived ? po.archived : !po.archived;
        const matchesDate = po.date
          ? po.date.startsWith(targetMonthStr)
          : false;
        return matchesSearch && matchesArchive && matchesDate;
      });
    } else {
      return expenses.filter((exp) => {
        if (exp.type !== activeTab) return false;
        const term = searchTerm.toLowerCase();
        const matchesSearch =
          exp.description.toLowerCase().includes(term) ||
          exp.category.toLowerCase().includes(term) ||
          exp.submitted_by.toLowerCase().includes(term) ||
          exp.amount.toString().includes(term);
        const matchesArchive = viewArchived ? exp.archived : !exp.archived;
        const matchesDate = exp.date
          ? exp.date.startsWith(targetMonthStr)
          : false;
        return matchesSearch && matchesArchive && matchesDate;
      });
    }
  }, [
    expenses,
    purchaseOrders,
    activeTab,
    searchTerm,
    viewArchived,
    currentMonth,
  ]);

  const sortedData = useMemo(() => {
    return [...filteredData].sort((a: any, b: any) => {
      let valA = a[sortConfig.key] || "";
      let valB = b[sortConfig.key] || "";
      if (sortConfig.key === "supplier") {
        valA = a.supplier_name || "";
        valB = b.supplier_name || "";
      }
      if (sortConfig.key === "amount") {
        valA = Number(valA);
        valB = Number(valB);
      }
      if (valA < valB) return sortConfig.direction === "asc" ? -1 : 1;
      if (valA > valB) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [filteredData, sortConfig]);

  const requestSort = (key: string) => {
    let direction: "asc" | "desc" = "asc";
    if (sortConfig.key === key && sortConfig.direction === "asc")
      direction = "desc";
    setSortConfig({ key, direction });
  };

  const getSortIcon = (columnKey: string) => {
    if (sortConfig.key !== columnKey)
      return <ArrowUpDown className="ml-2 h-4 w-4" />;
    return sortConfig.direction === "asc" ? (
      <ArrowUp className="ml-2 h-4 w-4" />
    ) : (
      <ArrowDown className="ml-2 h-4 w-4" />
    );
  };

  // --- Format Helpers ---
  const formatDate = (dateString: string) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    const months = [
      "Jan.",
      "Feb.",
      "Mar.",
      "Apr.",
      "May",
      "Jun.",
      "Jul.",
      "Aug.",
      "Sep.",
      "Oct.",
      "Nov.",
      "Dec.",
    ];
    return `${months[date.getMonth()]} ${date.getDate().toString().padStart(2, "0")}, ${date.getFullYear()}`;
  };

  const getEmployeeName = (id?: string | null) => {
    if (!id) return "";
    return employees.find((e) => e.id === id)?.full_name || "Unknown";
  };

  // --- Purchase Order Form Handlers ---
  const generatePONumber = () => {
    const yearShort = new Date().getFullYear().toString().slice(-2);
    const prefix = `PO${yearShort}-`;
    const regex = new RegExp(`^${prefix}(\\d+)$`, "i");
    let maxNum = 0;
    purchaseOrders.forEach((po) => {
      if (po.po_number && po.po_number.match(regex)) {
        maxNum = Math.max(maxNum, parseInt(po.po_number.match(regex)![1], 10));
      }
    });
    return `${prefix}${(maxNum + 1).toString().padStart(4, "0")}`;
  };

  const resetPOForm = () => {
    setPOFormData({
      po_number: generatePONumber(),
      supplier_name: "",
      supplier_contact: "",
      supplier_address: "",
      date: new Date().toISOString().split("T")[0],
      items: [],
      prepared_by_id: "",
      checked_by_id: "",
      status: "pending",
    });
    setEditingPOId(null);
    originalPoNumberRef.current = null;
    setPoIdWarning(null);
    setShowPOForm(false);
    setValidationError(null);
  };

  const handlePoIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setPOFormData({ ...poFormData, po_number: val });
    setValidationError(null);

    const normalized = val.trim().toLowerCase();
    const isDuplicate = purchaseOrders.some((po) => {
      if (!po.po_number) return false;
      const isMatch = po.po_number.toLowerCase() === normalized;
      const isSelf =
        editingPOId &&
        originalPoNumberRef.current !== null &&
        po.po_number.toLowerCase() ===
          originalPoNumberRef.current.toLowerCase();
      return isMatch && !isSelf;
    });

    setPoIdWarning(isDuplicate ? "This P.O. Number already exists." : null);
  };

  const handleSavePO = async () => {
    setValidationError(null);
    if (
      !poFormData.po_number ||
      !poFormData.supplier_name ||
      poFormData.items.length === 0
    ) {
      setValidationError(
        "PO Number, Supplier Name, and at least one item are required.",
      );
      return;
    }

    const totalAmount = poFormData.items.reduce(
      (sum, item) => sum + item.total,
      0,
    );
    const baseData = {
      po_number: poFormData.po_number,
      supplier_name: poFormData.supplier_name,
      supplier_contact: poFormData.supplier_contact,
      supplier_address: poFormData.supplier_address,
      date: poFormData.date || new Date().toISOString().split("T")[0],
      items: poFormData.items,
      amount: totalAmount,
      prepared_by_id: poFormData.prepared_by_id || null,
      checked_by_id: poFormData.checked_by_id || null,
      status: poFormData.status,
    };

    if (editingPOId) {
      setPurchaseOrders((prev) =>
        prev.map((e) => (e.id === editingPOId ? { ...e, ...baseData } : e)),
      );
      resetPOForm();
    } else {
      const newPO: PurchaseOrder = {
        id: Math.random().toString(36).substring(7),
        ...baseData,
        archived: false
      };
      setPurchaseOrders([newPO, ...purchaseOrders]);
      resetPOForm();
    }
  };

  const handleEditPO = (po: PurchaseOrder) => {
    setEditingPOId(po.id);
    originalPoNumberRef.current = po.po_number;
    setPoIdWarning(null);
    setPOFormData({
      po_number: po.po_number,
      supplier_name: po.supplier_name || "",
      supplier_contact: po.supplier_contact || "",
      supplier_address: po.supplier_address || "",
      date: po.date,
      items: po.items || [],
      prepared_by_id: po.prepared_by_id || "",
      checked_by_id: po.checked_by_id || "",
      status: po.status,
    });
    setShowPOForm(true);
  };

  const handleDuplicatePO = (po: PurchaseOrder) => {
    setEditingPOId(null);
    originalPoNumberRef.current = null;
    setPoIdWarning(null);
    setPOFormData({
      po_number: generatePONumber(),
      supplier_name: po.supplier_name || "",
      supplier_contact: po.supplier_contact || "",
      supplier_address: po.supplier_address || "",
      date: new Date().toISOString().split("T")[0],
      items: po.items || [],
      prepared_by_id: po.prepared_by_id || "",
      checked_by_id: po.checked_by_id || "",
      status: "pending",
    });
    setShowPOForm(true);
  };

  const handleUpdatePOStatus = async (id: string, status: string) => {
    setPurchaseOrders(
      purchaseOrders.map((e) =>
        e.id === id ? { ...e, status: status as any } : e,
      ),
    );
  };

  // --- Expense Form Handlers ---
  const resetExpenseForm = () => {
    setExpenseFormData({
      description: "",
      category: "",
      amount: "",
      date: "",
      submitted_by: "",
      type: activeTab as TabType,
    });
    setEditingExpenseId(null);
    setShowExpenseForm(false);
    setValidationError(null);
  };

  const handleSaveExpense = async () => {
    setValidationError(null);
    if (
      !expenseFormData.description ||
      !expenseFormData.amount ||
      !expenseFormData.category
    ) {
      setValidationError("Description, Category, and Amount are required.");
      return;
    }
    const baseData = {
      description: expenseFormData.description,
      category: expenseFormData.category,
      amount: expenseFormData.amount,
      date: expenseFormData.date || new Date().toISOString().split("T")[0],
      submitted_by: expenseFormData.submitted_by || "Unknown",
      type: expenseFormData.type,
    };
    
    if (editingExpenseId) {
      setExpenses((prev) =>
        prev.map((e) =>
          e.id === editingExpenseId ? ({ ...e, ...baseData } as Expense) : e,
        ),
      );
      resetExpenseForm();
    } else {
      const newExp: Expense = {
        id: Math.random().toString(36).substring(7),
        ...baseData,
        status: "pending",
        archived: false
      } as Expense;
      setExpenses([newExp, ...expenses]);
      resetExpenseForm();
    }
  };

  const handleEditExpense = (exp: Expense) => {
    setEditingExpenseId(exp.id);
    setExpenseFormData({
      description: exp.description,
      category: exp.category,
      amount: exp.amount.toString(),
      date: exp.date,
      submitted_by: exp.submitted_by,
      type: exp.type,
    });
    setShowExpenseForm(true);
  };

  const handleDuplicateExpense = (exp: Expense) => {
    setEditingExpenseId(null);
    setExpenseFormData({
      description: `${exp.description} (Copy)`,
      category: exp.category,
      amount: exp.amount.toString(),
      date: new Date().toISOString().split("T")[0],
      submitted_by: exp.submitted_by,
      type: exp.type,
    });
    setShowExpenseForm(true);
  };

  const handleUpdateExpenseStatus = async (id: string, status: string) => {
    setExpenses(
      expenses.map((e) =>
        e.id === id ? { ...e, status: status as any } : e,
      ),
    );
  };

  // --- Bulk Actions ---
  const handleSelect = (id: string) =>
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  const handleSelectAll = () =>
    setSelectedIds(sortedData.map((e: any) => e.id));
  const handleUnselectAll = () => setSelectedIds([]);

  const initiateAction = (
    ids: string[],
    type: "archive" | "unarchive" | "delete",
  ) => setAlertConfig({ isOpen: true, ids, type });

  const handleConfirmAction = async () => {
    const { ids, type } = alertConfig;
    if (ids.length === 0 || !type) return;

    if (activeTab === "purchase_order") {
      if (type === "delete") {
        setPurchaseOrders((prev) => prev.filter((e) => !ids.includes(e.id)));
      } else {
        const archived = type === "archive";
        setPurchaseOrders((prev) =>
          prev.map((e) => (ids.includes(e.id) ? { ...e, archived } : e)),
        );
      }
    } else {
      if (type === "delete") {
        setExpenses((prev) => prev.filter((e) => !ids.includes(e.id)));
      } else {
        const archived = type === "archive";
        setExpenses((prev) =>
          prev.map((e) => (ids.includes(e.id) ? { ...e, archived } : e)),
        );
      }
    }

    setAlertConfig({ isOpen: false, ids: [], type: null });
    setSelectedIds([]);
  };

// --- Stats Calculations ---
  const stats = useMemo(() => {
    if (activeTab === "purchase_order") {
      const currentData = purchaseOrders.filter(
        (e) => 
          !e.archived && // Exclude archived POs
          e.date && 
          e.date.startsWith(targetMonthStr),
      );
      return {
        total: currentData.reduce((sum, e) => sum + Number(e.amount), 0),
        paid: currentData
          .filter((e) => e.status === "completed" || e.status === "approved")
          .reduce((sum, e) => sum + Number(e.amount), 0),
        pending: currentData
          .filter((e) => e.status === "pending")
          .reduce((sum, e) => sum + Number(e.amount), 0),
      };
    } else {
      const currentData = expenses.filter(
        (e) =>
          !e.archived && // Exclude archived expenses/bills
          e.type === activeTab && 
          e.date && 
          e.date.startsWith(targetMonthStr),
      );
      return {
        total: currentData.reduce((sum, e) => sum + Number(e.amount), 0),
        paid: currentData
          .filter((e) => e.status === "paid" || e.status === "approved")
          .reduce((sum, e) => sum + Number(e.amount), 0),
        pending: currentData
          .filter((e) => e.status === "pending" || e.status === "overdue")
          .reduce((sum, e) => sum + Number(e.amount), 0),
      };
    }
  }, [expenses, purchaseOrders, activeTab, currentMonth, targetMonthStr]);

  const isAllSelected =
    sortedData.length > 0 && selectedIds.length === sortedData.length;

  // --- Sub-Component: Purchase Order Form Items ---
  const POItemsEditor = () => {
    const [itemName, setItemName] = useState("");
    const [qty, setQty] = useState<number | string>(1);
    const [unit, setUnit] = useState("pcs");
    const [price, setPrice] = useState<number | string>("");

    const addItem = () => {
      if (!itemName.trim() || !qty || !price) return;
      const q = Number(qty);
      const p = Number(price);
      const newItem: POItem = {
        name: itemName.trim(),
        quantity: q,
        unit: unit || "pcs",
        price: p,
        total: q * p,
      };
      setPOFormData({ ...poFormData, items: [...poFormData.items, newItem] });
      setItemName("");
      setQty(1);
      setPrice("");
      setUnit("pcs");
    };

    return (
      <div className="mb-4 border rounded-lg p-4 bg-muted/10">
        <div className="flex flex-wrap gap-2 mb-4 items-end">
          <div className="flex-1 min-w-[200px]">
            <label className="text-xs font-medium mb-1 block">Item Name</label>
            <input
              type="text"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              className="w-full px-3 py-2 border rounded-md text-sm bg-background h-[38px]"
              placeholder="e.g. Cement"
            />
          </div>
          <div className="w-20">
            <label className="text-xs font-medium mb-1 block">Qty</label>
            <input
              type="number"
              min="1"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className="w-full px-3 py-2 border rounded-md text-sm bg-background h-[38px]"
            />
          </div>
          <div className="w-[140px]">
            <label className="text-xs font-medium mb-1 block">Unit</label>
            <Select value={unit} onValueChange={setUnit}>
              <SelectTrigger className="w-full h-[38px] bg-background border-input">
                <SelectValue placeholder="Unit" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pcs">Pieces (pcs)</SelectItem>
                <SelectItem value="kg">Kilograms (kg)</SelectItem>
                <SelectItem value="g">Grams (g)</SelectItem>
                <SelectItem value="L">Liters (L)</SelectItem>
                <SelectItem value="ml">Milliliters (ml)</SelectItem>
                <SelectItem value="m">Meters (m)</SelectItem>
                <SelectItem value="cm">Centimeters (cm)</SelectItem>
                <SelectItem value="box">Box</SelectItem>
                <SelectItem value="pack">Pack</SelectItem>
                <SelectItem value="roll">Roll</SelectItem>
                <SelectItem value="sack">Sack</SelectItem>
                <SelectItem value="btl">Bottle</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="w-28">
            <label className="text-xs font-medium mb-1 block">Price</label>
            <input
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full px-3 py-2 border rounded-md text-sm bg-background h-[38px]"
              placeholder="0.00"
            />
          </div>
          <Button
            onClick={addItem}
            disabled={!itemName.trim()}
            size="icon"
            className="mb-px shrink-0 h-[38px] w-[38px]"
          >
            <Plus className="w-4 h-4" />
          </Button>
        </div>

        {poFormData.items.length > 0 ? (
          <table className="w-full text-sm">
            <thead className="text-left text-muted-foreground bg-muted/30">
              <tr>
                <th className="p-2">Item</th>
                <th className="p-2 w-16">Qty</th>
                <th className="p-2 w-24">Price</th>
                <th className="p-2 w-24">Total</th>
                <th className="w-10"></th>
              </tr>
            </thead>
            <tbody>
              {poFormData.items.map((item, idx) => (
                <tr key={idx} className="border-b">
                  <td className="p-2">{item.name}</td>
                  <td className="p-2">
                    {item.quantity} {item.unit}
                  </td>
                  <td className="p-2">₱{item.price.toLocaleString()}</td>
                  <td className="p-2 font-medium">
                    ₱{item.total.toLocaleString()}
                  </td>
                  <td className="p-2 text-right">
                    <button
                      onClick={() =>
                        setPOFormData({
                          ...poFormData,
                          items: poFormData.items.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-red-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="text-center text-sm text-muted-foreground italic py-4">
            No items added.
          </div>
        )}
        <div className="text-right font-bold mt-4 pt-4 border-t">
          Total Amount: ₱
          {poFormData.items
            .reduce((sum, i) => sum + i.total, 0)
            .toLocaleString()}
        </div>
      </div>
    );
  };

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
      {/* Header */}
      <div className="mb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shrink-0">
        <h1 className="text-3xl font-bold">
          {activeTab === "expense"
            ? "Expenses"
            : activeTab === "bill"
              ? "Bills"
              : "Purchase Orders"}
        </h1>

        <Button
          onClick={() => {
            activeTab === "purchase_order" ? resetPOForm() : resetExpenseForm();
            activeTab === "purchase_order"
              ? setShowPOForm(true)
              : setShowExpenseForm(true);
          }}
          className="gap-2"
        >
          <Plus className="h-4 w-4" /> New{" "}
          {activeTab === "expense"
            ? "Expense"
            : activeTab === "bill"
              ? "Bill"
              : "Purchase Order"}
        </Button>
      </div>

      {/* Tabs */}
      <div className="mb-4 flex gap-4 overflow-x-auto shrink-0 border-border pb-1">
        <button
          onClick={() => setActiveTab("expense")}
          className={`pb-3 px-2 font-medium transition-colors flex items-center whitespace-nowrap ${activeTab === "expense" ? "border-b-2 border-primary text-primary" : "text-foreground/60 hover:text-foreground"}`}
        >
          <Receipt className="w-4 h-4 inline mr-2" /> Expenses
          {expenseAlertCount > 0 && (
            <span className="ml-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-100 text-xs font-bold text-red-600">
              {expenseAlertCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab("bill")}
          className={`pb-3 px-2 font-medium transition-colors flex items-center whitespace-nowrap ${activeTab === "bill" ? "border-b-2 border-primary text-primary" : "text-foreground/60 hover:text-foreground"}`}
        >
          <Zap className="w-4 h-4 inline mr-2" /> Bills
          {billAlertCount > 0 && (
            <span className="ml-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-100 text-xs font-bold text-red-600">
              {billAlertCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab("purchase_order")}
          className={`pb-3 px-2 font-medium transition-colors flex items-center whitespace-nowrap ${activeTab === "purchase_order" ? "border-b-2 border-primary text-primary" : "text-foreground/60 hover:text-foreground"}`}
        >
          <Truck className="w-4 h-4 inline mr-2" /> Purchase Orders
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
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 shrink-0">
            <Card>
              <CardContent className="px-4 py-0.1 flex items-center justify-between">
                <div className="flex flex-col">
                  <p className="text-xs font-medium text-muted-foreground">
                    Total
                  </p>
                  <p className="text-lg font-bold">
                    ₱
                    {stats.total.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </p>
                </div>
                <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center">
                  <FileText className="h-3 w-3 text-primary" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="px-4 py-0.1 flex items-center justify-between">
                <div className="flex flex-col">
                  <p className="text-xs font-medium text-muted-foreground">
                    Approved / Paid / Completed
                  </p>
                  <p className="text-lg font-bold text-green-600">
                    ₱
                    {stats.paid.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </p>
                </div>
                <div className="h-6 w-6 rounded-full bg-green-100 flex items-center justify-center">
                  <CheckCircle2 className="h-3 w-3 text-green-600" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="px-4 py-0.1 flex items-center justify-between">
                <div className="flex flex-col">
                  <p className="text-xs font-medium text-muted-foreground">
                    Pending / Action Req
                  </p>
                  <p className="text-lg font-bold text-yellow-600">
                    ₱
                    {stats.pending.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </p>
                </div>
                <div className="h-6 w-6 rounded-full bg-yellow-100 flex items-center justify-center">
                  <Clock className="h-3 w-3 text-yellow-600" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Table Card */}
          <Card className="flex flex-col flex-1 border-primary/20 shadow-sm overflow-hidden gap-0 py-1.5">
            {/* Toolbar */}
            <div className="px-4 py-2 flex flex-col xl:flex-row gap-4 justify-between items-center shrink-0 border-b">
              <div className="flex flex-col md:flex-row items-center gap-4 w-full xl:w-auto">
                <div className="relative w-full md:w-72">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handlePrevMonth}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="ghost"
                        className="text-sm font-semibold min-w-32 gap-2 h-9 px-2"
                      >
                        {currentMonth.toLocaleDateString("en-US", {
                          month: "long",
                          year: "numeric",
                        })}{" "}
                        <Edit2 className="w-3 h-3 text-muted-foreground" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-4" align="center">
                      <div className="flex gap-2">
                        <Select
                          value={currentMonth.getMonth().toString()}
                          onValueChange={(val) => {
                            const nd = new Date(currentMonth);
                            nd.setMonth(parseInt(val));
                            setCurrentMonth(nd);
                          }}
                        >
                          <SelectTrigger className="w-[120px]">
                            <SelectValue placeholder="Month" />
                          </SelectTrigger>
                          <SelectContent>
                            {Array.from({ length: 12 }).map((_, i) => (
                              <SelectItem key={i} value={i.toString()}>
                                {new Date(2000, i, 1).toLocaleString(
                                  "default",
                                  { month: "long" },
                                )}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Select
                          value={currentMonth.getFullYear().toString()}
                          onValueChange={(val) => {
                            const nd = new Date(currentMonth);
                            nd.setFullYear(parseInt(val));
                            setCurrentMonth(nd);
                          }}
                        >
                          <SelectTrigger className="w-[100px]">
                            <SelectValue placeholder="Year" />
                          </SelectTrigger>
                          <SelectContent>
                            {availableYears.map((y) => (
                              <SelectItem key={y} value={y.toString()}>
                                {y}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </PopoverContent>
                  </Popover>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handleNextMonth}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                <AnimatePresence>
                  {selectedIds.length > 0 && (
                    <motion.div
                      layout
                      initial={{ width: 0, opacity: 0 }}
                      animate={{ width: "auto", opacity: 1 }}
                      exit={{ width: 0, opacity: 0 }}
                      className="flex items-center gap-2 mr-2"
                    >
                      {selectedIds.length === 1 && (
                        <>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              if (activeTab === "purchase_order") {
                                const item = purchaseOrders.find(
                                  (e) => e.id === selectedIds[0],
                                );
                                if (item) handleEditPO(item);
                              } else {
                                const item = expenses.find(
                                  (e) => e.id === selectedIds[0],
                                );
                                if (item) handleEditExpense(item);
                              }
                            }}
                          >
                            <Edit2 className="w-4 h-4 mr-2" /> Edit
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              if (activeTab === "purchase_order") {
                                const item = purchaseOrders.find(
                                  (e) => e.id === selectedIds[0],
                                );
                                if (item) handleDuplicatePO(item);
                              } else {
                                const item = expenses.find(
                                  (e) => e.id === selectedIds[0],
                                );
                                if (item) handleDuplicateExpense(item);
                              }
                            }}
                          >
                            <Copy className="w-4 h-4 mr-2" /> Copy
                          </Button>
                          <div className="h-6 w-px bg-border mx-2" />
                        </>
                      )}
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          initiateAction(
                            selectedIds,
                            viewArchived ? "unarchive" : "archive",
                          )
                        }
                      >
                        <Archive className="w-4 h-4 mr-2" />
                        {viewArchived ? "Unarchive" : "Archive"}
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => initiateAction(selectedIds, "delete")}
                      >
                        <Trash2 className="w-4 h-4 mr-2" /> Delete
                      </Button>
                      <div className="h-6 w-px bg-border mx-2" />
                      <span className="text-sm text-muted-foreground mr-2">
                        {selectedIds.length} Selected
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setViewArchived(!viewArchived)}
                  className={viewArchived ? "bg-amber-100 text-amber-900" : ""}
                >
                  <Archive
                    className={`w-4 h-4 ${viewArchived ? "text-amber-900" : "text-muted-foreground"}`}
                  />
                </Button>
                <Button variant="ghost" size="icon" onClick={fetchData}>
                  <RefreshCw className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Tables */}
            <CardContent className="flex-1 p-0 overflow-hidden relative">
              <div className="h-full overflow-y-auto overflow-x-auto [&::-webkit-scrollbar]:w-0 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-muted-foreground/30 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:hover:bg-muted-foreground/50">
                {activeTab === "purchase_order" ? (
                  /* PO Table */
                  <Table>
                    <TableHeader>
                      <TableRow className="sticky top-0 z-20 bg-card shadow-sm hover:bg-card">
                        <TableHead className="w-12 py-1 pl-4 whitespace-nowrap">
                          <input
                            type="checkbox"
                            className="accent-primary h-4 w-4 rounded border-gray-300"
                            checked={isAllSelected}
                            onChange={
                              isAllSelected
                                ? handleUnselectAll
                                : handleSelectAll
                            }
                          />
                        </TableHead>
                        <TableHead className="font-bold py-1 px-2 whitespace-nowrap text-left w-[1%]">
                          <Button
                            variant="ghost"
                            onClick={() => requestSort("po_number")}
                            className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                          >
                            PO Number {getSortIcon("po_number")}
                          </Button>
                        </TableHead>
                        <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap text-left">
                          <Button
                            variant="ghost"
                            onClick={() => requestSort("supplier")}
                            className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                          >
                            Supplier {getSortIcon("supplier")}
                          </Button>
                        </TableHead>
                        <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap text-left">
                          <Button
                            variant="ghost"
                            onClick={() => requestSort("amount")}
                            className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                          >
                            Amount {getSortIcon("amount")}
                          </Button>
                        </TableHead>
                        <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap text-left">
                          <Button
                            variant="ghost"
                            onClick={() => requestSort("date")}
                            className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                          >
                            Date {getSortIcon("date")}
                          </Button>
                        </TableHead>
                        <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap text-left">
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
                        {(sortedData as PurchaseOrder[]).map(
                          (po: PurchaseOrder) => (
                            <motion.tr
                              key={po.id}
                              layout
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              onClick={() => setViewingPO(po)}
                              className={`border-b transition-colors cursor-pointer ${selectedIds.includes(po.id) ? "bg-primary/5 hover:bg-primary/10" : "hover:bg-muted/50"}`}
                            >
                              <TableCell
                                className="py-1 pl-4 whitespace-nowrap"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <input
                                  type="checkbox"
                                  checked={selectedIds.includes(po.id)}
                                  onChange={() => handleSelect(po.id)}
                                  className="accent-primary h-4 w-4 rounded border-gray-300"
                                />
                              </TableCell>
                              <TableCell className="py-1 px-2 whitespace-nowrap text-left font-medium">
                                {po.po_number}
                              </TableCell>
                              <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                                {po.supplier_name}
                              </TableCell>
                              <TableCell className="py-1 px-2 whitespace-nowrap text-left font-medium">
                                ₱
                                {Number(po.amount).toLocaleString(undefined, {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}
                              </TableCell>
                              <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                                {formatDate(po.date)}
                              </TableCell>
                              <TableCell
                                className="py-1 px-2 whitespace-nowrap text-left"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <select
                                  value={po.status}
                                  onChange={(e) =>
                                    handleUpdatePOStatus(po.id, e.target.value)
                                  }
                                  className={`px-2 py-1 rounded text-sm cursor-pointer border-0 ring-1 ring-inset ring-gray-200 ${po.status === "completed" || po.status === "approved" ? "bg-green-100 text-green-700 ring-green-200" : po.status === "pending" ? "bg-yellow-100 text-yellow-700 ring-yellow-200" : "bg-red-100 text-red-700 ring-red-200"}`}
                                >
                                  <option value="pending">Pending</option>
                                  <option value="approved">Approved</option>
                                  <option value="completed">Completed</option>
                                  <option value="rejected">Rejected</option>
                                </select>
                              </TableCell>
                              <TableCell />
                            </motion.tr>
                          ),
                        )}
                      </AnimatePresence>
                    </TableBody>
                  </Table>
                ) : (
                  /* Expenses/Bills Table */
                  <Table>
                    <TableHeader>
                      <TableRow className="sticky top-0 z-20 bg-card shadow-sm hover:bg-card">
                        <TableHead className="w-12 py-1 pl-4 whitespace-nowrap">
                          <input
                            type="checkbox"
                            className="accent-primary h-4 w-4 rounded border-gray-300"
                            checked={isAllSelected}
                            onChange={
                              isAllSelected
                                ? handleUnselectAll
                                : handleSelectAll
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
                        <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap text-left">
                          <Button
                            variant="ghost"
                            onClick={() => requestSort("category")}
                            className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                          >
                            Category {getSortIcon("category")}
                          </Button>
                        </TableHead>
                        <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap text-left">
                          <Button
                            variant="ghost"
                            onClick={() => requestSort("amount")}
                            className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                          >
                            Amount {getSortIcon("amount")}
                          </Button>
                        </TableHead>
                        <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap text-left">
                          <Button
                            variant="ghost"
                            onClick={() => requestSort("date")}
                            className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                          >
                            Date {getSortIcon("date")}
                          </Button>
                        </TableHead>
                        <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap text-left">
                          <Button
                            variant="ghost"
                            onClick={() => requestSort("submitted_by")}
                            className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                          >
                            {activeTab === "expense" ? "Submitted By" : "Payee"}{" "}
                            {getSortIcon("submitted_by")}
                          </Button>
                        </TableHead>
                        <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap text-left">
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
                        {(sortedData as Expense[]).map((exp: Expense) => (
                          <motion.tr
                            key={exp.id}
                            layout
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => handleEditExpense(exp)}
                            className={`border-b transition-colors cursor-pointer ${selectedIds.includes(exp.id) ? "bg-primary/5 hover:bg-primary/10" : "hover:bg-muted/50"}`}
                          >
                            <TableCell
                              className="py-1 pl-4 whitespace-nowrap"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <input
                                type="checkbox"
                                checked={selectedIds.includes(exp.id)}
                                onChange={() => handleSelect(exp.id)}
                                className="accent-primary h-4 w-4 rounded border-gray-300"
                              />
                            </TableCell>
                            <TableCell className="py-1 px-2 whitespace-nowrap text-left font-medium">
                              {exp.description}
                            </TableCell>
                            <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                              <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground">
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
                                  <AlertTriangle className="w-4 h-4 text-yellow-500" />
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
                                  handleUpdateExpenseStatus(
                                    exp.id,
                                    e.target.value,
                                  )
                                }
                                className={`px-2 py-1 rounded text-sm cursor-pointer border-0 ring-1 ring-inset ring-gray-200 ${exp.status === "approved" || exp.status === "paid" ? "bg-green-100 text-green-700 ring-green-200" : exp.status === "pending" ? "bg-yellow-100 text-yellow-700 ring-yellow-200" : "bg-red-100 text-red-700 ring-red-200"}`}
                              >
                                <option value="pending">Pending</option>
                                <option value="approved">Approved</option>
                                <option value="paid">Paid</option>
                                <option value="rejected">Rejected</option>
                              </select>
                            </TableCell>
                            <TableCell />
                          </motion.tr>
                        ))}
                      </AnimatePresence>
                    </TableBody>
                  </Table>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </AnimatePresence>

      {/* --- Expense Form Modal --- */}
      <AnimatePresence>
        {showExpenseForm && (
          <>
            <motion.div
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-black/20 z-50 backdrop-blur-sm"
              onClick={resetExpenseForm}
            />
            <motion.div
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed left-1/2 top-1/2 w-full max-w-2xl z-50"
            >
              <Card className="border-primary/20 shadow-2xl flex flex-col overflow-hidden py-0">
                <CardHeader className="flex flex-row items-center justify-between border-b py-4">
                  <CardTitle className="text-lg">
                    {editingExpenseId ? "Edit" : "New"}{" "}
                    {activeTab === "expense" ? "Expense" : "Bill"}
                  </CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={resetExpenseForm}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  {validationError && (
                    <div className="p-3 bg-red-50 text-red-700 rounded-md flex items-center gap-2 border border-red-200">
                      <AlertTriangle className="w-4 h-4" />
                      <span className="text-sm font-medium">
                        {validationError}
                      </span>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                      <label className="text-sm font-medium">Description</label>
                      <input
                        className="w-full px-4 py-2 border rounded-lg bg-background"
                        value={expenseFormData.description}
                        onChange={(e) =>
                          setExpenseFormData({
                            ...expenseFormData,
                            description: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Category</label>
                      <div
                        className="px-3 py-2 border rounded-lg bg-background cursor-pointer flex items-center justify-between"
                        onClick={() => setIsCategorySelectorOpen(true)}
                      >
                        {expenseFormData.category ? (
                          <span className="bg-primary/10 text-primary text-xs px-2 py-1 rounded-md">
                            {expenseFormData.category}
                          </span>
                        ) : (
                          <span className="text-muted-foreground text-sm">
                            Select...
                          </span>
                        )}
                        <ChevronDown className="w-4 h-4 text-muted-foreground" />
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Amount (₱)</label>
                      <input
                        type="number"
                        className="w-full px-4 py-2 border rounded-lg bg-background"
                        value={expenseFormData.amount}
                        onChange={(e) =>
                          setExpenseFormData({
                            ...expenseFormData,
                            amount: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="text-sm font-medium">Date</label>
                      <div className="relative">
                        <input
                          type="date"
                          className="w-full px-4 py-2 border rounded-lg bg-background pr-8"
                          value={expenseFormData.date}
                          onChange={(e) =>
                            setExpenseFormData({
                              ...expenseFormData,
                              date: e.target.value,
                            })
                          }
                        />
                        {expenseFormData.date && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpenseFormData({
                                ...expenseFormData,
                                date: "",
                              })
                            }
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-red-500 transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="col-span-2">
                      <label className="text-sm font-medium">
                        {activeTab === "expense" ? "Submitted By" : "Payee"}
                      </label>
                      <div
                        className="px-3 py-2 border rounded-lg bg-background cursor-pointer flex items-center justify-between"
                        onClick={() => setIsSubmitterSelectorOpen(true)}
                      >
                        {expenseFormData.submitted_by ? (
                          <span className="bg-primary/10 text-primary text-xs px-2 py-1 rounded-md">
                            {expenseFormData.submitted_by}
                          </span>
                        ) : (
                          <span className="text-muted-foreground text-sm">
                            Select...
                          </span>
                        )}
                        <ChevronDown className="w-4 h-4 text-muted-foreground" />
                      </div>
                    </div>
                  </div>
                </CardContent>
                <div className="p-4 border-t flex gap-3">
                  <Button onClick={handleSaveExpense}>Save</Button>
                  <Button variant="ghost" onClick={resetExpenseForm}>
                    Cancel
                  </Button>
                </div>
              </Card>
            </motion.div>

            {/* Selectors for Expense Form */}
            <CategorySelector
              isOpen={isCategorySelectorOpen}
              onClose={() => setIsCategorySelectorOpen(false)}
              categories={
                activeTab === "expense" ? EXPENSE_CATEGORIES : BILL_CATEGORIES
              }
              onSelect={(cat) =>
                setExpenseFormData({ ...expenseFormData, category: cat })
              }
              selectedCategory={expenseFormData.category}
              title="Select Category"
            />

            <EmployeeSelector
              isOpen={isSubmitterSelectorOpen}
              onClose={() => setIsSubmitterSelectorOpen(false)}
              employees={employees}
              onSelect={(empId) => {
                const emp = employees.find((e) => e.id === empId);
                if (emp) {
                  setExpenseFormData({
                    ...expenseFormData,
                    submitted_by: emp.full_name,
                  });
                }
              }}
              selectedId={
                employees.find((e) => e.full_name === expenseFormData.submitted_by)
                  ?.id || null
              }
              title={
                activeTab === "expense" ? "Select Submitter" : "Select Payee"
              }
            />
          </>
        )}
      </AnimatePresence>

      {/* --- Purchase Order Form Modal --- */}
      <AnimatePresence>
        {showPOForm && (
          <>
            <motion.div
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-black/20 z-50 backdrop-blur-sm"
              onClick={resetPOForm}
            />
            <motion.div
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed left-1/2 top-1/2 w-full max-w-4xl z-50"
            >
              <Card className="border-primary/20 shadow-2xl relative max-h-[90vh] flex flex-col overflow-hidden py-0">
                <CardHeader className="flex flex-row items-center justify-between border-b">
                  <CardTitle className="text-lg mt-6">
                    {editingPOId
                      ? "Edit Purchase Order"
                      : "Create Purchase Order"}
                  </CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={resetPOForm}
                    className="mt-6"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </CardHeader>
                <CardContent
                  className="overflow-y-auto space-y-6
  [&::-webkit-scrollbar]:hidden 
  [-ms-overflow-style:'none'] 
  [scrollbar-width:'none']"
                >
                  {validationError && (
                    <div className="p-3 bg-red-50 text-red-700 rounded-md flex items-center gap-2 border border-red-200">
                      <AlertTriangle className="w-4 h-4" />
                      <span className="text-sm font-medium">
                        {validationError}
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2 relative">
                      <label className="text-sm font-medium">
                        P.O. Number <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={poFormData.po_number}
                          onChange={handlePoIdChange}
                          className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 ${poIdWarning ? "border-red-500 focus:ring-red-500" : "focus:ring-primary/20"}`}
                        />
                        {poIdWarning && (
                          <div className="absolute right-3 top-2.5 text-red-500">
                            <AlertCircle className="w-5 h-5" />
                          </div>
                        )}
                      </div>
                      {poIdWarning && (
                        <span className="text-xs text-red-600 font-medium">
                          {poIdWarning}
                        </span>
                      )}
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-2 block">
                        Date <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="date"
                          value={poFormData.date}
                          onChange={(e) =>
                            setPOFormData({ ...poFormData, date: e.target.value })
                          }
                          className="w-full px-4 py-2 border rounded-lg pr-8"
                        />
                        {poFormData.date && (
                          <button
                            type="button"
                            onClick={() =>
                              setPOFormData({ ...poFormData, date: "" })
                            }
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-red-500 transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Supplier Info Manual Input */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t pt-4">
                    <div>
                      <label className="text-sm font-medium mb-2 block">
                        Supplier Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={poFormData.supplier_name}
                        onChange={(e) =>
                          setPOFormData({
                            ...poFormData,
                            supplier_name: e.target.value,
                          })
                        }
                        className="w-full px-4 py-2 border rounded-lg bg-background"
                        placeholder="e.g. ABC Hardware"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-2 block">
                        Contact Info
                      </label>
                      <input
                        type="text"
                        value={poFormData.supplier_contact}
                        onChange={(e) =>
                          setPOFormData({
                            ...poFormData,
                            supplier_contact: e.target.value,
                          })
                        }
                        className="w-full px-4 py-2 border rounded-lg bg-background"
                        placeholder="Phone / Email / Person"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-2 block">
                        Address
                      </label>
                      <input
                        type="text"
                        value={poFormData.supplier_address}
                        onChange={(e) =>
                          setPOFormData({
                            ...poFormData,
                            supplier_address: e.target.value,
                          })
                        }
                        className="w-full px-4 py-2 border rounded-lg bg-background"
                        placeholder="Supplier Address"
                      />
                    </div>
                  </div>

                  <POItemsEditor />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium block mb-1">
                        Prepared By
                      </label>
                      <div
                        className="w-full px-4 py-2 border rounded-lg bg-background flex justify-between items-center cursor-pointer hover:border-primary/50 transition-colors"
                        onClick={() => {
                          setTargetEmployeeField("prepared_by");
                          setIsEmployeeSelectorOpen(true);
                        }}
                      >
                        <span
                          className={
                            poFormData.prepared_by_id
                              ? ""
                              : "text-muted-foreground"
                          }
                        >
                          {poFormData.prepared_by_id ? (
                            <span className="flex items-center gap-2">
                              <User className="w-4 h-4" />{" "}
                              {getEmployeeName(poFormData.prepared_by_id)}
                            </span>
                          ) : (
                            "Select Employee..."
                          )}
                        </span>
                        <ChevronDown className="w-4 h-4 text-muted-foreground" />
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-medium block mb-1">
                        Checked By
                      </label>
                      <div
                        className="w-full px-4 py-2 border rounded-lg bg-background flex justify-between items-center cursor-pointer hover:border-primary/50 transition-colors"
                        onClick={() => {
                          setTargetEmployeeField("checked_by");
                          setIsEmployeeSelectorOpen(true);
                        }}
                      >
                        <span
                          className={
                            poFormData.checked_by_id
                              ? ""
                              : "text-muted-foreground"
                          }
                        >
                          {poFormData.checked_by_id ? (
                            <span className="flex items-center gap-2">
                              <User className="w-4 h-4" />{" "}
                              {getEmployeeName(poFormData.checked_by_id)}
                            </span>
                          ) : (
                            "Select Employee..."
                          )}
                        </span>
                        <ChevronDown className="w-4 h-4 text-muted-foreground" />
                      </div>
                    </div>
                  </div>
                </CardContent>
                <div className="p-4 border-t flex gap-3">
                  <Button onClick={handleSavePO} disabled={!!poIdWarning}>
                    Save
                  </Button>
                  <Button variant="ghost" onClick={resetPOForm}>
                    Cancel
                  </Button>
                </div>
              </Card>

              <EmployeeSelector
                isOpen={isEmployeeSelectorOpen}
                onClose={() => setIsEmployeeSelectorOpen(false)}
                employees={employees}
                onSelect={(empId) => {
                  if (targetEmployeeField === "prepared_by") {
                    setPOFormData({ ...poFormData, prepared_by_id: empId });
                  } else if (targetEmployeeField === "checked_by") {
                    setPOFormData({ ...poFormData, checked_by_id: empId });
                  }
                }}
                selectedId={
                  targetEmployeeField === "prepared_by"
                    ? poFormData.prepared_by_id
                    : targetEmployeeField === "checked_by"
                      ? poFormData.checked_by_id
                      : null
                }
                title={
                  targetEmployeeField === "prepared_by"
                    ? "Select Preparer"
                    : "Select Checker"
                }
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* --- Purchase Order Receipt Modal (Centered) --- */}
      <AnimatePresence>
        {viewingPO && (
          <>
            <motion.div
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-black/60 z-50 backdrop-blur-sm"
              onClick={() => setViewingPO(null)}
            />
            <motion.div
              key="po-modal"
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed left-1/2 top-1/2 w-full max-w-[210mm] max-h-[90vh] z-50 flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Toolbar */}
              <div className="bg-background border border-border rounded-lg shadow-lg mb-3 p-3 flex items-center justify-between shrink-0">
                <h3 className="font-semibold text-lg flex items-center gap-2 text-foreground">
                  <FileText className="w-5 h-5 text-primary" /> Purchase Order
                  Preview
                </h3>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePrint("po-modal-content")}
                  >
                    <Printer className="w-4 h-4 mr-2" /> Print PDF
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDownloadPDF}
                  >
                    <Download className="w-4 h-4 mr-2" /> Download PDF
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setViewingPO(null)}
                  >
                    <X className="w-5 h-5" />
                  </Button>
                </div>
              </div>

              {/* Scrollable Receipt Body */}
                  <div className="overflow-y-auto flex-1 rounded-lg shadow-2xl [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none'] bg-white">
                    <div
                      id="po-modal-content"
                      className="bg-white text-black font-sans relative shrink-0 mx-auto flex flex-col"
                      style={{
                        width: "210mm",
                        minHeight: "297mm",
                        padding: "20mm 18mm",
                        boxSizing: "border-box",
                      }}
                    >
                      {/* HEADER */}
                      <div style={{ marginBottom: "6mm" }}>
                        {/* Logo Section */}
                        {companySettings.show_logo_pdf && companySettings.logo_url && (
                          <div style={{ marginTop: "-10mm", marginBottom: "4px" }}>
                            <img
                              src={companySettings.logo_url}
                              alt="Company Logo"
                              style={{ maxHeight: "70px", objectFit: "contain" }}
                              crossOrigin="anonymous"
                            />
                          </div>
                        )}

                        {/* Company Details & Title Row */}
                        <div className="flex justify-between items-start">
                          {/* Left – company details */}
                          <div style={{ width: "55%" }}>
                            {companySettings.show_company_name_pdf && (
                              <h1
                                className="font-bold"
                                style={{
                                  fontSize: "19px",
                                  lineHeight: "1.2",
                                  marginBottom: "4px",
                                }}
                              >
                                {companySettings.company_name}
                              </h1>
                            )}
                            {companySettings.show_address_pdf && (
                              <p
                                style={{
                                  fontSize: "11px",
                                  lineHeight: "1.5",
                                  color: "#000",
                                  fontStyle: "italic",
                                }}
                              >
                                {companySettings.address}
                              </p>
                            )}
                            {companySettings.show_proprietor_pdf && (
                              <p
                                style={{
                                  fontSize: "11px",
                                  lineHeight: "1.5",
                                  color: "#000",
                                  fontStyle: "italic",
                                }}
                              >
                                {companySettings.proprietor}
                              </p>
                            )}
                            {companySettings.show_tin_pdf && (
                              <p
                                style={{
                                  fontSize: "11px",
                                  lineHeight: "1.5",
                                  color: "#000",
                                  fontStyle: "italic",
                                }}
                              >
                                {companySettings.tin}
                              </p>
                            )}
                            {companySettings.show_phone_pdf && companySettings.phone && (
                              <p
                                style={{
                                  fontSize: "11px",
                                  lineHeight: "1.5",
                                  color: "#000",
                                  fontStyle: "italic",
                                }}
                              >
                                {companySettings.phone}
                              </p>
                            )}
                            {companySettings.show_email_pdf && companySettings.email && (
                              <p
                                style={{
                                  fontSize: "11px",
                                  lineHeight: "1.5",
                                  color: "#000",
                                  fontStyle: "italic",
                                }}
                              >
                                {companySettings.email}
                              </p>
                            )}
                          </div>

                          {/* Right - Receipt Type Aligned to Company Name */}
                          <div className="text-right" style={{ width: "45%" }}>
                            <h2
                              style={{
                                fontSize: "34px",
                                fontWeight: 400,
                                lineHeight: "1.1",
                              }}
                            >
                              Purchase Order
                            </h2>
                          </div>
                        </div>
                      </div>

                      {/* DATE / P.O. # - Left Aligned Labels */}
                      <div className="flex justify-end" style={{ marginBottom: "5mm" }}>
                        <table style={{ fontSize: "13px" }}>
                          <tbody>
                            <tr>
                              <td
                                className="font-bold"
                                style={{
                                  paddingRight: "12px",
                                  paddingBottom: "2px",
                                  textAlign: "left",
                                }}
                              >
                                Date:
                              </td>
                              <td style={{ paddingBottom: "2px", minWidth: "140px" }}>
                                {formatDate(viewingPO.date)}
                              </td>
                            </tr>
                            <tr>
                              <td
                                className="font-bold"
                                style={{
                                  paddingRight: "12px",
                                  paddingBottom: "2px",
                                  textAlign: "left",
                                }}
                              >
                                P.O. #
                              </td>
                              <td style={{ paddingBottom: "2px" }}>
                                {viewingPO.po_number}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>

                      {/* SUPPLIER SECTION */}
                      <div style={{ marginBottom: "6mm", fontSize: "13px" }}>
                        <p>
                          <span className="font-bold">Supplier: </span>
                          {viewingPO.supplier_name || "Unknown"}
                        </p>
                        <p>
                          <span className="font-bold">Contact:</span>{" "}
                          {viewingPO.supplier_contact || "N/A"}
                        </p>
                        <p>
                          <span className="font-bold">Address:</span>{" "}
                          {viewingPO.supplier_address || "N/A"}
                        </p>
                      </div>

                      {/* ITEMS TABLE */}
                      <div style={{ marginBottom: "6mm" }}>
                        <table
                          className="w-full"
                          style={{
                            fontSize: "13px",
                            borderCollapse: "collapse",
                            border: "1px solid #000",
                            tableLayout: "fixed",
                          }}
                        >
                          <colgroup>
                            <col style={{ width: "8%" }} />
                            <col style={{ width: "9%" }} />
                            <col style={{ width: "45%" }} />
                            <col style={{ width: "19%" }} />
                            <col style={{ width: "19%" }} />
                          </colgroup>
                          
                          {/* thead */}
                          <thead>
                            <tr
                              style={{
                                borderBottom: "2px solid #000",
                                background: "#fff",
                              }}
                            >
                              <th
                                className="font-bold"
                                style={{
                                  padding: "6px 4px",
                                  textAlign: "center",
                                  borderRight: "1px solid #000",
                                }}
                              >
                                QTY
                              </th>
                              <th
                                className="font-bold"
                                style={{
                                  padding: "6px 4px",
                                  textAlign: "center",
                                  borderRight: "1px solid #000",
                                }}
                              >
                                UNIT
                              </th>
                              <th
                                className="font-bold"
                                style={{
                                  padding: "6px 8px",
                                  textAlign: "center",
                                  borderRight: "1px solid #000",
                                }}
                              >
                                ITEM DESCRIPTION
                              </th>
                              <th
                                className="font-bold"
                                style={{
                                  padding: "6px 4px",
                                  textAlign: "center",
                                  borderRight: "1px solid #000",
                                }}
                              >
                                UNIT PRICE
                              </th>
                              <th
                                className="font-bold"
                                style={{ padding: "6px 4px", textAlign: "center" }}
                              >
                                AMOUNT
                              </th>
                            </tr>
                          </thead>

                          {/* tbody */}
                          <tbody>
                            {viewingPO.items &&
                              viewingPO.items.map((item, i) => {
                                const isGrey = i % 2 === 0;
                                return (
                                  <tr
                                    key={i}
                                    className={isGrey ? "print-grey-row" : ""}
                                    style={{
                                      background: isGrey ? "#f3f4f6" : "#fff",
                                    }}
                                  >
                                    <td
                                      style={{
                                        padding: "5px 4px",
                                        textAlign: "center",
                                        borderRight: "1px solid #000",
                                      }}
                                    >
                                      {item.quantity}
                                    </td>
                                    <td
                                      style={{
                                        padding: "5px 4px",
                                        textAlign: "center",
                                        borderRight: "1px solid #000",
                                      }}
                                    >
                                      {item.unit || "pcs"}
                                    </td>
                                    <td
                                      style={{
                                        padding: "5px 8px",
                                        textAlign: "left",
                                        borderRight: "1px solid #000",
                                      }}
                                    >
                                      {item.name}
                                    </td>
                                    <td
                                      style={{
                                        padding: "5px 4px",
                                        textAlign: "left",
                                        borderRight: "1px solid #000",
                                        whiteSpace: "nowrap",
                                      }}
                                    >
                                      ₱&nbsp;&nbsp;
                                      {item.price.toLocaleString(undefined, {
                                        minimumFractionDigits: 2,
                                      })}
                                    </td>
                                    <td
                                      style={{
                                        padding: "5px 4px",
                                        textAlign: "left",
                                        whiteSpace: "nowrap",
                                      }}
                                    >
                                      ₱&nbsp;&nbsp;
                                      {item.total.toLocaleString(undefined, {
                                        minimumFractionDigits: 2,
                                      })}
                                    </td>
                                  </tr>
                                );
                              })}
                              
                            {/* Filler rows */}
                            {Array.from({
                              length: Math.max(0, 12 - (viewingPO.items?.length || 0)),
                            }).map((_, i) => {
                              const isGrey =
                                ((viewingPO.items?.length || 0) + i) % 2 === 0;
                              return (
                                <tr
                                  key={`filler-${i}`}
                                  className={isGrey ? "print-grey-row" : ""}
                                  style={{
                                    background: isGrey ? "#f3f4f6" : "#fff",
                                  }}
                                >
                                  <td
                                    style={{
                                      padding: "5px 4px",
                                      borderRight: "1px solid #000",
                                      height: "22px",
                                    }}
                                  ></td>
                                  <td style={{ borderRight: "1px solid #000" }}></td>
                                  <td style={{ borderRight: "1px solid #000" }}></td>
                                  <td style={{ borderRight: "1px solid #000" }}></td>
                                  <td style={{ padding: "5px 4px" }}></td>
                                </tr>
                              );
                            })}

                            {/* TOTAL SUMMARY ROW */}
                            <tr style={{ borderTop: "1px solid #000" }}>
                              <td
                                colSpan={3}
                                style={{
                                  padding: "0",
                                  borderRight: "1px solid #000",
                                  borderBottom: "hidden",
                                  borderLeft: "hidden",
                                }}
                              ></td>
                              <td
                                colSpan={2}
                                style={{ padding: "0", verticalAlign: "top" }}
                              >
                                <table
                                  style={{
                                    fontSize: "13px",
                                    borderCollapse: "collapse",
                                    width: "100%",
                                    tableLayout: "fixed",
                                  }}
                                >
                                  <colgroup>
                                    <col style={{ width: "50%" }} />
                                    <col style={{ width: "50%" }} />
                                  </colgroup>
                                  <tbody>
                                    <tr
                                      style={{ background: "#f3f4f6" }}
                                      className="print-grey-row"
                                    >
                                      <td
                                        style={{
                                          padding: "5px 10px",
                                          textAlign: "left",
                                          fontWeight: 700,
                                          fontSize: "12px",
                                          borderRight: "1px solid #000",
                                        }}
                                      >
                                        TOTAL AMOUNT
                                      </td>
                                      <td
                                        style={{
                                          padding: "5px 10px",
                                          textAlign: "left",
                                          fontWeight: 700,
                                          fontSize: "14px",
                                          whiteSpace: "nowrap",
                                        }}
                                      >
                                        ₱&nbsp;&nbsp;
                                        {Number(viewingPO.amount).toLocaleString(
                                          undefined,
                                          { minimumFractionDigits: 2 },
                                        )}
                                      </td>
                                    </tr>
                                  </tbody>
                                </table>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>

                      {/* SIGNATURE FOOTER */}
                      <div style={{ marginBottom: "6mm", fontSize: "13px" }}>
                        <div style={{ marginBottom: "18px" }}>
                          <span className="font-bold">Prepared By:</span>
                          <span style={{ marginLeft: "16px" }}>
                            {getEmployeeName(viewingPO.prepared_by_id)}
                          </span>
                        </div>
                        <div style={{ marginBottom: "8px" }}>
                          <div>
                            <span className="font-bold">Checked By:</span>
                            <span style={{ marginLeft: "20px" }}>
                              {getEmployeeName(viewingPO.checked_by_id)}
                            </span>
                          </div>
                          <div
                            style={{
                              marginLeft: "93px",
                              fontSize: "11px",
                              fontStyle: "italic",
                              color: "#555",
                            }}
                          >
                            Print name &amp; Signature
                          </div>
                        </div>
                        <div style={{ marginTop: "4px" }}>
                          <span className="font-bold">Date:</span>
                          <span
                            style={{
                              display: "inline-block",
                              borderBottom: "1px solid #000",
                              width: "180px",
                              marginLeft: "4px",
                            }}
                          >
                            &nbsp;
                          </span>
                        </div>
                      </div>

                      {/* THANK YOU */}
                      <p
                        className="font-bold text-center"
                        style={{
                          fontSize: "12px",
                          marginTop: "auto",
                          paddingTop: "2mm",
                        }}
                      >
                        THANK YOU FOR YOUR BUSINESS!
                      </p>
                    </div>
                  </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Confirmation Dialogs */}
      <AlertDialog
        open={alertConfig.isOpen}
        onOpenChange={(open) => {
          if (!open) setAlertConfig({ ...alertConfig, isOpen: false });
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action will update the selected item(s).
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