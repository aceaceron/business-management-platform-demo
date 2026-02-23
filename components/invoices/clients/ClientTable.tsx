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
  MapPin,
  Edit2,
  Trash2,
  Archive,
  RefreshCw,
  AlertTriangle,
  Search,
} from "lucide-react";
import { Client, SortConfig } from "@/types";
import { getCategoryColor, getClientStatusColor } from "@/lib/utils-invoices";

interface ClientTableProps {
  clients: Client[];
  sortConfig: SortConfig<Client>;
  onSort: (key: keyof Client) => void;
  onUpdateStatus: (id: string, status: string) => void;
  onEdit: (client: Client) => void;
  onAction: (
    id: string,
    type: "archive" | "unarchive" | "delete",
    referenceName: string,
  ) => void;

  selectedIds: string[];
  onSelect: (id: string) => void;
  onSelectAll: () => void;
  onUnselectAll: () => void;

  // New Internal Toolbar Props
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

export function ClientTable({
  clients,
  sortConfig,
  onSort,
  onUpdateStatus,
  onEdit,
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
}: ClientTableProps) {
  const getSortIcon = (columnKey: keyof Client) => {
    if (sortConfig.key !== columnKey)
      return <ArrowUpDown className="ml-2 h-4 w-4" />;
    return sortConfig.direction === "asc" ? (
      <ArrowUp className="ml-2 h-4 w-4" />
    ) : (
      <ArrowDown className="ml-2 h-4 w-4" />
    );
  };

  const isAllSelected =
    clients.length > 0 && selectedIds.length === clients.length;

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
              placeholder="Search accounts..."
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
                  {/* Edit for Single Selection */}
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
                            const client = clients.find(
                              (c) => c.id === selectedIds[0]
                            );
                            if (client) onEdit(client);
                          }}
                          className="gap-2"
                        >
                          <Edit2 className="w-4 h-4" /> Edit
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
                      onClick={() => onSort("name")}
                      className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                    >
                      Name {getSortIcon("name")}
                    </Button>
                  </TableHead>
                  <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                    <Button
                      variant="ghost"
                      onClick={() => onSort("category")}
                      className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                    >
                      Category {getSortIcon("category")}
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
                  <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                    <Button
                      variant="ghost"
                      onClick={() => onSort("email")}
                      className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                    >
                      Contact {getSortIcon("email")}
                    </Button>
                  </TableHead>
                  {/* Updated Address Column Header: whitespace-nowrap and w-[1%] (dynamic width) */}
                  <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap text-left">
                    Address
                  </TableHead>
                  <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                    <Button
                      variant="ghost"
                      onClick={() => onSort("purchase_count")}
                      className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                    >
                      Orders {getSortIcon("purchase_count")}
                    </Button>
                  </TableHead>
                  <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                    <Button
                      variant="ghost"
                      onClick={() => onSort("total_spent")}
                      className="font-bold flex items-center hover:bg-transparent px-0 justify-start"
                    >
                      Total Spent {getSortIcon("total_spent")}
                    </Button>
                  </TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                <AnimatePresence initial={false}>
                  {clients.map((client) => {
                    const isSelected = selectedIds.includes(client.id);
                    return (
                      <motion.tr
                        key={client.id}
                        layout
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className={`border-b transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-primary/5 hover:bg-primary/10"
                            : "hover:bg-muted/50"
                        }`}
                        onClick={() => onEdit(client)}
                      >
                        <TableCell className="py-1 pl-4" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => onSelect(client.id)}
                            className="accent-primary h-4 w-4 rounded border-gray-300"
                          />
                        </TableCell>
                        <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                          <div className="flex flex-col">
                            <span className="font-medium">{client.name}</span>
                            <span className="text-xs text-muted-foreground">
                              {/* DISPLAY N/A IF NULL OR EMPTY */}
                              {client.tin || "N/A"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-medium border ${getCategoryColor(
                              client.category
                            )}`}
                          >
                            {client.category}
                          </span>
                        </TableCell>

                        <TableCell className="py-1 px-2 whitespace-nowrap text-left" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center gap-2">
                            <select
                              value={client.status}
                              onChange={(e) =>
                                onUpdateStatus(client.id, e.target.value)
                              }
                              className={`px-2 py-1 rounded text-sm cursor-pointer border-0 ring-1 ring-inset ring-gray-200 ${getClientStatusColor(
                                client.status
                              )}`}
                            >
                              <option value="active">Active</option>
                              <option value="inactive">Inactive</option>
                              <option value="suspended">Suspended</option>
                            </select>
                            {client.status === "inactive" && (
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>Account is inactive</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            )}
                          </div>
                        </TableCell>

                        <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                          <div className="flex flex-col text-sm">
                            <span>{client.email || "-"}</span>
                            <span className="text-muted-foreground text-xs">
                              {client.phone || "-"}
                            </span>
                          </div>
                        </TableCell>
                        {/* Updated Address Cell: Removed truncation/max-width, added whitespace-nowrap */}
                        <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                          <div
                            className="flex items-center gap-1 text-sm text-muted-foreground"
                            title={client.address}
                          >
                            <MapPin className="w-3 h-3 shrink-0" />{" "}
                            {client.address || "-"}
                          </div>
                        </TableCell>
                        <TableCell className="py-1 px-2 whitespace-nowrap text-left font-medium">
                          {client.purchase_count}
                        </TableCell>
                        <TableCell className="py-1 px-2 whitespace-nowrap text-left font-medium">
                          ₱{client.total_spent.toLocaleString()}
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