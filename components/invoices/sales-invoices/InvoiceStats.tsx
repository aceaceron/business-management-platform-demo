import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { FileText, AlertCircle, Check } from "lucide-react";
import { Invoice, SupportedCurrency } from "@/types";
import { itemVariants, convertAmount } from "@/lib/utils-invoices";

interface InvoiceStatsProps {
  invoices: Invoice[];
  displayCurrency: SupportedCurrency | "ORIGINAL";
  exchangeRates: Record<string, number>;
  useRealTimeForPaid: boolean;
}

export function InvoiceStats({
  invoices,
  displayCurrency,
  exchangeRates,
  useRealTimeForPaid,
}: InvoiceStatsProps) {
  const calculateTotal = (filterFn: (i: Invoice) => boolean) => {
    return invoices
      // 1. Exclude archived invoices first
      .filter((inv) => !inv.archived) 
      // 2. Then apply the specific filter (Paid, Outstanding, or All)
      .filter(filterFn)
      .reduce((sum, inv) => {
        const target = displayCurrency === "ORIGINAL" ? "PHP" : displayCurrency;
        const { value } = convertAmount(
          inv.amount,
          inv.currency,
          target,
          inv.status,
          exchangeRates,
          inv.payment_exchange_rate,
          useRealTimeForPaid
        );
        return sum + value;
      }, 0);
  };

  const summaryCurrencySymbol =
    displayCurrency === "ORIGINAL" || displayCurrency === "PHP"
      ? "₱"
      : displayCurrency === "USD"
      ? "$"
      : displayCurrency === "EUR"
      ? "€"
      : displayCurrency === "CAD"
      ? "C$"
      : "A$";

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      {/* 1. Total Invoices */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardContent className="px-4 py-0.1 flex items-center justify-between">
            <div className="flex flex-col justify-center">
              <p className="text-xs font-medium text-muted-foreground leading-tight">
                Total Invoices
              </p>
              <p className="text-lg font-bold leading-none mt-0.5">
                {summaryCurrencySymbol}
                {calculateTotal(() => true).toLocaleString(undefined, {
                  maximumFractionDigits: 0,
                })}
              </p>
            </div>
            <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center">
              <FileText className="h-3 w-3 text-primary" />
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* 2. Paid  */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardContent className="px-4 py-0.1 flex items-center justify-between">
            <div className="flex flex-col justify-center">
              <p className="text-xs font-medium text-muted-foreground leading-tight">
                Paid
              </p>
              <p className="text-lg font-bold text-green-600 leading-none mt-0.5">
                {summaryCurrencySymbol}
                {calculateTotal((i) => i.status === "paid").toLocaleString(
                  undefined,
                  { maximumFractionDigits: 0 }
                )}
              </p>
            </div>
            <div className="h-6 w-6 rounded-full bg-green-100 flex items-center justify-center">
              <Check className="h-3 w-3 text-green-600" />
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* 3. Outstanding  */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardContent className="px-4 py-0.1 flex items-center justify-between">
            <div className="flex flex-col justify-center">
              <p className="text-xs font-medium text-muted-foreground leading-tight">
                Outstanding
              </p>
              <p className="text-lg font-bold text-red-600 leading-none mt-0.5">
                {summaryCurrencySymbol}
                {calculateTotal(
                  (i) => i.status === "pending" || i.status === "overdue"
                ).toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </p>
            </div>
            <div className="h-6 w-6 rounded-full bg-red-100 flex items-center justify-center">
              <AlertCircle className="h-3 w-3 text-red-600" />
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}