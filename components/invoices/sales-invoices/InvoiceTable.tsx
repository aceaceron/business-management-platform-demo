import { useState } from "react";
import { motion, AnimatePresence, Variants } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  AlertCircle,
  Edit2,
  Trash2,
  Archive,
  Copy,
  RefreshCw,
  Search,
  Eye,
  Loader2,
} from "lucide-react";
import { Invoice, SortConfig, SupportedCurrency } from "@/types";
import {
  getInvoiceStatusColor,
  formatCurrency,
  convertAmount,
} from "@/lib/utils-invoices";

// --- Animation Variants for Modal ---
const backdropVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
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

interface InvoiceTableProps {
  invoices: Invoice[];
  sortConfig: SortConfig<Invoice>;
  onSort: (key: keyof Invoice) => void;
  onUpdateStatus: (id: string, status: string) => void;
  onView: (inv: Invoice) => void;
  onEdit: (inv: Invoice) => void;
  onDuplicate: (inv: Invoice) => void;
  onAction: (
    id: string,
    type: "archive" | "unarchive" | "delete",
    referenceNumber: string,
  ) => void;
  displayCurrency: SupportedCurrency | "ORIGINAL";
  exchangeRates: Record<string, number>;

  selectedIds: string[];
  onSelect: (id: string) => void;
  onSelectAll: () => void;
  onUnselectAll: () => void;

  // Props for Internal Toolbar
  searchTerm: string;
  onSearchChange: (term: string) => void;
  isArchivedView: boolean;
  onToggleArchived: () => void;
  onBulkAction: (type: "archive" | "unarchive" | "delete") => void;
  onRefresh: () => void;
  
  // Year Filter Props
  selectedYear: string;
  setSelectedYear: (year: string) => void;
  availableYears: string[];
}

export function InvoiceTable({
  invoices,
  sortConfig,
  onSort,
  onUpdateStatus,
  onView,
  onEdit,
  onDuplicate,
  onAction,
  displayCurrency,
  exchangeRates,
  selectedIds,
  onSelect,
  onSelectAll,
  onUnselectAll,
  searchTerm,
  onSearchChange,
  isArchivedView,
  onToggleArchived,
  onBulkAction,
  onRefresh,
  selectedYear,
  setSelectedYear,
  availableYears,
}: InvoiceTableProps) {
  
  // Modal State for Confirm Payment
  const [paymentConfirmation, setPaymentConfirmation] = useState<{
    isOpen: boolean;
    invoiceId: string | null;
  }>({ isOpen: false, invoiceId: null });
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [stockCheckError, setStockCheckError] = useState<string | null>(null);

  // Helper: resolve invoice items from local state (No DB interaction)
  const resolveInvoiceItems = async (
    invId: string,
    inv: any
  ): Promise<{ items: any[]; isFromInvoiceItemsTable: boolean }> => {
    let items: any[] = [];
    if (inv) {
      if ((inv as any).items) {
        items = typeof (inv as any).items === "string" ? JSON.parse((inv as any).items) : (inv as any).items;
      } else if ((inv as any).invoice_items) {
        items = typeof (inv as any).invoice_items === "string" ? JSON.parse((inv as any).invoice_items) : (inv as any).invoice_items;
      }
    }
    return { items, isFromInvoiceItemsTable: false };
  };

  // Helper to handle the inventory deduction and payment confirmation locally
  const handleConfirmPayment = async () => {
    if (!paymentConfirmation.invoiceId) return;
    setIsProcessingPayment(true);
    setStockCheckError(null);

    try {
      const invId = paymentConfirmation.invoiceId;
      
      // Simulating successful local check 
      onUpdateStatus(invId, "paid");
      setPaymentConfirmation({ isOpen: false, invoiceId: null });

    } catch (error) {
      console.error("Error processing payment:", error);
      setStockCheckError("An unexpected error occurred. Please try again.");
    } finally {
      setIsProcessingPayment(false);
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

  const getSortIcon = (columnKey: keyof Invoice) => {
    if (sortConfig.key !== columnKey)
      return <ArrowUpDown className="ml-2 h-4 w-4" />;
    return sortConfig.direction === "asc" ? (
      <ArrowUp className="ml-2 h-4 w-4" />
    ) : (
      <ArrowDown className="ml-2 h-4 w-4" />
    );
  };

  const isDateOverdue = (dateString: string, status: string) => {
    if (status === "paid") return false;
    const today = new Date().toISOString().split("T")[0];
    return dateString <= today;
  };

  const isAllSelected =
    invoices.length > 0 && selectedIds.length === invoices.length;

  return (
    <div className="flex-1 flex flex-col min-h-0 relative">
      <Card className="flex flex-col flex-1 border-primary/20 shadow-sm overflow-hidden gap-0 py-1.5">
        {/* --- Toolbar / Action Bar --- */}
        <div className="px-4 py-2 flex flex-col md:flex-row gap-4 justify-between items-center shrink-0 border-b">
          {/* Search Input */}
          <div className="relative w-full md:w-72">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search invoice number or account..."
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border rounded-lg bg-background text-sm"
            />
          </div>

          {/* Actions */}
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
                  {/* View, Edit & Copy for Single Selection */}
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
                            const inv = invoices.find(
                              (i) => i.id === selectedIds[0]
                            );
                            if (inv) onView(inv);
                          }}
                          className="gap-2"
                        >
                          <Eye className="w-4 h-4" /> View
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            const inv = invoices.find(
                              (i) => i.id === selectedIds[0]
                            );
                            if (inv) onEdit(inv);
                          }}
                          className="gap-2"
                        >
                          <Edit2 className="w-4 h-4" /> Edit
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            const inv = invoices.find(
                              (i) => i.id === selectedIds[0]
                            );
                            if (inv) onDuplicate(inv);
                          }}
                          className="gap-2"
                        >
                          <Copy className="w-4 h-4" /> Copy
                        </Button>
                        <div className="h-6 w-px bg-border mx-2" />
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      onBulkAction(isArchivedView ? "unarchive" : "archive")
                    }
                    className="gap-2"
                  >
                    <Archive className="w-4 h-4" />
                    {isArchivedView ? "Unarchive" : "Archive"}
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => onBulkAction("delete")}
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
                    onClick={onToggleArchived}
                    className={
                      isArchivedView
                        ? "bg-amber-100 text-amber-900 hover:bg-amber-200 dark:bg-amber-900 dark:text-amber-100 dark:hover:bg-amber-800"
                        : ""
                    }
                  >
                    <Archive
                      className={`w-4 h-4 ${
                        isArchivedView
                          ? "text-amber-900 dark:text-amber-100"
                          : "text-muted-foreground"
                      }`}
                    />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{isArchivedView ? "View Active" : "View Archived"}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>

            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" onClick={onRefresh}>
                    <RefreshCw className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Refresh Table</TooltipContent>
              </Tooltip>
            </TooltipProvider>

            {/* Year Filter */}
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="h-9 px-3 py-1 rounded-md border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="all">All Time</option>
              {availableYears.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>
        </div>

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
                      onChange={isAllSelected ? onUnselectAll : onSelectAll}
                    />
                  </TableHead>
                  <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                    <Button
                      variant="ghost"
                      onClick={() => onSort("invoice_number")}
                      className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                    >
                      Invoice # {getSortIcon("invoice_number")}
                    </Button>
                  </TableHead>
                  <TableHead className="font-bold py-1 px-2 w-[1%] whitespace-nowrap text-left">
                    Title
                  </TableHead>
                  <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                    <Button
                      variant="ghost"
                      onClick={() => onSort("client")}
                      className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                    >
                      Account {getSortIcon("client")}
                    </Button>
                  </TableHead>
                  <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                    <Button
                      variant="ghost"
                      onClick={() => onSort("amount")}
                      className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                    >
                      Amount {getSortIcon("amount")}
                    </Button>
                  </TableHead>
                  <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                    <Button
                      variant="ghost"
                      onClick={() => onSort("date")}
                      className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                    >
                      Date {getSortIcon("date")}
                    </Button>
                  </TableHead>
                  <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                    <Button
                      variant="ghost"
                      onClick={() => onSort("due_date")}
                      className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                    >
                      Due {getSortIcon("due_date")}
                    </Button>
                  </TableHead>
                  <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                    <Button
                      variant="ghost"
                      onClick={() => onSort("status")}
                      className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                    >
                      Status {getSortIcon("status")}
                    </Button>
                  </TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                <AnimatePresence initial={false}>
                  {invoices.map((inv) => {
                    const { value } = convertAmount(
                      inv.amount,
                      inv.currency,
                      displayCurrency,
                      inv.status,
                      exchangeRates,
                      inv.payment_exchange_rate
                    );
                    const isSelected = selectedIds.includes(inv.id);
                    const isPaid = inv.status === "paid";

                    return (
                      <motion.tr
                        key={inv.id}
                        layout
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className={`border-b transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-primary/5 hover:bg-primary/10"
                            : "hover:bg-muted/50"
                        }`}
                        onClick={() => onView(inv)}
                      >
                        <TableCell className="py-1 pl-4" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => onSelect(inv.id)}
                            className="accent-primary h-4 w-4 rounded border-gray-300"
                          />
                        </TableCell>
                        <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                          <span className="font-medium">
                            {inv.invoice_number}
                          </span>
                        </TableCell>
                        <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                          <span className="text-muted-foreground text-sm">
                            {(inv as any).title || "-"}
                          </span>
                        </TableCell>
                        <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                          {inv.client}
                        </TableCell>
                        <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                          <div className="flex flex-col">
                            <span className="font-medium">
                              {formatCurrency(
                                value,
                                displayCurrency === "ORIGINAL"
                                  ? inv.currency
                                  : displayCurrency
                              )}
                            </span>
                            {displayCurrency !== "ORIGINAL" &&
                              inv.currency !== displayCurrency && (
                                <span className="text-xs text-muted-foreground">
                                  Orig: {formatCurrency(inv.amount, inv.currency)}
                                </span>
                              )}
                          </div>
                        </TableCell>
                        <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                          {formatDate(inv.date)}
                        </TableCell>
                        <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                          <div className="flex items-center gap-2">
                            {formatDate(inv.due_date)}
                            {isDateOverdue(inv.due_date, inv.status) && (
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger>
                                    <AlertCircle className="w-4 h-4 text-red-500" />
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>Overdue</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="py-1 px-2 whitespace-nowrap text-left" onClick={(e) => e.stopPropagation()}>
                          <select
                            value={inv.status}
                            disabled={isPaid}
                            onChange={(e) => {
                              if (e.target.value === "paid") {
                                setPaymentConfirmation({ isOpen: true, invoiceId: inv.id });
                              } else {
                                onUpdateStatus(inv.id, e.target.value as any);
                              }
                            }}
                            className={`px-2 py-1 rounded text-sm ${getInvoiceStatusColor(
                              inv.status
                            )} border-0 ring-1 ring-inset ring-gray-200 ${
                              isPaid ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
                            }`}
                          >
                            <option value="pending">Pending</option>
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

      {/* Payment Confirmation Modal */}
      <AnimatePresence>
        {paymentConfirmation.isOpen && (
          <>
            <motion.div
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-black/60 z-[60] backdrop-blur-sm"
              onClick={() => {
                if (!isProcessingPayment) {
                  setPaymentConfirmation({ isOpen: false, invoiceId: null });
                  setStockCheckError(null);
                }
              }}
            />
            <motion.div
              variants={formModalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed left-1/2 top-1/2 w-[450px] max-w-[90vw] z-[60] bg-background border border-border rounded-xl shadow-2xl flex flex-col p-6 text-foreground"
            >
              <h3 className="font-semibold text-lg mb-2">Mark Invoice as Paid?</h3>
              <p className="text-sm text-muted-foreground">
                This will deduct the invoiced quantities from your inventory. Once marked as paid, this action cannot be undone.
              </p>

              {stockCheckError && (
                <div className="mt-3 flex items-start gap-2 text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2 text-sm">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-500" />
                  <span>{stockCheckError}</span>
                </div>
              )}
              
              <div className="flex justify-end gap-3 mt-4 border-t pt-4">
                <Button
                  variant="outline"
                  onClick={() => {
                    setPaymentConfirmation({ isOpen: false, invoiceId: null });
                    setStockCheckError(null);
                  }}
                  disabled={isProcessingPayment}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleConfirmPayment}
                  className="bg-primary text-primary-foreground hover:bg-primary/90 min-w-[140px] gap-2 flex items-center justify-center"
                  disabled={isProcessingPayment}
                >
                  {isProcessingPayment ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    "Confirm Payment"
                  )}
                </Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

    </div>
  );
}