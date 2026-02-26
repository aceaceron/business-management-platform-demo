import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Users, Wallet, Building2 } from "lucide-react";
import { Client } from "@/types";
import { itemVariants } from "@/lib/utils-invoices";

interface ClientStatsProps {
  clients: Client[];
}

export function ClientStats({ clients }: ClientStatsProps) {
  // 1. Filter out archived clients first
  const activeClients = clients.filter((client) => !client.archived);

  // 2. Base calculations on activeClients
  const overallTotalSpent = activeClients.reduce(
    (sum, current) => sum + (current.total_spent || 0),
    0
  );

  const topSpender = activeClients.reduce(
    (prev, current) =>
      prev.total_spent > current.total_spent ? prev : current,
    { name: "None", total_spent: 0 },
  ).name;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      <motion.div variants={itemVariants}>
        <Card>
          <CardContent className="px-4 py-0.1 flex items-center justify-between">
            <div className="flex flex-col justify-center">
              <p className="text-xs font-medium text-muted-foreground leading-tight">
                Total Accounts
              </p>
              {/* 3. Use activeClients.length here */}
              <p className="text-lg font-bold leading-none mt-0.5">
                {activeClients.length}
              </p>
            </div>
            <div className="h-6 w-6 rounded-full bg-blue-100 flex items-center justify-center">
              <Users className="h-3 w-3 text-blue-600" />
            </div>
          </CardContent>
        </Card>
      </motion.div>
      <motion.div variants={itemVariants}>
        <Card>
          <CardContent className="px-4 py-0.1 flex items-center justify-between">
            <div className="flex flex-col justify-center">
              <p className="text-xs font-medium text-muted-foreground leading-tight">
                Overall Total Spent
              </p>
              <p className="text-lg font-bold leading-none mt-0.5">
                ₱{overallTotalSpent.toLocaleString()}
              </p>
            </div>
            <div className="h-6 w-6 rounded-full bg-purple-100 flex items-center justify-center">
              <Wallet className="h-3 w-3 text-purple-600" />
            </div>
          </CardContent>
        </Card>
      </motion.div>
      <motion.div variants={itemVariants}>
        <Card>
          <CardContent className="px-4 py-0.1 flex items-center justify-between">
            <div className="flex flex-col justify-center">
              <p className="text-xs font-medium text-muted-foreground leading-tight">
                Top Spender
              </p>
              <p className="text-lg font-bold leading-none mt-0.5 truncate max-w-40">
                {topSpender}
              </p>
            </div>
            <div className="h-6 w-6 rounded-full bg-emerald-100 flex items-center justify-center">
              <Building2 className="h-3 w-3 text-emerald-600" />
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}