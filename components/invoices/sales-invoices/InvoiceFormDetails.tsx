import { AlertCircle, ChevronDown, X } from "lucide-react";

interface InvoiceFormDetailsProps {
  formData: any;
  setFormData: (data: any) => void;
  idWarning: string | null;
  handleIdChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  selectedClientName: string | null;
  onClientSelectorClick: () => void;
  onClearClientSelection: (e: any) => void;
}

export function InvoiceFormDetails({
  formData,
  setFormData,
  idWarning,
  handleIdChange,
  selectedClientName,
  onClientSelectorClick,
  onClearClientSelection,
}: InvoiceFormDetailsProps) {
  return (
    <>
      {/* Row 1: Invoice Number & Account */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="flex flex-col gap-2 col-span-2 md:col-span-1">
          <div className="flex justify-between items-center">
            <label className="text-sm font-medium">
              Invoice Number <span className="text-red-500">*</span>
            </label>
          </div>
          <div className="relative">
            <input
              type="text"
              placeholder="INV26-0001"
              autoComplete="off"
              value={formData.invoice_number}
              onChange={handleIdChange}
              className={`px-4 py-2 border rounded-lg w-full ${
                idWarning ? "border-red-500 focus:ring-red-500" : ""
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
        <div className="flex flex-col gap-2 relative col-span-2 md:col-span-1">
          <label className="text-sm font-medium">
            Account <span className="text-red-500">*</span>
          </label>
          <div
            className="min-h-10.5 px-3 py-2 border border-input rounded-lg bg-background cursor-pointer flex items-center hover:border-primary/50 transition-colors"
            onClick={onClientSelectorClick}
          >
            {selectedClientName ? (
              <span className="bg-primary/10 text-primary text-xs px-2 py-1 rounded-md flex items-center gap-1 font-medium border border-primary/20">
                {selectedClientName}
                <X
                  className="w-3 h-3 cursor-pointer hover:text-red-500"
                  onClick={onClearClientSelection}
                />
              </span>
            ) : (
              <span className="text-muted-foreground text-sm">
                Select an account...
              </span>
            )}
            <div className="ml-auto">
              <ChevronDown className="w-4 h-4 text-muted-foreground" />
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Title */}
      <div className="flex flex-col gap-2 mb-4">
        <label className="text-sm font-medium">Title / Description</label>
        <input
          type="text"
          placeholder="e.g. Bulk Order for January"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          className="px-4 py-2 border rounded-lg w-full"
        />
      </div>

      {/* Row 3: Due Date & Business Type */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium">Due Date</label>
          <input
            type="date"
            value={formData.due_date}
            onChange={(e) =>
              setFormData({ ...formData, due_date: e.target.value })
            }
            className="px-4 py-2 border rounded-lg"
          />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium">Business Type</label>
          <select
            value={formData.business_type}
            onChange={(e) =>
              setFormData({ ...formData, business_type: e.target.value })
            }
            className="px-4 py-2 border rounded-lg bg-background"
          >
            <option value="Consignment">Consignment</option>
            <option value="Concessionaire">Concessionaire</option>
            <option value="Outright">Outright</option>
          </select>
        </div>
      </div>

      {/* Row 4: Tax Config */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium">Tax Type</label>
          <select
            value={formData.tax_status}
            onChange={(e) =>
              setFormData({ ...formData, tax_status: e.target.value })
            }
            className="px-4 py-2 border rounded-lg bg-background"
          >
            <option value="none">No Tax</option>
            <option value="inclusive">Tax Inclusive</option>
            <option value="exclusive">Tax Exclusive</option>
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium">Tax Percentage (%)</label>
          <input
            type="number"
            placeholder="0"
            disabled={formData.tax_status === "none"}
            value={formData.tax_percentage}
            onChange={(e) =>
              setFormData({ ...formData, tax_percentage: e.target.value })
            }
            className="px-4 py-2 border rounded-lg disabled:opacity-50"
          />
        </div>
      </div>
    </>
  );
}
