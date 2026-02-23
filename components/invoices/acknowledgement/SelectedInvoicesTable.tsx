import { motion, AnimatePresence } from "framer-motion";
import { Trash2, FileText } from "lucide-react";
import { Invoice } from "@/types";
import { formatCurrency } from "@/lib/utils-invoices";

interface SelectedInvoicesTableProps {
  selectedInvoices: Invoice[];
  onRemove: (id: string) => void;
}

export function SelectedInvoicesTable({
  selectedInvoices,
  onRemove,
}: SelectedInvoicesTableProps) {
  return (
    <div className="mb-4 border rounded-lg p-4 bg-muted/10">
      <h4 className="text-sm font-bold flex items-center gap-2 mb-3">
        <FileText className="w-4 h-4" /> Selected Invoices
      </h4>
      {selectedInvoices.length > 0 ? (
        <table className="w-full text-sm bg-background border rounded-md overflow-hidden">
          <thead className="bg-muted text-left">
            <tr>
              <th className="p-2 pl-4">Invoice #</th>
              <th className="p-2">Client</th>
              <th className="p-2">Date</th>
              <th className="p-2 text-right">Amount</th>
              <th className="p-2 w-10"></th>
            </tr>
          </thead>
          <tbody className="relative">
            <AnimatePresence initial={false}>
              {selectedInvoices.map((inv) => (
                <motion.tr
                  key={inv.id}
                  layout
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="border-b"
                >
                  <td className="p-2 pl-4 font-medium">{inv.invoice_number}</td>
                  <td className="p-2 text-muted-foreground truncate max-w-37.5">
                    {inv.client}
                  </td>
                  <td className="p-2 text-muted-foreground text-xs">
                    {inv.date}
                  </td>
                  <td className="p-2 text-right font-mono">
                    {formatCurrency(inv.amount, inv.currency)}
                  </td>
                  <td className="p-2 text-center">
                    <button
                      onClick={() => onRemove(inv.id)}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </motion.tr>
              ))}
            </AnimatePresence>
          </tbody>
        </table>
      ) : (
        <div className="text-center py-4 text-sm text-muted-foreground border-2 border-dashed rounded-lg bg-background">
          No invoices selected.
        </div>
      )}
    </div>
  );
}
