import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle, X, AlertCircle, ChevronDown, User } from "lucide-react"; 
import { InventoryItem } from "@/types";
import { backdropVariants, modalVariants } from "@/lib/utils-invoices"; 

// Hooks & Sub-components
import { useInvoiceFormLogic } from "@/hooks/useInvoiceFormLogic";
import { InvoiceFormItems } from "./InvoiceFormItems";
import { InvoiceFormSignatories } from "./InvoiceFormSignatories";

export interface InvoiceFormProps {
  isVisible: boolean;
  isEditing: boolean;
  formData: any;
  setFormData: (data: any) => void;
  onSubmit: () => void;
  onCancel: () => void;
  validationError: string | null;
  onClearValidation: () => void;
  selectedClientName: string | null;
  onClientSelectorClick: () => void;
  onClearClientSelection: (e: any) => void;
  inventory: InventoryItem[];
  employees: {
    id: string;
    full_name: string;
    department: string;
    position: string;
  }[];
  existingInvoices?: { invoice_number: string }[];
}

export function InvoiceForm({
  isVisible,
  isEditing,
  formData,
  setFormData,
  onSubmit,
  onCancel,
  validationError,
  onClearValidation,
  selectedClientName,
  onClientSelectorClick,
  onClearClientSelection,
  inventory,
  employees,
  existingInvoices = [],
}: InvoiceFormProps) {
  
  const logic = useInvoiceFormLogic({
    isVisible,
    isEditing,
    formData,
    setFormData,
    inventory,
    existingInvoices,
    onClearValidation,
    employees,
  });

  // Local state for ID warning
  const [invoiceIdWarning, setInvoiceIdWarning] = useState<string | null>(null);
  const originalInvoiceNumberRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isVisible) {
      onClearValidation();
      setInvoiceIdWarning(null);
      originalInvoiceNumberRef.current = null;
    }
  }, [isVisible, onClearValidation]);

  useEffect(() => {
    if (isVisible && isEditing && originalInvoiceNumberRef.current === null && formData.invoice_number) {
      originalInvoiceNumberRef.current = formData.invoice_number;
    }
  }, [isVisible, isEditing, formData.invoice_number]);

  const handleInvoiceIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setFormData({ ...formData, invoice_number: val });
    onClearValidation();

    const normalized = val.trim().toLowerCase();
    const isDuplicate = existingInvoices.some((inv) => {
      if (!inv.invoice_number) return false;
      const isMatch = inv.invoice_number.toLowerCase() === normalized;
      const isSelf =
        isEditing &&
        originalInvoiceNumberRef.current !== null &&
        inv.invoice_number.toLowerCase() === originalInvoiceNumberRef.current.toLowerCase();
      return isMatch && !isSelf;
    });

    setInvoiceIdWarning(isDuplicate ? "This Invoice Number already exists." : null);
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <>
          <motion.div
            variants={backdropVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed inset-0 bg-black/20 z-60 backdrop-blur-sm"
            onClick={onCancel}
          />

          <motion.div
            key="invoice-form-modal"
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl z-70"
          >
            <Card className="border-primary/20 shadow-2xl relative max-h-[90vh] flex flex-col overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between border-b">
                <CardTitle className="text-lg">
                  {isEditing ? "Edit Sales Invoice" : "Create New Sales Invoice"}
                </CardTitle>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-full"
                  onClick={onCancel}
                >
                  <X className="w-4 h-4" />
                </Button>
              </CardHeader>

              <CardContent className="overflow-y-auto px-6 py-0 space-y-6 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
                
                {/* --- INLINED GENERAL INFO (With Red Border Logic) --- */}
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Invoice Number Field with Validation */}
                    <div className="flex flex-col gap-2 relative">
                      <label className="text-sm font-medium">
                        Invoice Number<span className="text-red-600"> *</span>
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          placeholder="e.g. INV26-0001"
                          value={formData.invoice_number || ""}
                          onChange={handleInvoiceIdChange}
                          className={`px-4 py-2 border rounded-lg w-full focus:outline-none focus:ring-2 ${
                            invoiceIdWarning
                              ? "border-red-500 focus:ring-red-500"
                              : "focus:ring-primary/20"
                          }`}
                        />
                        {invoiceIdWarning && (
                          <div className="absolute right-3 top-2.5 text-red-500">
                            <AlertCircle className="w-5 h-5" />
                          </div>
                        )}
                      </div>
                      {invoiceIdWarning && (
                        <span className="text-xs text-red-600 font-medium">
                          {invoiceIdWarning}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">
                        Invoice Title (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Bulk Order for Client X"
                        value={formData.title || ""}
                        onChange={(e) =>
                          setFormData({ ...formData, title: e.target.value })
                        }
                        className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                  </div>

                  {/* Client Selector */}
                  <div className="flex flex-col gap-2 relative">
                    <label className="text-sm font-medium">
                      Client<span className="text-red-600"> *</span>
                    </label>
                    <div
                      className="min-h-10.5 px-3 py-2 border border-input rounded-lg bg-background cursor-pointer flex items-center hover:border-primary/50 transition-colors"
                      onClick={onClientSelectorClick}
                    >
                      {selectedClientName ? (
                        <span className="bg-primary/10 text-primary text-xs px-2 py-1 rounded-md flex items-center gap-1 font-medium border border-primary/20">
                          <User className="w-3 h-3" />
                          {selectedClientName}
                          <X
                            className="w-3 h-3 cursor-pointer hover:text-red-500"
                            onClick={onClearClientSelection}
                          />
                        </span>
                      ) : (
                        <span className="text-muted-foreground text-sm">
                          Select a client...
                        </span>
                      )}
                      <div className="ml-auto">
                        <ChevronDown className="w-4 h-4 text-muted-foreground" />
                      </div>
                    </div>
                  </div>

                  {/* Row 1: Dates & Business Type */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">
                        Date<span className="text-red-600"> *</span>
                      </label>
                      <div className="relative">
                        <input
                          type="date"
                          value={formData.date || ""}
                          onChange={(e) =>
                            setFormData({ ...formData, date: e.target.value })
                          }
                          className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 w-full pr-8"
                        />
                        {formData.date && (
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, date: "" })}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-red-500 transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">Due Date</label>
                      <div className="relative">
                        <input
                          type="date"
                          value={formData.due_date || ""}
                          onChange={(e) =>
                            setFormData({ ...formData, due_date: e.target.value })
                          }
                          className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 w-full pr-8"
                        />
                        {formData.due_date && (
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, due_date: "" })}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-red-500 transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">
                        Business Type
                      </label>
                      <select
                        value={formData.business_type || "Consignment"}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            business_type: e.target.value,
                          })
                        }
                        className="px-4 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
                      >
                        <option value="Consignment">Consignment</option>
                        <option value="Concessionaire">Concessionaire</option>
                        <option value="Outright">Outright</option>
                      </select>
                    </div>
                  </div>

                  {/* Row 2: Tax Configuration */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">
                        Tax Status
                      </label>
                      <select
                        value={formData.tax_status || "none"}
                        onChange={(e) => {
                          const newStatus = e.target.value;
                          setFormData({
                            ...formData,
                            tax_status: newStatus,
                            // Clear out the tax percentage if status is 'none'
                            tax_percentage: newStatus === "none" ? "" : formData.tax_percentage,
                          });
                        }}
                        className="px-4 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
                      >
                        <option value="none">None</option>
                        <option value="inclusive">Inclusive</option>
                        <option value="exclusive">Exclusive</option>
                      </select>
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">
                        Tax %
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="e.g. 12"
                        disabled={!formData.tax_status || formData.tax_status === "none"}
                        value={formData.tax_percentage || ""}
                        onChange={(e) =>
                          setFormData({ ...formData, tax_percentage: e.target.value })
                        }
                        className="px-4 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50 disabled:cursor-not-allowed"
                      />
                    </div>
                  </div>
                </div>

                {/* Items & Calculations */}
                <InvoiceFormItems
                  formData={formData}
                  inventory={inventory}
                  selectedItem={logic.selectedItem}
                  qty={logic.qty}
                  price={logic.price}
                  stockWarning={logic.stockWarning}
                  setStockWarning={logic.setStockWarning}
                  setQty={logic.setQty}
                  maxAvailable={logic.maxAvailable}
                  handleAddItem={logic.handleAddItem}
                  removeItem={logic.removeItem}
                  onProductSelect={logic.handleProductSelect}
                  subtotal={logic.subtotal}
                  taxAmount={logic.taxAmount}
                  grandTotal={logic.grandTotal}
                  taxRate={Number(formData.tax_percentage) || 0}
                  isEditing={isEditing}
                />

                {/* Signatories */}
                <InvoiceFormSignatories
                  formData={formData}
                  setFormData={setFormData}
                  employees={employees}
                />
              </CardContent>

              <div className="px-4 pt-4 pb-0 border-t flex items-center justify-between">
                <div className="flex gap-3">
                  <Button
                    type="button"
                    onClick={onSubmit}
                    disabled={!!invoiceIdWarning} 
                    className="px-8"
                  >
                    {isEditing ? "Update Invoice" : "Save Invoice"}
                  </Button>
                  <Button type="button" variant="outline" onClick={onCancel}>
                    Cancel
                  </Button>
                </div>
                
                {validationError && (
                  <div className="flex items-center gap-2 text-red-600 bg-red-50 px-3 py-1.5 rounded-md border border-red-200 text-xs font-medium animate-in fade-in slide-in-from-right-2">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {validationError}
                  </div>
                )}
              </div>
            </Card>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}