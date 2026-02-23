import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ChevronDown, Plus, Trash2, AlertCircle } from "lucide-react";
import { InventoryItem, LineItem } from "@/types";
import { ProductSelector } from "@/components/shared/ProductSelector";

interface DRItemManagerProps {
  formData: any;
  setFormData: (data: any) => void;
  inventory: InventoryItem[];
}

export function DRItemManager({
  formData,
  setFormData,
  inventory,
}: DRItemManagerProps) {
  const [selectedItem, setSelectedItem] = useState<string>("");
  const [qty, setQty] = useState<number | string>(1);
  const [unit, setUnit] = useState<string>("pcs"); // Added state for unit
  const [stockWarning, setStockWarning] = useState(false);
  const [isProductSelectorOpen, setIsProductSelectorOpen] = useState(false);
  const [productSearchTerm, setProductSearchTerm] = useState("");

  const getAvailableStock = (itemId: string) => {
    const item = inventory.find((i) => i.id === itemId);
    if (!item) return 0;
    const inCartQty = formData.items
      .filter((line: LineItem) => line.item_id === itemId)
      .reduce((sum: number, line: LineItem) => sum + line.quantity, 0);
    return Math.max(0, item.quantity - inCartQty);
  };

  const maxAvailable = selectedItem ? getAvailableStock(selectedItem) : 0;

  const handleProductSelect = (item: InventoryItem) => {
    setSelectedItem(item.id);
    setUnit(item.unit || "pcs"); // Capture unit from product
    const available = Math.max(
      0,
      item.quantity -
        formData.items
          .filter((line: LineItem) => line.item_id === item.id)
          .reduce((sum: number, line: LineItem) => sum + line.quantity, 0),
    );
    setQty(available > 0 ? 1 : 0);
    setStockWarning(false);
    setIsProductSelectorOpen(false);
    setProductSearchTerm("");
  };

  const handleAddItem = () => {
    if (!selectedItem) return;
    const invItem = inventory.find((i) => i.id === selectedItem);
    if (!invItem) return;

    let quantity = Number(qty) || 0;

    // Optional: Allow adding even if stock is 0 for DRs (business decision), 
    // but typically we cap at maxAvailable.
    if (quantity > maxAvailable) {
      quantity = maxAvailable;
      setQty(maxAvailable);
      setStockWarning(true);
      // Depending on strictness, you might want to return here:
      // return; 
    }
    
    if (quantity <= 0) return;

    const newLine: LineItem = {
      item_id: invItem.id,
      name: invItem.name,
      sku: invItem.sku,
      quantity: quantity,
      price: 0, // DRs often have 0 price display, but you can carry over invItem.price if needed
      total: 0,
      unit: unit, // Use the captured unit
    };

    const newItems = [...formData.items];
    const existingIndex = newItems.findIndex(
      (item) => item.item_id === newLine.item_id,
    );

    if (existingIndex !== -1) {
      newItems[existingIndex] = {
        ...newItems[existingIndex],
        quantity: newItems[existingIndex].quantity + newLine.quantity,
      };
    } else {
      newItems.push(newLine);
    }

    setFormData({ ...formData, items: newItems });
    setSelectedItem("");
    setQty(1);
    setUnit("pcs"); // Reset unit
    setStockWarning(false);
  };

  const removeItem = (index: number) => {
    const newItems = formData.items.filter((_: any, i: number) => i !== index);
    setFormData({ ...formData, items: newItems });
  };

  const selectedInventoryItem = inventory.find((i) => i.id === selectedItem);

  return (
    <>
      <div className="flex flex-col gap-2 mb-4">
        <label className="text-sm font-medium">Add Item</label>
        <div className="flex gap-2">
          {/* Product Selector Trigger */}
          <div
            className="flex-1 px-3 py-2 border rounded-lg bg-background cursor-pointer flex items-center justify-between hover:bg-muted/50 transition-colors"
            onClick={() => setIsProductSelectorOpen(true)}
          >
            {selectedInventoryItem ? (
              <span className="font-medium">{selectedInventoryItem.name}</span>
            ) : (
              <span className="text-muted-foreground">Select product...</span>
            )}
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          </div>

          <input
            type="number"
            placeholder="Qty"
            value={qty}
            onChange={(e) => {
              setQty(e.target.value);
              setStockWarning(false);
            }}
            className={`w-24 px-3 py-2 border rounded-lg ${
              stockWarning ? "border-red-500 bg-red-50" : ""
            }`}
          />
          <Button type="button" onClick={handleAddItem} disabled={!selectedItem}>
            <Plus className="w-4 h-4" />
          </Button>
        </div>
        {/* Helper Text */}
        {selectedItem && (
          <div className="text-xs flex justify-between px-1">
            <span className="text-muted-foreground">
              SKU: {selectedInventoryItem?.sku}
            </span>
            <span
              className={
                maxAvailable === 0
                  ? "text-red-500 font-medium"
                  : "text-muted-foreground"
              }
            >
              Available: {maxAvailable} {unit}
            </span>
          </div>
        )}
        {stockWarning && (
          <div className="text-xs text-red-500 flex items-center gap-1 mt-1">
            <AlertCircle className="w-3 h-3" />
            Cannot exceed available stock ({maxAvailable}).
          </div>
        )}
      </div>

      <div className="border rounded-lg overflow-hidden">
        <div className="bg-muted px-4 py-2 text-xs font-medium text-muted-foreground grid grid-cols-12 gap-2">
          <div className="col-span-5">Item</div>
          <div className="col-span-3">SKU</div>
          <div className="col-span-3 text-right">Qty</div>
          <div className="col-span-1"></div>
        </div>
        <div className="max-h-60 overflow-y-auto">
          {formData.items.length > 0 ? (
            <table className="w-full text-sm">
              <tbody>
                {formData.items.map((item: any, idx: number) => (
                  <tr key={idx} className="border-b last:border-0 hover:bg-muted/20">
                    <td className="p-2 pl-4 font-medium align-middle">
                      {item.name}
                    </td>
                    <td className="p-2 text-muted-foreground align-middle">
                      {item.sku}
                    </td>
                    <td className="p-2 text-right font-medium align-middle">
                      {item.quantity} {item.unit || "pcs"}
                    </td>
                    <td className="p-2 text-right align-middle">
                      <button
                        onClick={() => removeItem(idx)}
                        className="text-muted-foreground hover:text-red-500 transition-colors p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="text-center text-sm text-muted-foreground italic py-8 flex flex-col items-center gap-2">
              No items added.
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-end gap-4 items-center pt-4 border-t mt-4 mb-6">
        <span className="font-bold">Total Quantity:</span>
        <span className="text-2xl font-bold text-primary min-w-24 text-right">
          {formData.items
            .reduce((acc: number, item: any) => acc + item.quantity, 0)
            .toLocaleString()}{" "}
          <span className="text-sm font-normal text-muted-foreground">
            items
          </span>
        </span>
      </div>

      <ProductSelector
        isOpen={isProductSelectorOpen}
        onClose={() => setIsProductSelectorOpen(false)}
        inventory={inventory}
        searchTerm={productSearchTerm}
        setSearchTerm={setProductSearchTerm}
        onSelect={handleProductSelect}
      />
    </>
  );
}