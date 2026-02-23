import { useState } from "react";
import { ChevronDown, X } from "lucide-react";
import { EmployeeSelector } from "@/components/shared/EmployeeSelector";

interface InvoiceFormSignatoriesProps {
  formData: any;
  setFormData: (data: any) => void;
  employees: {
    id: string;
    full_name: string;
    department: string;
    position: string;
  }[];
}

export function InvoiceFormSignatories({
  formData,
  setFormData,
  employees,
}: InvoiceFormSignatoriesProps) {
  const [isEmployeeSelectorOpen, setIsEmployeeSelectorOpen] = useState(false);
  const [employeeSelectorType, setEmployeeSelectorType] = useState<
    "prepared" | "checked"
  >("prepared");

  const getEmployeeName = (id: string) =>
    employees.find((e) => e.id === id)?.full_name || "";

  const handleSelect = (id: string) => {
    if (employeeSelectorType === "prepared") {
      setFormData({ ...formData, prepared_by_id: id });
    } else {
      setFormData({ ...formData, checked_by_id: id });
    }
  };

  return (
    <>
      <div className="grid grid-cols-2 gap-4 mb-6 border-t pt-6">
        {/* Prepared By */}
        <div className="flex flex-col gap-2 relative">
          <label className="text-sm font-medium">
            Prepared By{" "}
            <span className="text-xs font-normal text-muted-foreground">
              (Sales Dept Only)
            </span>
          </label>
          <div
            className="min-h-10.5 px-3 py-2 border border-input rounded-lg bg-background cursor-pointer flex items-center hover:border-primary/50 transition-colors"
            onClick={() => {
              setEmployeeSelectorType("prepared");
              setIsEmployeeSelectorOpen(true);
            }}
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
              <span className="text-muted-foreground text-sm">
                Select employee...
              </span>
            )}
            <div className="ml-auto">
              <ChevronDown className="w-4 h-4 text-muted-foreground" />
            </div>
          </div>
        </div>

        {/* Checked By */}
        <div className="flex flex-col gap-2 relative">
          <label className="text-sm font-medium">
            Checked By{" "}
            <span className="text-xs font-normal text-muted-foreground">
              (Operations Dept Only)
            </span>
          </label>
          <div
            className="min-h-10.5 px-3 py-2 border border-input rounded-lg bg-background cursor-pointer flex items-center hover:border-primary/50 transition-colors"
            onClick={() => {
              setEmployeeSelectorType("checked");
              setIsEmployeeSelectorOpen(true);
            }}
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
              <span className="text-muted-foreground text-sm">
                Select employee...
              </span>
            )}
            <div className="ml-auto">
              <ChevronDown className="w-4 h-4 text-muted-foreground" />
            </div>
          </div>
        </div>
      </div>

      <EmployeeSelector
        isOpen={isEmployeeSelectorOpen}
        onClose={() => setIsEmployeeSelectorOpen(false)}
        employees={employees}
        onSelect={handleSelect}
        selectedId={
          employeeSelectorType === "prepared"
            ? formData.prepared_by_id
            : formData.checked_by_id
        }
        title={`Select ${
          employeeSelectorType === "prepared" ? "Preparer" : "Checker"
        }`}
        filterDepartment={
          employeeSelectorType === "prepared" ? "Sales" : "Operations"
        }
      />
    </>
  );
}
