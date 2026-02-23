import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Search, Users, Check, X, Plus } from "lucide-react";
import { Client } from "@/types";
import { backdropVariants, modalVariants } from "@/lib/utils-invoices";

interface ClientSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  clients: Client[];
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  selectedClientId: string | null;
  onSelect: (client: Client) => void;
  onRegisterNew: () => void;
}

export function ClientSelector({
  isOpen,
  onClose,
  clients,
  searchTerm,
  setSearchTerm,
  selectedClientId,
  onSelect,
  onRegisterNew,
}: ClientSelectorProps) {
  const filteredOptions = clients.filter(
    (c) =>
      c.status === "active" &&
      !c.archived &&
      c.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            variants={backdropVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed inset-0 bg-black/20 z-71 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-100 max-w-[90vw] z-100 bg-background border rounded-xl shadow-2xl flex flex-col max-h-125"
          >
            <div className="p-3 border-b flex items-center justify-between">
              <h3 className="font-semibold text-sm">Select Account</h3>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={onClose}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            <div className="p-3 border-b bg-muted/30">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <input
                  autoFocus
                  type="text"
                  placeholder="Search account..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-4 py-2 text-sm bg-background border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>
            <div className="overflow-y-auto flex-1 p-2 space-y-2">
              <h4 className="px-2 text-xs font-semibold text-muted-foreground uppercase mb-1 mt-2">
                Registered Accounts
              </h4>
              {filteredOptions.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-muted-foreground italic flex flex-col items-center gap-2">
                  <Users className="w-8 h-8 opacity-20" /> No active accounts
                  found.
                </div>
              ) : (
                filteredOptions.map((client) => (
                  <div
                    key={client.id}
                    className="flex items-center justify-between px-3 py-2 hover:bg-muted rounded-md cursor-pointer text-sm group transition-colors"
                    onClick={() => onSelect(client)}
                  >
                    <div className="flex flex-col flex-1 min-w-0 pr-2">
                      {" "}
                      {/* Added flex-1 min-w-0 pr-2 */}
                      <span className="font-medium truncate">
                        {client.name}
                      </span>
                      <span className="text-xs text-muted-foreground flex items-center gap-1 min-w-0">
                        <span className="whitespace-nowrap">
                          {client.category}
                        </span>
                        {client.address && (
                          <span className="truncate">• {client.address}</span>
                        )}{" "}
                        {/* Added truncate */}
                      </span>
                    </div>
                    {selectedClientId === client.id && (
                      <Check className="w-4 h-4 text-primary shrink-0" />
                    )}
                  </div>
                ))
              )}
            </div>
            <div className="p-2 border-t bg-muted/20">
              <Button
                variant="ghost"
                className="w-full justify-start gap-2 h-8 text-xs"
                onClick={onRegisterNew}
              >
                <Plus className="w-3 h-3" /> Register New Account
              </Button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
