import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { CheckSquare, Check, AlertCircle } from "lucide-react";
import { AcknowledgementReceipt, SupportedCurrency } from "@/types";
import { itemVariants, convertAmount } from "@/lib/utils-invoices";

interface ReceiptStatsProps {
  data: AcknowledgementReceipt[];
  type: "ar";
  displayCurrency: SupportedCurrency | "ORIGINAL";
  exchangeRates: Record<string, number>;
}

export function ReceiptStats({
  data,
  displayCurrency,
  exchangeRates,
}: ReceiptStatsProps) {
  const calculateTotal = (
    filterFn: (item: AcknowledgementReceipt) => boolean,
  ) => {
    return data.filter(filterFn).reduce((sum, item) => {
      const target = displayCurrency === "ORIGINAL" ? "PHP" : displayCurrency;
      const { value } = convertAmount(
        item.amount,
        item.currency,
        target,
        item.status,
        exchangeRates,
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
      {/* 1. Total Receipts */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardContent className="px-4 py-0.1 flex items-center justify-between">
            <div className="flex flex-col justify-center">
              <p className="text-xs font-medium text-muted-foreground leading-tight">
                Total Receipts
              </p>
              <p className="text-lg font-bold leading-none mt-0.5">
                {summaryCurrencySymbol}
                {calculateTotal(() => true).toLocaleString(undefined, {
                  maximumFractionDigits: 0,
                })}
              </p>
            </div>
            <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center">
              <CheckSquare className="h-3 w-3 text-primary" />
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* 2. Paid */}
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
                  { maximumFractionDigits: 0 },
                )}
              </p>
            </div>
            <div className="h-6 w-6 rounded-full bg-green-100 flex items-center justify-center">
              <Check className="h-3 w-3 text-green-600" />
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* 3. Pending */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardContent className="px-4 py-0.1 flex items-center justify-between">
            <div className="flex flex-col justify-center">
              <p className="text-xs font-medium text-muted-foreground leading-tight">
                Pending
              </p>
              <p className="text-lg font-bold text-red-600 leading-none mt-0.5">
                {summaryCurrencySymbol}
                {calculateTotal((i) => i.status === "pending").toLocaleString(
                  undefined,
                  { maximumFractionDigits: 0 },
                )}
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