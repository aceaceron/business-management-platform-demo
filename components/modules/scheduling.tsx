"use client";

import { useState, useEffect, useMemo, Fragment, useRef } from "react";
import { generateDummyData } from "@/lib/dummyData";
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
  Eraser,
  FileText,
  Printer,
  Tag,
  Briefcase,
  Download,
  Save,
  Coffee,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  hidden: { opacity: 0, scale: 0.95 },
  visible: { 
    opacity: 1, 
    scale: 1, 
    transition: { duration: 0.2 } 
  },
  exit: { opacity: 0, scale: 0.95, transition: { duration: 0.1 } },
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

// Interface for Break Times
interface BreakRecord {
  id: string; // Unique ID for key mapping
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
  breaks?: BreakRecord[] | null; 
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

  // Dynamic available years based on database
  const [availableEventYears, setAvailableEventYears] = useState<number[]>([new Date().getFullYear()]);
  const [availableAttendanceYears, setAvailableAttendanceYears] = useState<number[]>([new Date().getFullYear()]);

  // Scheduling States
  const [events, setEvents] = useState<ScheduleEvent[]>([]);
  const [eventSearchTerm, setEventSearchTerm] = useState("");
  const [viewArchivedEvents, setViewArchivedEvents] = useState(false);
  const [currentEventMonth, setCurrentEventMonth] = useState(new Date());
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
        return "Planner Management";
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

  // --- Roster Employee ID Validation States ---
  const [employeeIdWarning, setEmployeeIdWarning] = useState<string | null>(null);
  const originalEmployeeIdRef = useRef<string | null>(null);

  // Reset or initialize tracking when the form opens/closes
  useEffect(() => {
    if (!showRosterForm) {
      setEmployeeIdWarning(null);
      originalEmployeeIdRef.current = null;
    } else if (showRosterForm && editingRosterId) {
      const emp = employees.find(e => e.id === editingRosterId);
      if (emp && originalEmployeeIdRef.current === null) {
        originalEmployeeIdRef.current = emp.employee_id;
      }
    }
  }, [showRosterForm, editingRosterId, employees]);

  // Handle Input Change and Validation
  const handleEmployeeIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setRosterFormData({ ...rosterFormData, employee_id: val });
    setValidationError(null); // Clear main form validation

    const normalized = val.trim().toLowerCase();
    const isDuplicate = employees.some((emp) => {
      if (!emp.employee_id) return false;
      const isMatch = emp.employee_id.toLowerCase() === normalized;
      const isSelf =
        editingRosterId &&
        originalEmployeeIdRef.current !== null &&
        emp.employee_id.toLowerCase() === originalEmployeeIdRef.current.toLowerCase();
      return isMatch && !isSelf;
    });

    setEmployeeIdWarning(isDuplicate ? "This Employee ID already exists." : null);
  };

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
    
    // Simulate network latency
    await new Promise(resolve => setTimeout(resolve, 500));

    // Load base dummy data from lib only if local state is empty
    const dummy = generateDummyData();

    if (events.length === 0) {
      // Create some initial dummy events
      const mockEvents: ScheduleEvent[] = [
        { id: generateId(), title: 'Monthly Review', date: new Date().toISOString().split('T')[0], time: '10:00', duration: '1 hour', assignee: 'Alice, Bob', status: 'pending', archived: false },
        { id: generateId(), title: 'Inventory Check', date: new Date(new Date().setDate(new Date().getDate() + 2)).toISOString().split('T')[0], time: '14:00', duration: '2 hours', assignee: 'Charlie', status: 'pending', archived: false }
      ];
      setEvents(mockEvents);
      const years = Array.from(new Set(mockEvents.map(e => new Date(e.date).getFullYear())));
      if (!years.includes(new Date().getFullYear())) years.push(new Date().getFullYear());
      setAvailableEventYears(years.sort((a, b) => a - b));
    }

    if (employees.length === 0) {
      // Map dummy employees to our extended Employee interface
      const mappedEmployees: Employee[] = dummy.employees.map(e => ({
        id: String(e.id),
        employee_id: `EMP00${e.id}`,
        full_name: e.name,
        email: `${e.name.toLowerCase()}@example.com`,
        phone: '555-0100',
        address: '123 Main St',
        department: 'Operations',
        position: 'Staff',
        start_date: e.start_date,
        end_date: (e as any).end_date || null,
        shift: e.shift as any,
        roster_type: 'weekly',
        work_days: { monday: true, tuesday: true, wednesday: true, thursday: true, friday: true, saturday: false, sunday: false },
        status: e.status as any,
        archived: e.archived
      }));
      setEmployees(mappedEmployees);
    }

    if (attendanceRecords.length === 0) {
      if (dummy.attendance && Array.isArray(dummy.attendance)) {
         // Map generated attendance records nicely into the component's state
         const mappedAttendance: AttendanceRecord[] = dummy.attendance.map((r: any) => ({
             id: String(r.id),
             employee_id: String(r.employee_id),
             date: r.date,
             status: r.status as AttendanceStatus,
             time_in: r.time_in,
             time_out: r.time_out,
             breaks: r.breaks || []
         }));
         setAttendanceRecords(mappedAttendance);
         
         const years = Array.from(new Set(mappedAttendance.map((r) => new Date(r.date).getFullYear())));
         if (!years.includes(new Date().getFullYear())) years.push(new Date().getFullYear());
         setAvailableAttendanceYears(years.sort((a: number, b: number) => a - b));
      } else {
         setAvailableAttendanceYears([new Date().getFullYear()]);
      }
    }

    setLoading(false);
  }

  async function fetchAttendanceData() {
    setAttendanceLoading(true);
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 300));
    // Since we are operating purely locally, we retain the current attendanceRecords state 
    // and rely on attendanceMap to filter what renders on the grid correctly.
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
  const handlePrevEventMonth = () => {
    setCurrentEventMonth(
      new Date(currentEventMonth.getFullYear(), currentEventMonth.getMonth() - 1, 1),
    );
  };

  const handleNextEventMonth = () => {
    setCurrentEventMonth(
      new Date(currentEventMonth.getFullYear(), currentEventMonth.getMonth() + 1, 1),
    );
  };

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
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === editingEventId ? { ...ev, ...payload } : ev,
        ),
      );
    } else {
      setEvents((prev) => [...prev, { ...payload, id: generateId(), archived: false } as ScheduleEvent]);
    }

    resetEventForm();
    
    // Refresh available years
    const year = new Date(payload.date).getFullYear();
    setAvailableEventYears(prev => Array.from(new Set([...prev, year])).sort((a,b)=>a-b));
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
      // 1. Search Filter
      const search = eventSearchTerm.toLowerCase();
      const matchesSearch =
        ev.title.toLowerCase().includes(search) ||
        ev.assignee.toLowerCase().includes(search);
      
      // 2. Archive Filter
      const matchesArchive = viewArchivedEvents ? ev.archived : !ev.archived;

      // 3. Month Filter
      const targetMonthStr = `${currentEventMonth.getFullYear()}-${String(currentEventMonth.getMonth() + 1).padStart(2, '0')}`;
      const matchesDate = ev.date ? ev.date.startsWith(targetMonthStr) : false;

      return matchesSearch && matchesArchive && matchesDate;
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
      setEmployees((prev) =>
        prev.map((emp) =>
          emp.id === editingRosterId ? { ...emp, ...payload } : emp,
        ),
      );
    } else {
      setEmployees((prev) => [...prev, { ...payload, id: generateId(), archived: false } as Employee]);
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
      const { employeeId, date } = activeAttendanceCell;

      // 1. Check for existing record on this specific date
      const record = attendanceMap.get(`${employeeId}-${date}`);
      
      if (record) {
        // --- EDIT EXISTING RECORD ---
        const existingBreaks = Array.isArray(record.breaks) ? record.breaks : [];
        setAttendanceForm({
          status: record.status || "present",
          timeIn: record.time_in || "",
          timeOut: record.time_out || "",
          breaks: existingBreaks,
        });
      } else {
        // --- NEW ENTRY: PRE-FILL FROM LATEST HISTORY ---
        
        // Find the most recent record for this employee before the selected date
        // We only copy times if they were 'present' or 'late'
        const previousRecords = attendanceRecords
          .filter((r) => 
            r.employee_id === employeeId && 
            r.date < date && // History only
            (r.status === 'present' || r.status === 'late')
          )
          .sort((a, b) => {
            // Sort descending (newest date first)
            return a.date < b.date ? 1 : -1;
          });

        const latestRecord = previousRecords[0];

        if (latestRecord) {
          // Found a template! 
          // Clone the breaks but assign NEW IDs to avoid React key conflicts
          const clonedBreaks = Array.isArray(latestRecord.breaks) 
            ? latestRecord.breaks.map(b => ({ ...b, id: generateId() })) 
            : [];

          setAttendanceForm({
            status: "present", // Default to present for new entry
            timeIn: latestRecord.time_in || "",
            timeOut: latestRecord.time_out || "",
            breaks: clonedBreaks,
          });
        } else {
          // No history found? Use Clean Defaults
          setAttendanceForm({
            status: "present",
            timeIn: "",
            timeOut: "",
            breaks: [],
          });
        }
      }
    }
  }, [activeAttendanceCell, attendanceMap, attendanceRecords]);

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
    setAttendanceRecords(prev => prev.filter(r => !(r.employee_id === employeeId && r.date === date)));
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
    
    // Clean up empty strings to null
    const cleanedTimeIn = timeIn === "" ? null : timeIn;
    const cleanedTimeOut = timeOut === "" ? null : timeOut;

    const breaksPayload = breaks && breaks.length > 0 ? breaks : null;

    setAttendanceRecords(prev => {
      const existingIndex = prev.findIndex(r => r.employee_id === employeeId && r.date === date);
      const newRecord: AttendanceRecord = {
        id: existingIndex >= 0 ? prev[existingIndex].id : generateId(),
        employee_id: employeeId,
        date: date,
        status: status,
        time_in: cleanedTimeIn,
        time_out: cleanedTimeOut,
        breaks: breaksPayload,
      };

      if (existingIndex >= 0) {
        const next = [...prev];
        next[existingIndex] = newRecord;
        return next;
      }
      return [...prev, newRecord];
    });

    // Ensure year is tracked
    const year = new Date(date).getFullYear();
    setAvailableAttendanceYears(prev => Array.from(new Set([...prev, year])).sort((a,b)=>a-b));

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

    let setState: any;

    if (activeTab === "events") {
      setState = setEvents;
    } else if (activeTab === "roster") {
      setState = setEmployees;
    } else {
      setAlertConfig({ isOpen: false, ids: [], type: null });
      return;
    }

    if (type === "delete") {
      setState((prev: any) =>
        prev.filter((item: any) => !ids.includes(item.id)),
      );
    } else {
      const archived = type === "archive";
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
      className="h-screen flex flex-col p-8 overflow-hidden relative"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      {/* 1. Header Row */}
      <div className="mb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shrink-0">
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
      <div className="mb-4 flex gap-4 overflow-x-auto shrink-0 border-border">
        <button
          onClick={() => setActiveTab("events")}
          className={`pb-3 px-2 font-medium transition-colors flex items-center whitespace-nowrap ${
            activeTab === "events"
              ? "border-b-2 border-primary text-primary"
              : "text-foreground/60 hover:text-foreground"
          }`}
        >
          <Clock className="w-4 h-4 inline mr-2" />
          Planner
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
        {activeTab === "events" && (
            <motion.div
            key="events"
            variants={tabVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="flex flex-col flex-1 min-h-0"
          >
            {/* 3. Stats Row */}
            <motion.div variants={itemVariants} className="mb-4 shrink-0">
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

            {/* 6. Events Table Container */}
            <motion.div variants={itemVariants} className="flex-1 flex flex-col min-h-0">
               <Card className="flex flex-col flex-1 border-primary/20 shadow-sm overflow-hidden gap-0 py-1.5">
                  {/* Internal Toolbar */}
                  <div className="px-4 py-2 flex flex-col xl:flex-row gap-4 justify-between items-center shrink-0 border-b">
                     <div className="flex flex-col md:flex-row items-center gap-4 w-full xl:w-auto">
                        {/* Search Input */}
                        <div className="relative w-full md:w-72">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <input
                              type="text"
                              placeholder="Search events..."
                              value={eventSearchTerm}
                              onChange={(e) => setEventSearchTerm(e.target.value)}
                              className="w-full pl-9 pr-4 py-2 border rounded-lg bg-background text-sm"
                            />
                        </div>

                         {/* Event Month Selector */}
                        <div className="flex items-center gap-2">
                           <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="outline"
                                  size="icon"
                                  onClick={handlePrevEventMonth}
                                >
                                  <ChevronLeft className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Previous Month</TooltipContent>
                            </Tooltip>
                          </TooltipProvider>

                          <Popover>
                            <PopoverTrigger asChild>
                              <Button variant="ghost" className="text-sm font-semibold min-w-32 text-center whitespace-nowrap gap-2 hover:bg-muted h-9 px-2">
                                {currentEventMonth.toLocaleDateString("en-US", {
                                  month: "long",
                                  year: "numeric",
                                })}
                                <Edit2 className="w-3 h-3 text-muted-foreground" />
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-4" align="center">
                              <div className="flex gap-2">
                                <Select
                                  value={currentEventMonth.getMonth().toString()}
                                  onValueChange={(val) => {
                                    const newDate = new Date(currentEventMonth);
                                    newDate.setMonth(parseInt(val));
                                    setCurrentEventMonth(newDate);
                                  }}
                                >
                                  <SelectTrigger className="w-[120px]">
                                    <SelectValue placeholder="Month" />
                                  </SelectTrigger>
                                  <SelectContent className="max-h-[200px] [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
                                    {Array.from({length: 12}).map((_, i) => (
                                      <SelectItem key={i} value={i.toString()}>
                                        {new Date(2000, i, 1).toLocaleString('default', { month: 'long' })}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>

                                <Select
                                  value={currentEventMonth.getFullYear().toString()}
                                  onValueChange={(val) => {
                                    const newDate = new Date(currentEventMonth);
                                    newDate.setFullYear(parseInt(val));
                                    setCurrentEventMonth(newDate);
                                  }}
                                >
                                  <SelectTrigger className="w-[100px]">
                                    <SelectValue placeholder="Year" />
                                  </SelectTrigger>
                                  <SelectContent className="max-h-[200px] [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
                                    {availableEventYears.map((year) => (
                                      <SelectItem key={year} value={year.toString()}>
                                        {year}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                            </PopoverContent>
                          </Popover>

                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="outline"
                                  size="icon"
                                  onClick={handleNextEventMonth}
                                >
                                  <ChevronRight className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Next Month</TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                     </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                         <AnimatePresence>
                          {selectedIds.length > 0 && (
                             <motion.div
                                layout
                                initial={{ width: 0, opacity: 0, x: 20 }}
                                animate={{ width: "auto", opacity: 1, x: 0 }}
                                exit={{ width: 0, opacity: 0, x: 20 }}
                                className="flex items-center gap-2 overflow-hidden mr-2"
                              >
                                {/* Edit Sliding Button */}
                                <AnimatePresence>
                                    {selectedIds.length === 1 && (
                                      <motion.div
                                        initial={{ width: 0, opacity: 0, scale: 0.9 }}
                                        animate={{ width: "auto", opacity: 1, scale: 1 }}
                                        exit={{ width: 0, opacity: 0, scale: 0.9 }}
                                        transition={{ duration: 0.2 }}
                                        className="flex items-center gap-2 overflow-hidden"
                                      >
                                          <Button
                                            variant="secondary"
                                            size="sm"
                                            onClick={() => {
                                                const item = events.find(i => i.id === selectedIds[0]);
                                                if (item) handleEditEvent(item);
                                            }}
                                            className="gap-2"
                                          >
                                            <Edit2 className="w-4 h-4" /> Edit
                                          </Button>
                                          <div className="h-6 w-px bg-border mx-2" />
                                      </motion.div>
                                    )}
                                </AnimatePresence>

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
                                      <ArchiveX className="w-4 h-4" /> Unarchive
                                    </>
                                  ) : (
                                    <>
                                      <Archive className="w-4 h-4" /> Archive
                                    </>
                                  )}
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => initiateAction(selectedIds, "delete")}
                                  className="gap-2"
                                >
                                  <Trash2 className="w-4 h-4" /> Delete
                                </Button>
                                <div className="h-6 w-px bg-border mx-2" />
                                <span className="text-sm text-muted-foreground mr-2 whitespace-nowrap">
                                  {selectedIds.length} Selected
                                  </span>
                              </motion.div>
                          )}
                         </AnimatePresence>

                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setViewArchivedEvents(!viewArchivedEvents)}
                                  className={viewArchivedEvents ? "bg-amber-100 text-amber-900 hover:bg-amber-200 dark:bg-amber-900 dark:text-amber-100 dark:hover:bg-amber-800" : ""}
                                >
                                  <Archive className={`w-4 h-4 ${viewArchivedEvents ? "text-amber-900 dark:text-amber-100" : "text-muted-foreground"}`} />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>{viewArchivedEvents ? "View Active" : "View Archived"}</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>

                         <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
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
                  </div>

                  <CardContent className="flex-1 p-0 overflow-hidden relative">
                    <div className="h-full overflow-y-auto overflow-x-auto [&::-webkit-scrollbar]:w-0 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-muted-foreground/30 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:hover:bg-muted-foreground/50">
                        <Table>
                        <TableHeader>
                          <TableRow className="sticky top-0 z-20 bg-card shadow-sm hover:bg-card">
                            <TableHead className="w-12 py-1 pl-4 whitespace-nowrap">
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
                            <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                              <Button
                                variant="ghost"
                                onClick={() => requestEventSort("title")}
                                className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                              >
                                Event {getSortIcon("title", eventSortConfig)}
                              </Button>
                            </TableHead>
                            <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                              <Button
                                variant="ghost"
                                onClick={() => requestEventSort("date")}
                                className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                              >
                                Date {getSortIcon("date", eventSortConfig)}
                              </Button>
                            </TableHead>
                            <TableHead className="font-bold py-1 px-2 w-[1%] whitespace-nowrap text-left">Time</TableHead>
                            <TableHead className="font-bold py-1 px-2 w-[1%] whitespace-nowrap text-left">Duration</TableHead>
                            <TableHead className="font-bold py-1 px-2 w-[1%] whitespace-nowrap text-left">Attendees</TableHead>
                            <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                              <Button
                                variant="ghost"
                                onClick={() => requestEventSort("status")}
                                className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                              >
                                Status {getSortIcon("status", eventSortConfig)}
                              </Button>
                            </TableHead>
                            <TableHead />
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          <AnimatePresence mode="popLayout">
                            {filteredEvents.map((event) => (
                              <motion.tr
                                key={event.id}
                                layout
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={() => handleEditEvent(event)}
                                className={`border-b transition-colors cursor-pointer ${selectedIds.includes(event.id) ? "bg-primary/5 hover:bg-primary/10" : "hover:bg-muted/50"}`}
                              >
                                <TableCell className="py-1 pl-4">
                                  <input
                                    type="checkbox"
                                    className="accent-primary h-4 w-4 rounded border-gray-300"
                                    checked={selectedIds.includes(event.id)}
                                    onClick={(e) => e.stopPropagation()}
                                    onChange={() => handleSelect(event.id)}
                                  />
                                </TableCell>
                                <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                                  <div className="font-medium">{event.title}</div>
                                </TableCell>
                                <TableCell className="py-1 px-2 whitespace-nowrap text-left">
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
                                <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                                  <span className="text-sm">
                                    {formatTime(event.time)}
                                  </span>
                                </TableCell>
                                <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                                  <span className="text-sm text-muted-foreground">
                                    {event.duration || "—"}
                                  </span>
                                </TableCell>
                                <TableCell className="py-1 px-2 whitespace-nowrap text-left">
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
                                <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                                  <select
                                    value={event.status}
                                    onClick={(e) => e.stopPropagation()}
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
                                <TableCell />
                              </motion.tr>
                            ))}
                          </AnimatePresence>
                        </TableBody>
                      </Table>
                    </div>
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
            className="flex flex-col flex-1 min-h-0"
          >
            {/* 3. Summary Cards */}
            <motion.div
              variants={itemVariants}
              className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 shrink-0"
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

            {/* 6. Employees Table Container */}
            <motion.div variants={itemVariants} className="flex-1 flex flex-col min-h-0">
               <Card className="flex flex-col flex-1 border-primary/20 shadow-sm overflow-hidden gap-0 py-1.5">
                   {/* Internal Toolbar */}
                  <div className="px-4 py-2 flex flex-col md:flex-row gap-4 justify-between items-center shrink-0 border-b">
                     <div className="relative w-full md:w-72">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <input
                          type="text"
                          placeholder="Search employees..."
                          value={rosterSearchTerm}
                          onChange={(e) => setRosterSearchTerm(e.target.value)}
                          className="w-full pl-9 pr-4 py-2 border rounded-lg bg-background text-sm"
                        />
                      </div>

                       <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                          <AnimatePresence>
                             {selectedIds.length > 0 && (
                                <motion.div
                                  layout
                                  initial={{ width: 0, opacity: 0, x: 20 }}
                                  animate={{ width: "auto", opacity: 1, x: 0 }}
                                  exit={{ width: 0, opacity: 0, x: 20 }}
                                  className="flex items-center gap-2 overflow-hidden mr-2"
                                >
                                  {/* Edit Sliding Button */}
                                  <AnimatePresence>
                                    {selectedIds.length === 1 && (
                                      <motion.div
                                        initial={{ width: 0, opacity: 0, scale: 0.9 }}
                                        animate={{ width: "auto", opacity: 1, scale: 1 }}
                                        exit={{ width: 0, opacity: 0, scale: 0.9 }}
                                        transition={{ duration: 0.2 }}
                                        className="flex items-center gap-2 overflow-hidden"
                                      >
                                          <Button
                                            variant="secondary"
                                            size="sm"
                                            onClick={() => {
                                                const item = employees.find(i => i.id === selectedIds[0]);
                                                if (item) handleEditRoster(item);
                                            }}
                                            className="gap-2"
                                          >
                                            <Edit2 className="w-4 h-4" /> Edit
                                          </Button>
                                          <div className="h-6 w-px bg-border mx-2" />
                                      </motion.div>
                                    )}
                                  </AnimatePresence>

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
                                        <ArchiveX className="w-4 h-4" /> Unarchive
                                      </>
                                    ) : (
                                      <>
                                        <Archive className="w-4 h-4" /> Archive
                                      </>
                                    )}
                                  </Button>
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => initiateAction(selectedIds, "delete")}
                                    className="gap-2"
                                  >
                                    <Trash2 className="w-4 h-4" /> Delete
                                  </Button>
                                  <div className="h-6 w-px bg-border mx-2" />
                                  <span className="text-sm text-muted-foreground mr-2 whitespace-nowrap">
                                    {selectedIds.length} Selected
                                  </span>
                                </motion.div>
                             )}
                          </AnimatePresence>

                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setViewArchivedRoster(!viewArchivedRoster)}
                                  className={viewArchivedRoster ? "bg-amber-100 text-amber-900 hover:bg-amber-200 dark:bg-amber-900 dark:text-amber-100 dark:hover:bg-amber-800" : ""}
                                >
                                  <Archive className={`w-4 h-4 ${viewArchivedRoster ? "text-amber-900 dark:text-amber-100" : "text-muted-foreground"}`} />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>{viewArchivedRoster ? "View Active" : "View Archived"}</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>

                         <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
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
                  </div>

                  <CardContent className="flex-1 p-0 overflow-hidden relative">
                    <div className="h-full overflow-y-auto overflow-x-auto [&::-webkit-scrollbar]:w-0 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-muted-foreground/30 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:hover:bg-muted-foreground/50">
                        <Table>
                        <TableHeader>
                          <TableRow className="sticky top-0 z-20 bg-card shadow-sm hover:bg-card">
                            <TableHead className="w-12 py-1 pl-4 whitespace-nowrap">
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
                            <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                              <Button
                                variant="ghost"
                                onClick={() => requestRosterSort("employee_id")}
                                className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                              >
                                ID {getSortIcon("employee_id", rosterSortConfig)}
                              </Button>
                            </TableHead>
                            <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                              <Button
                                variant="ghost"
                                onClick={() => requestRosterSort("full_name")}
                                className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                              >
                                Name {getSortIcon("full_name", rosterSortConfig)}
                              </Button>
                            </TableHead>
                            <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                                <Button
                                    variant="ghost"
                                    onClick={() => requestRosterSort("email")}
                                    className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                                >
                                    Contacts {getSortIcon("email", rosterSortConfig)}
                                </Button>
                            </TableHead>
                            <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                              <Button
                                variant="ghost"
                                onClick={() => requestRosterSort("department")}
                                className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                              >
                                Department{" "}
                                {getSortIcon("department", rosterSortConfig)}
                              </Button>
                            </TableHead>
                            <TableHead className="font-bold py-1 px-2 w-[1%] whitespace-nowrap text-left">Work Info</TableHead>
                            <TableHead className="font-bold py-1 px-2 w-[1%] whitespace-nowrap text-left">Shift</TableHead>
                            <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                              <Button
                                variant="ghost"
                                onClick={() => requestRosterSort("status")}
                                className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                              >
                                Status {getSortIcon("status", rosterSortConfig)}
                              </Button>
                            </TableHead>
                            <TableHead />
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
                                      <TableCell colSpan={9} className="py-3">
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
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    onClick={() => handleEditRoster(emp)}
                                    className={`border-b transition-colors cursor-pointer ${selectedIds.includes(emp.id) ? "bg-primary/5 hover:bg-primary/10" : "hover:bg-muted/50"}`}
                                  >
                                    <TableCell className="py-1 pl-4">
                                      <input
                                        type="checkbox"
                                        className="accent-primary h-4 w-4 rounded border-gray-300"
                                        checked={selectedIds.includes(emp.id)}
                                        onClick={(e) => e.stopPropagation()}
                                        onChange={() => handleSelect(emp.id)}
                                      />
                                    </TableCell>
                                    <TableCell className="font-mono text-xs font-semibold py-1 px-2 whitespace-nowrap text-left">
                                      {emp.employee_id || "N/A"}
                                    </TableCell>
                                    <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                                      <div className="font-medium">
                                        {emp.full_name}
                                      </div>
                                      <div className="text-xs text-muted-foreground">
                                        {emp.position}
                                      </div>
                                    </TableCell>
                                    <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                                      <div className="flex flex-col text-sm">
                                         <span className="text-sm font-medium">{emp.email || "-"}</span>
                                         <span className="text-muted-foreground text-xs">
                                           {emp.phone || "-"}
                                         </span>
                                       </div>
                                    </TableCell>
                                    <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                                      <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-secondary text-secondary-foreground border border-secondary-foreground/20">
                                        {emp.department}
                                      </span>
                                    </TableCell>
                                    <TableCell className="py-1 px-2 whitespace-nowrap text-left">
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
                                    <TableCell className="py-1 px-2 whitespace-nowrap text-left">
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
                                    <TableCell className="py-1 px-2 whitespace-nowrap text-left">
                                      <div className="flex items-center gap-2">
                                        <select
                                          value={emp.status}
                                          onClick={(e) => e.stopPropagation()}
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
                                    <TableCell />
                                  </motion.tr>
                                </Fragment>
                              );
                            })}
                          </AnimatePresence>
                        </TableBody>
                      </Table>
                    </div>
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
            className="flex flex-col flex-1 min-h-0"
          >
            {/* Integrated Card Layout for Attendance Grid */}
             <Card className="flex flex-col flex-1 border-primary/20 shadow-sm overflow-hidden gap-0 py-1.5">
               {/* Internal Toolbar */}
               <div className="px-4 py-2 flex flex-col xl:flex-row gap-4 justify-between items-center shrink-0 border-b">
                   {/* Left: Search + Refresh + Month Nav */}
                  <div className="flex flex-col md:flex-row items-center gap-4 w-full xl:w-auto">
                     <div className="relative w-full md:w-72">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <input
                          type="text"
                          placeholder="Search Employee, Position..."
                          value={attendanceSearchTerm}
                          onChange={(e) => setAttendanceSearchTerm(e.target.value)}
                          className="w-full pl-9 pr-4 py-2 border rounded-lg bg-background text-sm"
                        />
                      </div>

                      <div className="flex items-center gap-2">
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="outline"
                                size="icon"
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

                        <Popover>
                          <PopoverTrigger asChild>
                            <Button variant="ghost" className="text-sm font-semibold min-w-32 text-center whitespace-nowrap gap-2 hover:bg-muted h-9 px-2">
                              {currentMonth.toLocaleDateString("en-US", {
                                month: "long",
                                year: "numeric",
                              })}
                              <Edit2 className="w-3 h-3 text-muted-foreground" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-4" align="center">
                            <div className="flex gap-2">
                              <Select
                                value={currentMonth.getMonth().toString()}
                                onValueChange={(val) => {
                                  const newDate = new Date(currentMonth);
                                  newDate.setMonth(parseInt(val));
                                  setCurrentMonth(newDate);
                                }}
                              >
                                <SelectTrigger className="w-[120px]">
                                  <SelectValue placeholder="Month" />
                                </SelectTrigger>
                                <SelectContent className="max-h-[200px] [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
                                  {Array.from({length: 12}).map((_, i) => (
                                    <SelectItem key={i} value={i.toString()}>
                                      {new Date(2000, i, 1).toLocaleString('default', { month: 'long' })}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>

                              <Select
                                value={currentMonth.getFullYear().toString()}
                                onValueChange={(val) => {
                                  const newDate = new Date(currentMonth);
                                  newDate.setFullYear(parseInt(val));
                                  setCurrentMonth(newDate);
                                }}
                              >
                                <SelectTrigger className="w-[100px]">
                                  <SelectValue placeholder="Year" />
                                </SelectTrigger>
                                <SelectContent className="max-h-[200px] [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
                                  {availableAttendanceYears.map((year) => (
                                    <SelectItem key={year} value={year.toString()}>
                                      {year}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          </PopoverContent>
                        </Popover>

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
                      </div>
                  </div>

                  {/* Right: Legend & Actions */}
                  <div className="flex flex-col md:flex-row items-center gap-4 w-full xl:w-auto justify-end">
                      <div className="flex gap-1 overflow-x-auto max-w-full pb-1 md:pb-0">
                        {[
                          { label: "Clear", value: "clear", icon: Eraser, color: "bg-gray-100 text-gray-800 border-gray-200" },
                        ].map((option) => {
                          const Icon = option.icon;
                          const isSelected = selectedTool === option.value;
                          return (
                            <TooltipProvider key={option.value}>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button
                                    onClick={() => setSelectedTool(isSelected ? null : (option.value as AttendanceStatus))}
                                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border transition-all text-xs font-medium ${
                                      isSelected
                                        ? `${option.color} ring-1 ring-primary`
                                        : "bg-background border-border text-muted-foreground hover:bg-muted"
                                    }`}
                                  >
                                    <Icon className="w-3.5 h-3.5" />
                                    {option.label}
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent>Use Tool</TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          );
                        })}
                      </div>

                      <div className="h-6 w-px bg-border hidden md:block" />

                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => setShowReportModal(true)}
                        className="gap-2 whitespace-nowrap"
                      >
                        <FileText className="w-4 h-4" />
                        Report
                      </Button>
                  </div>
               </div>

               {/* Grid Content */}
               <CardContent className="flex-1 p-0 overflow-hidden relative">
                  <div className="h-full overflow-y-auto overflow-x-auto [&::-webkit-scrollbar]:w-0 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-muted-foreground/30 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:hover:bg-muted-foreground/50">
                    {attendanceLoading ? (
                      <div className="p-12 flex flex-col items-center justify-center text-muted-foreground h-full">
                        <Loader2 className="animate-spin h-8 w-8 mb-2 text-primary" />
                        <p className="text-sm">Loading attendance records...</p>
                      </div>
                    ) : (
                      <div
                        className={`min-w-max ${selectedTool ? 'cursor-[url(\'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 19 7-7 3 3-7 7-3-3z"/><path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="m2 2 7.586 7.586"/><circle cx="11" cy="11" r="2"/></svg>\'),_auto]' : "cursor-default"}`}
                      >
                        <Table>
                          <TableHeader>
                            <TableRow className="sticky top-0 z-20 bg-card shadow-sm hover:bg-card">
                              <TableHead className="min-w-64 py-2 pl-4 text-left">
                                <Button
                                  variant="ghost"
                                  onClick={handleAttendanceSort}
                                  className="px-0 font-medium flex items-center justify-start hover:bg-transparent"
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
                                  <div className="flex flex-col items-center justify-center h-full">
                                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                                      {day.toLocaleDateString("en-US", {
                                        weekday: "short",
                                      })}
                                    </span>
                                    <span
                                      className={`font-bold text-sm ${day.toDateString() === new Date().toDateString() ? "text-primary bg-primary/10 rounded-full w-6 h-6 flex items-center justify-center mt-0.5" : "mt-0.5"}`}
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
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  exit={{ opacity: 0 }}
                                  className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
                                >
                                  <TableCell className="font-medium whitespace-nowrap py-2 pl-4 text-left sticky left-0 bg-background/95 z-10 border-r shadow-[4px_0_8px_-4px_rgba(0,0,0,0.1)]">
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
                                        className={`w-full h-full min-h-12 flex items-center justify-center ${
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
                  </div>
               </CardContent>
             </Card>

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
      
      {/* Attendance Status Selection Modal, Assignee Selection Modal, Roster Department Selection Modal, Confirmation Dialog, Event Form, Roster Form remain here ... */}
      <AnimatePresence>
        {activeAttendanceCell && (
          // ... (Existing Attendance Modal)
          <>
            <motion.div
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-black/20 z-50 backdrop-blur-sm"
              onClick={() => setActiveAttendanceCell(null)}
            />
            <motion.div
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
            >
              <Card className="w-full max-w-2xl pointer-events-auto border-primary/20 shadow-2xl relative max-h-[90vh] flex flex-col overflow-hidden bg-background">
                <CardHeader className="flex flex-row items-center justify-between border-b space-y-0">
                  <CardTitle className="text-lg">
                    Attendance Detail
                  </CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-full"
                    onClick={() => setActiveAttendanceCell(null)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </CardHeader>
                
                <CardContent className="overflow-y-auto p-4 py-0 space-y-6 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
                  {/* Employee Context Section (Read Only) */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 border-border/50 ">
                      <User className="w-5 h-5 text-primary" />
                      <h3 className="text-lg font-semibold text-foreground/80">
                        Employee Information
                      </h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium">Employee Name</label>
                        <input 
                          disabled
                          type="text" 
                          value={employees.find(e => e.id === activeAttendanceCell.employeeId)?.full_name || "Unknown"}
                          className="w-full px-4 py-2 border border-input rounded-lg bg-muted/50 text-muted-foreground cursor-not-allowed"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Date</label>
                        <input 
                          disabled
                          type="text" 
                          value={(() => {
                            const [year, month, day] = activeAttendanceCell.date.split('-').map(Number);
                            const date = new Date(year, month - 1, day);
                            return date.toLocaleDateString(undefined, {
                              weekday: 'long',
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            });
                          })()}
                          className="w-full px-4 py-2 border border-input rounded-lg bg-muted/50 text-muted-foreground cursor-not-allowed"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Status Selection Section */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 pb-2 border-border/50">
                      <Check className="w-5 h-5 text-primary" />
                      <h3 className="text-lg font-semibold text-foreground/80">
                        Daily Status
                      </h3>
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {[
                        { label: "Present", value: "present", icon: Check },
                        { label: "Absent", value: "absent", icon: X },
                        { label: "Late", value: "late", icon: Clock },
                        { label: "On Leave", value: "on_leave", icon: CalendarDays },
                      ].map((option) => {
                        const isSelected = attendanceForm.status === option.value;
                        const Icon = option.icon;
                        return (
                          <button
                            key={option.value}
                            onClick={() => setAttendanceForm(prev => ({ ...prev, status: option.value as AttendanceStatus }))}
                            className={`flex flex-col items-center justify-center gap-2 p-3 rounded-lg border transition-all ${
                              isSelected
                                ? "bg-primary text-primary-foreground border-primary shadow-md ring-1 ring-primary"
                                : "bg-background hover:bg-muted border-input"
                            }`}
                          >
                            <Icon className="w-5 h-5" />
                            <span className="text-xs font-semibold">{option.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Time Logs Section (Conditional) */}
                  {(attendanceForm.status === "present" || attendanceForm.status === "late") && (
                    <div className="space-y-6 animate-in fade-in slide-in-from-top-2 duration-300">
                        
                        {/* Time Inputs */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <label className="text-sm font-medium text-muted-foreground">
                              Time In
                            </label>
                            <div className="relative">
                              <Clock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                              <input
                                type="time"
                                value={attendanceForm.timeIn}
                                onChange={(e) => setAttendanceForm(prev => ({ ...prev, timeIn: e.target.value }))}
                                className="w-full pl-9 pr-3 py-2 text-sm border rounded-lg bg-background focus:ring-2 focus:ring-primary/20 outline-none"
                              />
                            </div>
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-sm font-medium text-muted-foreground">
                              Time Out
                            </label>
                            <div className="relative">
                              <Clock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                              <input
                                type="time"
                                value={attendanceForm.timeOut}
                                onChange={(e) => setAttendanceForm(prev => ({ ...prev, timeOut: e.target.value }))}
                                className="w-full pl-9 pr-3 py-2 text-sm border rounded-lg bg-background focus:ring-2 focus:ring-primary/20 outline-none"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Breaks Section */}
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                              <Coffee className="w-4 h-4" /> Break Periods
                            </label>
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="h-7 text-xs px-3 gap-1 border-dashed"
                              onClick={handleAddBreak}
                            >
                              <Plus className="w-3 h-3" /> Add Break
                            </Button>
                          </div>

                          <div className="flex flex-col gap-3">
                              {attendanceForm.breaks.length === 0 && (
                                <div className="w-full text-sm text-muted-foreground text-center py-4 bg-muted/20 rounded-lg border border-dashed border-border italic">
                                  No breaks recorded
                                </div>
                              )}
                              {attendanceForm.breaks.map((breakTime) => (
                                <div key={breakTime.id} className="flex items-center gap-3 w-full p-2 rounded-lg bg-muted/20 border border-border/50">
                                  <div className="relative flex-1">
                                      <input
                                          type="time"
                                          value={breakTime.start}
                                          onChange={(e) => handleUpdateBreak(breakTime.id, 'start', e.target.value)}
                                          className="w-full px-3 py-2 text-sm border rounded bg-background focus:ring-1 focus:ring-primary"
                                          placeholder="Start Time"
                                      />
                                  </div>
                                  <span className="text-muted-foreground text-xs font-medium">-</span>
                                  <div className="relative flex-1">
                                      <input
                                          type="time"
                                          value={breakTime.end}
                                          onChange={(e) => handleUpdateBreak(breakTime.id, 'end', e.target.value)}
                                          className="w-full px-3 py-2 text-sm border rounded bg-background focus:ring-1 focus:ring-primary"
                                          placeholder="End Time"
                                      />
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleRemoveBreak(breakTime.id)}
                                    className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              ))}
                          </div>
                        </div>

                        {/* Total Hours Calculation Banner */}
                        <div className="mt-4 p-4 bg-primary/5 rounded-lg border border-primary/10 flex justify-between items-center">
                          <div className="flex flex-col">
                            <span className="text-xs font-semibold uppercase text-primary tracking-wider">Total Rendered</span>
                            <span className="text-xs text-muted-foreground">Excluding breaks</span>
                          </div>
                          <div className="flex items-baseline gap-1">
                            <span className="text-2xl font-bold text-foreground">
                              {(() => {
                                  if (!attendanceForm.timeIn || !attendanceForm.timeOut) return "0.00";
                                  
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
                                  
                                  return hours.toFixed(2);
                                })()}
                            </span>
                            <span className="text-sm font-medium text-muted-foreground">hours</span>
                          </div>
                        </div>
                    </div>
                  )}
                </CardContent>
                
                {/* Footer Actions */}
                <div className="p-4 py-0 flex justify-between items-center bg-muted/5">
                  <Button
                    variant="ghost"
                    onClick={() => {
                      removeAttendanceStatus(activeAttendanceCell.employeeId, activeAttendanceCell.date);
                      setActiveAttendanceCell(null);
                    }}
                    className="text-destructive hover:text-destructive hover:bg-destructive/10 gap-2"
                  >
                    <Trash2 className="w-4 h-4" /> Delete
                  </Button>
                  <div className="flex gap-3">
                      <Button
                      variant="ghost"
                      onClick={() => setActiveAttendanceCell(null)}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleSaveForm}
                      className="gap-2 px-6"
                    >
                      <Save className="w-4 h-4" />
                      Save Record
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isAssigneeSelectorOpen && (
          // ... (Existing Assignee Modal)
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
              className="fixed inset-0 z-[70] flex items-center justify-center p-4 pointer-events-none"
            >
              <div className="w-[400px] max-w-[90vw] bg-background border rounded-xl shadow-2xl flex flex-col max-h-125 pointer-events-auto">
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
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isDepartmentSelectorOpen && (
          // ... (Existing Department Selector Modal)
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
              className="fixed inset-0 z-[70] flex items-center justify-center p-4 pointer-events-none"
            >
              <div className="w-[400px] max-w-[90vw] bg-background border rounded-xl shadow-2xl flex flex-col max-h-125 pointer-events-auto">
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
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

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
                ? "This action cannot be undone. This will permanently remove the record."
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
      
      {/* Event and Roster Forms (Moved to end for consistent positioning) */}
      <AnimatePresence>
        {showEventForm && (
          // ... (Existing Event Form Modal)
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
              className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
            >
               <Card className="w-full max-w-2xl pointer-events-auto border-primary/20 shadow-2xl relative max-h-[90vh] flex flex-col overflow-hidden bg-background">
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
                      <div className="relative">
                        <input
                          type="date"
                          value={eventFormData.date}
                          onChange={(e) =>
                            setEventFormData({
                              ...eventFormData,
                              date: e.target.value,
                            })
                          }
                          className="px-4 py-2 border border-input rounded-lg bg-background w-full pr-8"
                        />
                        {eventFormData.date && (
                          <button
                            type="button"
                            onClick={() =>
                              setEventFormData({ ...eventFormData, date: "" })
                            }
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-red-500 transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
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
          // ... (Existing Roster Form Modal)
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
              className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
            >
              <Card className="w-full max-w-2xl pointer-events-auto border-primary/20 shadow-2xl relative max-h-[90vh] flex flex-col overflow-hidden bg-background">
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
                      <div className="flex flex-col gap-2 relative">
  <label className="text-sm font-medium">
    Employee ID<span className="text-red-600"> *</span>
  </label>
  <div className="relative">
    <input
      type="text"
      value={rosterFormData.employee_id}
      onChange={handleEmployeeIdChange}
      className={`w-full px-4 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 ${
        employeeIdWarning
          ? "border-red-500 focus:ring-red-500"
          : "border-input focus:ring-primary/20"
      }`}
      required
    />
    {employeeIdWarning && (
      <div className="absolute right-3 top-2.5 text-red-500">
        <AlertCircle className="w-5 h-5" />
      </div>
    )}
  </div>
  {employeeIdWarning && (
    <span className="text-xs text-red-600 font-medium">
      {employeeIdWarning}
    </span>
  )}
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
                        <div className="relative">
                          <input
                            type="date"
                            value={rosterFormData.start_date}
                            onChange={(e) =>
                              setRosterFormData({
                                ...rosterFormData,
                                start_date: e.target.value,
                              })
                            }
                            className="w-full px-4 py-2 border border-input rounded-lg bg-background pr-8"
                          />
                          {rosterFormData.start_date && (
                            <button
                              type="button"
                              onClick={() =>
                                setRosterFormData({
                                  ...rosterFormData,
                                  start_date: "",
                                })
                              }
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-red-500 transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div>
                        <label className="text-sm font-medium">
                          End Date
                        </label>
                        <div className="relative">
                          <input
                            type="date"
                            value={rosterFormData.end_date}
                            onChange={(e) =>
                              setRosterFormData({
                                ...rosterFormData,
                                end_date: e.target.value,
                              })
                            }
                            className="w-full px-4 py-2 border border-input rounded-lg bg-background pr-8"
                          />
                          {rosterFormData.end_date && (
                            <button
                              type="button"
                              onClick={() =>
                                setRosterFormData({
                                  ...rosterFormData,
                                  end_date: "",
                                })
                              }
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-red-500 transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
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
                  <Button onClick={handleRosterSubmit} disabled={!!employeeIdWarning}>
  {editingRosterId ? "Update Employee" : "Create Employee"}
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

// The updated AttendanceReportModal component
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
  const [companyInfo, setCompanyInfo] = useState({
    company_name: "",
    address: "",
    proprietor: "",
    tin: "",
    phone: "",
    email: "",
    logo_url: "",
    show_company_name_pdf: true,
    show_address_pdf: true,
    show_proprietor_pdf: true,
    show_tin_pdf: true,
    show_phone_pdf: true,
    show_email_pdf: true,
    show_logo_pdf: true,
  });

  useEffect(() => {
    async function fetchCompanySettings() {
      if (!isOpen) return;
      
      // Fetch settings dynamically from dummyData generator
      const dummyData = generateDummyData();
      if (dummyData.companyInfo) {
        setCompanyInfo(dummyData.companyInfo);
      }
    }
    fetchCompanySettings();
  }, [isOpen]);

  // Helper to safely format Date to YYYY-MM-DD
  const toLocalYMD = (d: Date) => {
    const offset = d.getTimezoneOffset();
    const local = new Date(d.getTime() - offset * 60 * 1000);
    return local.toISOString().split("T")[0];
  };

  // Helper to calculate hours for a single record
  const calculateHours = (r: AttendanceRecord) => {
    if (!r.time_in || !r.time_out) return 0;
    
    const getMinutes = (time: string) => {
      const [h, m] = time.split(':').map(Number);
      return isNaN(h) ? 0 : h * 60 + m;
    };

    const startMin = getMinutes(r.time_in);
    const endMin = getMinutes(r.time_out);
    let diffMin = endMin - startMin;
    if (diffMin < 0) diffMin += 24 * 60; // Handle overnight

    // Subtract Breaks
    let totalBreakMin = 0;
    if (r.breaks && Array.isArray(r.breaks)) {
      r.breaks.forEach((b: any) => {
        if (b.start && b.end) {
          const bStart = getMinutes(b.start);
          const bEnd = getMinutes(b.end);
          let bDiff = bEnd - bStart;
          if (bDiff < 0) bDiff += 24 * 60;
          totalBreakMin += bDiff;
        }
      });
    }

    const netMinutes = Math.max(0, diffMin - totalBreakMin);
    return netMinutes / 60;
  };

  // Helper to format work days string (e.g., "M, T, W")
  const getWorkDaysString = (workDays: WorkDays) => {
    if (!workDays) return "";
    const days = [
      { key: "sunday", label: "Su" },
      { key: "monday", label: "M" },
      { key: "tuesday", label: "Tu" },
      { key: "wednesday", label: "W" },
      { key: "thursday", label: "Th" },
      { key: "friday", label: "F" },
      { key: "saturday", label: "Sa" },
    ];
    return days
      .filter((d) => workDays[d.key as keyof WorkDays])
      .map((d) => d.label)
      .join(", ");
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
        const onLeave = empRecords.filter((r) => r.status === "on_leave").length;
        
        // Calculate Total Hours
        let totalHours = 0;
        empRecords.forEach(r => {
          if (r.status === 'present' || r.status === 'late') {
            totalHours += calculateHours(r);
          }
        });

        // Format Work Days Schedule
        const workDaysStr = getWorkDaysString(emp.work_days);

        return { ...emp, stats: { present, absent, late, onLeave, workDaysStr, totalHours: totalHours.toFixed(2) } };
      })
      .sort((a, b) => a.full_name.localeCompare(b.full_name));
  }, [employees, attendanceRecords, dateRange]);

  // --- PDF DOWNLOAD HANDLER ---
  const handleDownloadPdf = async () => {
    const element = document.getElementById("attendance-report-content");
    if (!element) return;

    setIsDownloading(true);

    // Generate Filename
    const dateStr = dateRangeText.replace(/ /g, "_").replace(/,/g, "");
    const filename = `Attendance_Report_${dateStr}.pdf`;

    // Convert logo img src to base64 so it renders inside the iframe
    const cloneEl = element.cloneNode(true) as HTMLElement;
    const imgs = cloneEl.querySelectorAll("img");
    await Promise.all(
      Array.from(imgs).map(
        (img) =>
          new Promise<void>((resolve) => {
            if (!img.src) return resolve();
            const canvas = document.createElement("canvas");
            const image = new Image();
            image.crossOrigin = "anonymous";
            image.onload = () => {
              canvas.width = image.naturalWidth;
              canvas.height = image.naturalHeight;
              canvas.getContext("2d")?.drawImage(image, 0, 0);
              try {
                img.src = canvas.toDataURL("image/png");
              } catch {}
              resolve();
            };
            image.onerror = () => resolve();
            image.src = img.src;
          }),
      ),
    );

    const printContents = cloneEl.innerHTML;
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

  const ATTENDANCE_PRINT_STYLE_ID = "attendance-print-styles";
  const ensureAttendancePrintStyles = () => {
    if (typeof document === "undefined") return;
    if (document.getElementById(ATTENDANCE_PRINT_STYLE_ID)) return;
    const s = document.createElement("style");
    s.id = ATTENDANCE_PRINT_STYLE_ID;
    s.textContent = `
      @media print {
        html, body {
          margin: 0 !important;
          padding: 0 !important;
          background: #fff !important;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
        body > * { display: none !important; }
        #__attendance_print_clone__ {
          display: block !important;
          position: static !important;
          width: 210mm !important;
          min-height: 297mm !important;
          margin: 0 auto !important;
          box-shadow: none !important;
          background: #fff !important;
          padding: 20mm 18mm !important;
          box-sizing: border-box !important;
        }
        #__attendance_print_clone__ .print-grey-row {
          background-color: #f3f4f6 !important;
        }
        #__attendance_print_clone__ .layout-table,
        #__attendance_print_clone__ .layout-table td { border: none !important; }
        @page { size: A4 portrait; margin: 0; }
      }
    `;
    document.head.appendChild(s);
  };

  const handlePrint = (elementId: string) => {
    ensureAttendancePrintStyles();
    const src = document.getElementById(elementId);
    if (!src) return;
    const clone = src.cloneNode(true) as HTMLElement;
    clone.id = "__attendance_print_clone__";
    document.body.appendChild(clone);
    requestAnimationFrame(() => {
      window.print();
      const done = () => {
        clone.remove();
        window.removeEventListener("afterprint", done);
      };
      window.addEventListener("afterprint", done);
      setTimeout(() => clone.remove(), 2000);
    });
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

                  {/* Print Button */}
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2"
                    onClick={() => handlePrint("attendance-report-content")}
                  >
                    <Printer className="w-4 h-4" /> Print PDF
                  </Button>

                  {/* Updated Download Button to match Print style */}
                  <Button
                    variant="outline"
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
                {companyInfo.show_logo_pdf && companyInfo.logo_url && (
                  <div style={{ marginTop: "-10mm", marginBottom: "4px" }}>
                    <img
                      src={companyInfo.logo_url}
                      alt="Company Logo"
                      style={{ maxHeight: "70px", objectFit: "contain" }}
                    />
                  </div>
                )}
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
                          width: "65%",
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
                          {companyInfo.company_name}
                        </h1>
                        <p
                          className="italic"
                          style={{
                            fontSize: "11px",
                            lineHeight: "1.5",
                            color: "#333",
                          }}
                        >
                          {companyInfo.address}
                        </p>
                        <p
                          className="italic"
                          style={{
                            fontSize: "11px",
                            lineHeight: "1.5",
                            color: "#333",
                          }}
                        >
                          {companyInfo.proprietor}
                        </p>
                        <p
                          className="italic"
                          style={{
                            fontSize: "11px",
                            lineHeight: "1.5",
                            color: "#333",
                          }}
                        >
                          {companyInfo.tin}
                        </p>
                        {companyInfo.show_phone_pdf && companyInfo.phone && (
                          <p
                            className="italic"
                            style={{
                              fontSize: "11px",
                              lineHeight: "1.5",
                              color: "#333",
                            }}
                          >
                            {companyInfo.phone}
                          </p>
                        )}
                        {companyInfo.show_email_pdf && companyInfo.email && (
                          <p
                            className="italic"
                            style={{
                              fontSize: "11px",
                              lineHeight: "1.5",
                              color: "#333",
                            }}
                          >
                            {companyInfo.email}
                          </p>
                        )}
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
                            fontSize: "27px",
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
                                {format(new Date(), "MMM dd, yyyy")}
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
                      fontSize: "12px", // Slightly smaller font to fit columns
                      borderCollapse: "collapse",
                      border: "1px solid #000",
                      tableLayout: "fixed",
                    }}
                  >
                    <colgroup>
                      <col style={{ width: "10%" }} />
                      <col style={{ width: "30%" }} />
                      <col style={{ width: "20%" }} />
                      <col style={{ width: "8%" }} />
                      <col style={{ width: "8%" }} />
                      <col style={{ width: "8%" }} />
                      <col style={{ width: "8%" }} />
                      <col style={{ width: "8%" }} />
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
                            padding: "6px 4px",
                            textAlign: "center",
                            borderRight: "1px solid #000",
                          }}
                        >
                          ID
                        </th>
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
                            textAlign: "center",
                            borderRight: "1px solid #000",
                            lineHeight: "1.1",
                          }}
                        >
                          WORK DAYS
                        </th>
                        <th
                          className="font-bold"
                          style={{
                            padding: "6px 4px",
                            textAlign: "center",
                            borderRight: "1px solid #000",
                          }}
                        >
                          PRES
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
                          ABS
                        </th>
                        <th
                          className="font-bold"
                          style={{
                            padding: "6px 4px",
                            textAlign: "center",
                            borderRight: "1px solid #000",
                          }}
                        >
                          LEAVE
                        </th>
                        <th
                          className="font-bold"
                          style={{ 
                            padding: "6px 4px", 
                            textAlign: "center",
                            // No border right for last column if bordered table
                          }}
                        >
                          HOURS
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
                                padding: "5px 4px",
                                textAlign: "center",
                                borderRight: "1px solid #000",
                                fontFamily: "monospace",
                              }}
                            >
                              {emp.employee_id}
                            </td>
                            <td
                              style={{
                                padding: "5px 8px",
                                textAlign: "left",
                                borderRight: "1px solid #000",
                                overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"
                              }}
                            >
                              {emp.full_name}
                            </td>
                             <td
                              style={{
                                padding: "5px 4px",
                                textAlign: "center",
                                borderRight: "1px solid #000",
                                fontSize: "10px",
                                fontWeight: "bold"
                              }}
                            >
                              {emp.stats.workDaysStr}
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
                                borderRight: "1px solid #000",
                              }}
                            >
                              {emp.stats.onLeave}
                            </td>
                             <td
                              style={{
                                padding: "5px 4px",
                                textAlign: "center",
                              }}
                            >
                              {emp.stats.totalHours}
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