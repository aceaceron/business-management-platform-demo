import { motion, AnimatePresence, Variants } from "framer-motion";
import { X, Search, Check, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useEffect, useMemo } from "react";

const modalVariants: Variants = {
  hidden: { opacity: 0, scale: 0.95, y: -20 },
  visible: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.2 } },
  exit: { opacity: 0, scale: 0.95, y: 20, transition: { duration: 0.1 } },
};

const backdropVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

interface EmployeeSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  employees: any[]; // Relaxed type to accommodate both DB and Dummy schemas
  onSelect: (employeeId: string) => void;
  selectedId: string | null;
  title: string;
  filterDepartment?: string;
}

export function EmployeeSelector({
  isOpen,
  onClose,
  employees,
  onSelect,
  selectedId,
  title,
  filterDepartment,
}: EmployeeSelectorProps) {
  const [searchTerm, setSearchTerm] = useState("");

  // Reset search when opening
  useEffect(() => {
    if (isOpen) setSearchTerm("");
  }, [isOpen]);

  // Filter Logic - Safely fallback to 'name' if 'full_name' is missing
  const filteredEmployees = employees.filter((e) => {
    const empName = e.full_name || e.name || "";
    const matchesSearch = empName
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  // Group employees by department
  const groupedEmployees = useMemo(() => {
    const groups: Record<string, typeof employees> = {};
    filteredEmployees.forEach((emp) => {
      const dept = emp.department || "Other";
      if (!groups[dept]) {
        groups[dept] = [];
      }
      groups[dept].push(emp);
    });
    return groups;
  }, [filteredEmployees]);

  const sortedDepartments = useMemo(
    () => Object.keys(groupedEmployees).sort(),
    [groupedEmployees]
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            variants={backdropVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed inset-0 bg-black/20 z-50 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-96 max-w-[90vw] z-50 bg-background border rounded-xl shadow-2xl flex flex-col max-h-[80vh]"
          >
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="font-semibold text-sm">{title}</h3>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={onClose}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="p-3 border-b bg-muted/30">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <input
                  autoFocus
                  type="text"
                  placeholder="Search employee..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-4 py-2 text-sm bg-background border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>

            <div className="overflow-y-auto flex-1 p-2 space-y-1">
              {filteredEmployees.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-muted-foreground italic flex flex-col items-center gap-2">
                  <Users className="w-8 h-8 opacity-20" />
                  No matching employees found.
                </div>
              ) : (
                sortedDepartments.map((dept) => (
                  <div key={dept} className="mb-2">
                    <h4 className="px-2 text-xs font-semibold text-muted-foreground uppercase mb-1 mt-2 bg-background/95 backdrop-blur-sm sticky top-0 py-1 z-10 border-b border-border/50">
                      {dept}
                    </h4>
                    {groupedEmployees[dept].map((emp) => {
                      const isSelected = String(selectedId) === String(emp.id);
                      return (
                        <div
                          key={emp.id}
                          className="flex items-center gap-3 px-3 py-2 hover:bg-muted rounded-md cursor-pointer text-sm group transition-colors"
                          onClick={() => {
                            onSelect(String(emp.id));
                            onClose();
                          }}
                        >
                          <div
                            className={`w-4 h-4 border rounded flex items-center justify-center ${
                              isSelected
                                ? "bg-primary border-primary text-primary-foreground"
                                : "border-muted-foreground"
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3" />}
                          </div>
                          <div className="flex flex-col">
                            {/* Safely display full_name or name */}
                            <span className="font-medium">{emp.full_name || emp.name}</span>
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              {emp.position || "Employee"}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}