import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Truck, Package } from "lucide-react";
import { DeliveryReceipt } from "@/types";
import { itemVariants } from "@/lib/utils-invoices";

interface DeliveryReceiptStatsProps {
  receipts: DeliveryReceipt[];
  displayCurrency?: any;
  exchangeRates?: any;
}

export function DeliveryReceiptStats({ receipts }: DeliveryReceiptStatsProps) {
  // Filter out archived delivery receipts first
  const activeReceipts = receipts.filter((r) => !r.archived);

  const totalDeliveries = activeReceipts.length;
  
  const outgoingDeliveries = activeReceipts.filter(
    (r) => r.status === "outgoing",
  ).length;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
      <motion.div variants={itemVariants}>
        <Card>
          <CardContent className="px-4 py-0.1 flex items-center justify-between">
            <div className="flex flex-col justify-center">
              <p className="text-xs font-medium text-muted-foreground leading-tight">
                Total Deliveries
              </p>
              <p className="text-lg font-bold leading-none mt-0.5">
                {totalDeliveries}
              </p>
            </div>
            <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center">
              <Package className="h-3 w-3 text-primary" />
            </div>
          </CardContent>
        </Card>
      </motion.div>
      <motion.div variants={itemVariants}>
        <Card>
          <CardContent className="px-4 py-0.1 flex items-center justify-between">
            <div className="flex flex-col justify-center">
              <p className="text-xs font-medium text-muted-foreground leading-tight">
                Outgoing Delivery
              </p>
              <p className="text-lg font-bold text-yellow-600 leading-none mt-0.5">
                {outgoingDeliveries}
              </p>
            </div>
            <div className="h-6 w-6 rounded-full bg-yellow-100 flex items-center justify-center">
              <Truck className="h-3 w-3 text-yellow-600" />
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}