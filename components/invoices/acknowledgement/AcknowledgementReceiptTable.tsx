import { motion, AnimatePresence } from "framer-motion";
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
  Edit2,
  Trash2,
  Archive,
  Copy,
  RefreshCw,
  AlertTriangle,
  Search,
  Eye,
} from "lucide-react";
import { AcknowledgementReceipt, SortConfig, SupportedCurrency } from "@/types";
import { formatCurrency, convertAmount } from "@/lib/utils-invoices";

interface ARTableProps {
  data: AcknowledgementReceipt[];
  sortConfig: SortConfig<AcknowledgementReceipt>;
  onSort: (key: keyof AcknowledgementReceipt) => void;
  onUpdateStatus: (id: string, status: string) => void;
  onView: (ar: AcknowledgementReceipt) => void;
  onEdit: (ar: AcknowledgementReceipt) => void;
  onDuplicate: (ar: AcknowledgementReceipt) => void;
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

  searchTerm: string;
  onSearchChange: (term: string) => void;
  isArchivedView: boolean;
  onToggleArchived: () => void;
  onBulkAction: (type: "archive" | "unarchive" | "delete") => void;
  onRefresh: () => void;

  selectedYear: string;
  setSelectedYear: (year: string) => void;
  availableYears: string[];
}

export function AcknowledgementReceiptTable({
  data,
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
}: ARTableProps) {

  // UPDATED: Logic to handle 2 clients as "A and B", and >2 as "A, B and X more"
  const getClientDisplay = (ar: AcknowledgementReceipt) => {
    const linkedClients: string[] = (ar as any).linked_clients || [];

    if (!Array.isArray(linkedClients) || linkedClients.length === 0) {
      return ar.client;
    }

    const uniqueClients = Array.from(new Set(linkedClients)).filter(Boolean);

    if (uniqueClients.length === 0) return ar.client;
    
    // Case 1: Single Client
    if (uniqueClients.length === 1) return uniqueClients[0];

    // Case 2: Exactly Two Clients -> "Account A and Account B"
    if (uniqueClients.length === 2) {
      return `${uniqueClients[0]} and ${uniqueClients[1]}`;
    }

    // Case 3: More than Two -> "Account A, Account B, and X more"
    const firstTwo = uniqueClients.slice(0, 2);
    const remaining = uniqueClients.length - 2;

    return `${firstTwo.join(", ")} and ${remaining} more`;
  };

  const getReceiptTitle = (ar: AcknowledgementReceipt) => {
    const title = (ar as any).title;
    if (title && title.trim().length > 0) return title;
    return "-";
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

  const getSortIcon = (columnKey: keyof AcknowledgementReceipt) => {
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
      case "paid":
        return "bg-green-100 text-green-700 border-green-200";
      case "pending":
        return "bg-yellow-100 text-yellow-700 border-yellow-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const isAllSelected = data.length > 0 && selectedIds.length === data.length;

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <Card className="flex flex-col flex-1 border-primary/20 shadow-sm overflow-hidden gap-0 py-1.5">
        <div className="px-4 py-2 flex flex-col md:flex-row gap-4 justify-between items-center shrink-0 border-b">
          <div className="relative w-full md:w-72">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search SR #, Receipt #, or Account..."
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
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
                            const ar = data.find((d) => d.id === selectedIds[0]);
                            if (ar) onView(ar);
                          }}
                          className="gap-2"
                        >
                          <Eye className="w-4 h-4" /> View
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            const ar = data.find((d) => d.id === selectedIds[0]);
                            if (ar) onEdit(ar);
                          }}
                          className="gap-2"
                        >
                          <Edit2 className="w-4 h-4" /> Edit
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            const ar = data.find((d) => d.id === selectedIds[0]);
                            if (ar) onDuplicate(ar);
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
                      onClick={() => onSort("ar_number")}
                      className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                    >
                      SR #{getSortIcon("ar_number")}
                    </Button>
                  </TableHead>

                  <TableHead className="font-bold py-1 px-2 w-[1%] whitespace-nowrap text-left">
                    Receipt Title
                  </TableHead>

                  <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                    <Button
                      variant="ghost"
                      onClick={() => onSort("client")}
                      className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                    >
                      Client {getSortIcon("client")}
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
                  {data.map((ar) => {
                    const isSelected = selectedIds.includes(ar.id);
                    const displayAmount = convertAmount(
                      ar.amount,
                      ar.currency,
                      displayCurrency,
                      ar.status,
                      exchangeRates,
                    );
                    const currencyCode =
                      displayCurrency === "ORIGINAL"
                        ? ar.currency
                        : displayCurrency;

                    return (
                      <motion.tr
                        key={ar.id}
                        layout
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className={`border-b transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-primary/5 hover:bg-primary/10"
                            : "hover:bg-muted/50"
                        }`}
                        onClick={() => onView(ar)}
                      >
                        <TableCell className="py-1 pl-4" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => onSelect(ar.id)}
                            className="accent-primary h-4 w-4 rounded border-gray-300"
                          />
                        </TableCell>

                        <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                          <span className="font-medium">{ar.ar_number}</span>
                        </TableCell>

                        <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                          <span className="text-muted-foreground text-sm">
                            {getReceiptTitle(ar)}
                          </span>
                        </TableCell>

                        <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                          {getClientDisplay(ar)}
                        </TableCell>

                        <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                          <span className="font-medium">
                            {formatCurrency(displayAmount.value, currencyCode)}
                          </span>
                        </TableCell>
                        <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                          {formatDate(ar.date)}
                        </TableCell>

                        <TableCell className="py-1 px-2 whitespace-nowrap text-left" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center gap-2">
                            <select
                              value={ar.status}
                              onChange={(e) =>
                                onUpdateStatus(ar.id, e.target.value)
                              }
                              className={`px-2 py-1 rounded text-sm ${getStatusColor(
                                ar.status
                              )} cursor-pointer border-0 ring-1 ring-inset ring-gray-200`}
                            >
                              <option value="pending">Pending</option>
                              <option value="paid">Paid</option>
                            </select>

                            {ar.status === "pending" && (
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <AlertTriangle className="w-4 h-4 text-amber-500 animate-pulse" />
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>Payment Pending</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            )}
                          </div>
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
    </div>
  );
}