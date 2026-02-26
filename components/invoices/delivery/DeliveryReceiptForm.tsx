import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle, X, AlertCircle, ChevronDown, User } from "lucide-react";
import { InventoryItem } from "@/types";
import { backdropVariants, modalVariants } from "@/lib/utils-invoices";
import { useState, useEffect, useRef } from "react";
// Removed DRGeneralInfo import
import { DRItemManager } from "./DRItemManager";
import { DRSignatories } from "./DRSignatories";

interface DRFormProps {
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
    employee_id?: string;
  }[];
  existingDRs?: { dr_number: string }[];
}

export function DeliveryReceiptForm({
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
  existingDRs = [],
}: DRFormProps) {
  const [idWarning, setIdWarning] = useState<string | null>(null);
  const [hasAutoPopulated, setHasAutoPopulated] = useState(false);
  const originalDrNumberRef = useRef<string | null>(null);

  // --- Logic Section ---
  const generateNextDRNumber = () => {
    const yearShort = new Date().getFullYear().toString().slice(-2);
    const prefix = `DR${yearShort}-`;
    const regex = new RegExp(`^${prefix}(\\d+)$`, "i");
    const maxNum = existingDRs.reduce((max, item) => {
      if (!item || !item.dr_number) return max;
      const match = item.dr_number.match(regex);
      return match ? Math.max(max, parseInt(match[1], 10)) : max;
    }, 0);
    return `${prefix}${(maxNum + 1).toString().padStart(4, "0")}`;
  };

  useEffect(() => {
    if (!isVisible) {
      setHasAutoPopulated(false);
      setIdWarning(null);
      originalDrNumberRef.current = null;
    }
  }, [isVisible]);

  useEffect(() => {
    if (isVisible && isEditing && originalDrNumberRef.current === null && formData.dr_number) {
      originalDrNumberRef.current = formData.dr_number;
    }
  }, [isVisible, isEditing, formData.dr_number]);

  useEffect(() => {
    if (isVisible && !isEditing && !hasAutoPopulated) {
      setFormData((prev: any) => ({
        ...prev,
        dr_number: generateNextDRNumber(),
      }));
      setHasAutoPopulated(true);
    }
  }, [isVisible, isEditing, hasAutoPopulated, existingDRs]);

  // --- Default Signatories ---
  useEffect(() => {
    if (!isVisible) return;
    const TARGET_PREPARED_EMP_ID = "260001";
    const TARGET_CHECKED_EMP_ID = "260002";
    let updates: any = {};
    const preparedEmp = employees.find((e) => e.employee_id === TARGET_PREPARED_EMP_ID);
    const checkedEmp = employees.find((e) => e.employee_id === TARGET_CHECKED_EMP_ID);
    if (preparedEmp && !formData.prepared_by_id) updates.prepared_by_id = preparedEmp.id;
    if (checkedEmp && !formData.checked_by_id) updates.checked_by_id = checkedEmp.id;
    if (Object.keys(updates).length > 0) setFormData((prev: any) => ({ ...prev, ...updates }));
  }, [isVisible, employees, formData.prepared_by_id, formData.checked_by_id]);

  // Handler
  const handleIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setFormData({ ...formData, dr_number: val });
    onClearValidation();
    
    const normalized = val.trim().toLowerCase();
    const isDuplicate = existingDRs.some((dr) => {
      if (!dr.dr_number) return false;
      const isMatch = dr.dr_number.toLowerCase() === normalized;
      const isSelf = 
        isEditing && 
        originalDrNumberRef.current !== null && 
        dr.dr_number.toLowerCase() === originalDrNumberRef.current.toLowerCase();

      return isMatch && !isSelf;
    });

    setIdWarning(isDuplicate ? "This DR Number already exists." : null);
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
            key="dr-form-modal"
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl z-70"
          >
            <Card className="border-primary/20 shadow-2xl relative max-h-[90vh] flex flex-col overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between border-b">
                <CardTitle className="text-lg">
                  {isEditing
                    ? "Edit Delivery Receipt"
                    : "Create New Delivery Receipt"}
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
                <div className="space-y-4 pt-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* DR Number Field with Validation */}
                    <div className="flex flex-col gap-2 relative">
                      <label className="text-sm font-medium">
                        DR Number<span className="text-red-600"> *</span>
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          placeholder="e.g. DR26-0001"
                          value={formData.dr_number || ""}
                          onChange={handleIdChange}
                          className={`px-4 py-2 border rounded-lg w-full focus:outline-none focus:ring-2 ${
                            idWarning
                              ? "border-red-500 focus:ring-red-500"
                              : "focus:ring-primary/20"
                          }`}
                        />
                        {idWarning && (
                          <div className="absolute right-3 top-2.5 text-red-500">
                            <AlertCircle className="w-5 h-5" />
                          </div>
                        )}
                      </div>
                      {idWarning && (
                        <span className="text-xs text-red-600 font-medium">
                          {idWarning}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">
                        Title (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Special Delivery"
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

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">
                        Date<span className="text-red-600"> *</span>
                      </label>
                      <div className="relative">
                        <input
                          type="date"
                          value={formData.date}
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
                      <label className="text-sm font-medium">
                        Business Type
                      </label>
                      <select
                        value={formData.business_type}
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
                </div>

                {/* Part 2: Item Management */}
                <DRItemManager
                  formData={formData}
                  setFormData={setFormData}
                  inventory={inventory}
                />

                {/* Part 3: Signatories */}
                <DRSignatories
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
                    disabled={!!idWarning}
                    className="px-8"
                  >
                    {isEditing
                      ? "Update Delivery Receipt"
                      : "Save Delivery Receipt"}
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