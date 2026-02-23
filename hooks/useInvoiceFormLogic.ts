import { useState, useEffect } from "react";
import { InventoryItem, LineItem } from "@/types";

interface UseInvoiceFormLogicProps {
  isVisible: boolean;
  isEditing: boolean;
  formData: any;
  setFormData: (data: any) => void;
  inventory: InventoryItem[];
  existingInvoices: { invoice_number: string }[];
  onClearValidation: () => void;
  employees: any[];
}

export function useInvoiceFormLogic({
  isVisible,
  isEditing,
  formData,
  setFormData,
  inventory,
  existingInvoices,
  onClearValidation,
  employees,
}: UseInvoiceFormLogicProps) {
  // Local UI State
  const [selectedItem, setSelectedItem] = useState<string>("");
  const [qty, setQty] = useState<number | string>(1);
  const [price, setPrice] = useState<number>(0);
  const [stockWarning, setStockWarning] = useState(false);
  const [idWarning, setIdWarning] = useState<string | null>(null);
  const [hasAutoPopulated, setHasAutoPopulated] = useState(false);

  // --- Auto-Population Effects ---
  useEffect(() => {
    if (!isVisible) setHasAutoPopulated(false);
  }, [isVisible]);

  useEffect(() => {
    if (isVisible && !isEditing && !hasAutoPopulated) {
      const generateNextInvoiceNumber = () => {
        const yearShort = new Date().getFullYear().toString().slice(-2);
        const prefix = `INV${yearShort}-`;
        const regex = new RegExp(`^${prefix}(\\d+)$`, "i");
        const maxNum = existingInvoices.reduce((max, item) => {
          if (!item || !item.invoice_number) return max;
          const match = item.invoice_number.match(regex);
          return match ? Math.max(max, parseInt(match[1], 10)) : max;
        }, 0);
        return `${prefix}${(maxNum + 1).toString().padStart(4, "0")}`;
      };

      setFormData((prev: any) => ({
        ...prev,
        invoice_number: generateNextInvoiceNumber(),
      }));
      setHasAutoPopulated(true);
    }
  }, [isVisible, isEditing, hasAutoPopulated, existingInvoices, setFormData]);

  // --- UPDATED: Default Signatories (Lookup by employee_id 260001 & 260002) ---
  useEffect(() => {
    if (!isVisible) return;

    const TARGET_PREPARED_EMP_ID = "260001";
    const TARGET_CHECKED_EMP_ID = "260002";

    let updates: any = {};

    // Find the actual UUIDs for these employee IDs
    const preparedEmp = employees.find((e) => e.employee_id === TARGET_PREPARED_EMP_ID);
    const checkedEmp = employees.find((e) => e.employee_id === TARGET_CHECKED_EMP_ID);

    // Apply defaults using UUIDs if field is empty and employee found
    if (preparedEmp && !formData.prepared_by_id) {
      updates.prepared_by_id = preparedEmp.id;
    }
    if (checkedEmp && !formData.checked_by_id) {
      updates.checked_by_id = checkedEmp.id;
    }

    if (Object.keys(updates).length > 0)
      setFormData((prev: any) => ({ ...prev, ...updates }));
  }, [
    isVisible,
    employees,
    formData.prepared_by_id,
    formData.checked_by_id,
    setFormData,
  ]);

  // --- Handlers ---
  const handleIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setFormData({ ...formData, invoice_number: val });
    onClearValidation();
    if (
      !isEditing &&
      existingInvoices.some(
        (inv) =>
          inv.invoice_number &&
          inv.invoice_number.toLowerCase() === val.toLowerCase(),
      )
    ) {
      setIdWarning("This Invoice Number already exists.");
    } else {
      setIdWarning(null);
    }
  };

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
    setPrice(item.price);
    const available = Math.max(
      0,
      item.quantity -
        formData.items
          .filter((line: LineItem) => line.item_id === item.id)
          .reduce((sum: number, line: LineItem) => sum + line.quantity, 0),
    );
    setQty(available > 0 ? 1 : 0);
    setStockWarning(false);
  };

  const handleAddItem = () => {
    if (!selectedItem) return;
    const invItem = inventory.find((i) => i.id === selectedItem);
    if (!invItem) return;

    let quantity = Number(qty) || 0;
    if (quantity > maxAvailable) {
      quantity = maxAvailable;
      setQty(maxAvailable);
      setStockWarning(true);
    }
    if (quantity <= 0) return;

    const newLine: LineItem = {
      item_id: invItem.id,
      name: invItem.name,
      sku: invItem.sku,
      quantity: quantity,
      price: price,
      total: quantity * price,
      unit: invItem.unit || "pcs",
    };

    let newItems = [...formData.items];
    const existingIndex = newItems.findIndex(
      (item) => item.item_id === newLine.item_id,
    );

    if (existingIndex !== -1) {
      newItems[existingIndex] = {
        ...newItems[existingIndex],
        quantity: newItems[existingIndex].quantity + newLine.quantity,
        total:
          (newItems[existingIndex].quantity + newLine.quantity) *
          newItems[existingIndex].price,
      };
    } else {
      newItems.push(newLine);
    }

    setFormData({ ...formData, items: newItems });
    setSelectedItem("");
    setQty(1);
    setPrice(0);
    setStockWarning(false);
  };

  const removeItem = (index: number) => {
    const newItems = formData.items.filter((_: any, i: number) => i !== index);
    setFormData({ ...formData, items: newItems });
  };

  // --- Calculations ---
  const subtotal = formData.items.reduce(
    (sum: number, item: any) => sum + item.total,
    0,
  );
  const taxRate = Number(formData.tax_percentage) || 0;
  let taxAmount = 0;
  let grandTotal = subtotal;

  if (formData.tax_status === "exclusive") {
    taxAmount = subtotal * (taxRate / 100);
    grandTotal = subtotal + taxAmount;
  } else if (formData.tax_status === "inclusive") {
    taxAmount = subtotal - subtotal / (1 + taxRate / 100);
    grandTotal = subtotal;
  }

  return {
    selectedItem,
    setSelectedItem,
    qty,
    setQty,
    price,
    stockWarning,
    setStockWarning,
    idWarning,
    handleIdChange,
    handleProductSelect,
    handleAddItem,
    removeItem,
    subtotal,
    taxAmount,
    grandTotal,
    maxAvailable,
  };
}