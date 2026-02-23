"use client";

import { useState, useEffect, useMemo, Fragment } from "react";
import { supabase } from "@/lib/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Plus,
  Clock,
  Archive,
  ArchiveX,
  Edit2,
  Trash2,
  Loader2,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  AlertTriangle,
  AlertCircle,
  Search,
  Check,
  X,
  Users,
  ChevronDown,
  Building2,
  CalendarDays,
  RefreshCw,
  User,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Ban,
  Eraser,
  FileText,
  Printer,
  Tag,
  Briefcase,
  Download,
  Save,
  Coffee, // Added for Break icon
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { motion, Variants, AnimatePresence } from "framer-motion";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { DateRange } from "react-day-picker";
import { cn } from "@/lib/utils";

// --- Constants ---
const DAYS_ORDER = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

// --- Animation Variants ---
const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants: Variants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { type: "spring", stiffness: 100 },
  },
};

const tabVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.2, when: "beforeChildren", staggerChildren: 0.1 },
  },
  exit: { opacity: 0, y: -20, transition: { duration: 0.2 } },
};

const modalVariants: Variants = {
  hidden: { opacity: 0, scale: 0.95, y: "-50%", x: "-50%" },
  visible: { 
    opacity: 1, 
    scale: 1, 
    y: "-50%", 
    x: "-50%",
    transition: { duration: 0.2 } 
  },
  exit: { opacity: 0, scale: 0.95, y: "-50%", transition: { duration: 0.1 } },
};

const backdropVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

// --- Interfaces ---
interface ScheduleEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  duration: string;
  assignee: string;
  status: "pending" | "in-progress" | "completed";
  archived: boolean;
}

interface WorkDays {
  monday: boolean;
  tuesday: boolean;
  wednesday: boolean;
  thursday: boolean;
  friday: boolean;
  saturday: boolean;
  sunday: boolean;
}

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
  roster_type: "weekly" | "fortnightly";
  work_days: WorkDays;
  status: "active" | "inactive" | "on_leave";
  archived: boolean;
}

type AttendanceStatus = "present" | "absent" | "late" | "on_leave";

// New Interface for Break Times
interface BreakRecord {
  id: string; // Unique ID for key mapping (generated client side if new)
  start: string;
  end: string;
}

interface AttendanceRecord {
  id: string;
  employee_id: string;
  date: string;
  status: AttendanceStatus;
  time_in?: string | null;
  time_out?: string | null;
  breaks?: BreakRecord[] | null; // Stores JSON array of breaks
  remarks?: string | null;
}

type Tab = "events" | "roster" | "attendance";

// --- Helper: Get Saved Sort Config ---
const getSavedSortConfig = (key: string, defaultSort: any) => {
  if (typeof window === "undefined") return defaultSort;
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : defaultSort;
  } catch (error) {
    console.error("Error reading sort config from local storage:", error);
    return defaultSort;
  }
};

// --- Helper: Generate simple ID ---
const generateId = () => Math.random().toString(36).substr(2, 9);

export function Scheduling() {
  const [activeTab, setActiveTab] = useState<Tab>("events");

  // Scheduling States
  const [events, setEvents] = useState<ScheduleEvent[]>([]);
  const [eventSearchTerm, setEventSearchTerm] = useState("");
  const [viewArchivedEvents, setViewArchivedEvents] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [showEventForm, setShowEventForm] = useState(false);
  const [eventFormData, setEventFormData] = useState<{
    title: string;
    date: string;
    time: string;
    duration: string;
    assignee: string;
    status: "pending" | "in-progress" | "completed";
  }>({
    title: "",
    date: "",
    time: "",
    duration: "",
    assignee: "",
    status: "pending",
  });

  const getHeaderTitle = () => {
    switch (activeTab) {
      case "events":
        return "Scheduling Management";
      case "roster":
        return "Roster Management";
      case "attendance":
        return "Attendance Management";
      default:
        return "Events Management";
    }
  };
  
  const [eventSortConfig, setEventSortConfig] = useState<{
    key: keyof ScheduleEvent;
    direction: "asc" | "desc";
  }>(() => getSavedSortConfig("scheduling_event_sort", { key: "date", direction: "asc" }));

  const [isAssigneeSelectorOpen, setIsAssigneeSelectorOpen] = useState(false);
  const [assigneeSearchTerm, setAssigneeSearchTerm] = useState("");

  // Roster States
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [rosterSearchTerm, setRosterSearchTerm] = useState("");
  const [viewArchivedRoster, setViewArchivedRoster] = useState(false);
  const [editingRosterId, setEditingRosterId] = useState<string | null>(null);
  const [showRosterForm, setShowRosterForm] = useState(false);
  const [rosterFormData, setRosterFormData] = useState({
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
    roster_type: "weekly" as "weekly" | "fortnightly",
    work_days: {
      monday: false,
      tuesday: false,
      wednesday: false,
      thursday: false,
      friday: false,
      saturday: false,
      sunday: false,
    } as WorkDays,
    status: "active" as "active" | "inactive" | "on_leave",
  });

  const [rosterSortConfig, setRosterSortConfig] = useState<{
    key: keyof Employee;
    direction: "asc" | "desc";
  }>(() => getSavedSortConfig("scheduling_roster_sort", { key: "full_name", direction: "asc" }));

  const [isDepartmentSelectorOpen, setIsDepartmentSelectorOpen] =
    useState(false);
  const [departmentSearchTerm, setDepartmentSearchTerm] = useState("");

  // --- Attendance States ---
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [attendanceRecords, setAttendanceRecords] = useState<
    AttendanceRecord[]
  >([]);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);

  const [attendanceSearchTerm, setAttendanceSearchTerm] = useState("");
  
  const [attendanceSortConfig, setAttendanceSortConfig] = useState<{
    key: "full_name" | "department" | "position";
    direction: "asc" | "desc";
  }>(() => getSavedSortConfig("scheduling_attendance_sort", { key: "full_name", direction: "asc" }));

  const [selectedTool, setSelectedTool] = useState<
    AttendanceStatus | "clear" | null
  >(null);

  const [activeAttendanceCell, setActiveAttendanceCell] = useState<{
    employeeId: string;
    date: string;
    top: number;
    left: number;
  } | null>(null);
  
  // Local state for the attendance form (popover)
  const [attendanceForm, setAttendanceForm] = useState<{
    status: AttendanceStatus;
    timeIn: string;
    timeOut: string;
    breaks: BreakRecord[];
  }>({
    status: "present",
    timeIn: "",
    timeOut: "",
    breaks: []
  });

  const [loading, setLoading] = useState(true);
  const [validationError, setValidationError] = useState<string | null>(null);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [alertConfig, setAlertConfig] = useState<{
    isOpen: boolean;
    ids: string[];
    type: "archive" | "unarchive" | "delete" | null;
  }>({ isOpen: false, ids: [], type: null });

  useEffect(() => {
    localStorage.setItem("scheduling_event_sort", JSON.stringify(eventSortConfig));
  }, [eventSortConfig]);

  useEffect(() => {
    localStorage.setItem("scheduling_roster_sort", JSON.stringify(rosterSortConfig));
  }, [rosterSortConfig]);

  useEffect(() => {
    localStorage.setItem("scheduling_attendance_sort", JSON.stringify(attendanceSortConfig));
  }, [attendanceSortConfig]);


  async function fetchData() {
    setLoading(true);
    const { data: eventData } = await supabase
      .from("events")
      .select("*")
      .order("date");
    if (eventData) setEvents(eventData);

    const { data: employeeData } = await supabase
      .from("employees")
      .select("*")
      .order("full_name", { ascending: true });
    if (employeeData) setEmployees(employeeData);

    setLoading(false);
  }

  async function fetchAttendanceData() {
    setAttendanceLoading(true);
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const startDate = new Date(year, month, 1);
    const endDate = new Date(year, month + 1, 0);
    const startDateStr = startDate.toISOString().split("T")[0];
    const endDateStr = endDate.toISOString().split("T")[0];

    // Ensure we select 'breaks' if it exists in DB. 
    // If the column hasn't been created yet, this might need schema update.
    const { data, error } = await supabase
      .from("attendance")
      .select("*")
      .gte("date", startDateStr)
      .lte("date", endDateStr);

    if (error) console.error("Error fetching attendance:", error);
    if (data) setAttendanceRecords(data);
    setAttendanceLoading(false);
  }

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (activeTab === "attendance") {
      fetchAttendanceData();
    }
  }, [activeTab, currentMonth, employees.length]);

  useEffect(() => {
    setSelectedIds([]);
    setShowEventForm(false);
    setShowRosterForm(false);
    setActiveAttendanceCell(null);
    setSelectedTool(null);
  }, [activeTab]);

  // --- Statistics & Helpers ---
  const isExpired = (endDate: string | null) => {
    if (!endDate) return false;
    const today = new Date().toISOString().split("T")[0];
    return endDate <= today;
  };

  const isEndingSoon = (endDate: string | null) => {
    if (!endDate) return false;
    const today = new Date();
    const target = new Date(endDate);
    const diffTime = target.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays <= 30 && diffDays >= 0;
  };

  const upcomingCount = events.filter(
    (e) => e.status !== "completed" && !e.archived,
  ).length;

  const activeEmployeesCount = employees.filter(
    (e) => !e.archived && e.status === "active",
  ).length;

  const departmentCount = new Set(employees.map((e) => e.department)).size;
  const onLeaveCount = employees.filter((e) => e.status === "on_leave").length;

  const schedulingAlertCount = events.filter((e) => {
    if (e.status === "completed" || e.archived) return false;
    const today = new Date().toISOString().split("T")[0];
    return e.date <= today;
  }).length;

  const rosterAlertCount = employees.filter((e) => {
    if (e.archived) return false;
    const isInactive = e.status === "inactive";
    const endingSoon = isEndingSoon(e.end_date);
    const expired = isExpired(e.end_date);
    return isInactive || endingSoon || expired;
  }).length;

  // --- Scheduling Helpers ---
  const formatTime = (timeString: string) => {
    if (!timeString) return "";
    const [hours, minutes] = timeString.split(":");
    const h = parseInt(hours, 10);
    const ampm = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 || 12;
    return `${h12}:${minutes} ${ampm}`;
  };

  const isDueToday = (dateString: string, status: string) => {
    if (status === "completed") return false;
    const today = new Date().toISOString().split("T")[0];
    return dateString === today;
  };

  const isOverdue = (dateString: string, status: string) => {
    if (status === "completed") return false;
    const today = new Date().toISOString().split("T")[0];
    return dateString < today;
  };

  const resetEventForm = () => {
    setEventFormData({
      title: "",
      date: "",
      time: "",
      duration: "",
      assignee: "",
      status: "pending",
    });
    setEditingEventId(null);
    setShowEventForm(false);
    setValidationError(null);
    setIsAssigneeSelectorOpen(false);
    setAssigneeSearchTerm("");
  };

  const handleEventSubmit = async () => {
    setValidationError(null);

    if (
      !eventFormData.title.trim() ||
      !eventFormData.date ||
      !eventFormData.time
    ) {
      setValidationError("Please fill in all required fields.");
      return;
    }

    const payload = { ...eventFormData };

    if (editingEventId) {
      const { error } = await supabase
        .from("events")
        .update(payload)
        .eq("id", editingEventId);
      if (error) {
        console.error(error);
        setValidationError("Error updating event.");
        return;
      }
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === editingEventId ? { ...ev, ...payload } : ev,
        ),
      );
    } else {
      const { data, error } = await supabase
        .from("events")
        .insert([{ ...payload, archived: false }])
        .select();
      if (error || !data) {
        console.error(error);
        setValidationError("Error creating event.");
        return;
      }
      setEvents((prev) => [...prev, data[0]]);
    }

    resetEventForm();
  };

  const handleEditEvent = (event: ScheduleEvent) => {
    setEventFormData({
      title: event.title || "",
      date: event.date || "",
      time: event.time || "",
      duration: event.duration || "",
      assignee: event.assignee || "",
      status: event.status,
    });
    setEditingEventId(event.id);
    setShowEventForm(true);
    setValidationError(null);
  };

  const handleUpdateEventStatus = async (id: string, newStatus: string) => {
    const { error } = await supabase
      .from("events")
      .update({ status: newStatus })
      .eq("id", id);
    if (error) return console.error(error);
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === id ? { ...ev, status: newStatus as any } : ev,
      ),
    );
  };

  const requestEventSort = (key: keyof ScheduleEvent) => {
    let direction: "asc" | "desc" = "asc";
    if (eventSortConfig.key === key && eventSortConfig.direction === "asc")
      direction = "desc";
    setEventSortConfig({ key, direction });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800 border-green-200";
      case "in-progress":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "pending":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const currentAssignees = useMemo(() => {
    if (!eventFormData.assignee) return [];
    return eventFormData.assignee
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }, [eventFormData.assignee]);

  const toggleAssignee = (name: string) => {
    let newAssignees = [...currentAssignees];
    if (newAssignees.includes(name)) {
      newAssignees = newAssignees.filter((a) => a !== name);
    } else {
      newAssignees.push(name);
    }
    setEventFormData({ ...eventFormData, assignee: newAssignees.join(", ") });
  };

  const handleRemoveAssigneeTag = (name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    toggleAssignee(name);
  };

  const distinctDepartments = useMemo(() => {
    const depts = new Set(
      employees.filter((e) => !e.archived).map((e) => e.department),
    );
    const defaultDepts = [
      "Operations",
      "Sales",
      "HR",
      "Finance",
      "IT",
      "Marketing",
    ];
    defaultDepts.forEach((d) => depts.add(d));

    return Array.from(depts).sort();
  }, [employees]);

  const filteredAssigneeOptions = useMemo(() => {
    const search = assigneeSearchTerm.toLowerCase();
    return {
      departments: distinctDepartments.filter((d) =>
        d.toLowerCase().includes(search),
      ),
      employees: employees
        .filter(
          (e) => !e.archived && e.full_name.toLowerCase().includes(search),
        )
        .sort((a, b) => a.full_name.localeCompare(b.full_name)),
    };
  }, [assigneeSearchTerm, distinctDepartments, employees]);

  const filteredEvents = events
    .filter((ev) => {
      const search = eventSearchTerm.toLowerCase();
      const matchesSearch =
        ev.title.toLowerCase().includes(search) ||
        ev.assignee.toLowerCase().includes(search);
      const matchesArchive = viewArchivedEvents ? ev.archived : !ev.archived;
      return matchesSearch && matchesArchive;
    })
    .sort((a, b) => {
      let aValue: any = a[eventSortConfig.key];
      let bValue: any = b[eventSortConfig.key];
      if (aValue < bValue) return eventSortConfig.direction === "asc" ? -1 : 1;
      if (aValue > bValue) return eventSortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });

  const getSortIcon = (columnKey: string, sortConfig: any) => {
    if (sortConfig.key !== columnKey)
      return <ArrowUpDown className="ml-2 h-4 w-4" />;
    return sortConfig.direction === "asc" ? (
      <ArrowUp className="ml-2 h-4 w-4" />
    ) : (
      <ArrowDown className="ml-2 h-4 w-4" />
    );
  };

  // --- Roster Helpers ---
  const getStatusStyle = (status: string, endDate: string | null) => {
    if (isExpired(endDate)) return "bg-red-100 text-red-800 border-red-200";
    if (isEndingSoon(endDate))
      return "bg-amber-100 text-amber-800 border-amber-200";

    switch (status) {
      case "active":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "inactive":
        return "bg-red-100 text-red-800 border-red-200";
      case "on_leave":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "terminated":
        return "bg-gray-100 text-gray-800 border-gray-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getShiftColor = (shift: string) => {
    switch (shift) {
      case "morning":
        return "bg-amber-100 text-amber-800 border-amber-200";
      case "afternoon":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "night":
        return "bg-indigo-100 text-indigo-800 border-indigo-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const resetRosterForm = () => {
    setRosterFormData({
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
      roster_type: "weekly",
      work_days: {
        monday: false,
        tuesday: false,
        wednesday: false,
        thursday: false,
        friday: false,
        saturday: false,
        sunday: false,
      },
      status: "active",
    });
    setEditingRosterId(null);
    setShowRosterForm(false);
    setValidationError(null);
    setIsDepartmentSelectorOpen(false);
    setDepartmentSearchTerm("");
  };

  const handleRosterSubmit = async () => {
    setValidationError(null);

    if (
      !rosterFormData.employee_id.trim() ||
      !rosterFormData.full_name.trim()
    ) {
      setValidationError("Employee ID and Full Name are required.");
      return;
    }

    const workDaysSelected = Object.values(rosterFormData.work_days).some(
      (day) => day,
    );
    if (!workDaysSelected) {
      setValidationError("Please select at least one work day.");
      return;
    }

    const payload = {
      ...rosterFormData,
      start_date: rosterFormData.start_date || null,
      end_date: rosterFormData.end_date || null,
    };

    if (editingRosterId) {
      const { error } = await supabase
        .from("employees")
        .update(payload)
        .eq("id", editingRosterId);
      if (error) {
        console.error(error);
        setValidationError("Error updating employee.");
        return;
      }
      setEmployees((prev) =>
        prev.map((emp) =>
          emp.id === editingRosterId ? { ...emp, ...payload } : emp,
        ),
      );
    } else {
      const { data, error } = await supabase
        .from("employees")
        .insert([{ ...payload, archived: false }])
        .select();
      if (error || !data) {
        console.error(error);
        setValidationError("Error creating employee.");
        return;
      }
      setEmployees((prev) => [...prev, data[0]]);
    }

    resetRosterForm();
  };

  const handleEditRoster = (emp: Employee) => {
    setRosterFormData({
      employee_id: emp.employee_id || "",
      full_name: emp.full_name || "",
      email: emp.email || "",
      phone: emp.phone || "",
      address: emp.address || "",
      department: emp.department || "",
      position: emp.position || "",
      start_date: emp.start_date || "",
      end_date: emp.end_date || "",
      shift: emp.shift || "morning",
      roster_type: emp.roster_type || "weekly",
      work_days: emp.work_days || {
        monday: false,
        tuesday: false,
        wednesday: false,
        thursday: false,
        friday: false,
        saturday: false,
        sunday: false,
      },
      status: emp.status || "active",
    });
    setEditingRosterId(emp.id);
    setShowRosterForm(true);
    setValidationError(null);
  };

  const handleUpdateRosterStatus = async (id: string, newStatus: string) => {
    const { error } = await supabase
      .from("employees")
      .update({ status: newStatus })
      .eq("id", id);
    if (error) return console.error(error);
    setEmployees((prev) =>
      prev.map((emp) =>
        emp.id === id ? { ...emp, status: newStatus as any } : emp,
      ),
    );
  };

  const requestRosterSort = (key: keyof Employee) => {
    let direction: "asc" | "desc" = "asc";
    if (rosterSortConfig.key === key && rosterSortConfig.direction === "asc")
      direction = "desc";
    setRosterSortConfig({ key, direction });
  };

  const filteredEmployees = employees
    .filter((emp) => {
      const search = rosterSearchTerm.toLowerCase();
      const matchesSearch =
        emp.full_name.toLowerCase().includes(search) ||
        emp.employee_id.toLowerCase().includes(search) ||
        emp.department.toLowerCase().includes(search) ||
        emp.position.toLowerCase().includes(search);
      const matchesArchive = viewArchivedRoster ? emp.archived : !emp.archived;
      return matchesSearch && matchesArchive;
    })
    .sort((a, b) => {
      let aValue: any = a[rosterSortConfig.key];
      let bValue: any = b[rosterSortConfig.key];
      if (aValue < bValue) return rosterSortConfig.direction === "asc" ? -1 : 1;
      if (aValue > bValue) return rosterSortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });

  // --- Attendance Helpers ---
  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const days = new Date(year, month + 1, 0).getDate();
    const daysArray = [];
    for (let i = 1; i <= days; i++) {
      daysArray.push(new Date(year, month, i));
    }
    return daysArray;
  };

  // UPDATED: Use local time construction to prevent timezone shift bugs
  const formatYmd = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const handlePrevMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1),
    );
  };

  const handleNextMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1),
    );
  };

  const getAttendanceStatusStyle = (status: AttendanceStatus | undefined) => {
    if (!status) return "";
    switch (status) {
      case "present":
        return "bg-green-100 text-green-800 border-green-200";
      case "absent":
        return "bg-red-100 text-red-800 border-red-200";
      case "late":
        return "bg-amber-100 text-amber-800 border-amber-200";
      case "on_leave":
        return "bg-blue-100 text-blue-800 border-blue-200";
      default:
        return "";
    }
  };

  const getStatusIcon = (status: AttendanceStatus | undefined) => {
    if (!status) return null;
    switch (status) {
      case "present":
        return <Check className="w-4 h-4" />;
      case "absent":
        return <X className="w-4 h-4" />;
      case "late":
        return <Clock className="w-4 h-4" />;
      case "on_leave":
        return <CalendarDays className="w-4 h-4" />;
      default:
        return null;
    }
  };

  const isWorkDay = (emp: Employee, date: Date) => {
    const dayName = date
      .toLocaleDateString("en-US", { weekday: "long" })
      .toLowerCase();
    // @ts-ignore
    return emp.work_days?.[dayName] === true;
  };

  const attendanceMap = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    attendanceRecords.forEach((record) => {
      map.set(`${record.employee_id}-${record.date}`, record);
    });
    return map;
  }, [attendanceRecords]);

  // Sync Form State when opening a cell
  useEffect(() => {
    if (activeAttendanceCell) {
      const record = attendanceMap.get(
        `${activeAttendanceCell.employeeId}-${activeAttendanceCell.date}`
      );
      
      // Ensure breaks is an array if present, else empty
      const existingBreaks = Array.isArray(record?.breaks) ? record.breaks : [];

      setAttendanceForm({
        status: record?.status || "present",
        timeIn: record?.time_in || "",
        timeOut: record?.time_out || "",
        breaks: existingBreaks,
      });
    }
  }, [activeAttendanceCell, attendanceMap]);

  // --- Break Logic Handlers ---
  const handleAddBreak = () => {
    setAttendanceForm((prev) => ({
      ...prev,
      breaks: [...prev.breaks, { id: generateId(), start: "", end: "" }],
    }));
  };

  const handleRemoveBreak = (breakId: string) => {
    setAttendanceForm((prev) => ({
      ...prev,
      breaks: prev.breaks.filter((b) => b.id !== breakId),
    }));
  };

  const handleUpdateBreak = (breakId: string, field: "start" | "end", value: string) => {
    setAttendanceForm((prev) => ({
      ...prev,
      breaks: prev.breaks.map((b) =>
        b.id === breakId ? { ...b, [field]: value } : b
      ),
    }));
  };

  const handleAttendanceClick = (
    e: React.MouseEvent,
    employeeId: string,
    date: string,
  ) => {
    if (selectedTool) {
      if (selectedTool === "clear") {
        removeAttendanceStatus(employeeId, date);
      } else {
        // When using tool, default times are null or we could set defaults
        saveAttendanceRecord(employeeId, date, selectedTool, null, null, null);
      }
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    setActiveAttendanceCell({
      employeeId,
      date,
      // Use viewport coordinates for fixed positioning logic
      top: rect.top, 
      left: rect.left,
    });
  };

  const removeAttendanceStatus = async (employeeId: string, date: string) => {
    setAttendanceLoading(true);
    const { error } = await supabase
      .from("attendance")
      .delete()
      .match({ employee_id: employeeId, date: date });

    if (error) {
      console.error("Error deleting attendance", error);
    } else {
      await fetchAttendanceData();
    }
    setAttendanceLoading(false);
  };

  const saveAttendanceRecord = async (
    employeeId: string,
    date: string,
    status: AttendanceStatus,
    timeIn: string | null,
    timeOut: string | null,
    breaks: BreakRecord[] | null
  ) => {
    setAttendanceLoading(true);
    
    // Clean up empty strings to null for DB
    const cleanedTimeIn = timeIn === "" ? null : timeIn;
    const cleanedTimeOut = timeOut === "" ? null : timeOut;

    // We store breaks as JSONB. Ensure it's null if empty array to keep DB clean, 
    // or just store the array. Storing array is usually safer for consistency.
    const breaksPayload = breaks && breaks.length > 0 ? breaks : null;

    const { error } = await supabase.from("attendance").upsert(
      {
        employee_id: employeeId,
        date: date,
        status: status,
        time_in: cleanedTimeIn,
        time_out: cleanedTimeOut,
        breaks: breaksPayload,
      },
      { onConflict: "employee_id, date" },
    );

    if (error) {
      console.error("Error updating attendance:", error);
    } else {
      await fetchAttendanceData();
    }
    setAttendanceLoading(false);
  };

  const handleSaveForm = async () => {
    if (!activeAttendanceCell) return;
    await saveAttendanceRecord(
      activeAttendanceCell.employeeId,
      activeAttendanceCell.date,
      attendanceForm.status,
      attendanceForm.timeIn,
      attendanceForm.timeOut,
      attendanceForm.breaks
    );
    setActiveAttendanceCell(null);
  };

  const handleAttendanceSort = () => {
    let direction: "asc" | "desc" = "asc";
    if (
      attendanceSortConfig.key === "full_name" &&
      attendanceSortConfig.direction === "asc"
    ) {
      direction = "desc";
    }
    setAttendanceSortConfig({ key: "full_name", direction });
  };

  const filteredAttendanceEmployees = useMemo(() => {
    return employees
      .filter((e) => {
        if (e.archived || e.status !== "active") return false;
        const search = attendanceSearchTerm.toLowerCase();
        return (
          e.full_name.toLowerCase().includes(search) ||
          e.department.toLowerCase().includes(search) ||
          e.position.toLowerCase().includes(search)
        );
      })
      .sort((a, b) => {
        const key = attendanceSortConfig.key;
        if (attendanceSortConfig.direction === "asc") {
          return a[key].localeCompare(b[key]);
        } else {
          return b[key].localeCompare(a[key]);
        }
      });
  }, [employees, attendanceSearchTerm, attendanceSortConfig]);

  const daysInCurrentMonth = useMemo(
    () => getDaysInMonth(currentMonth),
    [currentMonth],
  );

  const handleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const handleSelectAll = (ids: string[]) => {
    setSelectedIds(ids);
  };

  const handleUnselectAll = () => {
    setSelectedIds([]);
  };

  const initiateAction = (
    ids: string[],
    type: "archive" | "unarchive" | "delete",
  ) => {
    setAlertConfig({ isOpen: true, ids, type });
  };

  const handleConfirmAction = async () => {
    const { ids, type } = alertConfig;
    if (ids.length === 0 || !type) return;

    let table = "";
    let setState: any;

    if (activeTab === "events") {
      table = "events";
      setState = setEvents;
    } else if (activeTab === "roster") {
      table = "employees";
      setState = setEmployees;
    } else {
      setAlertConfig({ isOpen: false, ids: [], type: null });
      return;
    }

    if (type === "delete") {
      const { error } = await supabase.from(table).delete().in("id", ids);
      if (error) return console.error(error);
      setState((prev: any) =>
        prev.filter((item: any) => !ids.includes(item.id)),
      );
    } else {
      const archived = type === "archive";
      const { error } = await supabase
        .from(table)
        .update({ archived })
        .in("id", ids);
      if (error) return console.error(error);
      setState((prev: any) =>
        prev.map((item: any) =>
          ids.includes(item.id) ? { ...item, archived } : item,
        ),
      );
    }

    setAlertConfig({ isOpen: false, ids: [], type: null });
    setSelectedIds([]);
  };

  const handleAddButton = () => {
    if (activeTab === "events") {
      resetEventForm();
      setShowEventForm(true);
    } else if (activeTab === "roster") {
      resetRosterForm();
      setShowRosterForm(true);
    }
  };

  let lastDepartment = "";

  if (loading)
    return (
      <div className="p-8 flex justify-center">
        <Loader2 className="animate-spin" />
      </div>
    );

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="p-8 relative"
    >
      {/* 1. Header Row */}
      <div className="mb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">
            {getHeaderTitle()}
          </h1>
        </div>
        {activeTab !== "attendance" && (
          <Button onClick={handleAddButton} className="gap-2">
            <Plus className="w-4 h-4" />
            New {activeTab === "events" ? "Event" : "Employee"}
          </Button>
        )}
      </div>

      {/* 2. Tabs Row */}
      <div className="mb-8 flex gap-4 border-b border-border overflow-x-auto">
        <button
          onClick={() => setActiveTab("events")}
          className={`pb-3 px-2 font-medium transition-colors flex items-center whitespace-nowrap ${
            activeTab === "events"
              ? "border-b-2 border-primary text-primary"
              : "text-foreground/60 hover:text-foreground"
          }`}
        >
          <Clock className="w-4 h-4 inline mr-2" />
          Events
          {schedulingAlertCount > 0 && (
            <span className="ml-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-100 text-xs font-bold text-red-600">
              {schedulingAlertCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab("roster")}
          className={`pb-3 px-2 font-medium transition-colors flex items-center whitespace-nowrap ${
            activeTab === "roster"
              ? "border-b-2 border-primary text-primary"
              : "text-foreground/60 hover:text-foreground"
          }`}
        >
          <Users className="w-4 h-4 inline mr-2" />
          Roster
          {rosterAlertCount > 0 && (
            <span className="ml-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-100 text-xs font-bold text-red-600">
              {rosterAlertCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab("attendance")}
          className={`pb-3 px-2 font-medium transition-colors flex items-center whitespace-nowrap ${
            activeTab === "attendance"
              ? "border-b-2 border-primary text-primary"
              : "text-foreground/60 hover:text-foreground"
          }`}
        >
          <CalendarIcon className="w-4 h-4 inline mr-2" />
          Attendance
        </button>
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        {/* ... (Events and Roster Tab content remains unchanged) ... */}
        {activeTab === "events" && (
            <motion.div
            key="events"
            variants={tabVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            {/* 3. Stats Row */}
            <motion.div variants={itemVariants} className="mb-6">
              <Card>
                <CardContent className="px-4 py-0.1 flex items-center justify-between">
                  <div className="flex flex-col justify-center">
                    <p className="text-xs font-medium text-muted-foreground leading-tight">
                      Upcoming Events
                    </p>
                    <p className="text-lg font-bold leading-none mt-0.5">
                      {upcomingCount}
                    </p>
                  </div>
                  <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center">
                    <Clock className="h-3 w-3 text-primary" />
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* 4. Search & Filter Row */}
            <motion.div
              variants={itemVariants}
              className="mb-6 flex flex-col md:flex-row gap-4 items-center"
            >
              <div className="relative flex-1 w-full">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search events..."
                  value={eventSearchTerm}
                  onChange={(e) => setEventSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border rounded-lg bg-background"
                />
              </div>
              <div className="flex gap-2 w-full md:w-auto">
                <Button
                  variant={viewArchivedEvents ? "default" : "outline"}
                  onClick={() => setViewArchivedEvents(!viewArchivedEvents)}
                  className="gap-2 flex-1 md:flex-none"
                >
                  <Archive className="w-4 h-4" />
                  {viewArchivedEvents ? "Archived" : "Archive"}
                </Button>
              </div>
            </motion.div>

            {/* 6. Events Table Container */}
            <motion.div variants={itemVariants} className="space-y-4">
              {/* Table Toolbar */}
              <div className="flex flex-col md:flex-row gap-4 justify-between items-center bg-muted/30 p-2 rounded-lg border">
                <div className="flex items-center gap-2">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={fetchData}
                        >
                          <RefreshCw className="w-4 h-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Refresh Table</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>

                {selectedIds.length > 0 && (
                  <div className="flex items-center gap-2 animate-in fade-in slide-in-from-right-4 duration-300">
                    <span className="text-sm text-muted-foreground mr-2">
                      {selectedIds.length} Selected
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        initiateAction(
                          selectedIds,
                          viewArchivedEvents ? "unarchive" : "archive",
                        )
                      }
                      className="gap-2"
                    >
                      {viewArchivedEvents ? (
                        <>
                          <ArchiveX className="w-4 h-4" /> Unarchive Selected
                        </>
                      ) : (
                        <>
                          <Archive className="w-4 h-4" /> Archive Selected
                        </>
                      )}
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => initiateAction(selectedIds, "delete")}
                      className="gap-2"
                    >
                      <Trash2 className="w-4 h-4" /> Delete Selected
                    </Button>
                  </div>
                )}
              </div>

              <Card>
                <CardContent className="pt-6 overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12.5">
                          <input
                            type="checkbox"
                            className="accent-primary h-4 w-4 rounded border-gray-300"
                            checked={
                              filteredEvents.length > 0 &&
                              selectedIds.length === filteredEvents.length
                            }
                            onChange={() => {
                              if (
                                selectedIds.length === filteredEvents.length
                              ) {
                                handleUnselectAll();
                              } else {
                                handleSelectAll(
                                  filteredEvents.map((e) => e.id),
                                );
                              }
                            }}
                          />
                        </TableHead>
                        <TableHead>
                          <Button
                            variant="ghost"
                            onClick={() => requestEventSort("title")}
                            className="px-0 font-bold flex items-center hover:bg-transparent"
                          >
                            Event {getSortIcon("title", eventSortConfig)}
                          </Button>
                        </TableHead>
                        <TableHead>
                          <Button
                            variant="ghost"
                            onClick={() => requestEventSort("date")}
                            className="px-0 font-bold flex items-center hover:bg-transparent"
                          >
                            Date {getSortIcon("date", eventSortConfig)}
                          </Button>
                        </TableHead>
                        <TableHead className="font-bold">Time</TableHead>
                        <TableHead className="font-bold">Duration</TableHead>
                        <TableHead className="font-bold">Attendees</TableHead>
                        <TableHead>
                          <Button
                            variant="ghost"
                            onClick={() => requestEventSort("status")}
                            className="px-0 font-bold flex items-center hover:bg-transparent"
                          >
                            Status {getSortIcon("status", eventSortConfig)}
                          </Button>
                        </TableHead>
                        <TableHead className="font-bold">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <AnimatePresence mode="popLayout">
                        {filteredEvents.map((event) => (
                          <motion.tr
                            key={event.id}
                            layout
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{
                              opacity: 0,
                              scale: 0.95,
                              transition: { duration: 0.2 },
                            }}
                            transition={{ layout: { duration: 0.3 } }}
                            className={`border-b transition-colors ${selectedIds.includes(event.id) ? "bg-primary/5 hover:bg-primary/10" : "hover:bg-muted/50"}`}
                          >
                            <TableCell>
                              <input
                                type="checkbox"
                                className="accent-primary h-4 w-4 rounded border-gray-300"
                                checked={selectedIds.includes(event.id)}
                                onChange={() => handleSelect(event.id)}
                              />
                            </TableCell>
                            <TableCell>
                              <div className="font-medium">{event.title}</div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <span className="font-medium">
                                  {new Date(event.date).toLocaleDateString(
                                    "en-US",
                                    {
                                      month: "short",
                                      day: "numeric",
                                      year: "numeric",
                                    },
                                  )}
                                </span>
                                {isDueToday(event.date, event.status) && (
                                  <TooltipProvider>
                                    <Tooltip>
                                      <TooltipTrigger>
                                        <AlertTriangle className="w-4 h-4 text-amber-600" />
                                      </TooltipTrigger>
                                      <TooltipContent>
                                        <p>Due Today</p>
                                      </TooltipContent>
                                    </Tooltip>
                                  </TooltipProvider>
                                )}
                                {isOverdue(event.date, event.status) && (
                                  <TooltipProvider>
                                    <Tooltip>
                                      <TooltipTrigger>
                                        <AlertCircle className="w-4 h-4 text-red-600" />
                                      </TooltipTrigger>
                                      <TooltipContent>
                                        <p>Overdue</p>
                                      </TooltipContent>
                                    </Tooltip>
                                  </TooltipProvider>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <span className="text-sm">
                                {formatTime(event.time)}
                              </span>
                            </TableCell>
                            <TableCell>
                              <span className="text-sm text-muted-foreground">
                                {event.duration || "—"}
                              </span>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-1 max-w-50">
                                {event.assignee ? (
                                  event.assignee
                                    .split(",")
                                    .map((a) => a.trim())
                                    .map((name, idx) => (
                                      <span
                                        key={idx}
                                        className="px-2 py-1 bg-secondary text-secondary-foreground rounded-md text-xs truncate max-w-full"
                                      >
                                        {name}
                                      </span>
                                    ))
                                ) : (
                                  <span className="text-sm text-muted-foreground">
                                    Unassigned
                                  </span>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <select
                                value={event.status}
                                onChange={(e) =>
                                  handleUpdateEventStatus(
                                    event.id,
                                    e.target.value,
                                  )
                                }
                                className={`px-2 py-1 rounded text-sm ${getStatusColor(event.status)} cursor-pointer border-0 ring-1 ring-inset ring-gray-200 transition-all hover:ring-gray-300`}
                              >
                                <option value="pending">Pending</option>
                                <option value="in-progress">In Progress</option>
                                <option value="completed">Completed</option>
                              </select>
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => handleEditEvent(event)}
                                      >
                                        <Edit2 className="w-4 h-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      <p>Edit Event</p>
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>

                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() =>
                                          initiateAction(
                                            [event.id],
                                            event.archived
                                              ? "unarchive"
                                              : "archive",
                                          )
                                        }
                                      >
                                        {event.archived ? (
                                          <ArchiveX className="w-4 h-4" />
                                        ) : (
                                          <Archive className="w-4 h-4" />
                                        )}
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      <p>
                                        {event.archived
                                          ? "Unarchive"
                                          : "Archive"}
                                      </p>
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>

                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() =>
                                          initiateAction([event.id], "delete")
                                        }
                                      >
                                        <Trash2 className="w-4 h-4 text-destructive" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      <p>Delete Event</p>
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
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
          </motion.div>
        )}

        {activeTab === "roster" && (
            <motion.div
            key="roster"
            variants={tabVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            {/* 3. Summary Cards */}
            <motion.div
              variants={itemVariants}
              className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6"
            >
              <Card>
                <CardContent className="px-4 py-0.1 flex items-center justify-between">
                  <div className="flex flex-col justify-center">
                    <p className="text-xs font-medium text-muted-foreground leading-tight">
                      Active Employees
                    </p>
                    <p className="text-lg font-bold leading-none mt-0.5">
                      {activeEmployeesCount}
                    </p>
                  </div>
                  <div className="h-6 w-6 rounded-full bg-green-100 flex items-center justify-center">
                    <Users className="h-3 w-3 text-green-600" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="px-4 py-0.1 flex items-center justify-between">
                  <div className="flex flex-col justify-center">
                    <p className="text-xs font-medium text-muted-foreground leading-tight">
                      Departments
                    </p>
                    <p className="text-lg font-bold leading-none mt-0.5">
                      {departmentCount}
                    </p>
                  </div>
                  <div className="h-6 w-6 rounded-full bg-blue-100 flex items-center justify-center">
                    <Building2 className="h-3 w-3 text-blue-600" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="px-4 py-0.1 flex items-center justify-between">
                  <div className="flex flex-col justify-center">
                    <p className="text-xs font-medium text-muted-foreground leading-tight">
                      On Leave
                    </p>
                    <p className="text-lg font-bold leading-none mt-0.5">
                      {onLeaveCount}
                    </p>
                  </div>
                  <div className="h-6 w-6 rounded-full bg-yellow-100 flex items-center justify-center">
                    <CalendarDays className="h-3 w-3 text-yellow-600" />
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* 4. Search & Filter Row */}
            <motion.div
              variants={itemVariants}
              className="mb-6 flex flex-col md:flex-row gap-4 items-center"
            >
              <div className="relative flex-1 w-full">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search employees..."
                  value={rosterSearchTerm}
                  onChange={(e) => setRosterSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border rounded-lg bg-background"
                />
              </div>
              <div className="flex gap-2 w-full md:w-auto">
                <Button
                  variant={viewArchivedRoster ? "default" : "outline"}
                  onClick={() => setViewArchivedRoster(!viewArchivedRoster)}
                  className="gap-2 flex-1 md:flex-none"
                >
                  <Archive className="w-4 h-4" />
                  {viewArchivedRoster ? "Archived" : "Archive"}
                </Button>
              </div>
            </motion.div>

            {/* 6. Employees Table Container */}
            <motion.div variants={itemVariants} className="space-y-4">
              {/* Table Toolbar */}
              <div className="flex flex-col md:flex-row gap-4 justify-between items-center bg-muted/30 p-2 rounded-lg border">
                <div className="flex items-center gap-2">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={fetchData}
                        >
                          <RefreshCw className="w-4 h-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Refresh Table</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>

                {selectedIds.length > 0 && (
                  <div className="flex items-center gap-2 animate-in fade-in slide-in-from-right-4 duration-300">
                    <span className="text-sm text-muted-foreground mr-2">
                      {selectedIds.length} Selected
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        initiateAction(
                          selectedIds,
                          viewArchivedRoster ? "unarchive" : "archive",
                        )
                      }
                      className="gap-2"
                    >
                      {viewArchivedRoster ? (
                        <>
                          <ArchiveX className="w-4 h-4" /> Unarchive Selected
                        </>
                      ) : (
                        <>
                          <Archive className="w-4 h-4" /> Archive Selected
                        </>
                      )}
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => initiateAction(selectedIds, "delete")}
                      className="gap-2"
                    >
                      <Trash2 className="w-4 h-4" /> Delete Selected
                    </Button>
                  </div>
                )}
              </div>

              <Card>
                <CardContent className="pt-6 overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12.5">
                          <input
                            type="checkbox"
                            className="accent-primary h-4 w-4 rounded border-gray-300"
                            checked={
                              filteredEmployees.length > 0 &&
                              selectedIds.length === filteredEmployees.length
                            }
                            onChange={() => {
                              if (
                                selectedIds.length === filteredEmployees.length
                              ) {
                                handleUnselectAll();
                              } else {
                                handleSelectAll(
                                  filteredEmployees.map((e) => e.id),
                                );
                              }
                            }}
                          />
                        </TableHead>
                        <TableHead>
                          <Button
                            variant="ghost"
                            onClick={() => requestRosterSort("employee_id")}
                            className="px-0 font-bold flex items-center hover:bg-transparent"
                          >
                            ID {getSortIcon("employee_id", rosterSortConfig)}
                          </Button>
                        </TableHead>
                        <TableHead>
                          <Button
                            variant="ghost"
                            onClick={() => requestRosterSort("full_name")}
                            className="px-0 font-bold flex items-center hover:bg-transparent"
                          >
                            Name {getSortIcon("full_name", rosterSortConfig)}
                          </Button>
                        </TableHead>
                        <TableHead>
                          <Button
                            variant="ghost"
                            onClick={() => requestRosterSort("department")}
                            className="px-0 font-bold flex items-center hover:bg-transparent"
                          >
                            Department{" "}
                            {getSortIcon("department", rosterSortConfig)}
                          </Button>
                        </TableHead>
                        <TableHead className="font-bold">Work Info</TableHead>
                        <TableHead className="font-bold">Shift</TableHead>
                        <TableHead>
                          <Button
                            variant="ghost"
                            onClick={() => requestRosterSort("status")}
                            className="px-0 font-bold flex items-center hover:bg-transparent"
                          >
                            Status {getSortIcon("status", rosterSortConfig)}
                          </Button>
                        </TableHead>
                        <TableHead className="font-bold">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <AnimatePresence mode="popLayout">
                        {filteredEmployees.map((emp) => {
                          const isDepartmentSort =
                            rosterSortConfig.key === "department";
                          const showDivider =
                            isDepartmentSort &&
                            emp.department !== lastDepartment;
                          if (isDepartmentSort) lastDepartment = emp.department;

                          return (
                            <Fragment key={emp.id}>
                              {showDivider && (
                                <TableRow className="bg-muted/50 hover:bg-muted/50">
                                  <TableCell colSpan={8} className="py-3">
                                    <div className="flex items-center gap-3">
                                      <div className="flex items-center gap-2 font-bold text-primary">
                                        <Building2 className="w-4 h-4" />
                                        {emp.department}
                                      </div>
                                      <div className="h-px bg-border flex-1 opacity-50" />
                                    </div>
                                  </TableCell>
                                </TableRow>
                              )}
                              <motion.tr
                                layout
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{
                                  opacity: 0,
                                  scale: 0.95,
                                  transition: { duration: 0.2 },
                                }}
                                transition={{ layout: { duration: 0.3 } }}
                                className={`border-b transition-colors ${selectedIds.includes(emp.id) ? "bg-primary/5 hover:bg-primary/10" : "hover:bg-muted/50"}`}
                              >
                                <TableCell>
                                  <input
                                    type="checkbox"
                                    className="accent-primary h-4 w-4 rounded border-gray-300"
                                    checked={selectedIds.includes(emp.id)}
                                    onChange={() => handleSelect(emp.id)}
                                  />
                                </TableCell>
                                <TableCell className="font-mono text-xs font-semibold">
                                  {emp.employee_id || "N/A"}
                                </TableCell>
                                <TableCell>
                                  <div className="font-medium">
                                    {emp.full_name}
                                  </div>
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
                                  <div className="flex flex-col gap-1 text-xs">
                                    <div className="font-medium capitalize text-foreground/80">
                                      {emp.roster_type || "Weekly"}
                                    </div>
                                    <div className="text-muted-foreground">
                                      {emp.work_days
                                        ? DAYS_ORDER.filter(
                                            (d) => emp.work_days[d],
                                          )
                                            .map((d) =>
                                              d.slice(0, 3).toUpperCase(),
                                            )
                                            .join(", ")
                                        : "—"}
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
                                      ? `${emp.start_date} → ${emp.end_date || "Ongoing"}`
                                      : "No dates"}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <div className="flex items-center gap-2">
                                    <select
                                      value={emp.status}
                                      onChange={(e) =>
                                        handleUpdateRosterStatus(
                                          emp.id,
                                          e.target.value,
                                        )
                                      }
                                      className={`px-2 py-1 rounded text-sm ${getStatusStyle(emp.status, emp.end_date)} cursor-pointer border-0 ring-1 ring-inset ring-gray-200`}
                                    >
                                      <option value="active">Active</option>
                                      <option value="inactive">Inactive</option>
                                      <option value="on_leave">On Leave</option>
                                      <option value="terminated">
                                        Terminated
                                      </option>
                                    </select>

                                    {/* Expiry Warning */}
                                    {isExpired(emp.end_date) && (
                                      <TooltipProvider>
                                        <Tooltip>
                                          <TooltipTrigger>
                                            <AlertCircle className="w-4 h-4 text-red-600" />
                                          </TooltipTrigger>
                                          <TooltipContent>
                                            <p>Contract ended or ends today</p>
                                          </TooltipContent>
                                        </Tooltip>
                                      </TooltipProvider>
                                    )}

                                    {/* Ending Soon Warning (Only if not expired) */}
                                    {!isExpired(emp.end_date) &&
                                      isEndingSoon(emp.end_date) && (
                                        <TooltipProvider>
                                          <Tooltip>
                                            <TooltipTrigger>
                                              <AlertCircle className="w-4 h-4 text-yellow-600" />
                                            </TooltipTrigger>
                                            <TooltipContent>
                                              <p>
                                                Contract ending within 30 days
                                              </p>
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
                                    {/* ADDED: Tooltips for Roster Actions */}
                                    <TooltipProvider>
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() =>
                                              handleEditRoster(emp)
                                            }
                                          >
                                            <Edit2 className="w-4 h-4" />
                                          </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                          <p>Edit Employee</p>
                                        </TooltipContent>
                                      </Tooltip>
                                    </TooltipProvider>

                                    <TooltipProvider>
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() =>
                                              initiateAction(
                                                [emp.id],
                                                emp.archived
                                                  ? "unarchive"
                                                  : "archive",
                                              )
                                            }
                                          >
                                            {emp.archived ? (
                                              <ArchiveX className="w-4 h-4" />
                                            ) : (
                                              <Archive className="w-4 h-4" />
                                            )}
                                          </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                          <p>
                                            {emp.archived
                                              ? "Unarchive Employee"
                                              : "Archive Employee"}
                                          </p>
                                        </TooltipContent>
                                      </Tooltip>
                                    </TooltipProvider>

                                    <TooltipProvider>
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() =>
                                              initiateAction([emp.id], "delete")
                                            }
                                          >
                                            <Trash2 className="w-4 h-4 text-destructive" />
                                          </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                          <p>Delete Employee</p>
                                        </TooltipContent>
                                      </Tooltip>
                                    </TooltipProvider>
                                  </div>
                                </TableCell>
                              </motion.tr>
                            </Fragment>
                          );
                        })}
                      </AnimatePresence>
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Attendance Tab Content */}
      <AnimatePresence mode="wait">
        {activeTab === "attendance" && (
          <motion.div
            key="attendance"
            variants={tabVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            {/* 1. New Search Bar (Full Row, Clean) */}
            <div className="mb-4 relative w-full">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search Employee, Position or Department..."
                value={attendanceSearchTerm}
                onChange={(e) => setAttendanceSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border rounded-lg bg-background text-sm"
              />
            </div>

            {/* 2. Action Bar */}
            <div className="mb-6 flex flex-col md:flex-row justify-between items-center gap-4 bg-muted/20 p-3 rounded-lg border">
              {/* Left Side: Refresh + Month Controls + Generate Report */}
              <div className="flex items-center gap-4">
                {/* Refresh Button */}
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        size="icon"
                        className="mr-2"
                        onClick={() => {
                          fetchAttendanceData();
                          fetchData();
                        }}
                      >
                        <RefreshCw className="w-4 h-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Refresh Data</TooltipContent>
                  </Tooltip>
                </TooltipProvider>

                {/* Month Controls */}
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={handlePrevMonth}
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Previous Month</TooltipContent>
                  </Tooltip>
                </TooltipProvider>

                <h2 className="text-xl font-semibold min-w-50 text-center flex items-center justify-center gap-2">
                  <CalendarIcon className="w-5 h-5 text-muted-foreground" />
                  {currentMonth.toLocaleDateString("en-US", {
                    month: "long",
                    year: "numeric",
                  })}
                </h2>

                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={handleNextMonth}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Next Month</TooltipContent>
                  </Tooltip>
                </TooltipProvider>

                {/* Generate Report Button */}
                <div className="ml-2 pl-4 border-l">
                  <Button
                    onClick={() => setShowReportModal(true)}
                    className="gap-2 bg-slate-800 hover:bg-slate-700 text-white"
                  >
                    <FileText className="w-4 h-4" />
                    Generate Report
                  </Button>
                </div>
              </div>

              {/* Status Selection Toolbar */}
              <div className="flex gap-2 overflow-x-auto pb-1 max-w-full">
                {[
                  {
                    label: "Present",
                    value: "present",
                    icon: Check,
                    color: "bg-green-100 text-green-800 border-green-200",
                    tooltip: "Mark as Present",
                  },
                  {
                    label: "Absent",
                    value: "absent",
                    icon: X,
                    color: "bg-red-100 text-red-800 border-red-200",
                    tooltip: "Mark as Absent",
                  },
                  {
                    label: "Late",
                    value: "late",
                    icon: Clock,
                    color: "bg-amber-100 text-amber-800 border-amber-200",
                    tooltip: "Mark as Late",
                  },
                  {
                    label: "On Leave",
                    value: "on_leave",
                    icon: CalendarDays,
                    color: "bg-blue-100 text-blue-800 border-blue-200",
                    tooltip: "Mark as On Leave",
                  },
                  {
                    label: "Clear",
                    value: "clear",
                    icon: Eraser,
                    color:
                      "bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-200",
                    tooltip: "Clear Status",
                  },
                ].map((option) => {
                  const Icon = option.icon;
                  const isSelected = selectedTool === option.value;
                  return (
                    <TooltipProvider key={option.value}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            onClick={() =>
                              setSelectedTool(
                                isSelected
                                  ? null
                                  : (option.value as AttendanceStatus),
                              )
                            }
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all text-sm font-medium ${
                              isSelected
                                ? `${option.color} ring-primary`
                                : "bg-background border-border text-muted-foreground hover:bg-muted"
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                            {option.label}
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>{option.tooltip}</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  );
                })}
              </div>
            </div>

            {/* Attendance Table Grid */}
            <Card>
              <CardContent className="pt-6 overflow-x-auto">
                {attendanceLoading ? (
                  <div className="p-12 flex flex-col items-center justify-center text-muted-foreground">
                    <Loader2 className="animate-spin h-8 w-8 mb-2 text-primary" />
                    <p className="text-sm">Loading attendance records...</p>
                  </div>
                ) : (
                  <div
                    className={`min-w-max ${selectedTool ? 'cursor-[url(\'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 19 7-7 3 3-7 7-3-3z"/><path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="m2 2 7.586 7.586"/><circle cx="11" cy="11" r="2"/></svg>\'),_auto]' : "cursor-default"}`}
                  >
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="min-w-50">
                            <Button
                              variant="ghost"
                              onClick={handleAttendanceSort}
                              className="px-0 font-medium flex items-center hover:bg-transparent"
                            >
                              <Users className="w-4 h-4 mr-2" />
                              Employee{" "}
                              {getSortIcon("full_name", attendanceSortConfig)}
                            </Button>
                          </TableHead>
                          {daysInCurrentMonth.map((day) => (
                            <TableHead
                              key={day.toISOString()}
                              className={`p-1 text-center min-w-9.5 ${
                                day.getDay() === 0 || day.getDay() === 6
                                  ? "bg-muted/30"
                                  : ""
                              }`}
                            >
                              <div className="flex flex-col items-center">
                                <span className="text-[10px] uppercase tracking-wider">
                                  {day.toLocaleDateString("en-US", {
                                    weekday: "short",
                                  })}
                                </span>
                                <span
                                  className={`font-bold text-sm ${day.toDateString() === new Date().toDateString() ? "text-primary bg-primary/10 rounded-full w-6 h-6 flex items-center justify-center" : ""}`}
                                >
                                  {day.getDate()}
                                </span>
                              </div>
                            </TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <AnimatePresence mode="popLayout">
                          {filteredAttendanceEmployees.map((emp) => (
                            <motion.tr
                              key={emp.id}
                              layout
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{
                                opacity: 0,
                                scale: 0.95,
                                transition: { duration: 0.2 },
                              }}
                              transition={{ layout: { duration: 0.3 } }}
                              className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
                            >
                              <TableCell className="font-medium whitespace-nowrap">
                                <div className="flex flex-col gap-0.5">
                                  <span className="text-sm font-semibold">
                                    {emp.full_name}
                                  </span>
                                  <span className="text-[10px] text-muted-foreground font-normal">
                                    {emp.position} • {emp.department}
                                  </span>
                                  <div className="flex items-center gap-1.5 mt-0.5">
                                    <span
                                      className={`text-[10px] px-1.5 py-0.5 rounded border capitalize ${getShiftColor(emp.shift)} bg-opacity-50`}
                                    >
                                      {emp.shift}
                                    </span>
                                    <span className="text-[10px] text-muted-foreground border px-1.5 py-0.5 rounded capitalize bg-muted/50">
                                      {emp.roster_type}
                                    </span>
                                  </div>
                                </div>
                              </TableCell>
                              {daysInCurrentMonth.map((day) => {
                                const dateStr = formatYmd(day);
                                const record = attendanceMap.get(
                                  `${emp.id}-${dateStr}`,
                                );
                                const activeWorkDay = isWorkDay(emp, day);
                                const statusStyle = getAttendanceStatusStyle(
                                  record?.status,
                                );
                                const icon = getStatusIcon(record?.status);
                                const hasStatus = !!record?.status;

                                const cellContent = (
                                  <div
                                    className={`w-full h-full min-h-10 flex items-center justify-center ${
                                      activeAttendanceCell?.employeeId ===
                                        emp.id &&
                                      activeAttendanceCell?.date === dateStr
                                        ? "ring-2 ring-primary ring-inset z-20"
                                        : ""
                                    }`}
                                  >
                                    {icon}
                                    {activeWorkDay &&
                                      selectedTool &&
                                      !record?.status && (
                                        <div className="absolute inset-0 opacity-0 hover:opacity-30 bg-primary/20 flex items-center justify-center">
                                          <div className="w-2 h-2 rounded-full bg-primary" />
                                        </div>
                                      )}
                                  </div>
                                );

                                return (
                                  <TableCell
                                    key={dateStr}
                                    className={`p-0 text-center relative border-x transition-colors h-14 ${
                                      !activeWorkDay
                                        ? "bg-muted/30 cursor-not-allowed opacity-60"
                                        : hasStatus
                                          ? `${statusStyle} cursor-pointer hover:opacity-90`
                                          : selectedTool
                                            ? "cursor-cell hover:bg-muted/20"
                                            : "cursor-pointer hover:bg-muted/10"
                                    }`}
                                    style={
                                      !activeWorkDay
                                        ? {
                                            backgroundImage:
                                              "linear-gradient(45deg, rgba(0,0,0,.03) 25%, transparent 25%, transparent 50%, rgba(0,0,0,.03) 50%, rgba(0,0,0,.03) 75%, transparent 75%, transparent)",
                                            backgroundSize: "8px 8px",
                                          }
                                        : {}
                                    }
                                    onClick={(e) => {
                                      if (activeWorkDay) {
                                        handleAttendanceClick(
                                          e,
                                          emp.id,
                                          dateStr,
                                        );
                                      }
                                    }}
                                  >
                                    {!activeWorkDay ? (
                                      <TooltipProvider delayDuration={2000}>
                                        <Tooltip>
                                          <TooltipTrigger asChild>
                                            {cellContent}
                                          </TooltipTrigger>
                                          <TooltipContent>
                                            <p>Not a scheduled work day</p>
                                          </TooltipContent>
                                        </Tooltip>
                                      </TooltipProvider>
                                    ) : (
                                      cellContent
                                    )}
                                  </TableCell>
                                );
                              })}
                            </motion.tr>
                          ))}
                        </AnimatePresence>
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Attendance Status Selection Popover (UPDATED WITH BREAK TIMES) */}
            <AnimatePresence>
              {activeAttendanceCell && (
                <>
                  <div
                    className="fixed inset-0 z-40 bg-transparent"
                    onClick={() => setActiveAttendanceCell(null)}
                  />
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 10 }}
                    className="fixed z-50 bg-popover rounded-xl shadow-xl border w-80 flex flex-col overflow-hidden"
                    style={{
                      // Position Modal ABOVE the cell
                      top: activeAttendanceCell.top - 8, 
                      left: Math.min(
                        activeAttendanceCell.left - 20,
                        window.innerWidth - 340,
                      ),
                      transform: 'translateY(-100%)',
                    }}
                  >
                    <div className="bg-muted/30 px-4 py-3 border-b flex justify-between items-center">
                      <div>
                        <h4 className="font-semibold text-sm">Attendance Detail</h4>
                        <p className="text-xs text-muted-foreground">
                          {(() => {
                            const [year, month, day] = activeAttendanceCell.date.split('-').map(Number);
                            const date = new Date(year, month - 1, day);
                            return date.toLocaleDateString(undefined, {
                              weekday: 'long',
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            });
                          })()}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => setActiveAttendanceCell(null)}
                      >
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    </div>

                    <div className="p-4 space-y-4 overflow-y-auto max-h-[60vh]">
                      {/* 1. Status Selection */}
                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-muted-foreground uppercase">
                          Status
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          {[
                            { label: "Present", value: "present", icon: Check },
                            { label: "Absent", value: "absent", icon: X },
                            { label: "Late", value: "late", icon: Clock },
                            { label: "Leave", value: "on_leave", icon: CalendarDays },
                          ].map((option) => {
                            const isSelected = attendanceForm.status === option.value;
                            const Icon = option.icon;
                            return (
                              <button
                                key={option.value}
                                onClick={() => setAttendanceForm(prev => ({ ...prev, status: option.value as AttendanceStatus }))}
                                className={`flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-md border transition-all ${
                                  isSelected
                                    ? "bg-primary text-primary-foreground border-primary"
                                    : "bg-background hover:bg-muted"
                                }`}
                              >
                                <Icon className="w-3.5 h-3.5" />
                                {option.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* 2. Time Inputs (In/Out) */}
                      {(attendanceForm.status === "present" || attendanceForm.status === "late") && (
                        <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
                           <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-xs font-medium text-muted-foreground">
                                Time In
                              </label>
                              <div className="relative">
                                <Clock className="absolute left-2 top-2 h-3.5 w-3.5 text-muted-foreground" />
                                <input
                                  type="time"
                                  value={attendanceForm.timeIn}
                                  onChange={(e) => setAttendanceForm(prev => ({ ...prev, timeIn: e.target.value }))}
                                  className="w-full pl-7 pr-2 py-1.5 text-xs border rounded-md bg-background focus:ring-1 focus:ring-primary"
                                />
                              </div>
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs font-medium text-muted-foreground">
                                Time Out
                              </label>
                              <div className="relative">
                                <Clock className="absolute left-2 top-2 h-3.5 w-3.5 text-muted-foreground" />
                                <input
                                  type="time"
                                  value={attendanceForm.timeOut}
                                  onChange={(e) => setAttendanceForm(prev => ({ ...prev, timeOut: e.target.value }))}
                                  className="w-full pl-7 pr-2 py-1.5 text-xs border rounded-md bg-background focus:ring-1 focus:ring-primary"
                                />
                              </div>
                            </div>
                          </div>

                          {/* 3. Break Time Section */}
                          <div className="space-y-2 pt-2 border-t">
                             <div className="flex items-center justify-between">
                                <label className="text-xs font-semibold text-muted-foreground uppercase flex items-center gap-1">
                                  <Coffee className="w-3.5 h-3.5" /> Break Times
                                </label>
                                <Button 
                                  size="sm" 
                                  variant="ghost" 
                                  className="h-6 text-xs px-2 gap-1 text-primary hover:text-primary hover:bg-primary/10"
                                  onClick={handleAddBreak}
                                >
                                  <Plus className="w-3 h-3" /> Add Break
                                </Button>
                             </div>

                             <div className="space-y-2">
                               {attendanceForm.breaks.length === 0 && (
                                 <div className="text-xs text-muted-foreground text-center py-2 bg-muted/20 rounded-md italic">
                                   No breaks recorded
                                 </div>
                               )}
                               {attendanceForm.breaks.map((breakTime, index) => (
                                 <div key={breakTime.id} className="grid grid-cols-[1fr,1fr,auto] gap-2 items-end">
                                    <div className="space-y-1">
                                      <label className="text-[10px] text-muted-foreground">Start</label>
                                      <input
                                        type="time"
                                        value={breakTime.start}
                                        onChange={(e) => handleUpdateBreak(breakTime.id, 'start', e.target.value)}
                                        className="w-full px-2 py-1.5 text-xs border rounded-md bg-background"
                                      />
                                    </div>
                                    <div className="space-y-1">
                                      <label className="text-[10px] text-muted-foreground">End</label>
                                      <input
                                        type="time"
                                        value={breakTime.end}
                                        onChange={(e) => handleUpdateBreak(breakTime.id, 'end', e.target.value)}
                                        className="w-full px-2 py-1.5 text-xs border rounded-md bg-background"
                                      />
                                    </div>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => handleRemoveBreak(breakTime.id)}
                                      className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10 mb-[1px]"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </Button>
                                 </div>
                               ))}
                             </div>
                          </div>

                          {/* Hours Calculation */}
                          <div className="p-3 bg-muted/30 rounded-lg text-center border mt-2">
                                <p className="text-xs text-muted-foreground mb-1">Total Hours Worked</p>
                                <p className="text-lg font-bold text-foreground">
                                  {(() => {
                                    if (!attendanceForm.timeIn || !attendanceForm.timeOut) return "0.00 hrs";
                                    
                                    const getMinutes = (time: string) => {
                                      const [h, m] = time.split(':').map(Number);
                                      return isNaN(h) ? 0 : h * 60 + m;
                                    };

                                    const startMin = getMinutes(attendanceForm.timeIn);
                                    const endMin = getMinutes(attendanceForm.timeOut);
                                    let diffMin = endMin - startMin;
                                    if (diffMin < 0) diffMin += 24 * 60; // Handle overnight

                                    // Subtract Breaks
                                    let totalBreakMin = 0;
                                    attendanceForm.breaks.forEach(b => {
                                      if (b.start && b.end) {
                                        const bStart = getMinutes(b.start);
                                        const bEnd = getMinutes(b.end);
                                        let bDiff = bEnd - bStart;
                                        if (bDiff < 0) bDiff += 24 * 60;
                                        totalBreakMin += bDiff;
                                      }
                                    });

                                    const netMinutes = Math.max(0, diffMin - totalBreakMin);
                                    const hours = netMinutes / 60;
                                    
                                    return (
                                      <span className="flex flex-col">
                                        <span>{hours.toFixed(2)} hrs</span>
                                        {totalBreakMin > 0 && (
                                          <span className="text-[10px] font-normal text-muted-foreground">
                                            ({(totalBreakMin/60).toFixed(2)} hrs break deducted)
                                          </span>
                                        )}
                                      </span>
                                    );
                                  })()}
                                </p>
                            </div>
                        </div>
                      )}
                    </div>

                    <div className="p-3 bg-muted/30 border-t flex justify-between items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          removeAttendanceStatus(activeAttendanceCell.employeeId, activeAttendanceCell.date);
                          setActiveAttendanceCell(null);
                        }}
                        className="text-destructive hover:text-destructive hover:bg-destructive/10 h-8 px-2"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                      <div className="flex gap-2">
                         <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setActiveAttendanceCell(null)}
                          className="h-8"
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          onClick={handleSaveForm}
                          className="h-8 gap-2"
                        >
                          <Save className="w-3.5 h-3.5" />
                          Save
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>

            {/* Attendance Report Modal */}
            <AttendanceReportModal
              isOpen={showReportModal}
              onClose={() => setShowReportModal(false)}
              employees={employees}
              attendanceRecords={attendanceRecords}
              currentMonth={currentMonth}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ... (Assignee Modal, Department Modal, Confirmation Dialog remain unchanged) ... */}
      {/* Assignee Selection Modal (High Z-Index to appear over Form Modal) */}
      <AnimatePresence>
        {isAssigneeSelectorOpen && (
          <>
            <motion.div
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-black/20 z-[60] backdrop-blur-sm"
              onClick={() => setIsAssigneeSelectorOpen(false)}
            />
            <motion.div
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed left-1/2 top-1/2 w-[400px] max-w-[90vw] z-[70] bg-background border rounded-xl shadow-2xl flex flex-col max-h-125"
            >
              <div className="p-3 border-b flex items-center justify-between">
                <h3 className="font-semibold text-sm">Select Attendee</h3>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => setIsAssigneeSelectorOpen(false)}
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
                    placeholder="Search..."
                    value={assigneeSearchTerm}
                    onChange={(e) => setAssigneeSearchTerm(e.target.value)}
                    className="w-full pl-8 pr-4 py-2 text-sm bg-background border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>

              <div className="overflow-y-auto flex-1 p-2 space-y-4">
                {!assigneeSearchTerm && (
                  <div>
                    <h4 className="px-2 text-xs font-semibold text-muted-foreground uppercase mb-1">
                      General
                    </h4>
                    <div
                      className="flex items-center gap-2 px-2 py-1.5 hover:bg-muted rounded-md cursor-pointer text-sm"
                      onClick={() => toggleAssignee("All Staff")}
                    >
                      <div
                        className={`w-4 h-4 border rounded flex items-center justify-center ${currentAssignees.includes("All Staff") ? "bg-primary border-primary text-primary-foreground" : "border-muted-foreground"}`}
                      >
                        {currentAssignees.includes("All Staff") && (
                          <Check className="w-3 h-3" />
                        )}
                      </div>
                      <Users className="w-4 h-4 text-muted-foreground" />
                      <span>All Staff</span>
                    </div>
                  </div>
                )}

                {filteredAssigneeOptions.departments.length > 0 && (
                  <div>
                    <h4 className="px-2 text-xs font-semibold text-muted-foreground uppercase mb-1">
                      Departments
                    </h4>
                    {filteredAssigneeOptions.departments.map((dept) => (
                      <div
                        key={dept}
                        className="flex items-center gap-2 px-2 py-1.5 hover:bg-muted rounded-md cursor-pointer text-sm"
                        onClick={() => toggleAssignee(dept)}
                      >
                        <div
                          className={`w-4 h-4 border rounded flex items-center justify-center ${currentAssignees.includes(dept) ? "bg-primary border-primary text-primary-foreground" : "border-muted-foreground"}`}
                        >
                          {currentAssignees.includes(dept) && (
                            <Check className="w-3 h-3" />
                          )}
                        </div>
                        <span>{dept} Department</span>
                      </div>
                    ))}
                  </div>
                )}

                <div>
                  <h4 className="px-2 text-xs font-semibold text-muted-foreground uppercase mb-1">
                    Employees
                  </h4>
                  {filteredAssigneeOptions.employees.length === 0 ? (
                    <div className="px-2 text-sm text-muted-foreground italic">
                      No employees found.
                    </div>
                  ) : (
                    filteredAssigneeOptions.employees.map((emp) => (
                      <div
                        key={emp.id}
                        className="flex items-center gap-2 px-2 py-1.5 hover:bg-muted rounded-md cursor-pointer text-sm group"
                        onClick={() => toggleAssignee(emp.full_name)}
                      >
                        <div
                          className={`w-4 h-4 border rounded flex items-center justify-center ${currentAssignees.includes(emp.full_name) ? "bg-primary border-primary text-primary-foreground" : "border-muted-foreground"}`}
                        >
                          {currentAssignees.includes(emp.full_name) && (
                            <Check className="w-3 h-3" />
                          )}
                        </div>
                        <div className="flex flex-col">
                          <span className="font-medium">{emp.full_name}</span>
                          <span className="text-xs text-muted-foreground">
                            {emp.position} • {emp.department}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Roster Department Selection Modal (High Z-Index to appear over Form Modal) */}
      <AnimatePresence>
        {isDepartmentSelectorOpen && (
          <>
            <motion.div
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-black/20 z-[60] backdrop-blur-sm"
              onClick={() => setIsDepartmentSelectorOpen(false)}
            />
            <motion.div
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed left-1/2 top-1/2 w-[400px] max-w-[90vw] z-[70] bg-background border rounded-xl shadow-2xl flex flex-col max-h-125"
            >
              {/* Header */}
              <div className="p-3 border-b flex items-center justify-between">
                <h3 className="font-semibold text-sm">Select Department</h3>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => setIsDepartmentSelectorOpen(false)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>

              {/* Helper: Logic for Department Filtering */}
              {(() => {
                const filteredDepartments = distinctDepartments.filter((d) =>
                  d.toLowerCase().includes(departmentSearchTerm.toLowerCase()),
                );

                const handleSelectDepartment = (dept: string) => {
                  setRosterFormData({ ...rosterFormData, department: dept });
                  setIsDepartmentSelectorOpen(false);
                  setDepartmentSearchTerm("");
                };

                return (
                  <>
                    {/* Search */}
                    <div className="p-3 border-b bg-muted/30">
                      <div className="relative">
                        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                        <input
                          autoFocus
                          type="text"
                          placeholder="Search or create..."
                          value={departmentSearchTerm}
                          onChange={(e) =>
                            setDepartmentSearchTerm(e.target.value)
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              if (departmentSearchTerm.trim())
                                handleSelectDepartment(departmentSearchTerm);
                            }
                          }}
                          className="w-full pl-8 pr-4 py-2 text-sm bg-background border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                      </div>
                    </div>

                    {/* List */}
                    <div className="overflow-y-auto flex-1 p-2 space-y-4">
                      {/* Create New Option */}
                      {departmentSearchTerm &&
                        !distinctDepartments.some(
                          (d) =>
                            d.toLowerCase() ===
                            departmentSearchTerm.toLowerCase(),
                        ) && (
                          <div>
                            <h4 className="px-2 text-xs font-semibold text-muted-foreground uppercase mb-1">
                              Create New
                            </h4>
                            <div
                              className="flex items-center gap-2 px-2 py-1.5 hover:bg-muted rounded-md cursor-pointer text-sm"
                              onClick={() =>
                                handleSelectDepartment(departmentSearchTerm)
                              }
                            >
                              <div className="flex items-center justify-center w-4 h-4">
                                <Plus className="w-4 h-4 text-muted-foreground" />
                              </div>
                              <span>
                                Create "<strong>{departmentSearchTerm}</strong>"
                              </span>
                            </div>
                          </div>
                        )}

                      {/* Existing Departments */}
                      <div>
                        <h4 className="px-2 text-xs font-semibold text-muted-foreground uppercase mb-1">
                          Existing Departments
                        </h4>
                        {filteredDepartments.length === 0 ? (
                          <div className="px-2 text-sm text-muted-foreground italic">
                            {departmentSearchTerm
                              ? "No matching departments found."
                              : "No departments yet."}
                          </div>
                        ) : (
                          filteredDepartments.map((dept) => (
                            <div
                              key={dept}
                              className="flex items-center justify-between px-2 py-1.5 hover:bg-muted rounded-md cursor-pointer text-sm"
                              onClick={() => handleSelectDepartment(dept)}
                            >
                              <div className="flex items-center gap-2">
                                <Tag className="w-4 h-4 text-muted-foreground" />
                                <span>{dept}</span>
                              </div>
                              {rosterFormData.department === dept && (
                                <Check className="w-4 h-4 text-primary" />
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </>
                );
              })()}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Confirmation Dialog */}
      <AlertDialog
        open={alertConfig.isOpen}
        onOpenChange={(open) => {
          if (!open) setAlertConfig({ ...alertConfig, isOpen: false });
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {alertConfig.type === "delete"
                ? `Delete ${alertConfig.ids.length > 1 ? "Selected Items" : activeTab === "events" ? "Event" : "Employee"}?`
                : alertConfig.type === "archive"
                  ? `Archive ${alertConfig.ids.length > 1 ? "Selected Items" : activeTab === "events" ? "Event" : "Employee"}?`
                  : `Unarchive ${alertConfig.ids.length > 1 ? "Selected Items" : activeTab === "events" ? "Event" : "Employee"}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {alertConfig.type === "delete"
                ? "This action cannot be undone. This will permanently remove the record from the database."
                : alertConfig.type === "archive"
                  ? "This will move the record to the archived list. You can restore it later."
                  : "This will restore the record to the active list."}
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
              {alertConfig.type === "delete"
                ? "Delete"
                : alertConfig.type === "archive"
                  ? "Archive"
                  : "Unarchive"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      
      {/* Event and Roster Forms (Already included in main block logic or unchanged) */}
      <AnimatePresence>
        {showEventForm && (
          <>
            <motion.div
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-black/20 z-50 backdrop-blur-sm"
              onClick={resetEventForm}
            />
            <motion.div
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed left-1/2 top-1/2 w-full max-w-2xl z-50"
            >
              {/* (Existing Event Form Code) */}
               <Card className="border-primary/20 shadow-2xl relative max-h-[90vh] flex flex-col overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between border-b space-y-0">
                  <CardTitle className="text-lg">
                    {editingEventId ? "Edit Event" : "Create New Event"}
                  </CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-full"
                    onClick={resetEventForm}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </CardHeader>
                <CardContent className="overflow-y-autospace-y-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
                  {validationError && (
                    <div className="p-3 bg-red-50 text-red-700 rounded-md flex items-center gap-2 border border-red-200 mt-4">
                      <AlertTriangle className="w-4 h-4" />
                      <span className="text-sm font-medium">
                        {validationError}
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="col-span-1 md:col-span-2 flex flex-col gap-2">
                      <label className="text-sm font-medium">
                        Event Title
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Quarterly Team Meeting"
                        value={eventFormData.title}
                        onChange={(e) =>
                          setEventFormData({
                            ...eventFormData,
                            title: e.target.value,
                          })
                        }
                        className="px-4 py-2 border border-input rounded-lg bg-background"
                      />
                    </div>

                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">Date</label>
                      <input
                        type="date"
                        value={eventFormData.date}
                        onChange={(e) =>
                          setEventFormData({
                            ...eventFormData,
                            date: e.target.value,
                          })
                        }
                        className="px-4 py-2 border border-input rounded-lg bg-background"
                      />
                    </div>

                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">Time</label>
                      <input
                        type="time"
                        value={eventFormData.time}
                        onChange={(e) =>
                          setEventFormData({
                            ...eventFormData,
                            time: e.target.value,
                          })
                        }
                        className="px-4 py-2 border border-input rounded-lg bg-background"
                      />
                    </div>

                    {/* Duration - Full Row */}
                    <div className="col-span-1 md:col-span-2 flex flex-col gap-2">
                      <label className="text-sm font-medium">
                        Duration
                      </label>
                      <select
                        value={eventFormData.duration}
                        onChange={(e) =>
                          setEventFormData({
                            ...eventFormData,
                            duration: e.target.value,
                          })
                        }
                        className="px-4 py-2 border border-input rounded-lg bg-background"
                      >
                        <option value="" disabled>
                          Select Duration
                        </option>
                        <option value="15 minutes">15 minutes</option>
                        <option value="30 minutes">30 minutes</option>
                        <option value="45 minutes">45 minutes</option>
                        <option value="1 hour">1 hour</option>
                        <option value="1.5 hours">1.5 hours</option>
                        <option value="2 hours">2 hours</option>
                        <option value="3 hours">3 hours</option>
                        <option value="4 hours">4 hours</option>
                        <option value="All Day">All Day</option>
                      </select>
                    </div>

                    {/* Attendees - Full Row */}
                    <div className="col-span-1 md:col-span-2 flex flex-col gap-2 relative">
                      <label className="text-sm font-medium">
                        Attendees
                      </label>
                      <div
                        className="min-h-10.5 px-3 py-2 border border-input rounded-lg bg-background cursor-pointer flex flex-wrap gap-2 items-center hover:border-primary/50 transition-colors"
                        onClick={() => setIsAssigneeSelectorOpen(true)}
                      >
                        {currentAssignees.length === 0 ? (
                          <span className="text-muted-foreground text-sm">
                            Select attendees, department(s) or All...
                          </span>
                        ) : (
                          currentAssignees.map((name, idx) => (
                            <span
                              key={idx}
                              className="bg-primary/10 text-primary text-xs px-2 py-1 rounded-md flex items-center gap-1 font-medium border border-primary/20"
                            >
                              {name}
                              <X
                                className="w-3 h-3 cursor-pointer hover:text-red-500"
                                onClick={(e) =>
                                  handleRemoveAssigneeTag(name, e)
                                }
                              />
                            </span>
                          ))
                        )}
                        <div className="ml-auto">
                          <ChevronDown className="w-4 h-4 text-muted-foreground" />
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
                <div className="p-4 border-t flex items-center justify-start gap-3 bg-card pb-0">
                    <Button onClick={handleEventSubmit}>
                      {editingEventId ? "Update Event" : "Create Event"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={resetEventForm}
                    >
                      Cancel
                    </Button>
                </div>
              </Card>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showRosterForm && (
          <>
            <motion.div
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-black/20 z-50 backdrop-blur-sm"
              onClick={resetRosterForm}
            />
            <motion.div
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed left-1/2 top-1/2 w-full max-w-2xl z-50"
            >
              {/* (Existing Roster Form Code) */}
              <Card className="border-primary/20 shadow-2xl relative max-h-[90vh] flex flex-col overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between border-b space-y-0">
                  <CardTitle className="text-lg">
                    {editingRosterId ? "Edit Employee" : "Add New Employee"}
                  </CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-full"
                    onClick={resetRosterForm}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </CardHeader>
                <CardContent className="overflow-y-auto space-y-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
                  {validationError && (
                    <div className="bg-red-50 text-red-700 rounded-md flex items-center gap-2 border border-red-200 mt-4">
                      <AlertTriangle className="w-4 h-4" />
                      <span className="text-sm font-medium">
                        {validationError}
                      </span>
                    </div>
                  )}

                  {/* Personal Information Section */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 pb-2 border-b border-border/50">
                      <User className="w-5 h-5 text-primary" />
                      <h3 className="text-lg font-semibold text-foreground/80">
                        Personal Information
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium">
                          Full Name
                        </label>
                        <input
                          type="text"
                          value={rosterFormData.full_name}
                          onChange={(e) =>
                            setRosterFormData({
                              ...rosterFormData,
                              full_name: e.target.value,
                            })
                          }
                          className="w-full px-4 py-2 border border-input rounded-lg bg-background"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">
                          Email
                        </label>
                        <input
                          type="email"
                          value={rosterFormData.email}
                          onChange={(e) =>
                            setRosterFormData({
                              ...rosterFormData,
                              email: e.target.value,
                            })
                          }
                          className="w-full px-4 py-2 border border-input rounded-lg bg-background"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">
                          Phone
                        </label>
                        <input
                          type="tel"
                          value={rosterFormData.phone}
                          onChange={(e) =>
                            setRosterFormData({
                              ...rosterFormData,
                              phone: e.target.value,
                            })
                          }
                          className="w-full px-4 py-2 border border-input rounded-lg bg-background"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">
                          Address
                        </label>
                        <input
                          type="text"
                          value={rosterFormData.address}
                          onChange={(e) =>
                            setRosterFormData({
                              ...rosterFormData,
                              address: e.target.value,
                            })
                          }
                          className="w-full px-4 py-2 border border-input rounded-lg bg-background"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Work Information Section */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 pb-2 border-b border-border/50 mt-2">
                      <Briefcase className="w-5 h-5 text-primary" />
                      <h3 className="text-lg font-semibold text-foreground/80">
                        Work Information
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium">
                          Employee ID
                        </label>
                        <input
                          type="text"
                          value={rosterFormData.employee_id}
                          onChange={(e) =>
                            setRosterFormData({
                              ...rosterFormData,
                              employee_id: e.target.value,
                            })
                          }
                          className="w-full px-4 py-2 border border-input rounded-lg bg-background"
                          required
                        />
                      </div>

                      <div className="flex flex-col gap-2 relative">
                        <label className="text-sm font-medium">
                          Department
                        </label>
                        <div
                          className="px-3 py-2 border rounded-lg bg-background cursor-pointer flex items-center"
                          onClick={() =>
                            setIsDepartmentSelectorOpen(true)
                          }
                        >
                          {rosterFormData.department ? (
                            <span className="bg-primary/10 text-primary text-xs px-2 py-1 rounded-md flex items-center gap-1 font-medium">
                              {rosterFormData.department}
                              <X
                                className="w-3 h-3 cursor-pointer"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setRosterFormData({
                                    ...rosterFormData,
                                    department: "",
                                  });
                                }}
                              />
                            </span>
                          ) : (
                            <span className="text-muted-foreground text-sm">
                              Select...
                            </span>
                          )}
                          <ChevronDown className="ml-auto w-4 h-4 text-muted-foreground" />
                        </div>
                      </div>

                      <div>
                        <label className="text-sm font-medium">
                          Position
                        </label>
                        <input
                          type="text"
                          value={rosterFormData.position}
                          onChange={(e) =>
                            setRosterFormData({
                              ...rosterFormData,
                              position: e.target.value,
                            })
                          }
                          className="w-full px-4 py-2 border border-input rounded-lg bg-background"
                        />
                      </div>

                      <div>
                        <label className="text-sm font-medium">
                          Status
                        </label>
                        <select
                          value={rosterFormData.status}
                          onChange={(e) =>
                            setRosterFormData({
                              ...rosterFormData,
                              status: e.target.value as any,
                            })
                          }
                          className="w-full px-4 py-2 border border-input rounded-lg bg-background"
                        >
                          <option value="active">Active</option>
                          <option value="inactive">Inactive</option>
                          <option value="on_leave">On Leave</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-sm font-medium">
                          Start Date
                        </label>
                        <input
                          type="date"
                          value={rosterFormData.start_date}
                          onChange={(e) =>
                            setRosterFormData({
                              ...rosterFormData,
                              start_date: e.target.value,
                            })
                          }
                          className="w-full px-4 py-2 border border-input rounded-lg bg-background"
                        />
                      </div>

                      <div>
                        <label className="text-sm font-medium">
                          End Date
                        </label>
                        <input
                          type="date"
                          value={rosterFormData.end_date}
                          onChange={(e) =>
                            setRosterFormData({
                              ...rosterFormData,
                              end_date: e.target.value,
                            })
                          }
                          className="w-full px-4 py-2 border border-input rounded-lg bg-background"
                        />
                      </div>

                      <div>
                        <label className="text-sm font-medium">
                          Shift
                        </label>
                        <select
                          value={rosterFormData.shift}
                          onChange={(e) =>
                            setRosterFormData({
                              ...rosterFormData,
                              shift: e.target.value as any,
                            })
                          }
                          className="w-full px-4 py-2 border border-input rounded-lg bg-background"
                        >
                          <option value="morning">Morning</option>
                          <option value="afternoon">Afternoon</option>
                          <option value="night">Night</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-sm font-medium">
                          Roster Type
                        </label>
                        <select
                          value={rosterFormData.roster_type}
                          onChange={(e) =>
                            setRosterFormData({
                              ...rosterFormData,
                              roster_type: e.target.value as any,
                            })
                          }
                          className="w-full px-4 py-2 border border-input rounded-lg bg-background"
                        >
                          <option value="weekly">Weekly Roster</option>
                          <option value="fortnightly">
                            Fortnightly Roster
                          </option>
                        </select>
                      </div>

                      <div className="col-span-1 md:col-span-2">
                        <label className="text-sm font-medium mb-2 block">
                          Work Days (Click to toggle)
                        </label>
                        <div className="grid grid-cols-7 gap-2">
                          {DAYS_ORDER.map((day) => (
                            <button
                              type="button"
                              key={day}
                              onClick={() =>
                                setRosterFormData({
                                  ...rosterFormData,
                                  work_days: {
                                    ...rosterFormData.work_days,
                                    [day]:
                                      !rosterFormData.work_days[
                                        day as keyof WorkDays
                                      ],
                                  },
                                })
                              }
                              className={`p-2 rounded text-xs font-medium transition-colors border ${
                                rosterFormData.work_days[
                                  day as keyof WorkDays
                                ]
                                  ? "bg-primary text-primary-foreground border-primary"
                                  : "bg-background hover:bg-muted border-input"
                              }`}
                            >
                              {day.slice(0, 3).toUpperCase()}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
                <div className="p-4 border-t flex items-center justify-start gap-3 bg-card pb-0">
                  <Button onClick={handleRosterSubmit}>
                    {editingRosterId
                      ? "Update Employee"
                      : "Create Employee"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={resetRosterForm}
                  >
                    Cancel
                  </Button>
                </div>
              </Card>
            </motion.div>
          </>
        )}
      </AnimatePresence>

    </motion.div>
  );
}

// --- Attendance Report Modal Component ---
export function AttendanceReportModal({
  isOpen,
  onClose,
  employees,
  attendanceRecords,
  currentMonth, // Fallback default
}: {
  isOpen: boolean;
  onClose: () => void;
  employees: Employee[];
  attendanceRecords: AttendanceRecord[];
  currentMonth: Date;
}) {
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1),
    to: new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0),
  });

  const [isDownloading, setIsDownloading] = useState(false);

  // Helper to safely format Date to YYYY-MM-DD
  const toLocalYMD = (d: Date) => {
    const offset = d.getTimezoneOffset();
    const local = new Date(d.getTime() - offset * 60 * 1000);
    return local.toISOString().split("T")[0];
  };

  // Generate "Period" text for the report header
  const dateRangeText = useMemo(() => {
    if (dateRange?.from) {
      if (dateRange.to) {
        return `${format(dateRange.from, "MMM dd, yyyy")} - ${format(
          dateRange.to,
          "MMM dd, yyyy"
        )}`;
      }
      return format(dateRange.from, "MMM dd, yyyy");
    }
    return "Select Date Range";
  }, [dateRange]);

  // Filter Data based on Custom Range
  const reportData = useMemo(() => {
    if (!dateRange?.from) return [];

    const startStr = toLocalYMD(dateRange.from);
    // If 'to' is undefined, treat it as single day
    const endStr = dateRange.to ? toLocalYMD(dateRange.to) : startStr;

    return employees
      .filter((e) => !e.archived && e.status === "active")
      .map((emp) => {
        let empRecords = attendanceRecords.filter(
          (r) => r.employee_id === emp.id
        );

        // Apply Date Filter
        empRecords = empRecords.filter(
          (r) => r.date >= startStr && r.date <= endStr
        );

        const present = empRecords.filter((r) => r.status === "present").length;
        const absent = empRecords.filter((r) => r.status === "absent").length;
        const late = empRecords.filter((r) => r.status === "late").length;
        const onLeave = empRecords.filter(
          (r) => r.status === "on_leave"
        ).length;

        return { ...emp, stats: { present, absent, late, onLeave } };
      })
      .sort((a, b) => a.full_name.localeCompare(b.full_name));
  }, [employees, attendanceRecords, dateRange]);

  // --- PDF DOWNLOAD HANDLER ---
  const handleDownloadPdf = () => {
    const element = document.getElementById("attendance-report-content");
    if (!element) return;

    setIsDownloading(true);

    // Generate Filename
    const dateStr = dateRangeText.replace(/ /g, "_").replace(/,/g, "");
    const filename = `Attendance_Report_${dateStr}.pdf`;

    const printContents = element.innerHTML;
    const iframe = document.createElement("iframe");
    iframe.style.position = "absolute";
    iframe.style.width = "0px";
    iframe.style.height = "0px";
    iframe.style.border = "none";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(`
        <html>
          <head>
            <title>${filename}</title>
            <script src="https://cdn.tailwindcss.com"></script>
            <script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js"></script>
            <style>
              body { font-family: sans-serif; padding: 40px; }
              .print-grey-row { background-color: #f3f4f6 !important; }
              table { border-collapse: collapse; }
              /* Ensure table layout overrides work */
              .layout-table, .layout-table td { border: none !important; }
            </style>
          </head>
          <body>
            ${printContents}
            <script>
              window.onload = function() {
                const element = document.body;
                const opt = {
                  margin: 10,
                  filename: '${filename}',
                  image: { type: 'jpeg', quality: 0.98 },
                  html2canvas: { scale: 2 },
                  jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
                };
                html2pdf().set(opt).from(element).save();
              };
            </script>
          </body>
        </html>
      `);
      doc.close();

      setTimeout(() => {
        document.body.removeChild(iframe);
        setIsDownloading(false);
      }, 5000);
    } else {
      setIsDownloading(false);
    }
  };

  const handlePrint = (elementId: string) => {
    const printContent = document.getElementById(elementId);
    if (!printContent) return;

    const windowUrl = "about:blank";
    const uniqueName = new Date().getTime();
    const windowName = "Print" + uniqueName;
    const printWindow = window.open(
      windowUrl,
      windowName,
      "left=50000,top=50000,width=0,height=0"
    );

    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Print Report</title>
            <style>
              body { font-family: sans-serif; -webkit-print-color-adjust: exact; }
              table { width: 100%; border-collapse: collapse; }
              th, td { border: 1px solid #000; padding: 4px; }
              /* Special override for layout table to remove borders */
              .layout-table, .layout-table td { border: none !important; }
              .print-grey-row { background-color: #f3f4f6 !important; }
              @page { size: A4; margin: 0; }
            </style>
          </head>
          <body>
            ${printContent.innerHTML}
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 250);
    }
  };

  const VISIBLE_ROWS = 15;
  const fillerCount = Math.max(0, VISIBLE_ROWS - reportData.length);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 z-50 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-start overflow-y-auto py-4 md:py-8 pointer-events-none"
          >
            <div className="pointer-events-auto flex flex-col items-center">
              {/* Toolbar */}
              <div className="w-[210mm] max-w-full bg-background border border-border rounded-lg shadow-lg mb-4 p-3 flex items-center justify-between shrink-0">
                <h3 className="font-semibold text-lg flex items-center gap-2 text-foreground">
                  <FileText className="w-5 h-5 text-primary" /> Report Preview
                </h3>
                <div className="flex items-center gap-2">
                  <div className="grid gap-2">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          id="date"
                          variant={"outline"}
                          size="sm"
                          className={cn(
                            "w-65 justify-start text-left font-normal",
                            !dateRange && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {dateRange?.from ? (
                            dateRange.to ? (
                              <>
                                {format(dateRange.from, "LLL dd, y")} -{" "}
                                {format(dateRange.to, "LLL dd, y")}
                              </>
                            ) : (
                              format(dateRange.from, "LLL dd, y")
                            )
                          ) : (
                            <span>Pick a date range</span>
                          )}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="end">
                        <Calendar
                          initialFocus
                          mode="range"
                          defaultMonth={dateRange?.from}
                          selected={dateRange}
                          onSelect={setDateRange}
                          numberOfMonths={2}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2"
                    onClick={() => handlePrint("attendance-report-content")}
                  >
                    <Printer className="w-4 h-4" /> Print PDF
                  </Button>

                  <Button
                    variant="default"
                    size="sm"
                    className="gap-2"
                    onClick={handleDownloadPdf}
                    disabled={isDownloading}
                  >
                    {isDownloading ? (
                      <span className="animate-pulse">Generating...</span>
                    ) : (
                      <>
                        <Download className="w-4 h-4" /> Download PDF
                      </>
                    )}
                  </Button>

                  <Button variant="ghost" size="icon" onClick={onClose}>
                    <X className="w-5 h-5" />
                  </Button>
                </div>
              </div>

              {/* Report Sheet */}
              <div
                id="attendance-report-content"
                className="bg-white text-black font-sans shadow-2xl relative shrink-0"
                style={{
                  width: "210mm",
                  minHeight: "297mm",
                  padding: "20mm 18mm",
                  boxSizing: "border-box",
                }}
              >
                {/* --- HEADER: TABLE LAYOUT --- */}
                <table
                  className="layout-table"
                  style={{
                    width: "100%",
                    marginBottom: "8mm",
                    borderCollapse: "collapse",
                    border: "none",
                  }}
                >
                  <tbody>
                    <tr>
                      {/* Left Side: Company Info */}
                      <td
                        style={{
                          width: "55%",
                          verticalAlign: "top",
                          textAlign: "left",
                          border: "none",
                        }}
                      >
                        <h1
                          className="font-bold"
                          style={{
                            fontSize: "19px",
                            lineHeight: "1.2",
                            marginBottom: "4px",
                          }}
                        >
                          CrownFoods Food Products Manufacturing
                        </h1>
                        <p
                          className="italic"
                          style={{
                            fontSize: "11px",
                            lineHeight: "1.5",
                            color: "#333",
                          }}
                        >
                          Blk 8 Lot 13 Roseville Subd. Brgy. San Juan, Taytay,
                          Rizal, 1920
                        </p>
                        <p
                          className="italic"
                          style={{
                            fontSize: "11px",
                            lineHeight: "1.5",
                            color: "#333",
                          }}
                        >
                          REX R. Landa - Prop
                        </p>
                        <p
                          className="italic"
                          style={{
                            fontSize: "11px",
                            lineHeight: "1.5",
                            color: "#333",
                          }}
                        >
                          VAT Reg TIN 121-212-536-00000
                        </p>
                      </td>

                      {/* Right Side: Title & Period Info */}
                      <td
                        style={{
                          width: "45%",
                          verticalAlign: "top",
                          textAlign: "right",
                          border: "none",
                        }}
                      >
                        <h2
                          style={{
                            fontSize: "28px",
                            fontWeight: 400,
                            lineHeight: "1.1",
                            marginBottom: "15px",
                          }}
                        >
                          Attendance Report
                        </h2>

                        {/* Nested Table for Period Info */}
                        <table
                          className="layout-table"
                          style={{
                            fontSize: "13px",
                            width: "auto",
                            marginLeft: "auto",
                            float: "right",
                            borderCollapse: "collapse",
                            border: "none",
                          }}
                        >
                          <tbody>
                            <tr>
                              <td
                                className="font-bold"
                                style={{
                                  paddingRight: "12px",
                                  paddingBottom: "2px",
                                  textAlign: "left",
                                  border: "none",
                                }}
                              >
                                Period:
                              </td>
                              <td
                                style={{
                                  paddingBottom: "2px",
                                  minWidth: "140px",
                                  textAlign: "left",
                                  border: "none",
                                }}
                              >
                                {dateRangeText}
                              </td>
                            </tr>
                            <tr>
                              <td
                                className="font-bold"
                                style={{
                                  paddingRight: "12px",
                                  paddingBottom: "2px",
                                  textAlign: "left",
                                  border: "none",
                                }}
                              >
                                Date:
                              </td>
                              <td
                                style={{
                                  paddingBottom: "2px",
                                  textAlign: "left",
                                  border: "none",
                                }}
                              >
                                {new Date().toLocaleDateString()}
                              </td>
                            </tr>
                            
                          </tbody>
                        </table>
                      </td>
                    </tr>
                  </tbody>
                </table>
                {/* --- END HEADER --- */}

                {/* DATA TABLE */}
                <div style={{ marginBottom: "6mm" }}>
                  <table
                    className="w-full"
                    style={{
                      fontSize: "13px",
                      borderCollapse: "collapse",
                      border: "1px solid #000",
                      tableLayout: "fixed",
                    }}
                  >
                    <colgroup>
                      <col style={{ width: "35%" }} />
                      <col style={{ width: "25%" }} />
                      <col style={{ width: "10%" }} />
                      <col style={{ width: "10%" }} />
                      <col style={{ width: "10%" }} />
                      <col style={{ width: "10%" }} />
                    </colgroup>
                    <thead>
                      <tr
                        style={{
                          borderBottom: "2px solid #000",
                          background: "#fff",
                        }}
                      >
                        <th
                          className="font-bold"
                          style={{
                            padding: "6px 8px",
                            textAlign: "left",
                            borderRight: "1px solid #000",
                          }}
                        >
                          EMPLOYEE NAME
                        </th>
                        <th
                          className="font-bold"
                          style={{
                            padding: "6px 4px",
                            textAlign: "left",
                            borderRight: "1px solid #000",
                          }}
                        >
                          DEPARTMENT / POS
                        </th>
                        <th
                          className="font-bold"
                          style={{
                            padding: "6px 4px",
                            textAlign: "center",
                            borderRight: "1px solid #000",
                          }}
                        >
                          PRESENT
                        </th>
                        <th
                          className="font-bold"
                          style={{
                            padding: "6px 4px",
                            textAlign: "center",
                            borderRight: "1px solid #000",
                          }}
                        >
                          LATE
                        </th>
                        <th
                          className="font-bold"
                          style={{
                            padding: "6px 4px",
                            textAlign: "center",
                            borderRight: "1px solid #000",
                          }}
                        >
                          ABSENT
                        </th>
                        <th
                          className="font-bold"
                          style={{ padding: "6px 4px", textAlign: "center" }}
                        >
                          LEAVE
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportData.map((emp, i) => {
                        const isGrey = i % 2 === 0;
                        return (
                          <tr
                            key={emp.id}
                            className={isGrey ? "print-grey-row" : ""}
                            style={{ background: isGrey ? "#f3f4f6" : "#fff" }}
                          >
                            <td
                              style={{
                                padding: "5px 8px",
                                textAlign: "left",
                                borderRight: "1px solid #000",
                              }}
                            >
                              {emp.full_name}
                            </td>
                            <td
                              style={{
                                padding: "5px 4px",
                                textAlign: "left",
                                borderRight: "1px solid #000",
                                fontSize: "11px",
                              }}
                            >
                              {emp.department}
                              <br />
                              <span className="italic text-gray-500">
                                {emp.position}
                              </span>
                            </td>
                            <td
                              style={{
                                padding: "5px 4px",
                                textAlign: "center",
                                borderRight: "1px solid #000",
                              }}
                            >
                              {emp.stats.present}
                            </td>
                            <td
                              style={{
                                padding: "5px 4px",
                                textAlign: "center",
                                borderRight: "1px solid #000",
                              }}
                            >
                              {emp.stats.late}
                            </td>
                            <td
                              style={{
                                padding: "5px 4px",
                                textAlign: "center",
                                borderRight: "1px solid #000",
                              }}
                            >
                              {emp.stats.absent}
                            </td>
                            <td
                              style={{
                                padding: "5px 4px",
                                textAlign: "center",
                              }}
                            >
                              {emp.stats.onLeave}
                            </td>
                          </tr>
                        );
                      })}

                      {/* Filler rows */}
                      {Array.from({ length: fillerCount }).map((_, i) => {
                        const rowIndex = reportData.length + i;
                        const isGrey = rowIndex % 2 === 0;
                        return (
                          <tr
                            key={`filler-${i}`}
                            className={isGrey ? "print-grey-row" : ""}
                            style={{ background: isGrey ? "#f3f4f6" : "#fff" }}
                          >
                            <td
                              style={{
                                padding: "5px 4px",
                                borderRight: "1px solid #000",
                                height: "22px",
                              }}
                            ></td>
                            <td
                              style={{
                                padding: "5px 4px",
                                borderRight: "1px solid #000",
                              }}
                            ></td>
                            <td
                              style={{
                                padding: "5px 8px",
                                borderRight: "1px solid #000",
                              }}
                            ></td>
                            <td
                              style={{
                                padding: "5px 4px",
                                borderRight: "1px solid #000",
                              }}
                            ></td>
                            <td
                              style={{
                                padding: "5px 4px",
                                borderRight: "1px solid #000",
                              }}
                            ></td>
                            <td style={{ padding: "5px 4px" }}></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}