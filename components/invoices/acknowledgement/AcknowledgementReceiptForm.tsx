import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  AlertTriangle,
  X,
  ChevronDown,
  Search,
  Users,
  AlertCircle,
} from "lucide-react";
import { Invoice, AcknowledgementReceipt } from "@/types";
import { 
  backdropVariants, 
  modalVariants, 
} from "@/lib/utils-invoices";
import { EmployeeSelector } from "@/components/shared/EmployeeSelector";

import { InvoiceSelectorModal } from "./InvoiceSelectorModal";
import { SelectedInvoicesTable } from "./SelectedInvoicesTable";

interface ARFormProps {
  isVisible: boolean;
  isEditing: boolean;
  formData: any;
  setFormData: (data: any) => void;
  onSubmit: () => void;
  onCancel: () => void;
  validationError: string | null;
  selectedClientName: string | null;
  onClientSelectorClick?: () => void;
  onClearClientSelection?: (e: any) => void;
  invoices: Invoice[];
  employees: {
    id: string;
    full_name: string;
    department: string;
    position: string;
  }[];
  existingReceipts: AcknowledgementReceipt[];
}

export function AcknowledgementReceiptForm({
  isVisible,
  isEditing,
  formData,
  setFormData,
  onSubmit,
  onCancel,
  validationError,
  selectedClientName, // Kept in props to prevent breaking parent, but not rendered
  invoices,
  employees,
  existingReceipts,
}: ARFormProps) {
  const [isInvoiceSelectorOpen, setIsInvoiceSelectorOpen] = useState(false);
  const [isPreparedBySelectorOpen, setIsPreparedBySelectorOpen] = useState(false);
  const [isCheckedBySelectorOpen, setIsCheckedBySelectorOpen] = useState(false);
  const [hasAutoPopulated, setHasAutoPopulated] = useState(false);
  const [drIdWarning, setDrIdWarning] = useState<string | null>(null);

  // Captures the original dr_number when the form opens in edit mode.
  // This lets us exclude the record's own number from the duplicate check.
  const originalDrNumberRef = useRef<string | null>(null);

  const selectedInvoiceIds = formData.linked_invoices || [];
  const selectedInvoicesList = invoices.filter((inv) =>
    selectedInvoiceIds.includes(inv.id),
  );
  
  // Logic disabled: We no longer lock client ID based on selection
  // const lockedClientId = selectedInvoicesList.length > 0 ? selectedInvoicesList[0].client_id : null;

  const generateNextARNumber = () => {
    const yearShort = new Date().getFullYear().toString().slice(-2);
    const prefix = `SR${yearShort}-`;
    const regex = new RegExp(`^${prefix}(\\d+)$`, "i");
    const maxNum = existingReceipts.reduce((max, item) => {
      if (!item || !item.dr_number) return max;
      const match = item.dr_number.match(regex);
      return match ? Math.max(max, parseInt(match[1], 10)) : max;
    }, 0);
    return `${prefix}${(maxNum + 1).toString().padStart(4, "0")}`;
  };

  const handleArNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    // Use functional update to avoid stale closure overwriting other fields
    setFormData((prev: any) => ({ ...prev, dr_number: val }));

    // Check for duplicates — in edit mode, exclude the original DR number
    const normalized = val.trim().toLowerCase();
    const isDuplicate = existingReceipts.some((r) => {
      if (!r.dr_number) return false;
      const isMatch = r.dr_number.toLowerCase() === normalized;
      const isSelf =
        isEditing &&
        originalDrNumberRef.current !== null &&
        r.dr_number.toLowerCase() === originalDrNumberRef.current.toLowerCase();
      return isMatch && !isSelf;
    });
    setDrIdWarning(isDuplicate ? "This SR Number already exists." : null);
  };

  useEffect(() => {
    if (!isVisible) {
      setHasAutoPopulated(false);
      setDrIdWarning(null);
      originalDrNumberRef.current = null;
    }
  }, [isVisible]);

  // Capture original DR number once when form opens in edit mode
  useEffect(() => {
    if (isVisible && isEditing && originalDrNumberRef.current === null && formData.dr_number) {
      originalDrNumberRef.current = formData.dr_number;
    }
  }, [isVisible, isEditing, formData.dr_number]);

  useEffect(() => {
    if (isVisible && !isEditing && !hasAutoPopulated) {
      setFormData((prev: any) => ({
        ...prev,
        dr_number: generateNextARNumber(),
        receipt_type: "Sales Report", // Default
      }));
      setHasAutoPopulated(true);
    }
  }, [isVisible, isEditing, hasAutoPopulated, existingReceipts]);

  // Auto-populate signatories logic
  useEffect(() => {
    if (!isVisible) return;
    const sales = employees.filter(
      (e) =>
        (e.department || "").toLowerCase() === "sales" ||
        (e.position || "").toLowerCase().includes("sales")
    );
    const ops = employees.filter(
      (e) =>
        (e.department || "").toLowerCase() === "operations" ||
        (e.position || "").toLowerCase().includes("operations")
    );

    let updates: any = {};
    if (sales.length === 1 && !formData.prepared_by_id)
      updates.prepared_by_id = sales[0].id;
    if (ops.length === 1 && !formData.checked_by_id)
      updates.checked_by_id = ops[0].id;
    
    if (Object.keys(updates).length > 0) {
      setFormData((prev: any) => ({ ...prev, ...updates }));
    }
  }, [isVisible, employees, formData.prepared_by_id, formData.checked_by_id]);


  useEffect(() => {
    if (formData.linked_invoices && formData.linked_invoices.length > 0) {
      const selected = invoices.filter((inv) =>
        formData.linked_invoices.includes(inv.id),
      );
      if (selected.length > 0) {
        // We still auto-set the client ID from the first selected invoice if not set
        // but we don't enforce locking anymore.
        const autoClientId = selected[0].client_id;
        const totalAmount = selected.reduce((sum, inv) => sum + inv.amount, 0);
        const roundedTotal =
          Math.round((totalAmount + Number.EPSILON) * 100) / 100;

        if (
          (formData.client_id === "" || formData.client_id !== autoClientId) &&
          !formData.client_id // Only set if empty to allow override, or decide logic
        ) {
             // If user selected multiple clients, the first one wins implicitly for data association
             if (!formData.client_id) {
                 setFormData((prev: any) => ({ ...prev, client_id: autoClientId }));
             }
        }
        
        if (formData.amount !== roundedTotal) {
           setFormData((prev: any) => ({ ...prev, amount: roundedTotal }));
        }
      }
    } else {
      if (formData.amount !== 0) {
        setFormData((prev: any) => ({ ...prev, amount: 0 }));
      }
    }
  }, [formData.linked_invoices, invoices, setFormData, formData.client_id]);

  const handleToggleInvoice = (invoice: Invoice) => {
    const currentLinked = formData.linked_invoices || [];
    const exists = currentLinked.includes(invoice.id);
    
    let newLinked;
    if (exists)
      newLinked = currentLinked.filter((id: string) => id !== invoice.id);
    else newLinked = [...currentLinked, invoice.id];

    setFormData({ ...formData, linked_invoices: newLinked });
  };

  const removeInvoice = (id: string) => {
    const newLinked = (formData.linked_invoices || []).filter(
      (lid: string) => lid !== id,
    );
    setFormData({ ...formData, linked_invoices: newLinked });
  };

  const getEmployeeName = (id: string) =>
    employees.find((e) => e.id === id)?.full_name || "";

  return (
    <>
      <AnimatePresence>
        {isVisible && (
          <>
            <motion.div
              variants={backdropVariants || { hidden: { opacity: 0 }, visible: { opacity: 1 } }}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-black/20 z-30 backdrop-blur-sm"
              onClick={onCancel}
            />

            <motion.div
              key="ar-form-modal"
              variants={modalVariants || { hidden: { opacity: 0, y: 50 }, visible: { opacity: 1, y: 0 } }}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl z-30"
            >
              <Card className="border-primary/20 shadow-2xl relative max-h-[90vh] flex flex-col overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between border-b">
                  <CardTitle className="text-lg">
                    {isEditing ? "Edit Sales Report" : "Create New Sales Report"}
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

                <CardContent className="overflow-y-auto px-6  space-y-6 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">
                        Receipt Title
                      </label>
                      <select
                        value={formData.receipt_type || "Sales Report"}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            receipt_type: e.target.value,
                          })
                        }
                        className="px-4 py-2 border rounded-lg bg-background focus:ring-2 focus:ring-primary/20 outline-none"
                      >
                        <option value="Sales Report">Sales Report</option>
                        <option value="Acknowledgement Receipt">
                          Acknowledgement Receipt
                        </option>
                        <option value="Collection Receipt">
                          Collection Receipt
                        </option>
                      </select>
                    </div>
                    <div className="flex flex-col gap-2 relative">
                      <label className="text-sm font-medium">
                        SR Number<span className="text-red-600"> *</span>
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          placeholder="e.g. SR26-0001"
                          value={formData.dr_number || ""}
                          onChange={handleArNumberChange}
                          className={`px-4 py-2 border rounded-lg w-full focus:outline-none focus:ring-2 ${
                            drIdWarning
                              ? "border-red-500 focus:ring-red-500"
                              : "focus:ring-primary/20"
                          }`}
                        />
                        {drIdWarning && (
                          <div className="absolute right-3 top-2.5 text-red-500">
                            <AlertCircle className="w-5 h-5" />
                          </div>
                        )}
                      </div>
                      {drIdWarning && (
                        <span className="text-xs text-red-600 font-medium">
                          {drIdWarning}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Title and Date Row */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                     <div className="flex flex-col gap-2 md:col-span-2">
                      <label className="text-sm font-medium">
                        Receipt Title (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g., Sales Report from February 1 - February 28"
                        value={formData.title || ""}
                        onChange={(e) =>
                          setFormData({ ...formData, title: e.target.value })
                        }
                        className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">Date</label>
                      <input
                        type="date"
                        value={formData.date}
                        onChange={(e) =>
                          setFormData({ ...formData, date: e.target.value })
                        }
                        className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium">Business Type</label>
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

                  <div className="space-y-4">
                    <Button
                      variant="outline"
                      className="w-full flex items-center justify-center gap-2 border-dashed border-2 py-6 hover:border-primary/50 hover:bg-primary/5"
                      onClick={() => setIsInvoiceSelectorOpen(true)}
                    >
                      <Search className="w-4 h-4" /> Click to Select Sales
                      Invoices
                    </Button>
                    
                    <SelectedInvoicesTable
                      selectedInvoices={selectedInvoicesList}
                      onRemove={removeInvoice}
                    />
                  </div>

                  {/* Total Payment Amount - Account field removed */}
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium">
                      Total Payment Amount
                    </label>
                    <div className="flex gap-2 relative">
                      <div className="absolute left-3 top-2.5 text-muted-foreground font-bold text-sm">
                        ₱
                      </div>
                      <input
                        type="number"
                        placeholder="0.00"
                        step="0.01"
                        value={formData.amount}
                        readOnly
                        className="flex-1 pl-8 pr-4 py-2 border rounded-lg font-bold bg-muted/20 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="border-t pt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                     {/* Prepared By */}
                    <div className="flex flex-col gap-2 relative">
                      <label className="text-sm font-medium">Prepared By</label>
                      <div
                        className="min-h-10.5 px-3 py-2 border border-input rounded-lg bg-background cursor-pointer flex items-center hover:border-primary/50 transition-colors"
                        onClick={() => setIsPreparedBySelectorOpen(true)}
                      >
                        {formData.prepared_by_id ? (
                          <span className="bg-primary/10 text-primary text-xs px-2 py-1 rounded-md flex items-center gap-1 font-medium border border-primary/20">
                            {getEmployeeName(formData.prepared_by_id)}
                            <X
                              className="w-3 h-3 cursor-pointer hover:text-red-500"
                              onClick={(e) => {
                                e.stopPropagation();
                                setFormData({ ...formData, prepared_by_id: "" });
                              }}
                            />
                          </span>
                        ) : (
                          <span className="text-muted-foreground text-sm">Select employee...</span>
                        )}
                        <div className="ml-auto">
                          <ChevronDown className="w-4 h-4 text-muted-foreground" />
                        </div>
                      </div>
                    </div>

                    {/* Checked By */}
                    <div className="flex flex-col gap-2 relative">
                      <label className="text-sm font-medium">Checked By</label>
                      <div
                        className="min-h-10.5 px-3 py-2 border border-input rounded-lg bg-background cursor-pointer flex items-center hover:border-primary/50 transition-colors"
                        onClick={() => setIsCheckedBySelectorOpen(true)}
                      >
                        {formData.checked_by_id ? (
                          <span className="bg-primary/10 text-primary text-xs px-2 py-1 rounded-md flex items-center gap-1 font-medium border border-primary/20">
                            {getEmployeeName(formData.checked_by_id)}
                            <X
                              className="w-3 h-3 cursor-pointer hover:text-red-500"
                              onClick={(e) => {
                                e.stopPropagation();
                                setFormData({ ...formData, checked_by_id: "" });
                              }}
                            />
                          </span>
                        ) : (
                          <span className="text-muted-foreground text-sm">Select employee...</span>
                        )}
                        <div className="ml-auto">
                          <ChevronDown className="w-4 h-4 text-muted-foreground" />
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>

                <div className="px-4 pt-4 pb-0 border-t flex items-center justify-between bg-background">
                  <div className="flex gap-3">
                    <Button onClick={onSubmit} disabled={!!drIdWarning} className="px-8">
                      {isEditing ? "Update Report" : "Save Report"}
                    </Button>
                    <Button variant="outline" onClick={onCancel}>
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

      <InvoiceSelectorModal
        isOpen={isInvoiceSelectorOpen}
        onClose={() => setIsInvoiceSelectorOpen(false)}
        invoices={invoices}
        selectedInvoiceIds={selectedInvoiceIds}
        lockedClientId={null} // Logic Disabled
        onToggleInvoice={handleToggleInvoice}
      />

      <EmployeeSelector
        isOpen={isPreparedBySelectorOpen}
        onClose={() => setIsPreparedBySelectorOpen(false)}
        employees={employees}
        onSelect={(id) => setFormData({ ...formData, prepared_by_id: id })}
        selectedId={formData.prepared_by_id}
        title="Prepared By"
        filterDepartment="Sales" 
      />

      <EmployeeSelector
        isOpen={isCheckedBySelectorOpen}
        onClose={() => setIsCheckedBySelectorOpen(false)}
        employees={employees}
        onSelect={(id) => setFormData({ ...formData, checked_by_id: id })}
        selectedId={formData.checked_by_id}
        title="Checked By"
        filterDepartment="Operations"
      />
    </>
  );
}