"use client";

import { useState, useEffect, useMemo, Fragment } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Edit2,
  Loader2,
  X,
  Eye,
  Printer,
  FileText,
  Plus,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Search,
  RefreshCw,
  History,
  Calculator,
  Trash2,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { motion, Variants, AnimatePresence } from "framer-motion";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  format,
  addDays,
  endOfMonth,
  getDate,
  startOfMonth,
} from "date-fns";
import { Day, DayProps } from "react-day-picker";
import { cn } from "@/lib/utils";
import { generateDummyData } from "@/lib/dummyData";

// --- Animation Variants ---
const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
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
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.2 },
  },
  exit: { opacity: 0, y: -10, transition: { duration: 0.2 } },
};

const formModalVariants: Variants = {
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

const payslipModalVariants: Variants = {
  hidden: { opacity: 0, scale: 0.95, y: 20 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.2 },
  },
  exit: { opacity: 0, scale: 0.95, y: 20, transition: { duration: 0.1 } },
};

const backdropVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

// --- Types ---
interface Employee {
  id: string;
  employee_id: string;
  full_name: string;
  position: string;
  department: string;
  salary: number;
  status: "active" | "inactive" | "on_leave" | "terminated";
  start_date?: string;
  latest_payroll_date?: string;
  latest_payroll_status?: string;
}

interface EarningItem {
  id: string;
  type: "public_holiday" | "annual_leave" | "other";
  name?: string;
  rate: number;
  hours: number;
  amount: number;
}

interface PayrollRecord {
  id: string;
  payslip_id?: string;
  employee_id: string;
  period_start: string;
  period_end: string;
  net_pay: number;
  gross_pay: number;
  regular_pay: number;
  overtime_pay: number;
  hours_worked: number;
  payment_date?: string | null;
  status: string;
  deductions: DeductionItem[];
  earnings_breakdown?: EarningItem[];
  base_salary_per_hour: number;
  overtime_salary_per_hour: number;
  required_hours: number;
  created_at: string;
  employee_name: string;
  position?: string;
  department?: string;
}

interface DeductionItem {
  id: string;
  type: string;
  name?: string;
  percentage: number;
  calculatedAmount?: number;
  amount?: number;
}

type SortKey =
  | keyof Employee
  | "latest_net_pay"
  | "latest_status"
  | keyof PayrollRecord
  | "employee_name";

// --- Print Logic ---
const PRINT_STYLE_ID = "payroll-print-styles";
function ensurePrintStyles() {
  if (
    typeof document === "undefined" ||
    document.getElementById(PRINT_STYLE_ID)
  )
    return;
  const s = document.createElement("style");
  s.id = PRINT_STYLE_ID;
  s.textContent = `
    @media print {
      html, body {
        margin: 0 !important;
        padding: 0 !important;
        background: #fff !important;
        color: #000 !important;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      body > * { display: none !important; }
      #__payroll_print_clone__ {
        display: block !important;
        position: static !important;
        width: 210mm !important;
        min-height: 297mm !important;
        margin: 0 auto !important;
        box-shadow: none !important;
        background: #fff !important;
        color: #000 !important;
        padding: 20mm 18mm !important;
        box-sizing: border-box !important;
      }
      #__payroll_print_clone__ .print-grey-row {
        background-color: #e5e7eb !important;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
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
  clone.id = "__payroll_print_clone__";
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

// --- View Payslip Modal Component ---
function ViewPayslipModal({
  record,
  employee,
  onClose,
}: {
  record: PayrollRecord | null;
  employee: Employee | null;
  onClose: () => void;
}) {
  // Fetch company info from dummy data on mount
  const [companyInfo] = useState(() => {
    const dummy = generateDummyData();
    return dummy.companyInfo;
  });

  if (!record) return null;

  const formatDateLong = (d: string) =>
    d
      ? new Date(d).toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        })
      : "";

  const fmt = (n: number) =>
    n.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const dailyRate = record.base_salary_per_hour * 8;
  const regularHours = record.regular_pay / record.base_salary_per_hour || 0;
  const regularDays = regularHours / 8;

  let earningsList: EarningItem[] = [];
  if (Array.isArray(record.earnings_breakdown)) {
    earningsList = record.earnings_breakdown;
  } else if (typeof record.earnings_breakdown === "object") {
    const eb: any = record.earnings_breakdown || {};
    if (eb.holiday && eb.holiday.amount > 0)
      earningsList.push({ id: "hol", type: "public_holiday", ...eb.holiday });
    if (eb.leave && eb.leave.amount > 0)
      earningsList.push({ id: "leave", type: "annual_leave", ...eb.leave });
    if (Array.isArray(eb.others))
      earningsList = [...earningsList, ...eb.others];
  }

  const holidays = earningsList.filter((e) => e.type === "public_holiday");
  const leaves = earningsList.filter((e) => e.type === "annual_leave");
  const others = earningsList.filter((e) => e.type === "other");

  const standardTypes = [
    "social_security",
    "health_insurance",
    "pag_ibig",
    "income_tax",
    "sss_contribution",
    "philhealth",
    "withholding_tax",
  ];

  const allDeductions = (record.deductions || []).map((d: any) => {
    let label = d.type.replace(/_/g, " ");
    label = label.charAt(0).toUpperCase() + label.slice(1);

    if (
      label.toLowerCase().includes("social") ||
      label.toLowerCase().includes("sss")
    )
      label = "SSS Contribution";
    if (label.toLowerCase().includes("health")) label = "PhilHealth";
    if (label.toLowerCase().includes("tax")) label = "Withholding Tax";
    if (label.toLowerCase().includes("ibig")) label = "Pag-IBIG";

    let customName = "";
    if (d.type === "other") {
      label = "Others:";
      customName = d.name || "";
    }

    return {
      ...d,
      label,
      customName,
      isStandard: standardTypes.some((t) => d.type.includes(t)),
    };
  });

  const activeDeductions = allDeductions.filter(
    (d: any) => (d.amount || 0) > 0,
  );
  const totalDeductions = (record.deductions || []).reduce(
    (sum: number, d: any) => sum + (d.amount || 0),
    0,
  );

  let rowIndex = 0;
  const getRowClass = () => {
    rowIndex++;
    return rowIndex % 2 === 0 ? "bg-gray-200 print-grey-row" : "";
  };

  const handleDownloadPDF = async () => {
    const element = document.getElementById("payslip-modal-content");
    if (!element || !record) return;

    const sanitizeFileName = (str: string): string =>
      (str || "")
        .replace(/[/\\?%*:|"<>]/g, "")
        .replace(/\s+/g, " ")
        .trim();

    const employeeName = record.employee_name || "Employee";
    const payslipId = record.payslip_id || record.id.slice(0, 8).toUpperCase();
    const finalFileName = `${sanitizeFileName(payslipId)}-${sanitizeFileName(employeeName)}-Payslip`;

    const cloneEl = element.cloneNode(true) as HTMLElement;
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
              #payslip-modal-content {
                width: 210mm;
                height: 296mm !important;
                min-height: 296mm !important;
                overflow: hidden !important;
                padding: 20mm 18mm !important;
                box-sizing: border-box !important;
                background: #ffffff !important;
              }
              .print-grey-row {
                background-color: #e5e7eb !important;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }
            </style>
          </head>
          <body>
            <div id="payslip-modal-content">
               ${printContents}
            </div>
            <script>
              window.onload = function() {
                const element = document.getElementById('payslip-modal-content');
                const opt = {
                  margin: 0,
                  filename: '${finalFileName}.pdf',
                  image: { type: 'jpeg', quality: 0.98 },
                  html2canvas: { scale: 2, scrollY: 0, windowWidth: 794, windowHeight: 1120 },
                  jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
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

  return (
    <AnimatePresence>
      <motion.div
        key="backdrop"
        variants={backdropVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        className="fixed inset-0 bg-black/60 z-[70] backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.div
        key="modal"
        variants={payslipModalVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        className="fixed inset-0 z-[70] flex flex-col items-center justify-start overflow-y-auto py-4 md:py-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-[210mm] max-w-full bg-background border border-border rounded-lg shadow-lg mb-4 p-3 flex items-center justify-between shrink-0">
          <h3 className="font-semibold text-lg flex items-center gap-2 text-foreground">
            <FileText className="w-5 h-5 text-primary" /> Payslip Preview
          </h3>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={() => handlePrint("payslip-modal-content")}
            >
              <Printer className="w-4 h-4" /> Print PDF
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={handleDownloadPDF}
            >
              <Download className="w-4 h-4" /> Download PDF
            </Button>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>
        </div>

        <div
          id="payslip-modal-content"
          className="bg-white text-black font-sans shadow-2xl relative shrink-0"
          style={{
            width: "210mm",
            minHeight: "297mm",
            padding: "20mm 18mm",
            boxSizing: "border-box",
          }}
        >
          {/* HEADER */}
          <div style={{ marginBottom: "1.5rem" }}>
          <div className="flex justify-between items-start">
            <div style={{ width: "65%" }}>
              <h1
                className="font-bold"
                style={{
                  fontSize: "19px",
                  lineHeight: "1.2",
                  marginBottom: "4px",
                }}
              >
                {companyInfo.company_name}
              </h1>
              <p className="italic text-[11px] text-gray-800 leading-snug">
                {companyInfo.address}
              </p>
              <p className="italic text-[11px] text-gray-800 leading-snug">
                {companyInfo.proprietor}
              </p>
              <p className="italic text-[11px] text-gray-800 leading-snug">
                {companyInfo.tin}
              </p>
              {companyInfo.show_phone_pdf && companyInfo.phone && (
                <p className="italic text-[11px] text-gray-800 leading-snug">
                  {companyInfo.phone}
                </p>
              )}
              {companyInfo.show_email_pdf && companyInfo.email && (
                <p className="italic text-[11px] text-gray-800 leading-snug">
                  {companyInfo.email}
                </p>
              )}
            </div>

            <div className="text-left" style={{ width: "23%" }}>
              <h2 className="text-[38px] font-normal leading-none mb-4 text-right">
                Payslip
              </h2>
              <div className="text-[13px] leading-snug">
                <span className="font-bold">Date:</span>{" "}
                {formatDateLong(new Date().toISOString())}
              </div>
              <div className="text-[13px] leading-snug">
                <span className="font-bold">Payslip #:</span>{" "}
                {record.payslip_id || record.id.slice(0, 8).toUpperCase()}
              </div>
            </div>
          </div>
          </div>

          <div className="mb-8 text-[13px] leading-relaxed">
            <div>
              <span className="font-bold">Employee Name:</span>{" "}
              {record.employee_name}
            </div>
            <div>
              <span className="font-bold">Employee ID:</span>{" "}
              {employee?.employee_id || record.employee_id}
            </div>
            <div>
              <span className="font-bold">Position:</span>{" "}
              {record.position || employee?.position || "-"}
            </div>
            <div>
              <span className="font-bold">Department:</span>{" "}
              {record.department || employee?.department || "-"}
            </div>
            <div>
              <span className="font-bold">Pay Period:</span>{" "}
              {formatDateLong(record.period_start)} to{" "}
              {formatDateLong(record.period_end)}
            </div>
          </div>

          <div className="w-full border-t border-black border-b border-black text-[13px]">
            <div className="flex font-bold uppercase py-2 border-b border-black">
              <div style={{ width: "40%" }}>DESCRIPTION</div>
              <div style={{ width: "15%", textAlign: "center" }}>RATE</div>
              <div style={{ width: "15%", textAlign: "center" }}>HOUR/S</div>
              <div style={{ width: "15%", textAlign: "center" }}>DAY/S</div>
              <div style={{ width: "15%", textAlign: "right" }}>EARNINGS</div>
            </div>

            <div className={`flex py-2 items-center ${getRowClass()}`}>
              <div style={{ width: "40%" }}>Basic Salary</div>
              <div style={{ width: "15%", textAlign: "center" }}>
                ₱ {fmt(dailyRate)}/day
              </div>
              <div style={{ width: "15%", textAlign: "center" }}>
                {regularHours.toFixed(1)}
              </div>
              <div style={{ width: "15%", textAlign: "center" }}>
                {regularDays.toFixed(1)}
              </div>
              <div
                style={{
                  width: "15%",
                  textAlign: "right",
                  fontWeight: "normal",
                }}
              >
                <span className="float-left">₱</span>
                {fmt(record.regular_pay)}
              </div>
            </div>

            {/* ... Other rows ... */}
            <div className={`flex py-2 items-center ${getRowClass()}`}>
              <div style={{ width: "40%" }}>Overtime</div>
              <div style={{ width: "15%", textAlign: "center" }}>
                {record.overtime_pay > 0
                  ? `₱ ${fmt(record.overtime_salary_per_hour)}/hr`
                  : "-"}
              </div>
              <div style={{ width: "15%", textAlign: "center" }}>
                {record.hours_worked > regularHours
                  ? (record.hours_worked - regularHours).toFixed(1)
                  : "-"}
              </div>
              <div style={{ width: "15%", textAlign: "center" }}>-</div>
              <div
                style={{
                  width: "15%",
                  textAlign: "right",
                  fontWeight: "normal",
                }}
              >
                <span className="float-left">₱</span>
                {record.overtime_pay > 0 ? fmt(record.overtime_pay) : "-"}
              </div>
            </div>

            {holidays.length > 0 ? (
              holidays.map((h) => (
                <div
                  key={h.id}
                  className={`flex py-2 items-center ${getRowClass()}`}
                >
                  <div style={{ width: "40%" }}>Public Holiday</div>
                  <div style={{ width: "15%", textAlign: "center" }}>
                    ₱ {fmt(h.rate)}/hr
                  </div>
                  <div style={{ width: "15%", textAlign: "center" }}>
                    {h.hours}
                  </div>
                  <div style={{ width: "15%", textAlign: "center" }}>-</div>
                  <div style={{ width: "15%", textAlign: "right" }}>
                    <span className="float-left">₱</span>
                    {fmt(h.amount)}
                  </div>
                </div>
              ))
            ) : (
              <div className={`flex py-2 items-center ${getRowClass()}`}>
                <div style={{ width: "40%" }}>Public Holiday</div>
                <div style={{ width: "15%", textAlign: "center" }}>-</div>
                <div style={{ width: "15%", textAlign: "center" }}>-</div>
                <div style={{ width: "15%", textAlign: "center" }}>-</div>
                <div style={{ width: "15%", textAlign: "right" }}>
                  <span className="float-left">₱</span>-
                </div>
              </div>
            )}

            {leaves.length > 0 ? (
              leaves.map((l) => (
                <div
                  key={l.id}
                  className={`flex py-2 items-center ${getRowClass()}`}
                >
                  <div style={{ width: "40%" }}>Annual Leave</div>
                  <div style={{ width: "15%", textAlign: "center" }}>
                    ₱ {fmt(l.rate)}/hr
                  </div>
                  <div style={{ width: "15%", textAlign: "center" }}>
                    {l.hours}
                  </div>
                  <div style={{ width: "15%", textAlign: "center" }}>-</div>
                  <div style={{ width: "15%", textAlign: "right" }}>
                    <span className="float-left">₱</span>
                    {fmt(l.amount)}
                  </div>
                </div>
              ))
            ) : (
              <div className={`flex py-2 items-center ${getRowClass()}`}>
                <div style={{ width: "40%" }}>Annual Leave</div>
                <div style={{ width: "15%", textAlign: "center" }}>-</div>
                <div style={{ width: "15%", textAlign: "center" }}>-</div>
                <div style={{ width: "15%", textAlign: "center" }}>-</div>
                <div style={{ width: "15%", textAlign: "right" }}>
                  <span className="float-left">₱</span>-
                </div>
              </div>
            )}

            {others.map((oth) => (
              <div
                key={oth.id}
                className={`flex py-2 items-center ${getRowClass()}`}
              >
                <div style={{ width: "40%" }}>
                  {oth.name || "Other Adjustment"}
                </div>
                <div style={{ width: "15%", textAlign: "center" }}>-</div>
                <div style={{ width: "15%", textAlign: "center" }}>-</div>
                <div style={{ width: "15%", textAlign: "center" }}>-</div>
                <div style={{ width: "15%", textAlign: "right" }}>
                  <span className="float-left">₱</span>
                  {fmt(oth.amount)}
                </div>
              </div>
            ))}

            <div className="flex font-bold uppercase py-2 mt-4 border-t border-black">
              <div style={{ width: "50%" }}>DESCRIPTION</div>
              <div style={{ width: "50%", textAlign: "right" }}>DEDUCTIONS</div>
            </div>

            {activeDeductions.length > 0 ? (
              activeDeductions.map((deduction: any, index: number) => {
                const isGray = index % 2 === 0;
                return (
                  <div
                    key={deduction.id || index}
                    className={`flex py-2 items-center ${isGray ? "bg-gray-200 print-grey-row" : ""} ${index === activeDeductions.length - 1 ? "border-b border-black" : ""}`}
                  >
                    <div style={{ width: "20%" }}>{deduction.label}</div>
                    <div style={{ width: "30%" }}>
                      {deduction.type === "other" ? deduction.customName : ""}
                    </div>
                    <div style={{ width: "50%" }}>
                      <div
                        style={{ display: "flex", justifyContent: "flex-end" }}
                      >
                        <div style={{ width: "20px" }}>₱</div>
                        <div style={{ width: "80px", textAlign: "right" }}>
                          {fmt(deduction.amount)}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="flex py-2 items-center border-b border-black text-gray-500 italic">
                <div style={{ width: "100%", paddingLeft: "10px" }}>
                  No Deductions
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end mt-4 text-[13px]">
            <div style={{ width: "50%" }}>
              <div className="flex justify-between mb-2">
                <span className="font-bold">GROSS PAY:</span>
                <span className="text-right" style={{ width: "100px" }}>
                  <span className="float-left">₱</span>
                  {fmt(record.gross_pay)}
                </span>
              </div>
              <div className="flex justify-between mb-2">
                <span className="font-bold">TOTAL DEDUCTION:</span>
                <span className="text-right" style={{ width: "100px" }}>
                  <span className="float-left">₱</span>
                  {fmt(totalDeductions)}
                </span>
              </div>
              <div className="flex justify-between border-t border-black pt-2">
                <span className="font-bold text-lg">NET PAY:</span>
                <span
                  className="text-right font-bold text-lg"
                  style={{ width: "120px" }}
                >
                  <span className="float-left">₱</span>
                  {fmt(record.net_pay)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

// --- Main Payroll Component ---
const getSavedSortConfig = (key: string, defaultSort: any) => {
  if (typeof window === "undefined") return defaultSort;
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : defaultSort;
  } catch (error) {
    console.error("Error reading sort config from local storage:", error);
    return defaultSort;
  }
};

export function Payroll() {
  const [activeTab, setActiveTab] = useState<"active" | "history">("active");
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [payrollHistory, setPayrollHistory] = useState<
    Record<string, PayrollRecord>
  >({});
  const [allPayrollRecords, setAllPayrollRecords] = useState<PayrollRecord[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [historySearchTerm, setHistorySearchTerm] = useState("");

  const [historyViewDate, setHistoryViewDate] = useState<Date>(new Date());
  const [availableHistoryYears, setAvailableHistoryYears] = useState<number[]>([new Date().getFullYear()]);

  const [showPayrollForm, setShowPayrollForm] = useState(false);
  const [showConfirmSubmitModal, setShowConfirmSubmitModal] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [alertConfig, setAlertConfig] = useState<{
    isOpen: boolean;
    ids: string[];
    type: "archive" | "unarchive" | "delete" | null;
  }>({ isOpen: false, ids: [], type: null });

  const [paymentConfirmation, setPaymentConfirmation] = useState<{
    isOpen: boolean;
    recordId: string | null;
    empId: string | null;
    type: "pay" | "unpay" | null;
  }>({ isOpen: false, recordId: null, empId: null, type: null });

  const [viewingPayroll, setViewingPayroll] = useState<{
    record: PayrollRecord;
    employee: Employee;
  } | null>(null);

  const [rawAttendance, setRawAttendance] = useState<any[]>([]);

  const [blockedRanges, setBlockedRanges] = useState<
    { start: Date; end: Date; payslipId: string }[]
  >([]);

  const [payrollFormData, setPayrollFormData] = useState({
    id: "",
    payslip_id: "",
    employee_id: "",
    employee_name: "",
    position: "",
    department: "",
    period_start: "",
    period_end: "",
    required_hours_per_day: "8",
    total_days_worked: "0",
    total_regular_hours: "0",
    total_overtime_hours: "0",
    total_break_hours: "0",
    daily_rate: "",
    has_earnings: false,
    earnings: [] as EarningItem[],
    has_deductions: false,
    deductions: [] as DeductionItem[],
  });

  const [sortConfig, setSortConfig] = useState<{
    key: SortKey;
    direction: "asc" | "desc";
  }>(() =>
    getSavedSortConfig("payroll_sort", { key: "full_name", direction: "asc" }),
  );

  useEffect(() => {
    localStorage.setItem("payroll_sort", JSON.stringify(sortConfig));
  }, [sortConfig]);

  useEffect(() => {
    if (activeTab === "active") {
      setSortConfig({ key: "full_name", direction: "asc" });
    } else {
      setSortConfig({ key: "payment_date", direction: "desc" });
    }
    setSelectedIds([]);
  }, [activeTab]);

  const fetchData = async () => {
    setLoading(true);
    
    // Using dummyData instead of Supabase
    const dummy = generateDummyData();
    
    const mappedEmployees: Employee[] = dummy.employees.map(emp => ({
      id: emp.id.toString(),
      employee_id: `EMP-${emp.id.toString().padStart(3, '0')}`,
      full_name: emp.name,
      position: emp.shift === 'morning' ? 'Barista' : 'Manager',
      department: 'Operations',
      salary: 500,
      status: emp.status as any,
      start_date: emp.start_date,
    })).filter(e => e.status === 'active');

    const payData: PayrollRecord[] = dummy.payroll.map((pay, idx) => ({
      id: pay.id.toString(),
      payslip_id: `PR23-000${pay.id}`,
      employee_id: mappedEmployees[idx % mappedEmployees.length]?.id || '1',
      employee_name: mappedEmployees[idx % mappedEmployees.length]?.full_name || 'Employee',
      period_start: new Date(new Date(pay.payment_date).getFullYear(), new Date(pay.payment_date).getMonth() - 1, 1).toISOString().split('T')[0],
      period_end: new Date(new Date(pay.payment_date).getFullYear(), new Date(pay.payment_date).getMonth() - 1, 15).toISOString().split('T')[0],
      net_pay: pay.net_pay,
      gross_pay: pay.net_pay + 1000,
      regular_pay: pay.net_pay + 1000,
      overtime_pay: 0,
      hours_worked: 80,
      payment_date: pay.payment_date,
      status: pay.status,
      deductions: [],
      earnings_breakdown: [],
      base_salary_per_hour: 62.5,
      overtime_salary_per_hour: 62.5,
      required_hours: 80,
      created_at: new Date().toISOString(),
    })).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    const historyMap: Record<string, PayrollRecord> = {};
    if (payData) {
      setAllPayrollRecords(payData);
      payData.forEach((p) => {
        if (!historyMap[p.employee_id]) historyMap[p.employee_id] = p;
      });

      const paidRecords = payData.filter((p) => p.status === "paid" && p.payment_date);
      const years = Array.from(new Set(paidRecords.map((p) => new Date(p.payment_date!).getFullYear())));
      if (!years.includes(new Date().getFullYear())) years.push(new Date().getFullYear());
      setAvailableHistoryYears(years.sort((a, b) => a - b));
    }
    setPayrollHistory(historyMap);

    if (mappedEmployees) {
      setEmployees(
        mappedEmployees.map((emp) => ({
          ...emp,
          salary: emp.salary || 0,
          latest_payroll_date: historyMap[emp.id]?.created_at,
          latest_payroll_status: historyMap[emp.id]?.status || "unpaid",
        })),
      );
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const handleSelectAll = (ids: string[]) => setSelectedIds(ids);
  const handleUnselectAll = () => setSelectedIds([]);

  const initiateAction = (
    ids: string[],
    type: "archive" | "unarchive" | "delete",
  ) => {
    setAlertConfig({ isOpen: true, ids, type });
  };

  const handleConfirmAction = async () => {
    const { ids, type } = alertConfig;
    if (ids.length === 0 || !type) return;

    if (type === "delete") {
      setAllPayrollRecords((prev) => prev.filter((p) => !ids.includes(p.id)));
      // Re-evaluate history
      const newHistory: Record<string, PayrollRecord> = {};
      allPayrollRecords.filter((p) => !ids.includes(p.id)).forEach((p) => {
          if (!newHistory[p.employee_id]) newHistory[p.employee_id] = p;
      });
      setPayrollHistory(newHistory);
    }

    setAlertConfig({ isOpen: false, ids: [], type: null });
    setSelectedIds([]);
  };

  const calculateHoursBreakdown = (
    attendanceRecords: any[],
    requiredPerDay: number,
  ) => {
    let totalReg = 0;
    let totalOT = 0;
    let totalBreaks = 0;
    let daysWorkedSet = new Set<string>();

    const parseTime = (t: string) => {
      if (!t) return 0;
      const [h, m, s] = t.split(":").map(Number);
      return h + (m || 0) / 60 + (s || 0) / 3600;
    };

    attendanceRecords.forEach((record: any) => {
      if (record.time_in && record.time_out) {
        const inT = parseTime(record.time_in);
        const outT = parseTime(record.time_out);
        const rawH = outT - inT;

        let dailyB = 0;
        try {
          const breaksArr =
            typeof record.breaks === "string"
              ? JSON.parse(record.breaks || "[]")
              : record.breaks || [];
          breaksArr.forEach((b: any) => {
            if (b.start && b.end)
              dailyB += parseTime(b.end) - parseTime(b.start);
          });
        } catch (e) {
          console.error("Parse error", e);
        }

        const netH = Math.max(0, rawH - dailyB);
        totalBreaks += dailyB;

        if (netH > 0) {
          const dReg = Math.min(netH, requiredPerDay);
          const dOT = Math.max(0, netH - requiredPerDay);
          totalReg += dReg;
          totalOT += dOT;
          if (record.date) daysWorkedSet.add(record.date);
        }
      }
    });

    return {
      regular: totalReg,
      ot: totalOT,
      days: daysWorkedSet.size,
      breaks: totalBreaks,
    };
  };

  useEffect(() => {
    if (!showPayrollForm) return;
    const limit = parseFloat(payrollFormData.required_hours_per_day) || 8;
    const { regular, ot, days, breaks } = calculateHoursBreakdown(
      rawAttendance,
      limit,
    );
    setPayrollFormData((prev) => ({
      ...prev,
      total_days_worked: days.toString(),
      total_regular_hours: regular.toFixed(2),
      total_overtime_hours: ot.toFixed(2),
      total_break_hours: breaks.toFixed(2),
    }));
  }, [payrollFormData.required_hours_per_day, rawAttendance, showPayrollForm]);

  const markAsPaid = async (payrollId: string, empId: string) => {
    const now = new Date().toISOString();
    setAllPayrollRecords((prev) =>
      prev.map((p) =>
        p.id === payrollId ? { ...p, status: "paid", payment_date: now } : p,
      ),
    );
    setPayrollHistory((prev) => ({
      ...prev,
      [empId]: { ...prev[empId], status: "paid", payment_date: now },
    }));
  };

  const markAsUnpaid = async (payrollId: string, empId: string) => {
    setAllPayrollRecords((prev) =>
      prev.map((p) =>
        p.id === payrollId ? { ...p, status: "unpaid", payment_date: null } : p,
      ),
    );
    setPayrollHistory((prev) => ({
      ...prev,
      [empId]: { ...prev[empId], status: "unpaid", payment_date: null },
    }));
  };

  const generatePayslipId = () => {
    const yearShort = new Date().getFullYear().toString().slice(-2);
    const prefix = `PR${yearShort}-`;
    let maxNum = 0;
    allPayrollRecords.forEach((record) => {
      const id = record.payslip_id || "";
      if (id.startsWith(prefix)) {
        const numPart = parseInt(id.split("-")[1]);
        if (!isNaN(numPart) && numPart > maxNum) maxNum = numPart;
      }
    });
    return `${prefix}${String(maxNum + 1).padStart(4, "0")}`;
  };

  // Generate mock attendance instead of hitting Supabase
  const getMockAttendance = (empId: string, startDate: string, endDate: string) => {
      const mockAtt = [];
      let curr = new Date(startDate);
      const end = new Date(endDate);
      while(curr <= end) {
        if (curr.getDay() !== 0 && curr.getDay() !== 6) { 
           mockAtt.push({
             date: format(curr, 'yyyy-MM-dd'),
             time_in: '09:00:00',
             time_out: '18:00:00',
             breaks: '[{"start":"12:00:00","end":"13:00:00"}]',
             employee_id: empId
           });
        }
        curr = addDays(curr, 1);
      }
      return mockAtt;
  }

  const handleConfigurePayroll = async (emp: Employee) => {
    setLoadingHistory(true);
    const effectiveEmp = employees.find(e => e.id === emp.id) || emp;

    setShowPayrollForm(true);

    const paidRecords = allPayrollRecords.filter(
      (p) => p.employee_id === effectiveEmp.id && p.status === "paid",
    );

    const blocked = paidRecords.map((p) => {
      const [sYear, sMonth, sDay] = p.period_start.split("-").map(Number);
      const [eYear, eMonth, eDay] = p.period_end.split("-").map(Number);
      const s = new Date(sYear, sMonth - 1, sDay, 0, 0, 0, 0);
      const e = new Date(eYear, eMonth - 1, eDay, 23, 59, 59, 999);
      return {
        start: s,
        end: e,
        payslipId: p.payslip_id || p.id.substring(0, 8).toUpperCase(),
      };
    });
    setBlockedRanges(blocked);

    const lastPaidRecord = allPayrollRecords.find(
      (p) => p.employee_id === effectiveEmp.id && p.status === "paid",
    );

    let pStart = "";
    let pEnd = "";

    if (lastPaidRecord) {
      const [eYear, eMonth, eDay] = lastPaidRecord.period_end.split("-").map(Number);
      const lastEnd = new Date(eYear, eMonth - 1, eDay);
      const nextStartObj = addDays(lastEnd, 1);
      pStart = format(nextStartObj, "yyyy-MM-dd");
      const startDay = getDate(nextStartObj);
      let nextEndObj = new Date(nextStartObj);
      if (startDay <= 15) {
        nextEndObj.setDate(15);
      } else {
        nextEndObj = endOfMonth(nextStartObj);
      }
      pEnd = format(nextEndObj, "yyyy-MM-dd");
    } else {
      let nextStartObj = effectiveEmp.start_date
        ? new Date(effectiveEmp.start_date)
        : startOfMonth(new Date());
      pStart = format(nextStartObj, "yyyy-MM-dd");
      const startDay = getDate(nextStartObj);
      let nextEndObj = new Date(nextStartObj);
      if (startDay <= 15) {
        nextEndObj.setDate(15);
      } else {
        nextEndObj = endOfMonth(nextStartObj);
      }
      pEnd = format(nextEndObj, "yyyy-MM-dd");
    }

    const filteredAttendance = getMockAttendance(effectiveEmp.id, pStart, pEnd);
    setRawAttendance(filteredAttendance);

    const currentPayslipId = generatePayslipId();
    let dailyVal = effectiveEmp.salary ? effectiveEmp.salary.toString() : "";
    let sDeductions: DeductionItem[] = [];
    let sEarnings: EarningItem[] = [];
    let hasAD = false;
    let hasAE = false;
    let infReq = "8";

    if (lastPaidRecord) {
      if (lastPaidRecord.base_salary_per_hour)
        dailyVal = (lastPaidRecord.base_salary_per_hour * 8).toString();

      if (lastPaidRecord.deductions) {
        const deds: any =
          typeof lastPaidRecord.deductions === "string"
            ? JSON.parse(lastPaidRecord.deductions)
            : lastPaidRecord.deductions;
        if (Array.isArray(deds)) {
          sDeductions = deds.map((d: any, i: number) => ({
            ...d,
            id: `ded-${Date.now()}-${i}`,
          }));
          hasAD = sDeductions.some((d) => (d.amount || 0) > 0);
        }
      }
    }

    const calcResult = calculateHoursBreakdown(
      filteredAttendance,
      parseFloat(infReq) || 8,
    );

    setPayrollFormData({
      id: "",
      payslip_id: currentPayslipId,
      employee_id: effectiveEmp.id,
      employee_name: effectiveEmp.full_name,
      position: effectiveEmp.position,
      department: effectiveEmp.department,
      period_start: pStart,
      period_end: pEnd,
      required_hours_per_day: infReq,
      total_days_worked: calcResult.days.toString(),
      total_regular_hours: calcResult.regular.toFixed(2),
      total_overtime_hours: calcResult.ot.toFixed(2),
      total_break_hours: calcResult.breaks.toFixed(2),
      daily_rate: dailyVal,
      has_earnings: hasAE,
      earnings: sEarnings,
      has_deductions: hasAD,
      deductions: sDeductions,
    });
    setLoadingHistory(false);
  };

  const handleCreateNextPeriod = async () => {
    setLoadingHistory(true);
    const currentEnd = new Date(payrollFormData.period_end);
    const nextStartObj = addDays(currentEnd, 1);
    const nextStartStr = format(nextStartObj, "yyyy-MM-dd");

    const startDay = getDate(nextStartObj);
    let nextEndObj = new Date(nextStartObj);
    if (startDay <= 15) {
      nextEndObj.setDate(15);
    } else {
      nextEndObj = endOfMonth(nextStartObj);
    }
    const nextEndStr = format(nextEndObj, "yyyy-MM-dd");

    await fetchAttendanceForRange(
      payrollFormData.employee_id,
      nextStartStr,
      nextEndStr,
    );

    const freshEmp = employees.find(e => e.id === payrollFormData.employee_id);

    setPayrollFormData((prev) => ({
      ...prev,
      id: "",
      payslip_id: generatePayslipId(),
      period_start: nextStartStr,
      period_end: nextEndStr,
      position: freshEmp?.position || prev.position,
      department: freshEmp?.department || prev.department,
    }));
    setLoadingHistory(false);
  };

  const handleClosePayrollForm = () => {
    setShowPayrollForm(false);
    setRawAttendance([]);
    setBlockedRanges([]);
  };

  const fetchAttendanceForRange = async (
    employeeId: string,
    startDate: string,
    endDate: string,
  ) => {
    if (!employeeId || !startDate || !endDate) return;
    const records = getMockAttendance(employeeId, startDate, endDate);
    setRawAttendance(records);

    const limit = parseFloat(payrollFormData.required_hours_per_day) || 8;
    const { regular, ot, days, breaks } = calculateHoursBreakdown(
      records,
      limit,
    );

    setPayrollFormData((prev) => ({
      ...prev,
      total_days_worked: days.toString(),
      total_regular_hours: regular.toFixed(2),
      total_overtime_hours: ot.toFixed(2),
      total_break_hours: breaks.toFixed(2),
    }));
  };

  const handleUpdateEarning = (
    id: string,
    field: keyof EarningItem | "amount",
    val: string | number,
  ) => {
    setPayrollFormData((prev) => ({
      ...prev,
      earnings: prev.earnings.map((item) => {
        if (item.id !== id) return item;
        if (field === "amount")
          return { ...item, amount: parseFloat(val.toString()) || 0 };
        const newItem = { ...item, [field]: val };
        if (field === "rate" || field === "hours") {
          const r = parseFloat(newItem.rate.toString()) || 0;
          const h = parseFloat(newItem.hours.toString()) || 0;
          newItem.amount = r * h;
        }
        return newItem;
      }),
    }));
  };

  const handleUpdateDeduction = (
    id: string,
    field: "type" | "percentage" | "name" | "amount",
    value: string | number,
  ) => {
    const calc = calculatePayrollValues();
    const gross = calc.grossPay;

    setPayrollFormData((prev) => ({
      ...prev,
      deductions: prev.deductions.map((d) => {
        if (d.id !== id) return d;
        const up: any = { [field]: value };
        if (field === "amount") {
          const v = typeof value === "string" ? parseFloat(value) : value;
          up.amount = v;
          if (gross > 0) up.percentage = (v / gross) * 100;
        } else if (field === "percentage") {
          const v = typeof value === "string" ? parseFloat(value) : value;
          up.percentage = v;
          up.amount = (v / 100) * gross;
        }
        return { ...d, ...up };
      }),
    }));
  };

  const calculatePayrollValues = () => {
    const rHours = parseFloat(payrollFormData.total_regular_hours) || 0;
    const oHours = parseFloat(payrollFormData.total_overtime_hours) || 0;
    const daily = parseFloat(payrollFormData.daily_rate) || 0;
    const hourly = daily / 8;
    const rPay = rHours * hourly;
    const oPay = oHours * hourly;

    const earningsSum = payrollFormData.has_earnings
      ? payrollFormData.earnings.reduce(
          (acc, curr) => acc + (curr.amount || 0),
          0,
        )
      : 0;

    const gross = rPay + oPay + earningsSum;
    const dPre = payrollFormData.deductions.map((d) => ({
      ...d,
      calculatedAmount: payrollFormData.has_deductions ? d.amount || 0 : 0,
    }));
    const tD = dPre.reduce((s, d) => s + d.calculatedAmount, 0);

    return {
      hourly,
      otRate: hourly,
      regularPay: rPay,
      overtimePay: oPay,
      totalEarnings: earningsSum,
      grossPay: gross,
      totalDeductions: tD,
      netPay: gross - tD,
      deductionPreview: dPre,
    };
  };

  const previewCalculation = useMemo(
    () => calculatePayrollValues(),
    [payrollFormData],
  );

  const handleSubmitPayroll = async () => {
    const calc = calculatePayrollValues();
    const req = parseFloat(payrollFormData.required_hours_per_day) || 8;
    const days = parseFloat(payrollFormData.total_days_worked) || 0;
    const finalEarnings = payrollFormData.has_earnings
      ? payrollFormData.earnings
      : [];
    const finalDeductions = payrollFormData.deductions.map((d) => ({
      ...d,
      amount: payrollFormData.has_deductions ? d.amount || 0 : 0,
    }));

    const payload: PayrollRecord = {
      id: payrollFormData.id || Date.now().toString(),
      payslip_id: payrollFormData.payslip_id,
      employee_id: payrollFormData.employee_id,
      employee_name: payrollFormData.employee_name,
      position: payrollFormData.position,
      department: payrollFormData.department,
      period_start: payrollFormData.period_start,
      period_end: payrollFormData.period_end,
      required_hours: days * req,
      hours_worked:
        (parseFloat(payrollFormData.total_regular_hours) || 0) +
        (parseFloat(payrollFormData.total_overtime_hours) || 0),
      base_salary_per_hour: calc.hourly,
      overtime_salary_per_hour: calc.otRate,
      regular_pay: calc.regularPay,
      overtime_pay: calc.overtimePay,
      gross_pay: calc.grossPay,
      deductions: finalDeductions,
      net_pay: calc.netPay,
      status: "paid",
      payment_date: new Date().toISOString(),
      earnings_breakdown: finalEarnings,
      created_at: new Date().toISOString()
    };

    if (payrollFormData.id) {
      setAllPayrollRecords((prev) => prev.map(p => p.id === payrollFormData.id ? payload : p));
    } else {
      setAllPayrollRecords((prev) => [payload, ...prev]);
    }

    setPayrollHistory((prev) => ({
        ...prev,
        [payload.employee_id]: payload
    }));
    
    setShowConfirmSubmitModal(false);
    handleClosePayrollForm();
  };

  const handleReEditPayroll = async (emp: Employee, record: PayrollRecord) => {
    setLoadingHistory(true);
    const effectiveEmp = employees.find(e => e.id === emp.id) || emp;

    setShowPayrollForm(true);

    const paidRecords = allPayrollRecords.filter(
      (p) => p.employee_id === effectiveEmp.id && p.status === "paid" && p.id !== record.id,
    );
    const blocked = paidRecords.map((p) => {
      const [sYear, sMonth, sDay] = p.period_start.split("-").map(Number);
      const [eYear, eMonth, eDay] = p.period_end.split("-").map(Number);
      return {
        start: new Date(sYear, sMonth - 1, sDay, 0, 0, 0, 0),
        end: new Date(eYear, eMonth - 1, eDay, 23, 59, 59, 999),
        payslipId: p.payslip_id || p.id.substring(0, 8).toUpperCase(),
      };
    });
    setBlockedRanges(blocked);

    const attData = getMockAttendance(effectiveEmp.id, record.period_start, record.period_end);
    setRawAttendance(attData);

    const deds: any =
      typeof record.deductions === "string"
        ? JSON.parse(record.deductions)
        : record.deductions || [];
    const eb: any =
      typeof record.earnings_breakdown === "string"
        ? JSON.parse(record.earnings_breakdown || "[]")
        : record.earnings_breakdown || [];

    const sDeductions: DeductionItem[] = Array.isArray(deds) ? deds : [];
    const sEarnings: EarningItem[] = Array.isArray(eb) ? eb : [];
    const dailyVal = record.base_salary_per_hour
      ? (record.base_salary_per_hour * 8).toString()
      : effectiveEmp.salary?.toString() || "";

    const hourly = record.base_salary_per_hour || 0;
    const otRate = record.overtime_salary_per_hour || 0;
    const regularHrs = hourly > 0 ? (record.regular_pay / hourly).toFixed(2) : "0";
    const otHrs = otRate > 0 ? (record.overtime_pay / otRate).toFixed(2) : "0";

    let infReq = "8";
    if (record.required_hours) {
      const days = Math.max(1, parseFloat(regularHrs) / 8);
      infReq = (Math.round((record.required_hours / days) * 10) / 10).toString();
    }

    setPayrollFormData({
      id: record.id,
      payslip_id: record.payslip_id || "",
      employee_id: effectiveEmp.id,
      employee_name: effectiveEmp.full_name,
      position: record.position || effectiveEmp.position,
      department: record.department || effectiveEmp.department,
      period_start: record.period_start,
      period_end: record.period_end,
      required_hours_per_day: infReq,
      total_days_worked: String(Math.round(parseFloat(regularHrs) / 8)),
      total_regular_hours: regularHrs,
      total_overtime_hours: otHrs,
      total_break_hours: "0",
      daily_rate: dailyVal,
      has_earnings: sEarnings.length > 0,
      earnings: sEarnings,
      has_deductions: sDeductions.some((d) => (d.amount || 0) > 0),
      deductions: sDeductions,
    });
    setLoadingHistory(false);
  };

  const requestSort = (key: SortKey) => {
    let dir: "asc" | "desc" = "asc";
    if (sortConfig.key === key && sortConfig.direction === "asc") dir = "desc";
    setSortConfig({ key, direction: dir });
  };

  const getSortIcon = (k: SortKey) => {
    if (sortConfig.key !== k) return <ArrowUpDown className="ml-2 h-4 w-4" />;
    return sortConfig.direction === "asc" ? (
      <ArrowUp className="ml-2 h-4 w-4" />
    ) : (
      <ArrowDown className="ml-2 h-4 w-4" />
    );
  };

  const handlePrevHistoryMonth = () => {
    setHistoryViewDate(
      new Date(
        historyViewDate.getFullYear(),
        historyViewDate.getMonth() - 1,
        1,
      ),
    );
  };

  const handleNextHistoryMonth = () => {
    setHistoryViewDate(
      new Date(
        historyViewDate.getFullYear(),
        historyViewDate.getMonth() + 1,
        1,
      ),
    );
  };

  const filteredEmployees = employees.filter((emp) => {
    const term = searchTerm.toLowerCase();
    return (
      emp.full_name.toLowerCase().includes(term) ||
      emp.employee_id.toLowerCase().includes(term) ||
      emp.position.toLowerCase().includes(term)
    );
  });

  const sortedEmployees = [...filteredEmployees].sort((a, b) => {
    let aValue: any = "";
    let bValue: any = "";

    if (sortConfig.key === "latest_net_pay") {
      aValue = payrollHistory[a.id]?.net_pay || 0;
      bValue = payrollHistory[b.id]?.net_pay || 0;
    } else if (sortConfig.key === "latest_status") {
      aValue = payrollHistory[a.id]?.status || "unpaid";
      bValue = payrollHistory[b.id]?.status || "unpaid";
    } else {
      aValue = a[sortConfig.key as keyof Employee] || "";
      bValue = b[sortConfig.key as keyof Employee] || "";
    }

    if (aValue < bValue) return sortConfig.direction === "asc" ? -1 : 1;
    if (aValue > bValue) return sortConfig.direction === "asc" ? 1 : -1;
    return 0;
  });

  const sortedHistory = useMemo(() => {
    let data = allPayrollRecords
      .filter((p) => p.status === "paid")
      .filter((p) => {
        const term = historySearchTerm.toLowerCase();
        return (
          p.employee_name.toLowerCase().includes(term) ||
          (p.payslip_id || "").toLowerCase().includes(term)
        );
      });

    const targetYear = historyViewDate.getFullYear();
    const targetMonth = historyViewDate.getMonth();

    data = data.filter((p) => {
      if (!p.payment_date) return false;
      const d = new Date(p.payment_date);
      return d.getFullYear() === targetYear && d.getMonth() === targetMonth;
    });

    data = data.sort((a, b) => {
      let aVal: any = "";
      let bVal: any = "";
      if (sortConfig.key === "payslip_id") {
        aVal = a.payslip_id || "";
        bVal = b.payslip_id || "";
      } else {
        // @ts-ignore
        aVal = a[sortConfig.key] || "";
        // @ts-ignore
        bVal = b[sortConfig.key] || "";
      }
      if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });
    return data;
  }, [allPayrollRecords, historySearchTerm, sortConfig, historyViewDate]);

  if (loading)
    return (
      <div className="p-8 flex justify-center">
        <Loader2 className="animate-spin" />
      </div>
    );

  return (
    <motion.div
      className="p-8 relative h-screen flex flex-col overflow-hidden"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      <style>{`.no-scrollbar::-webkit-scrollbar { display: none; } .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }`}</style>
      <div className="mb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shrink-0">
        <h1 className="text-3xl font-bold">Payroll Management</h1>
      </div>
      <div className="mb-4 flex gap-4 overflow-x-auto shrink-0 border-border pb-0">
        <button
          onClick={() => setActiveTab("active")}
          className={`pb-2 px-2 font-medium transition-colors flex items-center whitespace-nowrap border-b-2 ${
            activeTab === "active"
              ? "border-primary text-primary"
              : "border-transparent text-foreground/60 hover:text-foreground"
          }`}
        >
          <Calculator className="w-4 h-4 inline mr-2" />
          Active Payroll
        </button>
        <button
          onClick={() => setActiveTab("history")}
          className={`pb-2 px-2 font-medium transition-colors flex items-center whitespace-nowrap border-b-2 ${
            activeTab === "history"
              ? "border-primary text-primary"
              : "border-transparent text-foreground/60 hover:text-foreground"
          }`}
        >
          <History className="w-4 h-4 inline mr-2" />
          Payroll Record
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === "active" && (
          <motion.div
            key="active"
            variants={tabVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="flex flex-col flex-1 min-h-0"
          >
            <Card className="flex flex-col flex-1 border-primary/20 shadow-sm overflow-hidden gap-0 py-1.5">
              <div className="px-4 py-2 flex flex-col md:flex-row gap-4 justify-between items-center shrink-0 border-b">
                <div className="relative w-full md:w-72">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search employees..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 border rounded-lg bg-background text-sm"
                  />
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
                        {selectedIds.length === 1 && (
                          <motion.div
                            initial={{ width: 0, opacity: 0, scale: 0.9 }}
                            animate={{ width: "auto", opacity: 1, scale: 1 }}
                            exit={{ width: 0, opacity: 0, scale: 0.9 }}
                            transition={{ duration: 0.2 }}
                            className="flex items-center gap-2 overflow-hidden"
                          >
                            {/* ... View Button ... */}
                            {(() => {
                              const record = payrollHistory[selectedIds[0]];
                              const emp = employees.find(
                                (e) => e.id === selectedIds[0],
                              );
                              if (record && emp) {
                                return (
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={() =>
                                      setViewingPayroll({
                                        record: record,
                                        employee: emp,
                                      })
                                    }
                                    className="gap-2"
                                  >
                                    <Eye className="w-4 h-4" /> View
                                  </Button>
                                );
                              }
                              return null;
                            })()}
                            <div className="h-6 w-px bg-border mx-2" />
                          </motion.div>
                        )}
                        <span className="text-sm text-muted-foreground mr-2 whitespace-nowrap">
                          {selectedIds.length} Selected
                        </span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <Button variant="ghost" size="icon" onClick={fetchData}>
                    <RefreshCw className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <CardContent className="flex-1 p-0 overflow-hidden relative">
                {/* ... (Table Implementation) ... */}
                <div className="h-full overflow-y-auto overflow-x-auto [&::-webkit-scrollbar]:w-0 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-muted-foreground/30 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:hover:bg-muted-foreground/50">
                  <Table>
                    {/* ... Headers ... */}
                    <TableHeader>
                      <TableRow className="sticky top-0 z-20 bg-card shadow-sm hover:bg-card">
                        <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                          <Button
                            variant="ghost"
                            onClick={() => requestSort("full_name")}
                            className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                          >
                            Employee {getSortIcon("full_name")}
                          </Button>
                        </TableHead>
                        <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                          <Button
                            variant="ghost"
                            onClick={() => requestSort("position")}
                            className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                          >
                            Position {getSortIcon("position")}
                          </Button>
                        </TableHead>
                        <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                          <Button
                            variant="ghost"
                            onClick={() => requestSort("department")}
                            className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                          >
                            Department {getSortIcon("department")}
                          </Button>
                        </TableHead>
                        <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap text-right">
                          <Button
                            variant="ghost"
                            onClick={() => requestSort("latest_net_pay")}
                            className="px-0 font-bold flex items-center justify-end w-full hover:bg-transparent"
                          >
                            Latest Net Pay {getSortIcon("latest_net_pay")}
                          </Button>
                        </TableHead>
                        <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap text-center">
                          <Button
                            variant="ghost"
                            onClick={() => requestSort("latest_payroll_date")}
                            className="px-0 font-bold flex items-center justify-center w-full hover:bg-transparent"
                          >
                            Last Paid Date {getSortIcon("latest_payroll_date")}
                          </Button>
                        </TableHead>
                        <TableHead />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <AnimatePresence mode="popLayout">
                        {sortedEmployees.map((emp) => {
                          const lp = payrollHistory[emp.id];
                          const hasP = !!lp;
                          const isSelected = selectedIds.includes(emp.id);

                          return (
                            <motion.tr
                              key={emp.id}
                              layout
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              className="border-b transition-colors cursor-pointer hover:bg-muted/50"
                              onClick={() => handleConfigurePayroll(emp)}
                            >
                              {/* ... (Row Cells) ... */}
                              <TableCell className="py-1 px-2 whitespace-nowrap w-[1%]">
                                <div className="flex flex-col">
                                  <span className="font-medium whitespace-nowrap">
                                    {emp.full_name}
                                  </span>
                                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                                    {emp.employee_id}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell className="py-1 px-2 whitespace-nowrap w-[1%]">
                                <span className="text-sm text-muted-foreground">
                                  {emp.position}
                                </span>
                              </TableCell>
                              <TableCell className="py-1 px-2 whitespace-nowrap w-[1%]">
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-secondary text-secondary-foreground border border-secondary-foreground/20">
                                  {emp.department}
                                </span>
                              </TableCell>
                              <TableCell className="py-1 px-2 whitespace-nowrap text-right w-[1%]">
                                {hasP ? (
                                  <span className="font-medium">
                                    ₱{lp.net_pay.toLocaleString()}
                                  </span>
                                ) : (
                                  <span className="text-muted-foreground text-sm">
                                    --
                                  </span>
                                )}
                              </TableCell>
                              <TableCell
                                className="py-1 px-2 whitespace-nowrap text-center w-[1%]"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {hasP && lp.payment_date ? (() => {
                                  const paidDate = new Date(lp.payment_date);
                                  const today = new Date();
                                  const isToday =
                                    paidDate.getFullYear() === today.getFullYear() &&
                                    paidDate.getMonth() === today.getMonth() &&
                                    paidDate.getDate() === today.getDate();
                                  return (
                                    <div className="flex items-center justify-center gap-1.5">
                                      <span className={`text-sm ${isToday ? "text-primary font-medium" : "text-muted-foreground"}`}>
                                        {isToday ? "Today" : format(paidDate, "MMM. d, yyyy")}
                                      </span>
                                      {isToday && (
                                        <TooltipProvider>
                                          <Tooltip>
                                            <TooltipTrigger asChild>
                                              <button
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  handleReEditPayroll(emp, lp);
                                                }}
                                                className="p-0.5 rounded hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                                              >
                                                <Edit2 className="w-3.5 h-3.5" />
                                              </button>
                                            </TooltipTrigger>
                                            <TooltipContent>Edit today's payroll</TooltipContent>
                                          </Tooltip>
                                        </TooltipProvider>
                                      )}
                                    </div>
                                  );
                                })() : (
                                  <span className="text-muted-foreground text-xs italic">
                                    No records
                                  </span>
                                )}
                              </TableCell>
                              <TableCell className="py-1 px-2 whitespace-nowrap" />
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
        )}
        {/* ... History Tab ... */}
        {activeTab === "history" && (
          <motion.div
            key="history"
            variants={tabVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="flex flex-col flex-1 min-h-0"
          >
            {/* History View */}
            <Card className="flex flex-col flex-1 border-primary/20 shadow-sm overflow-hidden gap-0 py-1.5">
              <div className="px-4 py-2 flex flex-col md:flex-row gap-4 justify-between items-center shrink-0 border-b">
                <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto">
                  <div className="relative w-full md:w-72">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="Search by name or Payslip ID..."
                      value={historySearchTerm}
                      onChange={(e) => setHistorySearchTerm(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 border rounded-lg bg-background text-sm"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={handlePrevHistoryMonth}
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Previous Month</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>

                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="ghost" className="text-sm font-semibold min-w-32 text-center whitespace-nowrap gap-2 hover:bg-muted h-9 px-2">
                          {historyViewDate.toLocaleDateString("en-US", {
                            month: "long",
                            year: "numeric",
                          })}
                          <Edit2 className="w-3 h-3 text-muted-foreground" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-4" align="center">
                        <div className="flex gap-2">
                          <Select
                            value={historyViewDate.getMonth().toString()}
                            onValueChange={(val) => {
                              const newDate = new Date(historyViewDate);
                              newDate.setMonth(parseInt(val));
                              setHistoryViewDate(newDate);
                            }}
                          >
                            <SelectTrigger className="w-[120px]">
                              <SelectValue placeholder="Month" />
                            </SelectTrigger>
                            <SelectContent className="max-h-[200px] [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
                              {Array.from({length: 12}).map((_, i) => (
                                <SelectItem key={i} value={i.toString()}>
                                  {new Date(2000, i, 1).toLocaleString('default', { month: 'long' })}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>

                          <Select
                            value={historyViewDate.getFullYear().toString()}
                            onValueChange={(val) => {
                              const newDate = new Date(historyViewDate);
                              newDate.setFullYear(parseInt(val));
                              setHistoryViewDate(newDate);
                            }}
                          >
                            <SelectTrigger className="w-[100px]">
                              <SelectValue placeholder="Year" />
                            </SelectTrigger>
                            <SelectContent className="max-h-[200px] [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
                              {availableHistoryYears.map((year) => (
                                <SelectItem key={year} value={year.toString()}>
                                  {year}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </PopoverContent>
                    </Popover>

                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={handleNextHistoryMonth}
                          >
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Next Month</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                </div>
                {/* ... Action Bar for History ... */}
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
                                const record = sortedHistory.find(
                                  (r) => r.id === selectedIds[0],
                                );
                                if (record) {
                                  const emp =
                                    employees.find(
                                      (e) => e.id === record.employee_id,
                                    ) ||
                                    ({
                                      id: record.employee_id,
                                      employee_id: "N/A",
                                      full_name: record.employee_name,
                                      position: "N/A",
                                      department: "N/A",
                                      salary: 0,
                                      status: "active",
                                    } as Employee);
                                  setViewingPayroll({ record, employee: emp });
                                }
                              }}
                              className="gap-2"
                            >
                              <Eye className="w-4 h-4" /> View Payslip
                            </Button>
                            <div className="h-6 w-px bg-border mx-2" />
                          </motion.div>
                        )}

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

                  <Button variant="ghost" size="icon" onClick={fetchData}>
                    <RefreshCw className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <CardContent className="flex-1 p-0 overflow-hidden relative">
                <div className="h-full overflow-y-auto overflow-x-auto [&::-webkit-scrollbar]:w-0 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-muted-foreground/30 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:hover:bg-muted-foreground/50">
                  <Table>
                    {/* ... History Table Header & Body ... */}
                    <TableHeader>
                      <TableRow className="sticky top-0 z-20 bg-card shadow-sm hover:bg-card">
                        <TableHead className="w-12 py-1 pl-4 whitespace-nowrap">
                          <input
                            type="checkbox"
                            className="accent-primary h-4 w-4 rounded border-gray-300"
                            checked={
                              sortedHistory.length > 0 &&
                              selectedIds.length === sortedHistory.length
                            }
                            onChange={() =>
                              selectedIds.length === sortedHistory.length
                                ? handleUnselectAll()
                                : handleSelectAll(
                                    sortedHistory.map((r) => r.id),
                                  )
                            }
                          />
                        </TableHead>
                        <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                          <Button
                            variant="ghost"
                            onClick={() => requestSort("payslip_id")}
                            className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                          >
                            Payslip ID {getSortIcon("payslip_id")}
                          </Button>
                        </TableHead>
                        <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                          <Button
                            variant="ghost"
                            onClick={() => requestSort("employee_name")}
                            className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                          >
                            Employee {getSortIcon("employee_name")}
                          </Button>
                        </TableHead>
                        <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap text-center">
                          <Button
                            variant="ghost"
                            onClick={() => requestSort("period_start")}
                            className="px-0 font-bold flex items-center justify-center w-full hover:bg-transparent"
                          >
                            Pay Period {getSortIcon("period_start")}
                          </Button>
                        </TableHead>
                        <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap text-center">
                          <Button
                            variant="ghost"
                            onClick={() => requestSort("payment_date")}
                            className="px-0 font-bold flex items-center justify-center w-full hover:bg-transparent"
                          >
                            Paid Date {getSortIcon("payment_date")}
                          </Button>
                        </TableHead>
                        <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap text-right">
                          <Button
                            variant="ghost"
                            onClick={() => requestSort("net_pay")}
                            className="px-0 font-bold flex items-center justify-end w-full hover:bg-transparent"
                          >
                            Net Pay {getSortIcon("net_pay")}
                          </Button>
                        </TableHead>
                        <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap text-center">
                          <Button
                            variant="ghost"
                            onClick={() => requestSort("status")}
                            className="px-0 font-bold flex items-center justify-center w-full hover:bg-transparent"
                          >
                            Status {getSortIcon("status")}
                          </Button>
                        </TableHead>
                        <TableHead />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <AnimatePresence mode="popLayout">
                        {sortedHistory.length === 0 ? (
                          <TableRow>
                            <TableCell
                              colSpan={8}
                              className="h-24 text-center text-muted-foreground"
                            >
                              No paid history found for this period.
                            </TableCell>
                          </TableRow>
                        ) : (
                          sortedHistory.map((record) => {
                            const isSelected = selectedIds.includes(record.id);
                            return (
                              <motion.tr
                                key={record.id}
                                layout
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className={`border-b transition-colors cursor-pointer ${isSelected ? "bg-primary/5 hover:bg-primary/10" : "hover:bg-muted/50"}`}
                                onClick={() => {
                                  const emp =
                                    employees.find(
                                      (e) => e.id === record.employee_id,
                                    ) ||
                                    ({
                                      id: record.employee_id,
                                      employee_id: "N/A",
                                      full_name: record.employee_name,
                                      position: "N/A",
                                      department: "N/A",
                                      salary: 0,
                                      status: "active",
                                    } as Employee);
                                  setViewingPayroll({ record, employee: emp });
                                }}
                              >
                                <TableCell
                                  className="py-1 pl-4"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => handleSelect(record.id)}
                                    className="accent-primary h-4 w-4 rounded border-gray-300"
                                  />
                                </TableCell>
                                <TableCell className="py-1 px-2 whitespace-nowrap font-mono text-xs w-[1%]">
                                  {record.payslip_id || "N/A"}
                                </TableCell>
                                <TableCell className="py-1 px-2 whitespace-nowrap font-medium w-[1%]">
                                  {record.employee_name}
                                </TableCell>
                                <TableCell className="py-1 px-2 whitespace-nowrap text-center text-sm text-muted-foreground w-[1%]">
                                  {format(
                                    new Date(record.period_start),
                                    "MMM. d",
                                  )}{" "}
                                  –{" "}
                                  {format(
                                    new Date(record.period_end),
                                    "MMM. d, yyyy",
                                  )}
                                </TableCell>
                                <TableCell className="py-1 px-2 whitespace-nowrap text-center text-sm text-muted-foreground w-[1%]">
                                  {record.payment_date
                                    ? format(
                                        new Date(record.payment_date),
                                        "MMM. d, yyyy",
                                      )
                                    : "-"}
                                </TableCell>
                                <TableCell className="py-1 px-2 whitespace-nowrap text-right font-medium w-[1%]">
                                  ₱{record.net_pay.toLocaleString()}
                                </TableCell>
                                <TableCell className="py-1 px-2 whitespace-nowrap text-center w-[1%]">
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-green-100 text-green-700 border border-green-200">
                                    PAID
                                  </span>
                                </TableCell>
                                <TableCell className="py-1 px-2 whitespace-nowrap" />
                              </motion.tr>
                            );
                          })
                        )}
                      </AnimatePresence>
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showPayrollForm && (
          <>
            <motion.div
              key="config-backdrop"
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-black/40 z-40 backdrop-blur-sm"
              onClick={handleClosePayrollForm}
            />
            <motion.div
              key="config-modal"
              variants={formModalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed left-1/2 top-1/2 w-[700px] max-w-[90vw] z-50 bg-background border border-border rounded-xl shadow-2xl overflow-hidden flex flex-col text-foreground"
            >
              <div className="p-4 border-b border-border flex items-center justify-between">
                <h3 className="font-semibold text-lg text-foreground">
                  {payrollFormData.id ? "Edit Pay Period" : "New Pay Period"}
                </h3>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleClosePayrollForm}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>

              {loadingHistory ? (
                <div className="p-12 flex justify-center">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
              ) : (
                <div
                  className="p-6 space-y-4 max-h-[70vh] overflow-y-auto no-scrollbar"
                >
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium mb-1.5 block text-foreground">
                        Payslip ID
                      </label>
                      <input
                        disabled
                        value={payrollFormData.payslip_id}
                        className="w-full px-3 py-2 border border-input rounded-md bg-muted text-muted-foreground font-mono text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1.5 block text-foreground">
                        Employee
                      </label>
                      <div className="w-full px-3 py-2 border border-input rounded-md bg-muted/50 text-muted-foreground font-medium text-sm truncate">
                        {payrollFormData.employee_name}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 bg-muted/30 p-3 rounded-lg border border-border">
                    <label className="text-sm font-semibold uppercase mb-1 block text-muted-foreground">
                      Pay Period Range
                    </label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          id="date"
                          
                          variant={"outline"}
                          className={cn(
                            "w-full justify-start text-left font-normal bg-background",
                            !payrollFormData.period_start &&
                              "text-muted-foreground",
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {payrollFormData.period_start ? (
                            payrollFormData.period_end ? (
                              <>
                                {format(
                                  new Date(payrollFormData.period_start),
                                  "LLL dd, y",
                                )}{" "}
                                -{" "}
                                {format(
                                  new Date(payrollFormData.period_end),
                                  "LLL dd, y",
                                )}
                              </>
                            ) : (
                              format(
                                new Date(payrollFormData.period_start),
                                "LLL dd, y",
                              )
                            )
                          ) : (
                            <span>Pick a date range</span>
                          )}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        {/* ... Calendar Component ... */}
                        <Calendar
                          initialFocus
                          mode="range"
                          defaultMonth={
                            payrollFormData.period_start
                              ? new Date(payrollFormData.period_start)
                              : new Date()
                          }
                          selected={{
                            from: payrollFormData.period_start
                              ? new Date(payrollFormData.period_start)
                              : undefined,
                            to: payrollFormData.period_end
                              ? new Date(payrollFormData.period_end)
                              : undefined,
                          }}
                          onSelect={(range) => {
                            let newStart = range?.from;
                            let newEnd = range?.to;
                            if (newStart) {
                              const startBlocked = blockedRanges.find(
                                (r) =>
                                  newStart!.getTime() >= r.start.getTime() &&
                                  newStart!.getTime() <= r.end.getTime(),
                              );
                              if (startBlocked) {
                                newStart = addDays(startBlocked.end, 1);
                                newEnd = undefined;
                              }
                            }
                            const newStartStr = newStart
                              ? format(newStart, "yyyy-MM-dd")
                              : "";
                            const newEndStr = newEnd
                              ? format(newEnd, "yyyy-MM-dd")
                              : "";
                            setPayrollFormData((prev) => ({
                              ...prev,
                              period_start: newStartStr,
                              period_end: newEndStr,
                            }));
                            if (newStartStr && newEndStr) {
                              fetchAttendanceForRange(
                                payrollFormData.employee_id,
                                newStartStr,
                                newEndStr,
                              );
                            }
                          }}
                          numberOfMonths={2}
                          disabled={blockedRanges.map((range) => ({
                            from: range.start,
                            to: range.end,
                          }))}
                          components={{
                            Day: (props: any) => {
                              const cellDate =
                                props.date ?? props.day?.date ?? props.day;
                              if (!cellDate) return <Day {...props} />;
                              const checkDate = new Date(cellDate);
                              const blockedInfo = blockedRanges.find(
                                (r) =>
                                  checkDate.getTime() >= r.start.getTime() &&
                                  checkDate.getTime() <= r.end.getTime(),
                              );
                              if (blockedInfo) {
                                return (
                                  <td
                                    className={cn(
                                      props.className,
                                      "p-0 relative",
                                    )}
                                  >
                                    <Tooltip delayDuration={0}>
                                      <TooltipTrigger asChild>
                                        <div
                                          className={cn(
                                            "h-9 w-9 p-0 font-normal flex items-center justify-center text-muted-foreground opacity-50 line-through decoration-red-500/50 cursor-not-allowed",
                                            "hover:bg-accent hover:text-accent-foreground rounded-md transition-colors",
                                          )}
                                          aria-disabled="true"
                                        >
                                          {checkDate.getDate()}
                                        </div>
                                      </TooltipTrigger>
                                      <TooltipContent className="bg-destructive text-white font-semibold border-destructive-foreground/20 z-50">
                                        <p className="text-xs">
                                          Paid in{" "}
                                          <span className="font-mono">
                                            {blockedInfo.payslipId}
                                          </span>
                                        </p>
                                      </TooltipContent>
                                    </Tooltip>
                                  </td>
                                );
                              }
                              return <Day {...props} />;
                            },
                          }}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="text-sm font-medium mb-1.5 block text-foreground">
                        Daily Rate (₱)
                      </label>
                      <input
                        
                        type="number"
                        step="0.01"
                        value={payrollFormData.daily_rate}
                        onChange={(e) =>
                          setPayrollFormData({
                            ...payrollFormData,
                            daily_rate: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 border border-input rounded-md bg-background text-foreground text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1.5 block text-foreground">
                        OT Rate{" "}
                        <span className="text-xs text-muted-foreground">
                          (Daily / 8)
                        </span>
                      </label>
                      <input
                        type="number"
                        disabled
                        value={previewCalculation.otRate.toFixed(2)}
                        className="w-full px-3 py-2 border border-input rounded-md bg-muted text-muted-foreground text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1.5 block text-blue-900 dark:text-blue-300">
                        Req. Hrs/Day
                      </label>
                      <input
                        
                        type="number"
                        step="0.1"
                        value={payrollFormData.required_hours_per_day}
                        onChange={(e) =>
                          setPayrollFormData({
                            ...payrollFormData,
                            required_hours_per_day: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 border border-input rounded-md bg-background text-foreground text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    <div>
                      <label className="text-xs font-bold block text-muted-foreground">
                        Days
                      </label>
                      <input
                        disabled
                        value={payrollFormData.total_days_worked}
                        className="w-full px-2 py-1 bg-muted border border-input rounded-md text-sm text-muted-foreground"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold block text-muted-foreground">
                        Regular Hrs
                      </label>
                      <input
                        disabled
                        value={payrollFormData.total_regular_hours}
                        className="w-full px-2 py-1 bg-muted border border-input rounded-md text-sm text-muted-foreground"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold block text-muted-foreground">
                        OT Hrs
                      </label>
                      <input
                        disabled
                        value={payrollFormData.total_overtime_hours}
                        className="w-full px-2 py-1 bg-muted border border-input rounded-md text-sm text-muted-foreground"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold block text-red-600 dark:text-red-400">
                        Break Hrs
                      </label>
                      <input
                        disabled
                        value={payrollFormData.total_break_hours}
                        className="w-full px-2 py-1 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md text-sm text-red-600 dark:text-red-300"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2">
                    <input
                      
                      type="checkbox"
                      id="has-earnings"
                      checked={payrollFormData.has_earnings}
                      onChange={(e) =>
                        setPayrollFormData({
                          ...payrollFormData,
                          has_earnings: e.target.checked,
                        })
                      }
                    />
                    <label
                      htmlFor="has-earnings"
                      className="text-sm font-medium cursor-pointer text-green-700 dark:text-green-400"
                    >
                      Add Earnings & Allowances
                    </label>
                  </div>

                  {payrollFormData.has_earnings && (
                    <div className="space-y-3 p-4 border rounded-lg bg-green-50/20 dark:bg-green-900/20 border-green-100 dark:border-green-800">
                      <div className="flex justify-between items-center text-sm font-medium text-foreground">
                        <span>Earnings (Holidays, Leaves, Others)</span>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setPayrollFormData({
                                ...payrollFormData,
                                earnings: [
                                  ...payrollFormData.earnings,
                                  {
                                    id: Date.now().toString(),
                                    type: "public_holiday",
                                    rate: 0,
                                    hours: 0,
                                    amount: 0,
                                  },
                                ],
                              })
                            }
                          >
                            <Plus className="w-3 h-3 mr-1" /> Add
                          </Button>
                      </div>
                      {payrollFormData.earnings.map((item) => (
                        <div key={item.id} className="flex gap-2 items-center">
                          <select
                            
                            value={item.type}
                            onChange={(e) =>
                              handleUpdateEarning(
                                item.id,
                                "type",
                                e.target.value as any,
                              )
                            }
                            className="flex-1 px-2 py-1 border border-input rounded-md text-sm bg-background text-foreground"
                          >
                            <option value="public_holiday">
                              Public Holiday
                            </option>
                            <option value="annual_leave">Annual Leave</option>
                            <option value="other">Other</option>
                          </select>
                          {item.type === "other" && (
                            <input
                              
                              type="text"
                              placeholder="Name..."
                              value={item.name || ""}
                              onChange={(e) =>
                                handleUpdateEarning(
                                  item.id,
                                  "name",
                                  e.target.value,
                                )
                              }
                              className="flex-[2] px-2 py-1 border border-input rounded-md text-sm bg-background text-foreground"
                            />
                          )}
                          <div className="relative w-16">
                            <input
                              disabled={item.type === "other"}
                              type="text"
                              value={item.type === "other" ? "-" : item.rate}
                              onChange={(e) =>
                                handleUpdateEarning(
                                  item.id,
                                  "rate",
                                  e.target.value,
                                )
                              }
                              className={`w-full px-1 py-1 border border-input rounded-md text-sm text-right pr-4 text-foreground ${item.type === "other" ? "bg-muted text-center pr-1" : "bg-background"}`}
                              placeholder="Rate"
                            />
                            {item.type !== "other" && (
                              <span className="absolute right-1 top-1.5 text-xs text-muted-foreground">
                                /hr
                              </span>
                            )}
                          </div>
                          <div className="relative w-16">
                            <input
                              disabled={item.type === "other"}
                              type="text"
                              value={item.type === "other" ? "-" : item.hours}
                              onChange={(e) =>
                                handleUpdateEarning(
                                  item.id,
                                  "hours",
                                  e.target.value,
                                )
                              }
                              className={`w-full px-1 py-1 border border-input rounded-md text-sm text-center text-foreground ${item.type === "other" ? "bg-muted" : "bg-background"}`}
                              placeholder="Hrs"
                            />
                          </div>
                          <div className="relative w-24">
                            <span className="absolute left-1 top-1.5 text-xs text-muted-foreground">
                              ₱
                            </span>
                            <input
                              
                              type="number"
                              step="0.01"
                              value={item.amount || ""}
                              onChange={(e) =>
                                handleUpdateEarning(
                                  item.id,
                                  "amount",
                                  e.target.value,
                                )
                              }
                              className="w-full px-1 py-1 border border-input rounded-md text-sm text-right pl-4 bg-background text-foreground"
                            />
                          </div>
                          <Button
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                setPayrollFormData({
                                  ...payrollFormData,
                                  earnings: payrollFormData.earnings.filter(
                                    (x) => x.id !== item.id,
                                  ),
                                })
                              }
                              className="text-red-600 dark:text-red-400 w-8 h-8"
                            >
                              <X className="w-4 h-4" />
                            </Button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-2">
                    <input
                      
                      type="checkbox"
                      id="has-deductions"
                      checked={payrollFormData.has_deductions}
                      onChange={(e) =>
                        setPayrollFormData({
                          ...payrollFormData,
                          has_deductions: e.target.checked,
                        })
                      }
                    />
                    <label
                      htmlFor="has-deductions"
                      className="text-sm font-medium cursor-pointer text-red-700 dark:text-red-400"
                    >
                      Add Deductions
                    </label>
                  </div>

                  {payrollFormData.has_deductions && (
                    <div className="space-y-3 p-4 border border-input rounded-lg bg-red-50/20 dark:bg-red-900/10">
                      <div className="flex justify-between items-center text-sm font-medium text-foreground">
                        <span>Deductions</span>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setPayrollFormData({
                                ...payrollFormData,
                                deductions: [
                                  ...payrollFormData.deductions,
                                  {
                                    id: Date.now().toString(),
                                    type: "",
                                    percentage: 0,
                                    amount: 0,
                                  },
                                ],
                              })
                            }
                          >
                            <Plus className="w-3 h-3 mr-1" /> Add
                          </Button>
                      </div>
                      {payrollFormData.deductions.map((d, i) => (
                        <div key={d.id} className="flex gap-2 items-center">
                          <select
                            
                            value={d.type}
                            onChange={(e) =>
                              handleUpdateDeduction(
                                d.id,
                                "type",
                                e.target.value,
                              )
                            }
                            className="flex-1 px-2 py-1 border border-input rounded-md text-sm bg-background text-foreground"
                          >
                            <option value="">Type...</option>
                            <option value="income_tax">Tax</option>
                            <option value="social_security">SSS</option>
                            <option value="health_insurance">PhilHealth</option>
                            <option value="pag_ibig">Pag-IBIG</option>
                            <option value="other">Other</option>
                          </select>
                          {d.type === "other" && (
                            <input
                              
                              type="text"
                              placeholder="Name..."
                              value={d.name || ""}
                              onChange={(e) =>
                                handleUpdateDeduction(
                                  d.id,
                                  "name",
                                  e.target.value,
                                )
                              }
                              className="flex-[2] px-2 py-1 border border-input rounded-md text-sm bg-background text-foreground"
                            />
                          )}
                          <div className="relative w-16">
                            <input
                              
                              type="number"
                              step="0.1"
                              value={d.percentage || ""}
                              onChange={(e) =>
                                handleUpdateDeduction(
                                  d.id,
                                  "percentage",
                                  e.target.value,
                                )
                              }
                              className="w-full px-1 py-1 border border-input rounded-md text-sm text-right pr-4 bg-background text-foreground"
                            />
                            <span className="absolute right-1 top-1.5 text-xs text-muted-foreground">
                              %
                            </span>
                          </div>
                          <div className="relative w-24">
                            <span className="absolute left-1 top-1.5 text-xs text-muted-foreground">
                              ₱
                            </span>
                            <input
                              
                              type="number"
                              step="0.01"
                              value={d.amount || ""}
                              onChange={(e) =>
                                handleUpdateDeduction(
                                  d.id,
                                  "amount",
                                  e.target.value,
                                )
                              }
                              className="w-full px-1 py-1 border border-input rounded-md text-sm text-right pl-4 bg-background text-foreground"
                            />
                          </div>
                          <Button
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                setPayrollFormData({
                                  ...payrollFormData,
                                  deductions: payrollFormData.deductions.filter(
                                    (x) => x.id !== d.id,
                                  ),
                                })
                              }
                              className="text-red-600 dark:text-red-400 w-8 h-8"
                            >
                              <X className="w-4 h-4" />
                            </Button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="p-4 border border-primary/20 rounded-lg bg-primary/5 space-y-2">
                    <div className="flex justify-between text-sm text-foreground">
                      <span>
                        Regular Pay ({payrollFormData.total_regular_hours} hrs)
                      </span>
                      <span>
                        ₱{previewCalculation.regularPay.toLocaleString()}
                      </span>
                    </div>
                    {previewCalculation.overtimePay > 0 && (
                      <div className="flex justify-between text-sm text-blue-700 dark:text-blue-400">
                        <span>
                          Overtime Pay ({payrollFormData.total_overtime_hours}{" "}
                          hrs)
                        </span>
                        <span>
                          ₱{previewCalculation.overtimePay.toLocaleString()}
                        </span>
                      </div>
                    )}
                    {previewCalculation.totalEarnings > 0 && (
                      <div className="flex justify-between text-sm text-green-700 dark:text-green-400">
                        <span>Additional Earnings</span>
                        <span>
                          ₱{previewCalculation.totalEarnings.toLocaleString()}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-lg border-t border-border pt-2 text-foreground">
                      <span>Net Pay</span>
                      <span className="text-primary">
                        ₱{previewCalculation.netPay.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="p-4 border-t border-border flex justify-start gap-2">
                <Button
                  onClick={() => setShowConfirmSubmitModal(true)}
                  disabled={
                    !payrollFormData.daily_rate ||
                    !payrollFormData.period_start
                  }
                  className="bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  Submit
                </Button>
                <Button variant="outline" onClick={handleClosePayrollForm}>
                  Cancel
                </Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      <ViewPayslipModal
        record={viewingPayroll?.record || null}
        employee={viewingPayroll?.employee || null}
        onClose={() => setViewingPayroll(null)}
      />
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
                : "Confirm Action"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently remove the
              record from the database.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmAction}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* NEW: Framer Motion Confirm Submit Modal */}
      <AnimatePresence>
        {showConfirmSubmitModal && (
          <>
            <motion.div
              key="confirm-backdrop"
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-black/60 z-[60] backdrop-blur-sm"
              onClick={() => setShowConfirmSubmitModal(false)}
            />
            <motion.div
              key="confirm-modal"
              variants={formModalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed left-1/2 top-1/2 w-[450px] max-w-[90vw] z-[60] bg-background border border-border rounded-xl shadow-2xl overflow-hidden flex flex-col text-foreground p-6"
            >
              <h3 className="font-semibold text-lg mb-2 text-foreground">Confirm Payroll Processing</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Double check all figures before proceeding. Submission to payroll records will finalize this payroll period.
              </p>
              
              <div className="py-4 space-y-2 text-sm text-foreground my-2 border-y border-border">
                  <div className="flex justify-between">
                      <span className="text-muted-foreground">Employee:</span>
                      <span className="font-medium">{payrollFormData.employee_name}</span>
                  </div>
                  <div className="flex justify-between">
                      <span className="text-muted-foreground">Pay Period:</span>
                      <span className="font-medium">
                          {payrollFormData.period_start ? format(new Date(payrollFormData.period_start), "MMM dd, yyyy") : "N/A"} - {payrollFormData.period_end ? format(new Date(payrollFormData.period_end), "MMM dd, yyyy") : "N/A"}
                      </span>
                  </div>
                  <div className="flex justify-between">
                      <span className="text-muted-foreground">Gross Income:</span>
                      <span className="font-medium">₱{previewCalculation.grossPay.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                  </div>
                  <div className="flex justify-between">
                      <span className="text-muted-foreground">Total Deductions:</span>
                      <span className="font-medium text-red-500">₱{previewCalculation.totalDeductions.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                  </div>
                  <div className="flex justify-between font-bold text-lg pt-2 border-t border-border">
                      <span>Net Income:</span>
                      <span className="text-primary">₱{previewCalculation.netPay.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                  </div>
              </div>

              <div className="flex justify-end gap-2 mt-4">
                <Button variant="outline" onClick={() => setShowConfirmSubmitModal(false)}>Cancel</Button>
                <Button onClick={handleSubmitPayroll} className="bg-primary text-primary-foreground hover:bg-primary/90">
                  Proceed
                </Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </motion.div>
  );
}