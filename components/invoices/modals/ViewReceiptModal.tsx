import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { X, Printer, Download, Truck, CheckSquare } from "lucide-react";
import { Client } from "@/types";
import {
  backdropVariants,
  modalVariants,
  formatCurrency,
} from "@/lib/utils-invoices";

interface ViewReceiptModalProps {
  data: any;
  type: "dr" | "ar";
  onClose: () => void;
  clients: Client[];
}

export function ViewReceiptModal({
  data,
  type,
  onClose,
  clients,
}: ViewReceiptModalProps) {
  if (!data) return null;

  const Icon = type === "dr" ? Truck : CheckSquare;
  const title = type === "dr" ? "DELIVERY RECEIPT" : "ACKNOWLEDGEMENT RECEIPT";
  const number = type === "dr" ? data.dr_number : data.ar_number;

  return (
    <AnimatePresence>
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
        className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl z-50 bg-background border rounded-xl shadow-2xl flex flex-col max-h-[90vh]"
      >
        <div className="p-4 border-b flex items-center justify-between bg-muted/10 rounded-t-xl">
          <h3 className="font-semibold text-lg flex items-center gap-2">
            <Icon className="w-5 h-5 text-primary" /> {type.toUpperCase()}{" "}
            Details
          </h3>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="gap-2">
              <Printer className="w-4 h-4" /> Print
            </Button>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="overflow-y-auto p-8">
          <div className="flex justify-between items-start border-b pb-8 mb-8">
            <div>
              <h1 className="text-3xl font-bold text-primary mb-2">{title}</h1>
              <p className="text-muted-foreground font-medium">#{number}</p>
            </div>
            <div className="text-right">
              <span className="px-4 py-2 rounded-lg text-sm font-bold uppercase tracking-wide bg-gray-100">
                {data.status}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 mb-8">
            <div>
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Issued To
              </h4>
              <p className="text-lg font-bold">{data.client}</p>
              {(() => {
                const c = clients.find((cl) => cl.id === data.client_id);
                return c ? (
                  <div className="text-sm text-muted-foreground mt-1">
                    <p>{c.email}</p>
                    <p>{c.address}</p>
                  </div>
                ) : null;
              })()}
            </div>
            <div className="text-right">
              <div>
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                  Date
                </h4>
                <p className="font-medium">{data.date}</p>
              </div>
              {type === "ar" && (
                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1 mt-2">
                    Mode
                  </h4>
                  <p className="font-medium capitalize">{data.payment_mode}</p>
                </div>
              )}
            </div>
          </div>

          <Card className="border-0 shadow-none bg-muted/20 mb-8">
            <CardContent className="p-6">
              <div className="flex justify-between items-center">
                <span className="font-bold text-lg">Total Amount</span>
                <span className="font-bold text-2xl font-mono text-primary">
                  {formatCurrency(data.amount, data.currency)}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
