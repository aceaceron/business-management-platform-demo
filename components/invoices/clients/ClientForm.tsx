import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle, X, Check } from "lucide-react"; // Added Check icon
// Assumes these variants exist in your utils, same as InvoiceForm
import { backdropVariants, modalVariants } from "@/lib/utils-invoices";

interface ClientFormProps {
  isVisible: boolean;
  isEditing: boolean;
  formData: any;
  setFormData: (data: any) => void;
  onSubmit: () => void;
  onCancel: () => void;
  validationError: string | null;
  categories: string[];
}

export function ClientForm({
  isVisible,
  isEditing,
  formData,
  setFormData,
  onSubmit,
  onCancel,
  validationError,
  categories,
}: ClientFormProps) {
  // Determine if TIN is effectively N/A (either strictly "N/A" or null from DB)
  const isTinNA = formData.tin === "N/A" || formData.tin === null;

  return (
    <AnimatePresence>
      {isVisible && (
        <>
          {/* Backdrop - Matches InvoiceForm */}
          <motion.div
            variants={backdropVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed inset-0 bg-black/20 z-60 backdrop-blur-sm"
            onClick={onCancel}
          />

          {/* Modal Container - Matches InvoiceForm */}
          <motion.div
            key="client-form-modal"
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl z-70"
          >
            <Card className="border-primary/20 shadow-2xl relative max-h-[90vh] flex flex-col overflow-hidden">
              {/* Header with Title and Close Button */}
              <CardHeader className="flex flex-row items-center justify-between border-b">
                <CardTitle className="text-lg">
                  {isEditing ? "Edit Account" : "Register New Account"}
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

              {/* Scrollable Form Content */}
              <CardContent className="overflow-y-auto space-y-6 pb-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
                {/* Grid Layout */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Row 1: Account Name & Category */}
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium">
                      Account Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      autoComplete="off"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium">Category</label>
                    <select
                      value={formData.category}
                      onChange={(e) =>
                        setFormData({ ...formData, category: e.target.value })
                      }
                      className="px-4 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Row 2: Status & TIN */}
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium">Status</label>
                    <select
                      value={formData.status}
                      onChange={(e) =>
                        setFormData({ ...formData, status: e.target.value })
                      }
                      className="px-4 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium">
                      Tax Identification No. (TIN)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        autoComplete="off"
                        value={isTinNA ? "" : formData.tin || ""}
                        placeholder="000-000-000-000"
                        disabled={isTinNA}
                        onChange={(e) =>
                          setFormData({ ...formData, tin: e.target.value })
                        }
                        className={`flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                          isTinNA ? "bg-muted text-muted-foreground" : ""
                        }`}
                      />
                      <Button
                        type="button"
                        variant={isTinNA ? "default" : "outline"}
                        onClick={() =>
                          setFormData({
                            ...formData,
                            tin: isTinNA ? "" : "N/A",
                          })
                        }
                        className={`shrink-0 w-16 transition-all ${
                          isTinNA
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground"
                        }`}
                      >
                        {isTinNA ? <Check className="w-4 h-4 mr-1" /> : null}
                        N/A
                      </Button>
                    </div>
                  </div>

                  {/* Row 3: Phone & Email */}
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium">Phone</label>
                    <input
                      type="tel"
                      autoComplete="off"
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({ ...formData, phone: e.target.value })
                      }
                      className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium">Email</label>
                    <input
                      type="email"
                      autoComplete="off"
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  {/* Row 4: Address (Full Width) */}
                  <div className="flex flex-col gap-2 md:col-span-2">
                    <label className="text-sm font-medium">Address</label>
                    <input
                      type="text"
                      autoComplete="off"
                      value={formData.address}
                      onChange={(e) =>
                        setFormData({ ...formData, address: e.target.value })
                      }
                      className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>
              </CardContent>

              {/* Footer Actions - Matches InvoiceForm */}
              <div className="px-4 py-4 pb-0 border-t flex items-center justify-between bg-card">
                <div className="flex gap-3">
                  <Button type="button" onClick={onSubmit} className="px-8">
                    {isEditing ? "Update Account" : "Save Account"}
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