import { useState } from "react";
import { Button } from "@/components/ui/button";
import { AlertCircle, ChevronDown, Plus, Trash2, Lock } from "lucide-react";
import { ProductSelector } from "@/components/shared/ProductSelector";
import { InventoryItem, LineItem } from "@/types";

interface InvoiceFormItemsProps {
  formData: any;
  inventory: InventoryItem[];
  selectedItem: string;
  qty: number | string;
  price: number;
  stockWarning: boolean;
  setStockWarning: (v: boolean) => void;
  setQty: (v: number | string) => void;
  maxAvailable: number;
  handleAddItem: () => void;
  removeItem: (idx: number) => void;
  onProductSelect: (item: InventoryItem) => void;
  subtotal: number;
  taxAmount: number;
  grandTotal: number;
  taxRate: number;
  isEditing?: boolean; // Added isEditing prop
}

export function InvoiceFormItems({
  formData,
  inventory,
  selectedItem,
  qty,
  price,
  stockWarning,
  setStockWarning,
  setQty,
  maxAvailable,
  handleAddItem,
  removeItem,
  onProductSelect,
  subtotal,
  taxAmount,
  grandTotal,
  taxRate,
  isEditing = false, // Default to false
}: InvoiceFormItemsProps) {
  const [isProductSelectorOpen, setIsProductSelectorOpen] = useState(false);
  const [productSearchTerm, setProductSearchTerm] = useState("");

  const handleQuantityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val === "") {
      setQty("");
      setStockWarning(false);
      return;
    }
    const numVal = parseInt(val);
    if (selectedItem && numVal > maxAvailable) {
      setQty(maxAvailable);
      setStockWarning(true);
      setTimeout(() => setStockWarning(false), 3000);
    } else {
      setQty(numVal);
      setStockWarning(false);
    }
  };

  const onSelectWrapper = (item: InventoryItem) => {
    onProductSelect(item);
    setIsProductSelectorOpen(false);
    setProductSearchTerm("");
  };

  return (
    <>
      <div className="mb-6 border rounded-lg p-4 bg-muted/10">
        {/* Header with Lock Icon if Editing */}
        {isEditing && (
          <div className="flex items-center gap-2 mb-4 text-amber-600 bg-amber-50 p-2 rounded-md border border-amber-100">
            <Lock className="w-4 h-4" />
            <span className="text-xs font-medium">Invoice items cannot be modified during editing.</span>
          </div>
        )}

        {/* Add Item Row - Hidden when editing */}
        {!isEditing && (
          <div className="flex gap-2 mb-4 items-end">
            <div className="flex-1 relative">
              <label className="text-xs font-medium mb-1 block">Item</label>
              <div
                className="w-full px-3 py-2 border rounded-md text-sm cursor-pointer flex items-center justify-between hover:border-primary/50 bg-background"
                onClick={() => setIsProductSelectorOpen(true)}
              >
                <span className={selectedItem ? "" : "text-muted-foreground"}>
                  {selectedItem
                    ? inventory.find((x) => x.id === selectedItem)?.name +
                      ` (Stock: ${maxAvailable})`
                    : "Select Product..."}
                </span>
                <ChevronDown className="w-4 h-4 text-muted-foreground" />
              </div>
            </div>
            <div className="w-24 relative">
              <label className="text-xs font-medium mb-1 block">Qty</label>
              <input
                type="number"
                min="1"
                value={qty}
                onChange={handleQuantityChange}
                disabled={!selectedItem || maxAvailable === 0}
                className={`w-full px-3 py-2 border rounded-md text-sm ${
                  stockWarning ? "border-red-500 ring-1 ring-red-500" : ""
                }`}
              />
              {stockWarning && (
                <div className="absolute top-full left-0 mt-1 w-40 z-10">
                  <span className="text-[10px] bg-red-100 text-red-600 px-2 py-1 rounded flex items-center gap-1 border border-red-200 shadow-md">
                    <AlertCircle className="w-3 h-3" /> Max stock reached!
                  </span>
                </div>
              )}
            </div>
            <div className="w-24">
              <label className="text-xs font-medium mb-1 block">Price</label>
              <input
                type="number"
                value={price}
                readOnly
                className="w-full px-3 py-2 border rounded-md text-sm bg-muted text-muted-foreground cursor-not-allowed"
              />
            </div>
            <Button
              onClick={handleAddItem}
              disabled={!selectedItem || Number(qty) <= 0}
              size="icon"
              className="mb-px"
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        )}

        {/* Table */}
        {formData.items.length > 0 ? (
          <table className="w-full text-sm">
            <thead className="text-left text-muted-foreground bg-muted/30">
              <tr>
                <th className="p-2">Item</th>
                <th className="p-2 w-16">Qty</th>
                <th className="p-2 w-24">Price</th>
                <th className="p-2 w-24">Total</th>
                {!isEditing && <th className="w-10 text-right"></th>}
              </tr>
            </thead>
            <tbody>
              {formData.items.map((item: LineItem, idx: number) => (
                <tr key={idx} className="border-b hover:bg-muted/30">
                  <td className="p-2">
                    {item.name}{" "}
                    <span className="text-xs text-muted-foreground">
                      ({item.sku})
                    </span>
                  </td>
                  <td className="p-2">{item.quantity}</td>
                  <td className="p-2">₱{item.price.toLocaleString()}</td>
                  <td className="p-2 font-medium">
                    ₱{item.total.toLocaleString()}
                  </td>
                  {!isEditing && (
                    <td className="p-2 text-right">
                      <button
                        onClick={() => removeItem(idx)}
                        className="text-muted-foreground hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="text-center text-sm text-muted-foreground italic py-4">
            No items added.
          </div>
        )}
      </div>

      {/* Totals */}
      <div className="space-y-2 mb-6 text-right">
        <div className="flex justify-end gap-4 text-sm text-muted-foreground">
          <span>Subtotal:</span>
          <span className="font-medium font-mono min-w-25">
            ₱{subtotal.toLocaleString()}
          </span>
        </div>
        {formData.tax_status !== "none" && (
          <div className="flex justify-end gap-4 text-sm text-muted-foreground">
            <span>
              Tax ({formData.tax_status === "inclusive" ? "Incl." : "Excl."}{" "}
              {taxRate}%):
            </span>
            <span className="font-medium font-mono min-w-25">
              ₱
              {taxAmount.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
          </div>
        )}
        <div className="flex justify-end gap-4 items-center pt-2 border-t">
          <span className="font-bold">Total Amount:</span>
          <span className="text-2xl font-bold text-primary min-w-25">
            ₱
            {grandTotal.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </span>
        </div>
      </div>

      <ProductSelector
        isOpen={isProductSelectorOpen}
        onClose={() => setIsProductSelectorOpen(false)}
        inventory={inventory}
        searchTerm={productSearchTerm}
        setSearchTerm={setProductSearchTerm}
        onSelect={onSelectWrapper}
      />
    </>
  );
}