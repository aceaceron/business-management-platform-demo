import { useState } from "react";
import { motion, AnimatePresence, Variants } from "framer-motion";
import {
  X,
  Search,
  Check,
  Lock,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Invoice } from "@/types";
import { formatCurrency } from "@/lib/utils-invoices";

const modalVariants: Variants = {
  hidden: { opacity: 0, scale: 0.95, y: -20 },
  visible: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.2 } },
  exit: { opacity: 0, scale: 0.95, y: 20, transition: { duration: 0.1 } },
};

const backdropVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

interface InvoiceSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoices: Invoice[];
  selectedInvoiceIds: string[];
  lockedClientId: string | null; // Kept in interface to avoid breaking caller, but unused
  onToggleInvoice: (invoice: Invoice) => void;
}

export function InvoiceSelectorModal({
  isOpen,
  onClose,
  invoices,
  selectedInvoiceIds,
  onToggleInvoice,
}: InvoiceSelectorModalProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState<{
    key: keyof Invoice;
    direction: "asc" | "desc";
  }>({ key: "date", direction: "desc" });

  const filteredInvoices = invoices.filter(
    (inv) =>
      inv.invoice_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.client.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const handleSort = (key: keyof Invoice) => {
    setSortConfig((current) => ({
      key,
      direction:
        current.key === key && current.direction === "asc" ? "desc" : "asc",
    }));
  };

  const sortedInvoices = [...filteredInvoices].sort((a, b) => {
    const aValue = a[sortConfig.key];
    const bValue = b[sortConfig.key];
    if (aValue === bValue) return 0;
    if (aValue === null || aValue === undefined) return 1;
    if (bValue === null || bValue === undefined) return -1;

    return aValue < bValue
      ? sortConfig.direction === "asc"
        ? -1
        : 1
      : sortConfig.direction === "asc"
        ? 1
        : -1;
  });

  const getSortIcon = (key: keyof Invoice) => {
    if (sortConfig.key !== key)
      return <ArrowUpDown className="w-3 h-3 ml-1 opacity-50" />;
    return sortConfig.direction === "asc" ? (
      <ArrowUp className="w-3 h-3 ml-1" />
    ) : (
      <ArrowDown className="w-3 h-3 ml-1" />
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            variants={backdropVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed inset-0 bg-black/20 z-50 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl z-50 bg-background border rounded-xl shadow-2xl flex flex-col max-h-[80vh]"
          >
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="font-semibold">Select Sales Invoices</h3>
              <Button variant="ghost" size="icon" onClick={onClose}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            <div className="p-3 bg-muted/30 border-b">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search Invoice # or Client..."
                  className="w-full pl-9 pr-4 py-2 text-sm border rounded-md"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  autoFocus
                />
              </div>
            </div>
            <div className="overflow-y-auto flex-1 p-2">
              {filteredInvoices.length === 0 ? (
                <p className="text-center text-muted-foreground py-8 text-sm">
                  No invoices found.
                </p>
              ) : (
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="text-muted-foreground border-b select-none">
                      <th className="p-2 w-8"></th>
                      {["invoice_number", "client", "date", "amount"].map(
                        (key) => (
                          <th
                            key={key}
                            className={`p-2 cursor-pointer hover:bg-muted-foreground/10 ${key === "amount" ? "text-right" : ""}`}
                            onClick={() => handleSort(key as keyof Invoice)}
                          >
                            <div
                              className={`flex items-center ${key === "amount" ? "justify-end" : ""}`}
                            >
                              {key === "invoice_number"
                                ? "Invoice #"
                                : key.charAt(0).toUpperCase() + key.slice(1)}
                              {getSortIcon(key as keyof Invoice)}
                            </div>
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody className="relative">
                    <AnimatePresence initial={false}>
                      {sortedInvoices.map((inv) => {
                        const isSelected = selectedInvoiceIds.includes(inv.id);
                        
                        // LOCK LOGIC REMOVED

                        return (
                          <motion.tr
                            key={inv.id}
                            layout
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className={`border-b transition-colors hover:bg-muted/50 cursor-pointer ${isSelected ? "bg-primary/5" : ""}`}
                            onClick={() => onToggleInvoice(inv)}
                          >
                            <td className="p-2 text-center">
                              <div
                                className={`w-4 h-4 border rounded flex items-center justify-center ${isSelected ? "bg-primary border-primary text-white" : "border-gray-300"}`}
                              >
                                {isSelected && <Check className="w-3 h-3" />}
                              </div>
                            </td>
                            <td className="p-2 font-medium">
                              {inv.invoice_number}
                            </td>
                            <td className="p-2 max-w-37.5 truncate">
                              {inv.client}
                            </td>
                            <td className="p-2 text-muted-foreground text-xs">
                              {inv.date}
                            </td>
                            <td className="p-2 text-right font-mono">
                              {formatCurrency(inv.amount, inv.currency)}
                            </td>
                          </motion.tr>
                        );
                      })}
                    </AnimatePresence>
                  </tbody>
                </table>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}