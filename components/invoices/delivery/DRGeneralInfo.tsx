import { AlertCircle, ChevronDown, X } from "lucide-react";

interface DRGeneralInfoProps {
  formData: any;
  setFormData: (data: any) => void;
  idWarning: string | null;
  handleIdChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  selectedClientName: string | null;
  onClientSelectorClick: () => void;
  onClearClientSelection: (e: any) => void;
}

export function DRGeneralInfo({
  formData,
  setFormData,
  idWarning,
  handleIdChange,
  selectedClientName,
  onClientSelectorClick,
  onClearClientSelection,
}: DRGeneralInfoProps) {
  return (
    <>
      <div className="grid grid-cols-2 gap-4 mb-4">
        {/* DR Number Field */}
        <div className="flex flex-col gap-2 col-span-2 md:col-span-1">
          <div className="flex justify-between items-center">
            <label className="text-sm font-medium">
              DR Number <span className="text-red-500">*</span>
            </label>
          </div>
          <div className="relative">
            <input
              type="text"
              placeholder="DR26-0001"
              autoComplete="off"
              value={formData.dr_number}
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

        {/* Client/Account Selector */}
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

      {/* Title, Date, Business Type */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="flex flex-col gap-2 col-span-3 md:col-span-1">
          <label className="text-sm font-medium">Title</label>
          <input
            type="text"
            value={formData.title || ""}
            onChange={(e) =>
              setFormData({ ...formData, title: e.target.value })
            }
            placeholder="e.g., Perishable Products"
            className="px-4 py-2 border rounded-lg"
          />
        </div>
        <div className="flex flex-col gap-2 col-span-3 md:col-span-1">
          <label className="text-sm font-medium">Delivery Date</label>
          <input
            type="date"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            className="px-4 py-2 border rounded-lg"
          />
        </div>
        <div className="flex flex-col gap-2 col-span-3 md:col-span-1">
          <label className="text-sm font-medium">Business Type</label>
          <select
            value={formData.business_type || "Consignment"}
            onChange={(e) =>
              setFormData({
                ...formData,
                business_type: e.target.value,
              })
            }
            className="px-4 py-2 border rounded-lg bg-background"
          >
            <option value="Consignment">Consignment</option>
            <option value="Concessionaire">Concessionaire</option>
            <option value="Outright">Outright</option>
          </select>
        </div>
      </div>
    </>
  );
}