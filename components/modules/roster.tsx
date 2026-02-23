"use client";

import { useState, useEffect } from "react";
// REMOVED: import { supabase } from "@/lib/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Plus,
  Users,
  Archive,
  ArchiveX,
  Edit2,
  Trash2,
  Loader2,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  AlertTriangle,
  MapPin,
  Mail,
  Phone,
  Building2,
  CalendarDays,
  AlertCircle,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { motion, Variants, AnimatePresence } from "framer-motion";

// --- Animation Variants ---
const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

const itemVariants: Variants = {
  hidden: { y: 20, opacity: 0 },
  visible: { y: 0, opacity: 1, transition: { type: "spring", stiffness: 100 } },
};

const formVariants: Variants = {
  hidden: { opacity: 0, height: 0, overflow: "hidden" },
  visible: {
    opacity: 1,
    height: "auto",
    transition: { duration: 0.3, ease: "easeInOut" },
  },
  exit: { opacity: 0, height: 0, transition: { duration: 0.2 } },
};

// Unified Interface
interface Employee {
  id: string;
  employee_id: string;
  full_name: string;
  email: string;
  phone: string;
  address: string;
  department: string;
  position: string;
  start_date: string | null;
  end_date: string | null;
  shift: "morning" | "afternoon" | "night";
  status: "active" | "inactive" | "on_leave" | "terminated"; // Added terminated
  archived: boolean;
}

// --- Dummy Data ---
const DUMMY_EMPLOYEES: Employee[] = [
  {
    id: "emp_1",
    employee_id: "EMP-2026-001",
    full_name: "Alice Santos",
    email: "alice.santos@demo.com",
    phone: "+63 912 345 6789",
    address: "123 Mabini St, Manila",
    department: "Sales",
    position: "Sales Manager",
    start_date: "2024-01-15",
    end_date: null,
    shift: "morning",
    status: "active",
    archived: false,
  },
  {
    id: "emp_2",
    employee_id: "EMP-2026-002",
    full_name: "Bob Cruz",
    email: "bob.cruz@demo.com",
    phone: "+63 998 765 4321",
    address: "456 Rizal Ave, Makati",
    department: "Operations",
    position: "Operations Head",
    start_date: "2023-06-01",
    end_date: null,
    shift: "afternoon",
    status: "active",
    archived: false,
  },
  {
    id: "emp_3",
    employee_id: "EMP-2026-003",
    full_name: "Charlie Dantes",
    email: "charlie.d@demo.com",
    phone: "+63 917 111 2222",
    address: "789 Quezon Blvd, Quezon City",
    department: "IT",
    position: "Systems Administrator",
    start_date: "2025-11-01",
    end_date: new Date(new Date().setDate(new Date().getDate() + 15)).toISOString().split("T")[0], // Ending soon (in 15 days)
    shift: "night",
    status: "active",
    archived: false,
  },
  {
    id: "emp_4",
    employee_id: "EMP-2026-004",
    full_name: "Diana Prince",
    email: "diana.p@demo.com",
    phone: "+63 920 333 4444",
    address: "101 Ayala Ave, Makati",
    department: "HR",
    position: "HR Specialist",
    start_date: "2022-03-10",
    end_date: null,
    shift: "morning",
    status: "on_leave",
    archived: false,
  },
  {
    id: "emp_5",
    employee_id: "EMP-2025-099",
    full_name: "Evan Wright",
    email: "evan.w@demo.com",
    phone: "+63 933 555 6666",
    address: "202 Ortigas Ave, Pasig",
    department: "Operations",
    position: "Logistics Coordinator",
    start_date: "2023-01-05",
    end_date: "2025-12-31",
    shift: "afternoon",
    status: "inactive",
    archived: true,
  }
];

export function Roster() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  // UI States
  const [searchTerm, setSearchTerm] = useState("");
  const [viewArchived, setViewArchived] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  // Sorting
  const [sortConfig, setSortConfig] = useState<{
    key: keyof Employee;
    direction: "asc" | "desc";
  }>({ key: "full_name", direction: "asc" });

  // Alerts
  const [alertConfig, setAlertConfig] = useState<{
    isOpen: boolean;
    id: string | null;
    type: "archive" | "unarchive" | "delete" | null;
  }>({ isOpen: false, id: null, type: null });

  // Form Data
  const [formData, setFormData] = useState({
    employee_id: "",
    full_name: "",
    email: "",
    phone: "",
    address: "",
    department: "Operations",
    position: "",
    start_date: "",
    end_date: "",
    shift: "morning" as "morning" | "afternoon" | "night",
    status: "active" as "active" | "inactive" | "on_leave" | "terminated",
  });

  // Fetch
  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      
      // Simulate network delay
      setTimeout(() => {
        setEmployees([...DUMMY_EMPLOYEES].sort((a, b) => a.full_name.localeCompare(b.full_name)));
        setLoading(false);
      }, 600);
    }
    fetchData();
  }, []);

  // Helpers
  const resetForm = () => {
    setFormData({
      employee_id: "",
      full_name: "",
      email: "",
      phone: "",
      address: "",
      department: "Operations",
      position: "",
      start_date: "",
      end_date: "",
      shift: "morning",
      status: "active",
    });
    setEditingId(null);
    setShowForm(false);
    setValidationError(null);
  };

  const requestSort = (key: keyof Employee) => {
    let direction: "asc" | "desc" = "asc";
    if (sortConfig.key === key && sortConfig.direction === "asc")
      direction = "desc";
    setSortConfig({ key, direction });
  };

  const isEndingSoon = (endDate: string | null) => {
    if (!endDate) return false;
    const today = new Date();
    const target = new Date(endDate);

    // Calculate the difference in milliseconds and convert to days
    const diffTime = target.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    // Returns true if the date is within the next 30 days and not in the past
    return diffDays <= 30 && diffDays >= 0;
  };

  const getStatusStyle = (status: string, endDate: string | null) => {
    // Priority: Yellow for contracts ending within 30 days
    if (isEndingSoon(endDate))
      return "text-yellow-700 bg-yellow-50 border-yellow-200";

    switch (status) {
      case "active":
        // Using a clean blue/slate instead of green for active employees
        return "text-blue-700 bg-blue-50 border-blue-200";
      case "inactive":
        return "text-red-700 bg-red-50 border-red-200";
      case "on_leave":
        return "text-amber-700 bg-amber-50 border-amber-200";
      case "terminated":
        return "text-slate-700 bg-slate-100 border-slate-300";
      default:
        return "text-gray-600 bg-gray-50 border-gray-200";
    }
  };

  const getSortIcon = (columnKey: string) => {
    if (sortConfig.key !== columnKey)
      return <ArrowUpDown className="ml-2 h-4 w-4" />;
    return sortConfig.direction === "asc" ? (
      <ArrowUp className="ml-2 h-4 w-4" />
    ) : (
      <ArrowDown className="ml-2 h-4 w-4" />
    );
  };

  // Filter & Sort
  const filteredEmployees = employees
    .filter((emp) => {
      const search = searchTerm.toLowerCase();
      const matchesSearch =
        emp.full_name.toLowerCase().includes(search) ||
        emp.position.toLowerCase().includes(search) ||
        emp.department.toLowerCase().includes(search) ||
        emp.address?.toLowerCase().includes(search);
      const matchesArchive = viewArchived ? emp.archived : !emp.archived;
      return matchesSearch && matchesArchive;
    })
    .sort((a, b) => {
      const valA = a[sortConfig.key] || "";
      const valB = b[sortConfig.key] || "";
      if (valA < valB) return sortConfig.direction === "asc" ? -1 : 1;
      if (valA > valB) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });

  // Handlers
  const handleSave = async () => {
    setValidationError(null);

    if (!formData.full_name || !formData.position || !formData.employee_id) {
      setValidationError("Full Name, Position, and Employee ID are required.");
      return;
    }

    const submissionData = {
      ...formData,
      employee_id: formData.employee_id.trim(),
      start_date: formData.start_date === "" ? null : formData.start_date,
      end_date: formData.end_date === "" ? null : formData.end_date,
    };

    if (editingId) {
      // Local Update
      setEmployees(
        employees.map((e) =>
          e.id === editingId ? ({ ...e, ...submissionData } as Employee) : e,
        ),
      );
    } else {
      // Local Insert
      const newEmployee = {
        ...submissionData,
        id: `emp_${Math.random().toString(36).substr(2, 9)}`,
        archived: false,
      } as Employee;
      
      setEmployees([...employees, newEmployee]);
    }
    resetForm();
  };

  const handleEdit = (emp: Employee) => {
    setEditingId(emp.id);
    setFormData({
      employee_id: emp.employee_id,
      full_name: emp.full_name,
      email: emp.email || "",
      phone: emp.phone || "",
      address: emp.address || "",
      department: emp.department || "Operations",
      position: emp.position,
      start_date: emp.start_date || "",
      end_date: emp.end_date || "",
      shift: emp.shift,
      status: emp.status,
    });
    setShowForm(true);
  };

  const initiateAction = (
    id: string,
    type: "archive" | "unarchive" | "delete",
  ) => {
    setAlertConfig({ isOpen: true, id, type });
  };

  const handleConfirmAction = async () => {
    const { id, type } = alertConfig;
    if (!id || !type) return;

    if (type === "delete") {
      setEmployees(employees.filter((e) => e.id !== id));
    } else {
      const isArchiving = type === "archive";
      setEmployees(
        employees.map((e) =>
          e.id === id ? { ...e, archived: isArchiving } : e,
        ),
      );
    }
    setAlertConfig({ isOpen: false, id: null, type: null });
  };

  const getShiftColor = (shift: string) => {
    switch (shift) {
      case "morning":
        return "bg-amber-100 text-amber-800 border-amber-200";
      case "afternoon":
        return "bg-orange-100 text-orange-800 border-orange-200";
      case "night":
        return "bg-slate-800 text-slate-100 border-slate-700";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    setEmployees(
      employees.map((emp) =>
        emp.id === id
          ? { ...emp, status: status as Employee["status"] }
          : emp,
      ),
    );
  };

  if (loading)
    return (
      <div className="p-8 flex justify-center">
        <Loader2 className="animate-spin" />
      </div>
    );

  return (
    <motion.div
      className="p-8"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      {/* Header */}
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Roster & Employees</h1>
          <p className="text-foreground/60 mt-1">
            Manage personal details, departments, and shifts
          </p>
        </div>
        <Button
          onClick={() => {
            if (showForm) {
              resetForm();
            } else {
              setFormData({
                employee_id: "",
                full_name: "",
                email: "",
                phone: "",
                address: "",
                department: "Operations",
                position: "",
                start_date: "",
                end_date: "",
                shift: "morning",
                status: "active",
              });
              setEditingId(null);
              setValidationError(null);
              setShowForm(true);
            }
          }}
          className="gap-2"
        >
          <motion.div
            whileHover={{ rotate: 90 }}
            transition={{ duration: 0.2 }}
          >
            <Plus className="w-4 h-4" />
          </motion.div>
          Add Employee
        </Button>
      </div>

      {/* Stats */}
      <motion.div
        variants={itemVariants}
        className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8"
      >
        <Card>
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Active Employees
              </p>
              <p className="text-2xl font-bold mt-2">
                {
                  employees.filter((e) => !e.archived && e.status === "active")
                    .length
                }
              </p>
            </div>
            <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center">
              <Users className="h-5 w-5 text-green-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Departments
              </p>
              <p className="text-2xl font-bold mt-2">
                {new Set(employees.map((e) => e.department)).size}
              </p>
            </div>
            <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
              <Building2 className="h-5 w-5 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                On Leave
              </p>
              <p className="text-2xl font-bold mt-2">
                {employees.filter((e) => e.status === "on_leave").length}
              </p>
            </div>
            <div className="h-10 w-10 rounded-full bg-yellow-100 flex items-center justify-center">
              <CalendarDays className="h-5 w-5 text-yellow-600" />
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Search & Filter */}
      <motion.div
        variants={itemVariants}
        className="mb-8 flex gap-4 items-center"
      >
        <div className="flex-1">
          <input
            type="text"
            placeholder="Search by name, address, or department..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-4 py-2 border border-input rounded-lg bg-background focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <Button
          variant={viewArchived ? "default" : "outline"}
          onClick={() => setViewArchived(!viewArchived)}
          className="gap-2"
        >
          {viewArchived ? (
            <ArchiveX className="w-4 h-4" />
          ) : (
            <Archive className="w-4 h-4" />
          )}
          {viewArchived ? "Archived" : "Active"}
        </Button>
      </motion.div>

      {/* Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            variants={formVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="mb-8"
          >
            <Card className="border-primary/20 shadow-lg">
              <CardHeader>
                <CardTitle>
                  {editingId ? "Edit Employee" : "Add New Employee"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {validationError && (
                  <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-md flex items-center gap-2 border border-red-200">
                    <AlertTriangle className="w-4 h-4" />
                    <span className="text-sm">{validationError}</span>
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Personal Info */}
                  <div className="space-y-4">
                    <h3 className="font-semibold text-primary flex items-center gap-2">
                      <Users className="w-4 h-4" /> Personal Details
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="col-span-2">
                        <label className="text-sm font-medium">
                          Full Name *
                        </label>
                        <input
                          type="text"
                          value={formData.full_name}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              full_name: e.target.value,
                            })
                          }
                          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                          placeholder="e.g. Juan dela Cruz"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Email</label>
                        <input
                          type="email"
                          value={formData.email}
                          onChange={(e) =>
                            setFormData({ ...formData, email: e.target.value })
                          }
                          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                          placeholder="juan@mail.com"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Phone</label>
                        <input
                          type="text"
                          value={formData.phone}
                          onChange={(e) =>
                            setFormData({ ...formData, phone: e.target.value })
                          }
                          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                          placeholder="0912..."
                        />
                      </div>
                      <div className="col-span-2">
                        <label className="text-sm font-medium">Address</label>
                        <input
                          type="text"
                          value={formData.address}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              address: e.target.value,
                            })
                          }
                          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                          placeholder="Block 1 Lot 2..."
                        />
                      </div>
                    </div>
                  </div>

                  {/* Work Info */}
                  <div className="space-y-4">
                    <h3 className="font-semibold text-primary flex items-center gap-2">
                      <Building2 className="w-4 h-4" /> Work & Shift
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      {/* Row 1: Employee ID & Department */}
                      <div>
                        <label className="text-sm font-medium">
                          Employee ID *
                        </label>
                        <input
                          type="text"
                          value={formData.employee_id}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              employee_id: e.target.value,
                            })
                          }
                          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                          placeholder="e.g. EMP-2026-001"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">
                          Department
                        </label>
                        <select
                          value={formData.department}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              department: e.target.value,
                            })
                          }
                          className="w-full px-4 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
                        >
                          <option value="Operations">Operations</option>
                          <option value="IT">I.T.</option>
                          <option value="HR">Human Resources</option>
                          <option value="Sales">Sales</option>
                          <option value="Finance">Finance</option>
                          <option value="Admin">Admin</option>
                        </select>
                      </div>

                      {/* Row 2: Position (Full Width) */}
                      <div className="col-span-2">
                        <label className="text-sm font-medium">
                          Position *
                        </label>
                        <input
                          type="text"
                          value={formData.position}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              position: e.target.value,
                            })
                          }
                          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                          placeholder="e.g. Developer"
                        />
                      </div>

                      {/* Row 3: Start Date & End Date */}
                      <div>
                        <label className="text-sm font-medium">
                          Start Date
                        </label>
                        <input
                          type="date"
                          value={formData.start_date}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              start_date: e.target.value,
                            })
                          }
                          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">End Date</label>
                        <input
                          type="date"
                          value={formData.end_date}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              end_date: e.target.value,
                            })
                          }
                          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                      </div>

                      {/* Row 4: Shift & Status */}
                      <div>
                        <label className="text-sm font-medium">Shift</label>
                        <select
                          value={formData.shift}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              shift: e.target.value as any,
                            })
                          }
                          className="w-full px-4 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
                        >
                          <option value="morning">Morning</option>
                          <option value="afternoon">Afternoon</option>
                          <option value="night">Night</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-sm font-medium">Status</label>
                        <select
                          value={formData.status}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              status: e.target.value as any,
                            })
                          }
                          className="w-full px-4 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
                        >
                          <option value="active">Active</option>
                          <option value="inactive">Inactive</option>
                          <option value="on_leave">On Leave</option>
                          <option value="terminated">Terminated</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mt-6 flex gap-2 justify-end">
                  <Button variant="ghost" onClick={resetForm}>
                    Cancel
                  </Button>
                  <Button onClick={handleSave}>
                    {editingId ? "Update Employee" : "Save Employee"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Table */}
      <motion.div variants={itemVariants}>
        <Card>
          <CardContent className="pt-6 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <Button
                      variant="ghost"
                      onClick={() => requestSort("employee_id")}
                      className="px-0 font-bold hover:bg-transparent"
                    >
                      ID {getSortIcon("employee_id")}
                    </Button>
                  </TableHead>
                  <TableHead>
                    <Button
                      variant="ghost"
                      onClick={() => requestSort("full_name")}
                      className="px-0 font-bold hover:bg-transparent"
                    >
                      Name {getSortIcon("full_name")}
                    </Button>
                  </TableHead>
                  <TableHead>
                    <Button
                      variant="ghost"
                      onClick={() => requestSort("department")}
                      className="px-0 font-bold hover:bg-transparent"
                    >
                      Department {getSortIcon("department")}
                    </Button>
                  </TableHead>
                  <TableHead>Contact / Address</TableHead>
                  <TableHead>Shift</TableHead>
                  <TableHead>
                    <Button
                      variant="ghost"
                      onClick={() => requestSort("status")}
                      className="px-0 font-bold hover:bg-transparent"
                    >
                      Status {getSortIcon("status")}
                    </Button>
                  </TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <AnimatePresence>
                  {filteredEmployees.map((emp) => (
                    <motion.tr
                      key={emp.id}
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="border-b hover:bg-muted/50"
                    >
                      <TableCell className="font-mono text-xs font-semibold">
                        {emp.employee_id || "N/A"}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{emp.full_name}</div>
                        <div className="text-xs text-muted-foreground">
                          {emp.position}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-secondary text-secondary-foreground border border-secondary-foreground/20">
                          {emp.department}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1 text-sm">
                          {emp.address && (
                            <div className="flex items-center gap-1 text-muted-foreground">
                              <MapPin className="w-3 h-3" /> {emp.address}
                            </div>
                          )}
                          <div className="flex gap-2">
                            {emp.email && (
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger>
                                    <Mail className="w-3 h-3 text-muted-foreground hover:text-primary transition-colors" />
                                  </TooltipTrigger>
                                  <TooltipContent>{emp.email}</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            )}
                            {emp.phone && (
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger>
                                    <Phone className="w-3 h-3 text-muted-foreground hover:text-primary transition-colors" />
                                  </TooltipTrigger>
                                  <TooltipContent>{emp.phone}</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium border ${getShiftColor(emp.shift)} capitalize`}
                        >
                          {emp.shift}
                        </span>
                        <div className="text-xs text-muted-foreground mt-1">
                          {emp.start_date
                            ? `${emp.start_date} -> ${emp.end_date || "Ongoing"}`
                            : "No dates"}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <select
                            value={emp.status}
                            onChange={(e) =>
                              handleUpdateStatus(emp.id, e.target.value)
                            }
                            className={`px-2 py-1 rounded text-sm font-medium ${getStatusStyle(emp.status, emp.end_date)} cursor-pointer border-0 ring-1 ring-inset ring-gray-200 transition-all hover:ring-gray-300 outline-none`}
                          >
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                            <option value="on_leave">On Leave</option>
                            <option value="terminated">Terminated</option>
                          </select>

                          {/* Warning Icons */}
                          {isEndingSoon(emp.end_date) && (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger>
                                  <AlertCircle className="w-4 h-4 text-yellow-600" />
                                </TooltipTrigger>
                                <TooltipContent>
                                  Contract ending within 30 days
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          )}
                          {emp.status === "inactive" && (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger>
                                  <AlertTriangle className="w-4 h-4 text-red-600" />
                                </TooltipTrigger>
                                <TooltipContent>
                                  Inactive Employee
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(emp)}
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              initiateAction(
                                emp.id,
                                emp.archived ? "unarchive" : "archive",
                              )
                            }
                          >
                            {emp.archived ? (
                              <ArchiveX className="w-4 h-4" />
                            ) : (
                              <Archive className="w-4 h-4" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => initiateAction(emp.id, "delete")}
                          >
                            <Trash2 className="w-4 h-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </motion.div>

      {/* Confirmation Dialog */}
      <AlertDialog
        open={alertConfig.isOpen}
        onOpenChange={(open) =>
          !open && setAlertConfig({ ...alertConfig, isOpen: false })
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="capitalize">
              {alertConfig.type} Employee?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to {alertConfig.type} this employee record?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmAction}
              className={
                alertConfig.type === "delete"
                  ? "bg-destructive text-white hover:bg-destructive/90"
                  : ""
              }
            >
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
}