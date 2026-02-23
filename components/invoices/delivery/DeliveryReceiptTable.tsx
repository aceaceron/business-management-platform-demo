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
  AlertCircle,
  AlertTriangle,
  Search,
  Eye,
} from "lucide-react";
import { DeliveryReceipt, SortConfig, SupportedCurrency } from "@/types";

interface DeliveryReceiptTableProps {
  data: DeliveryReceipt[];
  sortConfig: SortConfig<DeliveryReceipt>;
  onSort: (key: keyof DeliveryReceipt) => void;
  onUpdateStatus: (id: string, status: string) => void;
  onView: (dr: DeliveryReceipt) => void;
  onEdit: (dr: DeliveryReceipt) => void;
  onDuplicate: (dr: DeliveryReceipt) => void;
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
  
  // Internal Toolbar Props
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

export function DeliveryReceiptTable({
  data,
  sortConfig,
  onSort,
  onUpdateStatus,
  onView,
  onEdit,
  onDuplicate,
  onAction,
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
}: DeliveryReceiptTableProps) {
  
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

  const getSortIcon = (columnKey: keyof DeliveryReceipt) => {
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
      case "delivered":
        return "bg-green-100 text-green-700 border-green-200";
      case "outgoing":
        return "bg-blue-100 text-blue-700 border-blue-200";
      case "pending":
        return "bg-yellow-100 text-yellow-700 border-yellow-200";
      case "cancelled":
        return "bg-red-100 text-red-700 border-red-200";
      default:
        return "bg-gray-100 text-gray-700 border-gray-200";
    }
  };

  const isAllSelected = data.length > 0 && selectedIds.length === data.length;

  const getDateStatus = (date: string, status: string) => {
    if (status === "delivered" || status === "cancelled") return null;

    const today = new Date().toISOString().split("T")[0];

    // RED: Overdue (Shows for 'pending' AND 'outgoing')
    if (date < today) return "overdue";

    // YELLOW: Today (Shows for 'pending' only)
    if (date === today && status !== "outgoing") return "today";

    return null;
  };

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <Card className="flex flex-col flex-1 border-primary/20 shadow-sm overflow-hidden gap-0 py-1.5">
        {/* --- Toolbar / Action Bar --- */}
        <div className="px-4 py-2 flex flex-col md:flex-row gap-4 justify-between items-center shrink-0 border-b">
          {/* Search Input */}
          <div className="relative w-full md:w-72">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search DR number or recipient..."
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
                            const dr = data.find((d) => d.id === selectedIds[0]);
                            if (dr) onView(dr);
                          }}
                          className="gap-2"
                        >
                          <Eye className="w-4 h-4" /> View
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            const dr = data.find((d) => d.id === selectedIds[0]);
                            if (dr) onEdit(dr);
                          }}
                          className="gap-2"
                        >
                          <Edit2 className="w-4 h-4" /> Edit
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            const dr = data.find((d) => d.id === selectedIds[0]);
                            if (dr) onDuplicate(dr);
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
                      onClick={() => onSort("dr_number")}
                      className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                    >
                      Receipt #{getSortIcon("dr_number")}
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
                      Receipient {getSortIcon("client")}
                    </Button>
                  </TableHead>
                  <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                    <Button
                      variant="ghost"
                      onClick={() => onSort("amount")}
                      className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                    >
                      Items {getSortIcon("amount")}
                    </Button>
                  </TableHead>
                  <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                    <Button
                      variant="ghost"
                      onClick={() => onSort("date")}
                      className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                    >
                      Delivery Date {getSortIcon("date")}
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
                  {data.map((dr) => {
                    const isSelected = selectedIds.includes(dr.id);
                    const dateAlert = getDateStatus(dr.date, dr.status);

                    return (
                      <motion.tr
                        key={dr.id}
                        layout
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className={`border-b transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-primary/5 hover:bg-primary/10"
                            : "hover:bg-muted/50"
                        }`}
                        onClick={() => onView(dr)}
                      >
                        <TableCell className="py-1 pl-4" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => onSelect(dr.id)}
                            className="accent-primary h-4 w-4 rounded border-gray-300"
                          />
                        </TableCell>
                        <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                          <span className="font-medium">{dr.dr_number}</span>
                        </TableCell>
                        <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                          <span className="text-muted-foreground text-sm">
                            {(dr as any).title || "-"}
                          </span>
                        </TableCell>
                        <TableCell className="py-1 px-2 whitespace-nowrap text-left">{dr.client}</TableCell>
                        <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                          <span className="font-medium">
                            {dr.amount.toLocaleString()}{" "}
                            <span className="text-xs text-muted-foreground font-normal">
                              items
                            </span>
                          </span>
                        </TableCell>

                        <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                          <div className="flex items-center gap-2">
                            {formatDate(dr.date)}
                            {dateAlert === "overdue" && (
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <AlertCircle className="w-4 h-4 text-red-500" />
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>Delivery is overdue</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            )}
                            {dateAlert === "today" && (
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>Delivery is scheduled for today</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            )}
                          </div>
                        </TableCell>

                        <TableCell className="py-1 px-2 whitespace-nowrap text-left" onClick={(e) => e.stopPropagation()}>
                          <select
                            value={dr.status}
                            onChange={(e) =>
                              onUpdateStatus(dr.id, e.target.value)
                            }
                            className={`px-2 py-1 rounded text-sm ${getStatusColor(
                              dr.status
                            )} cursor-pointer border-0 ring-1 ring-inset ring-gray-200`}
                          >
                            <option value="pending">Pending</option>
                            <option value="outgoing">Outgoing</option>
                            <option value="delivered">Delivered</option>
                            <option value="cancelled">Cancelled</option>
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
    </div>
  );
}