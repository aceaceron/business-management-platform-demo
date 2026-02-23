import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Search, Package, X } from "lucide-react";
import { InventoryItem } from "@/types";
import { backdropVariants, modalVariants } from "@/lib/utils-invoices";

interface ProductSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  inventory: InventoryItem[];
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  onSelect: (item: InventoryItem) => void;
}

export function ProductSelector({
  isOpen,
  onClose,
  inventory,
  searchTerm,
  setSearchTerm,
  onSelect,
}: ProductSelectorProps) {
  const filteredOptions = inventory.filter(
    (item) =>
      !item.archived &&
      ((item.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.sku || "").toLowerCase().includes(searchTerm.toLowerCase())),
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            key="backdrop" // FIX: Added Key
            variants={backdropVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed inset-0 bg-black/20 z-50 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            key="modal" // FIX: Added Key
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md z-50 bg-background border rounded-xl shadow-2xl flex flex-col max-h-125"
          >
            <div className="p-3 border-b flex items-center justify-between">
              <h3 className="font-semibold text-sm">Select Product</h3>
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
                  placeholder="Search by name or SKU..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-4 py-2 text-sm bg-background border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>
            <div className="overflow-y-auto flex-1 p-2 space-y-2">
              <h4 className="px-2 text-xs font-semibold text-muted-foreground uppercase mb-1 mt-2">
                Available Items
              </h4>
              {filteredOptions.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-muted-foreground italic flex flex-col items-center gap-2">
                  <Package className="w-8 h-8 opacity-20" /> No items found.
                </div>
              ) : (
                filteredOptions.map((item, idx) => (
                  <div
                    // FIX: Use fallback index to prevent duplicate key error if ID is missing in data
                    key={item.id || `idx-${idx}`}
                    className="flex items-center justify-between px-3 py-2 hover:bg-muted rounded-md cursor-pointer text-sm group transition-colors"
                    onClick={() => onSelect(item)}
                  >
                    <div className="flex flex-col">
                      <span className="font-medium">{item.name}</span>
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        SKU: {item.sku} • Stock: {item.quantity}
                      </span>
                    </div>
                    <span className="font-semibold text-primary">
                      ₱{item.price.toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
