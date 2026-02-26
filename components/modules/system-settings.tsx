"use client";

import { useState, useEffect, useMemo } from "react";
import { generateDummyData } from "@/lib/dummyData";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Users,
  Shield,
  Plus,
  Search,
  Check,
  X,
  Trash2,
  RefreshCw,
  User,
  Edit2,
  AlertTriangle,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Activity,
  Copy,
  Lock,
  Settings,
  Building2,
  Save,
  Info,
  FileText,
  Image as ImageIcon
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { motion, AnimatePresence, Variants } from "framer-motion";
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
import { Badge } from "@/components/ui/badge";

// --- Types ---
type SettingsTab = "users" | "general";
type UserRole = "admin" | "sales" | "operations" | "staff" | "hr";
type SortKey = keyof UserProfile | "module_count";

interface UserProfile {
  id: string;
  username: string;
  full_name: string;
  email: string;
  role: UserRole;
  avatar_url?: string;
  status: "active" | "inactive";
  last_active?: string;
  allowed_modules: string[];
}

interface CompanyInfo {
  id?: string;
  company_name: string;
  address: string;
  proprietor: string;
  tin: string;
  phone: string;
  email: string;
  logo_url?: string;
  show_company_name_pdf: boolean;
  show_address_pdf: boolean;
  show_proprietor_pdf: boolean;
  show_tin_pdf: boolean;
  show_phone_pdf: boolean;
  show_email_pdf: boolean;
  show_logo_pdf: boolean;
}

// Available modules
const AVAILABLE_MODULES = [
  { id: "dashboard", label: "Dashboard" },
  { id: "invoices", label: "Sales & Invoices" },
  { id: "inventory", label: "Inventory" },
  { id: "contacts", label: "Contacts (CRM)" },
  { id: "scheduling", label: "Scheduling" },
  { id: "roster", label: "Roster" },
  { id: "payroll", label: "Payroll" },
  { id: "expenses", label: "Expenses" },
  { id: "reports", label: "Reports" },
  { id: "changelogs", label: "Changelogs" },
  { id: "settings", label: "System Settings" },
];

// PDF Settings Map
const PDF_SETTINGS_MAP = [
  { key: "show_logo_pdf", label: "Company Logo" },
  { key: "show_company_name_pdf", label: "Company Name" },
  { key: "show_proprietor_pdf", label: "Proprietor / Corporation" },
  { key: "show_address_pdf", label: "Business Address" },
  { key: "show_tin_pdf", label: "TIN / VAT Information" },
  { key: "show_phone_pdf", label: "Phone Number" },
  { key: "show_email_pdf", label: "Email Address" },
] as const;

// --- Animations ---
const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

const itemVariants: Variants = {
  hidden: { y: 20, opacity: 0 },
  visible: { y: 0, opacity: 1, transition: { type: "spring", stiffness: 100 } },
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
  visible: { opacity: 1, scale: 1, y: "-50%", x: "-50%", transition: { duration: 0.2 } },
  exit: { opacity: 0, scale: 0.95, y: "-50%", transition: { duration: 0.1 } },
};

const backdropVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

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

export function SystemSettings() {
  const [loading, setLoading] = useState(true);
  const [validationError, setValidationError] = useState<string | null>(null);

  // --- Active Tab ---
  const [activeTab, setActiveTab] = useState<SettingsTab>("users");

  // --- Profile State ---
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [roleFilter, setRoleFilter] = useState("all");

  // --- Company Settings State ---
  const defaultCompanyInfo: CompanyInfo = {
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
  };

  const [companyInfo, setCompanyInfo] = useState<CompanyInfo>(defaultCompanyInfo);
  const [originalCompanyInfo, setOriginalCompanyInfo] = useState<CompanyInfo>(defaultCompanyInfo);
  const [isEditingCompany, setIsEditingCompany] = useState(false);
  const [isSavingCompany, setIsSavingCompany] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDeletingLogo, setIsDeletingLogo] = useState(false);
  const [logoPreviewUrl, setLogoPreviewUrl] = useState<string>("");

  // Selection & Alerts
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [alertConfig, setAlertConfig] = useState<{
    isOpen: boolean;
    ids: string[];
    type: "delete" | "deactivate" | "activate" | null;
  }>({ isOpen: false, ids: [], type: null });

  // Sorting
  const [sortConfig, setSortConfig] = useState<{
    key: SortKey;
    direction: "asc" | "desc";
  }>(() => getSavedSortConfig("settings_users_sort", { key: "full_name", direction: "asc" }));

  // --- Form State ---
  const [formData, setFormData] = useState<Partial<UserProfile> & { password?: string }>({
    username: "",
    full_name: "",
    email: "",
    role: "staff",
    status: "active",
    allowed_modules: ["dashboard"],
    password: "",
  });

  // --- Logic & Protections ---
  const adminProfiles = useMemo(() => profiles.filter((p) => p.role === "admin"), [profiles]);
  const isOnlyAdmin = adminProfiles.length === 1;
  const onlyAdminId = isOnlyAdmin ? adminProfiles[0].id : null;
  const hasOnlyAdminSelected = onlyAdminId ? selectedIds.includes(onlyAdminId) : false;
  const isEditingOnlyAdmin = editingProfileId === onlyAdminId;

  // --- Effects ---
  useEffect(() => {
    fetchProfiles();
    fetchCompanyInfo();
  }, []);

  useEffect(() => {
    localStorage.setItem("settings_users_sort", JSON.stringify(sortConfig));
  }, [sortConfig]);

  const fetchProfiles = async () => {
    setLoading(true);
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const dummy = generateDummyData();
    // Map the dummy employees to the UserProfile structure
    const mappedProfiles: UserProfile[] = dummy.employees.map((emp, index) => ({
      id: emp.id.toString(),
      username: emp.name.toLowerCase().replace(/\s/g, ""),
      full_name: emp.name,
      email: `${emp.name.toLowerCase().replace(/\s/g, "")}@mockcompany.com`,
      // Ensure the first user is always an admin
      role: index === 0 ? "admin" : (index === 1 ? "sales" : (index === 2 ? "operations" : "staff")),
      status: emp.status as "active" | "inactive",
      allowed_modules: index === 0 ? AVAILABLE_MODULES.map(m => m.id) : ["dashboard", "invoices"]
    }));

    setProfiles(mappedProfiles);
    setLoading(false);
  };

  const fetchCompanyInfo = async () => {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const dummy = generateDummyData();
    const data = dummy.companyInfo;
    const mergedData = { ...defaultCompanyInfo, ...data };
    
    setCompanyInfo(mergedData);
    setOriginalCompanyInfo(mergedData);
    if (data.logo_url) {
      setLogoPreviewUrl(`${data.logo_url}?t=${Date.now()}`);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("File size exceeds 5MB limit.");
      return;
    }

    const blobUrl = URL.createObjectURL(file);
    setLogoPreviewUrl(blobUrl);

    setIsUploadingLogo(true);
    setUploadProgress(0);
    
    // Simulate upload progress
    let sim = 0;
    const progressInterval = setInterval(() => {
      sim = Math.min(sim + Math.random() * 18, 90);
      setUploadProgress(Math.round(sim));
    }, 200);

    try {
      // Simulate network upload
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      clearInterval(progressInterval);
      setUploadProgress(100);

      setCompanyInfo((prev) => ({ ...prev, logo_url: blobUrl }));
    } catch (error: any) {
      clearInterval(progressInterval);
      setLogoPreviewUrl(companyInfo.logo_url ? `${companyInfo.logo_url}?t=${Date.now()}` : "");
      URL.revokeObjectURL(blobUrl);
      console.error("Error uploading logo:", error);
      alert(`Failed to upload logo: ${error.message || "Unknown error"}`);
    } finally {
      setIsUploadingLogo(false);
      setTimeout(() => setUploadProgress(0), 1200);
    }
  };

  const handleDeleteLogo = async () => {
    if (!companyInfo.logo_url) return;
    setIsDeletingLogo(true);
    try {
      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 500));
      setLogoPreviewUrl("");
      setCompanyInfo((prev) => ({ ...prev, logo_url: "" }));
      setOriginalCompanyInfo((prev) => ({ ...prev, logo_url: "" }));
    } catch (error: any) {
      console.error("Error deleting logo:", error);
      alert(`Failed to remove logo: ${error.message || "Unknown error"}`);
    } finally {
      setIsDeletingLogo(false);
    }
  };

  const handleSaveCompanyInfo = async () => {
    setIsSavingCompany(true);
    setSaveSuccess(false);
    try {
      // Simulate saving to a database
      await new Promise(resolve => setTimeout(resolve, 800));
      
      setOriginalCompanyInfo(companyInfo);
      setSaveSuccess(true);
      setIsEditingCompany(false);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error) {
      console.error("Failed to save company info:", error);
    } finally {
      setIsSavingCompany(false);
    }
  };

  const handleCancelCompanyEdit = () => {
    setCompanyInfo(originalCompanyInfo);
    setIsEditingCompany(false);
    if (!logoPreviewUrl.startsWith("blob:")) {
      setLogoPreviewUrl(originalCompanyInfo.logo_url ? `${originalCompanyInfo.logo_url}?t=${Date.now()}` : "");
    }
  };

  const requestSort = (key: SortKey) => {
    let direction: "asc" | "desc" = "asc";
    if (sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  const getSortIcon = (columnKey: SortKey) => {
    if (sortConfig.key !== columnKey) return <ArrowUpDown className="ml-2 h-4 w-4" />;
    return sortConfig.direction === "asc" ? (
      <ArrowUp className="ml-2 h-4 w-4" />
    ) : (
      <ArrowDown className="ml-2 h-4 w-4" />
    );
  };

  const filteredProfiles = useMemo(() => {
    return profiles.filter((p) => {
      const search = searchQuery.toLowerCase();
      const matchesSearch =
        p.full_name.toLowerCase().includes(search) ||
        p.email.toLowerCase().includes(search) ||
        (p.username && p.username.toLowerCase().includes(search));
      const matchesRole = roleFilter === "all" || p.role === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [profiles, searchQuery, roleFilter]);

  const sortedProfiles = useMemo(() => {
    return [...filteredProfiles].sort((a, b) => {
      let aValue: any = "";
      let bValue: any = "";

      if (sortConfig.key === "module_count") {
        aValue = a.allowed_modules?.length || 0;
        bValue = b.allowed_modules?.length || 0;
      } else {
        // @ts-ignore
        aValue = a[sortConfig.key] || "";
        // @ts-ignore
        bValue = b[sortConfig.key] || "";
      }

      if (aValue < bValue) return sortConfig.direction === "asc" ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [filteredProfiles, sortConfig]);

  const stats = {
    total: profiles.length,
    active: profiles.filter((p) => p.status === "active").length,
    admin: adminProfiles.length,
  };

  const handleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };
  const handleSelectAll = (ids: string[]) => setSelectedIds(ids);
  const handleUnselectAll = () => setSelectedIds([]);

  const initiateAction = (ids: string[], type: "delete" | "deactivate" | "activate") => {
    if ((type === "delete" || type === "deactivate") && onlyAdminId && ids.includes(onlyAdminId)) {
       return; 
    }
    setAlertConfig({ isOpen: true, ids, type });
  };

  const handleConfirmAction = async () => {
    const { ids, type } = alertConfig;
    if (ids.length === 0 || !type) return;

    // Simulate network latency
    await new Promise(resolve => setTimeout(resolve, 300));

    if (type === "delete") {
      setProfiles((prev) => prev.filter((p) => !ids.includes(p.id)));
    } else {
      const newStatus = type === "activate" ? "active" : "inactive";
      setProfiles((prev) =>
        prev.map((p) => (ids.includes(p.id) ? { ...p, status: newStatus } : p))
      );
    }
    setAlertConfig({ isOpen: false, ids: [], type: null });
    setSelectedIds([]);
  };

  const resetForm = () => {
    setFormData({
      username: "",
      full_name: "",
      email: "",
      role: "staff",
      status: "active",
      allowed_modules: ["dashboard"],
      password: "",
    });
    setEditingProfileId(null);
    setShowProfileModal(false);
    setValidationError(null);
  };

  const handleEdit = (profile: UserProfile) => {
    setEditingProfileId(profile.id);
    
    let modules = profile.allowed_modules || [];
    if (isOnlyAdmin && profile.id === onlyAdminId) {
      modules = AVAILABLE_MODULES.map(m => m.id);
    }
    
    setFormData({ ...profile, allowed_modules: modules, password: "" });
    setShowProfileModal(true);
  };

  const handleDuplicate = (profile: UserProfile) => {
    setEditingProfileId(null);
    setFormData({
      ...profile,
      username: `${profile.username}_copy`,
      full_name: `${profile.full_name} (Copy)`,
      email: "",
      password: "",
    });
    setShowProfileModal(true);
  };

  const handleSaveProfile = async () => {
    setValidationError(null);
    if (!formData.email || !formData.full_name || !formData.username) {
      setValidationError("Full name, Email, and Username are required.");
      return;
    }

    if (!editingProfileId && !formData.password) {
      setValidationError("Password is required for new users.");
      return;
    }

    setLoading(true);

    const finalModules = isEditingOnlyAdmin 
      ? AVAILABLE_MODULES.map(m => m.id) 
      : formData.allowed_modules;

    // Simulate network save
    await new Promise(resolve => setTimeout(resolve, 600));

    if (editingProfileId) {
      setProfiles((prev) =>
        prev.map((p) =>
          p.id === editingProfileId ? ({ ...p, ...formData, allowed_modules: finalModules } as UserProfile) : p
        )
      );
      resetForm();
    } else {
      const newProfile: UserProfile = {
        id: `user-${Date.now()}`,
        username: formData.username,
        full_name: formData.full_name,
        email: formData.email,
        role: formData.role as UserRole,
        status: formData.status || "active",
        allowed_modules: finalModules || [],
      };
      setProfiles((prev) => [newProfile, ...prev]);
      resetForm();
    }
    
    setLoading(false);
  };

  const toggleModuleAccess = (moduleId: string) => {
    const current = formData.allowed_modules || [];
    if (current.includes(moduleId)) {
      setFormData({ ...formData, allowed_modules: current.filter((id) => id !== moduleId) });
    } else {
      setFormData({ ...formData, allowed_modules: [...current, moduleId] });
    }
  };

  const handleSelectAllModules = () => {
    const allIds = AVAILABLE_MODULES.map((m) => m.id);
    if (formData.allowed_modules?.length === allIds.length) {
      setFormData({ ...formData, allowed_modules: [] });
    } else {
      setFormData({ ...formData, allowed_modules: allIds });
    }
  };

  const handleRoleChange = (role: UserRole) => {
    let modules: string[] = [];
    switch (role) {
      case "admin":
        modules = AVAILABLE_MODULES.map((m) => m.id);
        break;
      case "sales":
        modules = ["dashboard", "invoices", "expenses", "reports"];
        break;
      case "operations":
        modules = ["dashboard", "inventory", "expenses", "reports"];
        break;
      case "hr":
        modules = ["dashboard", "scheduling", "payroll"];
        break;
      case "staff":
      default:
        modules = ["dashboard"];
        break;
    }
    setFormData({ ...formData, role: role, allowed_modules: modules });
  };

  const getHeaderTitle = () => {
    switch (activeTab) {
      case "users":
        return "User Preferences";
      case "general":
        return "General Settings";
      default:
        return "System Settings";
    }
  };

  const TABS: {
    id: SettingsTab;
    label: string;
    icon: React.ReactNode;
  }[] = [
    { id: "users", label: "User Preferences", icon: <Users className="w-4 h-4 inline mr-2" /> },
    { id: "general", label: "General", icon: <Settings className="w-4 h-4 inline mr-2" /> },
  ];

  return (
    <motion.div
      className="h-screen flex flex-col p-8 overflow-hidden relative bg-background"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      {/* 1. Header */}
      <div className="mb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-bold">{getHeaderTitle()}</h1>
        </div>
        <div className="flex items-center gap-3">
          {activeTab === "users" && (
            <Button
              onClick={() => {
                resetForm();
                setShowProfileModal(true);
              }}
              className="gap-2"
            >
              <Plus className="w-4 h-4" /> Add User
            </Button>
          )}

          {activeTab === "general" && (
            <>
              <AnimatePresence>
                {saveSuccess && (
                  <motion.span
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    className="text-sm text-green-600 flex items-center gap-1 font-medium"
                  >
                    <Check className="w-4 h-4" /> Saved!
                  </motion.span>
                )}
              </AnimatePresence>

              {!isEditingCompany ? (
                <Button 
                  className="gap-2 transition-all" 
                  onClick={() => setIsEditingCompany(true)}
                >
                  <Edit2 className="w-4 h-4" />
                  Edit Setup
                </Button>
              ) : (
                <>
                  <Button 
                    variant="ghost" 
                    onClick={handleCancelCompanyEdit}
                    disabled={isSavingCompany}
                  >
                    Cancel
                  </Button>
                  <Button 
                    className="gap-2 transition-all" 
                    onClick={handleSaveCompanyInfo}
                    disabled={isSavingCompany}
                  >
                    {isSavingCompany ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Save Changes
                  </Button>
                </>
              )}
            </>
          )}
        </div>
      </div>

      {/* 2. Tabs */}
      <div className="mb-4 flex gap-4 overflow-x-auto shrink-0 border-border">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`pb-3 px-2 font-medium transition-colors flex items-center whitespace-nowrap ${
              activeTab === tab.id
                ? "border-b-2 border-primary text-primary"
                : "text-foreground/60 hover:text-foreground"
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* 3. Tab Content */}
      <AnimatePresence mode="wait">

        {/* === USER PREFERENCES TAB === */}
        {activeTab === "users" && (
          <motion.div
            key="users"
            variants={tabVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="flex flex-col flex-1 min-h-0"
          >
            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 shrink-0">
              <motion.div variants={itemVariants}>
                <Card>
                  <CardContent className="px-4 py-0.1 flex items-center justify-between">
                    <div className="flex flex-col justify-center">
                      <p className="text-xs font-medium text-muted-foreground leading-tight">Total Users</p>
                      <p className="text-lg font-bold leading-none mt-0.5">{stats.total}</p>
                    </div>
                    <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center">
                      <Users className="h-3 w-3 text-primary" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
              <motion.div variants={itemVariants}>
                <Card>
                  <CardContent className="px-4 py-0.1 flex items-center justify-between">
                    <div className="flex flex-col justify-center">
                      <p className="text-xs font-medium text-muted-foreground leading-tight">Active Accounts</p>
                      <p className="text-lg font-bold text-green-600 leading-none mt-0.5">{stats.active}</p>
                    </div>
                    <div className="h-6 w-6 rounded-full bg-green-100 flex items-center justify-center">
                      <Activity className="h-3 w-3 text-green-600" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
              <motion.div variants={itemVariants}>
                <Card>
                  <CardContent className="px-4 py-0.1 flex items-center justify-between">
                    <div className="flex flex-col justify-center">
                      <p className="text-xs font-medium text-muted-foreground leading-tight">Administrators</p>
                      <p className="text-lg font-bold text-blue-600 leading-none mt-0.5">{stats.admin}</p>
                    </div>
                    <div className="h-6 w-6 rounded-full bg-blue-100 flex items-center justify-center">
                      <Shield className="h-3 w-3 text-blue-600" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </div>

            {/* Table Card */}
            <motion.div variants={itemVariants} className="flex-1 flex flex-col min-h-0">
              <Card className="flex flex-col flex-1 border-primary/20 shadow-sm overflow-hidden gap-0 py-1.5">
                {/* Action Bar */}
                <div className="px-4 py-2 flex flex-col md:flex-row gap-4 justify-between items-center shrink-0 border-b">
                  <div className="relative w-full md:w-72">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="Search users or emails..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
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
                          className="flex items-center gap-2 overflow-visible mr-2"
                        >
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
                                    const item = profiles.find((i) => i.id === selectedIds[0]);
                                    if (item) handleEdit(item);
                                  }}
                                  className="gap-2"
                                >
                                  <Edit2 className="w-4 h-4" /> Edit
                                </Button>
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => {
                                    const item = profiles.find((i) => i.id === selectedIds[0]);
                                    if (item) handleDuplicate(item);
                                  }}
                                  className="gap-2"
                                >
                                  <Copy className="w-4 h-4" /> Copy
                                </Button>
                                <div className="h-6 w-px bg-border mx-2" />
                              </motion.div>
                            )}
                          </AnimatePresence>

                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => initiateAction(selectedIds, "activate")}
                            className="gap-2"
                          >
                            <Check className="w-4 h-4" /> Activate
                          </Button>
                          
                          {/* Deactivate Button with Tooltip Protection */}
                          <div className="relative group flex items-center">
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={hasOnlyAdminSelected}
                              onClick={() => !hasOnlyAdminSelected && initiateAction(selectedIds, "deactivate")}
                              className="gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <X className="w-4 h-4" /> Deactivate
                            </Button>
                            {hasOnlyAdminSelected && (
                              <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 hidden group-hover:block w-48 p-2 bg-popover border border-border text-popover-foreground text-xs rounded shadow-lg z-50 text-center pointer-events-none transition-opacity">
                                <AlertTriangle className="w-3 h-3 inline mr-1 mb-0.5 text-yellow-500" />
                                Cannot deactivate the only administrator.
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 border-4 border-transparent border-b-border" />
                              </div>
                            )}
                          </div>

                          {/* Delete Button with Tooltip Protection */}
                          <div className="relative group flex items-center">
                            <Button
                              variant="destructive"
                              size="sm"
                              disabled={hasOnlyAdminSelected}
                              onClick={() => !hasOnlyAdminSelected && initiateAction(selectedIds, "delete")}
                              className="gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <Trash2 className="w-4 h-4" /> Delete
                            </Button>
                            {hasOnlyAdminSelected && (
                              <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 hidden group-hover:block w-48 p-2 bg-destructive text-white text-xs rounded shadow-lg z-50 text-center pointer-events-none transition-opacity">
                                <AlertTriangle className="w-3 h-3 inline mr-1 mb-0.5" />
                                Cannot delete the only administrator.
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 border-4 border-transparent border-b-destructive" />
                              </div>
                            )}
                          </div>

                          <div className="h-6 w-px bg-border mx-2" />
                          <span className="text-sm text-muted-foreground mr-2 whitespace-nowrap">
                            {selectedIds.length} Selected
                          </span>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <Button variant="ghost" size="icon" onClick={fetchProfiles}>
                      <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
                    </Button>

                    <select
                      value={roleFilter}
                      onChange={(e) => setRoleFilter(e.target.value)}
                      className="h-9 px-3 py-1 rounded-md border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                      <option value="all">All Roles</option>
                      <option value="admin">Admin</option>
                      <option value="sales">Sales Manager</option>
                      <option value="operations">Operations Manager</option>
                      <option value="hr">HR</option>
                      <option value="staff">Staff</option>
                    </select>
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
                                sortedProfiles.length > 0 &&
                                selectedIds.length === sortedProfiles.length
                              }
                              onChange={() =>
                                selectedIds.length === sortedProfiles.length
                                  ? handleUnselectAll()
                                  : handleSelectAll(sortedProfiles.map((p) => p.id))
                              }
                            />
                          </TableHead>
                          <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                            <Button
                              variant="ghost"
                              onClick={() => requestSort("full_name")}
                              className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                            >
                              Name {getSortIcon("full_name")}
                            </Button>
                          </TableHead>
                          <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                            <Button
                              variant="ghost"
                              onClick={() => requestSort("username")}
                              className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                            >
                              Username {getSortIcon("username")}
                            </Button>
                          </TableHead>
                          <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                            <Button
                              variant="ghost"
                              onClick={() => requestSort("role")}
                              className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                            >
                              Role {getSortIcon("role")}
                            </Button>
                          </TableHead>
                          <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                            <Button
                              variant="ghost"
                              onClick={() => requestSort("status")}
                              className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                            >
                              Status {getSortIcon("status")}
                            </Button>
                          </TableHead>
                          <TableHead className="py-1 px-2 text-left whitespace-nowrap">
                            <Button
                              variant="ghost"
                              onClick={() => requestSort("module_count")}
                              className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                            >
                              Access Modules {getSortIcon("module_count")}
                            </Button>
                          </TableHead>
                          <TableHead />
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <AnimatePresence mode="popLayout">
                          {sortedProfiles.map((profile) => {
                            const isSelected = selectedIds.includes(profile.id);
                            return (
                              <motion.tr
                                key={profile.id}
                                layout
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={() => handleEdit(profile)}
                                className={`border-b cursor-pointer ${
                                  isSelected ? "bg-primary/5" : "hover:bg-muted/50"
                                }`}
                              >
                                <TableCell className="py-1 pl-4">
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onClick={(e) => e.stopPropagation()}
                                    onChange={() => handleSelect(profile.id)}
                                    className="accent-primary h-4 w-4 rounded border-gray-300"
                                  />
                                </TableCell>
                                <TableCell className="font-medium py-1 px-2 text-left whitespace-nowrap">
                                  <div className="flex flex-col">
                                    <span>{profile.full_name}</span>
                                    <span className="text-[10px] text-muted-foreground">
                                      {profile.email}
                                    </span>
                                  </div>
                                </TableCell>
                                <TableCell className="py-1 px-2 text-left whitespace-nowrap font-mono text-xs text-muted-foreground">
                                  {profile.username || "-"}
                                </TableCell>
                                <TableCell className="py-1 px-2 text-left whitespace-nowrap">
                                  <Badge
                                    variant={
                                      profile.role === "admin"
                                        ? "default"
                                        : profile.role === "sales"
                                        ? "secondary"
                                        : "outline"
                                    }
                                  >
                                    {profile.role.toUpperCase()}
                                  </Badge>
                                </TableCell>
                                <TableCell className="py-1 px-2 text-left whitespace-nowrap">
                                  <span
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                      profile.status === "active"
                                        ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                                        : "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400"
                                    }`}
                                  >
                                    <span
                                      className={`w-1.5 h-1.5 rounded-full ${
                                        profile.status === "active"
                                          ? "bg-green-600"
                                          : "bg-gray-500"
                                      }`}
                                    />
                                    {profile.status === "active" ? "Active" : "Inactive"}
                                  </span>
                                </TableCell>
                                <TableCell className="py-1 px-2 text-left whitespace-nowrap">
                                  <div className="flex items-center gap-1 flex-wrap max-w-xs">
                                    {profile.allowed_modules?.slice(0, 3).map((m) => (
                                      <Badge
                                        key={m}
                                        variant="secondary"
                                        className="text-[10px] px-1 h-5"
                                      >
                                        {m}
                                      </Badge>
                                    ))}
                                    {(profile.allowed_modules?.length || 0) > 3 && (
                                      <span className="text-xs text-muted-foreground">
                                        +{(profile.allowed_modules?.length || 0) - 3} more
                                      </span>
                                    )}
                                    {(profile.allowed_modules?.length || 0) === 0 && (
                                      <span className="text-xs text-muted-foreground italic">
                                        No access
                                      </span>
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell />
                              </motion.tr>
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

        {/* === GENERAL SETTINGS TAB === */}
        {activeTab === "general" && (
          <motion.div
            key="general"
            variants={tabVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="flex flex-col flex-1 min-h-0"
          >
            <motion.div variants={itemVariants} className="flex-1 flex flex-col min-h-0 overflow-y-auto space-y-6 pr-2 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-muted-foreground/30 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:hover:bg-muted-foreground/50">
              
              {/* Card 1: Main Company Information */}
              <Card className="flex flex-col border-primary/20 shadow-sm shrink-0">
                <CardHeader className="border-b px-6 flex flex-row items-center justify-between space-y-0 sticky top-0 bg-card z-10 rounded-t-xl">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-primary" />
                    Company Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 py-0">
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      
                      {/* Logo Upload Section */}
                      <div className="flex flex-col gap-3 md:col-span-2 bg-muted/20 p-4 rounded-lg border border-border/50">
                        <label className={`text-sm font-medium flex items-center gap-2 ${!isEditingCompany ? 'text-muted-foreground' : ''}`}>
                          <ImageIcon className="w-4 h-4 text-primary" /> Company Logo
                        </label>
                        <div className="flex items-end gap-6">
                          <div className="h-20 w-32 border-2 border-dashed border-border rounded-lg bg-background flex items-center justify-center overflow-hidden shrink-0">
                            {(logoPreviewUrl || companyInfo.logo_url) ? (
                              <img
                                src={logoPreviewUrl || companyInfo.logo_url}
                                alt="Company Logo"
                                className="h-full w-full object-contain"
                              />
                            ) : (
                              <span className="text-xs text-muted-foreground">No Logo</span>
                            )}
                          </div>
                          <div className="flex flex-col gap-2 w-full max-w-sm">
                            <div className="flex items-center gap-3">
                              <label
                                className={`inline-flex items-center justify-center px-4 py-2 rounded-full border-0 text-sm font-semibold transition-all ${
                                  !isEditingCompany || isUploadingLogo || isDeletingLogo
                                    ? "opacity-50 cursor-not-allowed bg-muted text-muted-foreground"
                                    : "bg-primary/10 text-primary hover:bg-primary/20 cursor-pointer"
                                }`}
                              >
                                {(logoPreviewUrl || companyInfo.logo_url) ? "Change Logo" : "Choose File"}
                                <input
                                  type="file"
                                  accept="image/*"
                                  disabled={!isEditingCompany || isUploadingLogo || isDeletingLogo}
                                  onChange={handleLogoUpload}
                                  className="hidden"
                                />
                              </label>
                              {!(logoPreviewUrl || companyInfo.logo_url) && (
                                <span className="text-sm text-muted-foreground">No file chosen</span>
                              )}
                            </div>
                            
                            {isUploadingLogo && (
                              <div className="w-full">
                                <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                                  <span>Uploading…</span>
                                  <span>{uploadProgress}%</span>
                                </div>
                                <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-primary rounded-full transition-all duration-200 ease-out"
                                    style={{ width: `${uploadProgress}%` }}
                                  />
                                </div>
                              </div>
                            )}
                            <p className="text-xs text-muted-foreground">Maximum file size: 5MB. Recommended square or landscape.</p>
                            {isEditingCompany && (logoPreviewUrl || companyInfo.logo_url) && !isUploadingLogo && (
                              <button
                                type="button"
                                onClick={handleDeleteLogo}
                                disabled={isDeletingLogo}
                                className="flex items-center gap-1.5 text-xs text-destructive hover:text-destructive/80 font-medium disabled:opacity-50 transition-colors w-fit"
                              >
                                {isDeletingLogo ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
                                {isDeletingLogo ? "Removing…" : "Remove Logo"}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2">
                        <label className={`text-sm font-medium ${!isEditingCompany ? 'text-muted-foreground' : ''}`}>Company Name</label>
                        <input
                          disabled={!isEditingCompany}
                          className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-75 disabled:bg-muted/50 transition-colors"
                          placeholder="e.g. CrownFoods Food Products Manufacturing"
                          value={companyInfo.company_name || ""}
                          onChange={(e) => setCompanyInfo({ ...companyInfo, company_name: e.target.value })}
                        />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className={`text-sm font-medium ${!isEditingCompany ? 'text-muted-foreground' : ''}`}>Proprietor / Corporation</label>
                        <input
                          disabled={!isEditingCompany}
                          className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-75 disabled:bg-muted/50 transition-colors"
                          placeholder="e.g. REX R. Landa - Prop"
                          value={companyInfo.proprietor || ""}
                          onChange={(e) => setCompanyInfo({ ...companyInfo, proprietor: e.target.value })}
                        />
                      </div>
                      <div className="flex flex-col gap-2 md:col-span-2">
                        <label className={`text-sm font-medium ${!isEditingCompany ? 'text-muted-foreground' : ''}`}>Business Address</label>
                        <input
                          disabled={!isEditingCompany}
                          className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-75 disabled:bg-muted/50 transition-colors"
                          placeholder="Full address for invoice"
                          value={companyInfo.address || ""}
                          onChange={(e) => setCompanyInfo({ ...companyInfo, address: e.target.value })}
                        />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className={`text-sm font-medium ${!isEditingCompany ? 'text-muted-foreground' : ''}`}>TIN / VAT Information</label>
                        <input
                          disabled={!isEditingCompany}
                          className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-75 disabled:bg-muted/50 transition-colors"
                          placeholder="e.g. VAT Reg TIN 000-000-000-00000"
                          value={companyInfo.tin || ""}
                          onChange={(e) => setCompanyInfo({ ...companyInfo, tin: e.target.value })}
                        />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className={`text-sm font-medium ${!isEditingCompany ? 'text-muted-foreground' : ''}`}>Phone</label>
                        <input
                          disabled={!isEditingCompany}
                          className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-75 disabled:bg-muted/50 transition-colors"
                          placeholder="+639"
                          value={companyInfo.phone || ""}
                          onChange={(e) => setCompanyInfo({ ...companyInfo, phone: e.target.value })}
                        />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className={`text-sm font-medium ${!isEditingCompany ? 'text-muted-foreground' : ''}`}>Email</label>
                        <input
                          disabled={!isEditingCompany}
                          className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-75 disabled:bg-muted/50 transition-colors"
                          placeholder="info@company.com"
                          value={companyInfo.email || ""}
                          onChange={(e) => setCompanyInfo({ ...companyInfo, email: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Card 2: PDF Configuration */}
              <Card className="flex flex-col border-primary/20 shadow-sm shrink-0 mb-8">
                <CardHeader className="border-b px-6">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <FileText className="w-5 h-5 text-primary" />
                    Report Content Configuration
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 py-0">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
{PDF_SETTINGS_MAP.map((setting) => (
  <div 
    key={setting.key} 
    className={`flex items-center justify-between p-3 rounded-md border transition-colors ${!isEditingCompany ? 'bg-muted/20 opacity-75 border-border/50' : 'bg-card border-border hover:border-primary/30'}`}
  >
    <span className="text-sm font-medium select-none">{setting.label}</span>
    <label className={`relative inline-flex items-center ${isEditingCompany ? 'cursor-pointer' : 'cursor-default'}`}>
      <input
        type="checkbox"
        disabled={!isEditingCompany}
        // @ts-ignore
        checked={companyInfo[setting.key] ?? true}
        onChange={(e) => setCompanyInfo({ ...companyInfo, [setting.key]: e.target.checked })}
        className="sr-only peer"
      />
      {/* Changes made: 
        1. peer-checked:bg-emerald-500 sets the color.
        2. dark:peer-checked:bg-emerald-500 forces the exact same color in dark mode.
        3. peer-focus:ring-emerald-500/30 matches the focus ring color.
      */}
      <div className="w-9 h-5 bg-zinc-200 dark:bg-zinc-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-emerald-500/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 dark:after:border-zinc-600 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500 dark:peer-checked:bg-emerald-500 disabled:opacity-50 transition-colors"></div>
    </label>
  </div>
))}
                  </div>
                </CardContent>
              </Card>
              
            </motion.div>
          </motion.div>
        )}

      </AnimatePresence>

      {/* --- ADD/EDIT PROFILE MODAL --- */}
      <AnimatePresence>
        {showProfileModal && (
          <>
            <motion.div
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-black/20 z-50 backdrop-blur-sm"
              onClick={resetForm}
            />
            <motion.div
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed left-1/2 top-1/2 w-full max-w-2xl z-50"
            >
              <Card className="border-primary/20 shadow-2xl relative max-h-[90vh] flex flex-col overflow-hidden py-2">
                <CardHeader className="flex flex-row items-center justify-between border-b shrink-0 mt-4">
                  <CardTitle className="text-lg">
                    {editingProfileId ? "Edit Profile" : "Create New Profile"}
                  </CardTitle>
                  <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full" onClick={resetForm}>
                    <X className="w-4 h-4" />
                  </Button>
                </CardHeader>

                <CardContent className="overflow-y-auto space-y-6 pb-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
                  <div className="p-1 space-y-6">
                    
                    {/* Only Admin Banner Warning */}
                    {isEditingOnlyAdmin && (
                      <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 text-amber-800 dark:text-amber-400 px-4 py-3 rounded-lg flex items-start gap-3 text-sm">
                        <Info className="w-5 h-5 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-semibold mb-0.5">Primary Administrator Account</p>
                          <p>Because this is the only admin account in the system, its Role, Status, and Module Access have been locked to prevent accidental lockouts.</p>
                        </div>
                      </div>
                    )}

                    {/* Section 1: Identity */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex flex-col gap-2">
                        <label className="text-sm font-medium">Username <span className="text-red-500">*</span></label>
                        <div className="relative">
                          <User className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                          <input
                            className="w-full pl-9 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                            value={formData.username}
                            onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                            placeholder="e.g. janedoe"
                          />
                        </div>
                      </div>

                      <div className="flex flex-col gap-2">
                        <label className="text-sm font-medium">Full Name <span className="text-red-500">*</span></label>
                        <input
                          className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                          value={formData.full_name}
                          onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                          placeholder="e.g. Jane Doe"
                        />
                      </div>

                      <div className="flex flex-col gap-2 md:col-span-2">
                        <label className="text-sm font-medium">Email Address <span className="text-red-500">*</span></label>
                        <input
                          type="email"
                          className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          placeholder="e.g. jane@company.com"
                        />
                      </div>

                      <div className="flex flex-col gap-2 md:col-span-2">
                        <label className="text-sm font-medium">
                          {editingProfileId ? "New Password" : "Password"}
                          {!editingProfileId && <span className="text-red-500">*</span>}
                        </label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                          <input
                            type="password"
                            className="w-full pl-9 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                            value={formData.password}
                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                            placeholder={editingProfileId ? "Leave blank to keep unchanged" : "Set temporary password"}
                          />
                        </div>
                      </div>

                      {/* Locked Role Input with tooltip if it's the only admin */}
                      <div className="flex flex-col gap-2 relative">
                        <label className="text-sm font-medium">Role</label>
                        <div className="relative group w-full">
                          <select
                            disabled={isEditingOnlyAdmin}
                            className="w-full px-4 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50 disabled:bg-muted disabled:cursor-not-allowed"
                            value={formData.role}
                            onChange={(e) => handleRoleChange(e.target.value as UserRole)}
                          >
                            <option value="staff">Staff</option>
                            <option value="sales">Sales Manager</option>
                            <option value="operations">Operations Manager</option>
                            <option value="hr">HR</option>
                            <option value="admin">Administrator</option>
                          </select>
                          {isEditingOnlyAdmin && (
                            <div className="absolute bottom-full left-0 mb-1 hidden group-hover:block w-max max-w-[250px] p-2 bg-yellow-100 dark:bg-yellow-900/90 text-yellow-800 dark:text-yellow-200 border border-yellow-200 dark:border-yellow-700 text-xs rounded shadow-lg z-50 pointer-events-none">
                              <AlertTriangle className="w-3 h-3 inline mr-1 mb-0.5"/>
                              Role cannot be changed for the sole administrator.
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Locked Status Input with tooltip if it's the only admin */}
                      <div className="flex flex-col gap-2 relative">
                        <label className="text-sm font-medium">Status</label>
                        <div className="relative group w-max">
                          <div className={`flex items-center gap-4 h-[42px] ${isEditingOnlyAdmin ? "opacity-50 pointer-events-none" : ""}`}>
                            <label className={`flex items-center gap-2 ${!isEditingOnlyAdmin ? "cursor-pointer" : ""}`}>
                              <input
                                type="radio"
                                name="status"
                                checked={formData.status === "active"}
                                onChange={() => setFormData({ ...formData, status: "active" })}
                                className="accent-primary h-4 w-4"
                                disabled={isEditingOnlyAdmin}
                              />
                              <span className="text-sm">Active</span>
                            </label>
                            <label className={`flex items-center gap-2 ${!isEditingOnlyAdmin ? "cursor-pointer" : ""}`}>
                              <input
                                type="radio"
                                name="status"
                                checked={formData.status === "inactive"}
                                onChange={() => setFormData({ ...formData, status: "inactive" })}
                                className="accent-destructive h-4 w-4"
                                disabled={isEditingOnlyAdmin}
                              />
                              <span className="text-sm">Inactive</span>
                            </label>
                          </div>
                          {isEditingOnlyAdmin && (
                            <div className="absolute bottom-full left-0 mb-1 hidden group-hover:block w-max max-w-[250px] p-2 bg-yellow-100 dark:bg-yellow-900/90 text-yellow-800 dark:text-yellow-200 border border-yellow-200 dark:border-yellow-700 text-xs rounded shadow-lg z-50 pointer-events-none">
                              <AlertTriangle className="w-3 h-3 inline mr-1 mb-0.5"/>
                              Status cannot be changed for the sole administrator.
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="border-t" />

                    {/* Section 2: Permissions */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <label className="text-base font-medium">Module Access</label>
                          <p className="text-xs text-muted-foreground">Select which modules this user can view.</p>
                        </div>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="h-7 text-xs" 
                          onClick={handleSelectAllModules}
                          disabled={isEditingOnlyAdmin} // Prevent removing access from self accidentally
                        >
                          Toggle All
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {AVAILABLE_MODULES.map((module) => {
                          const isSelected = isEditingOnlyAdmin ? true : formData.allowed_modules?.includes(module.id);
                          return (
                            <div
                              key={module.id}
                              onClick={() => !isEditingOnlyAdmin && toggleModuleAccess(module.id)}
                              className={`
                                flex items-center justify-between p-3 rounded-md border transition-all
                                ${!isEditingOnlyAdmin ? "cursor-pointer" : "cursor-not-allowed opacity-75"}
                                ${isSelected
                                  ? "border-primary bg-primary/5 text-primary"
                                  : "border-input hover:bg-muted"
                                }
                              `}
                            >
                              <span className="text-sm font-medium">{module.label}</span>
                              {isSelected && <Check className="w-4 h-4" />}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </CardContent>

                <div className="px-4 py-2 border-t flex items-center justify-between bg-card shrink-0">
                  <div className="flex gap-3">
                    <Button onClick={handleSaveProfile} disabled={loading} className="px-8">
                      {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : editingProfileId ? "Update" : "Save"}
                    </Button>
                    <Button variant="outline" onClick={resetForm}>Cancel</Button>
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

      {/* Delete/Archive Alert */}
      <AlertDialog
        open={alertConfig.isOpen}
        onOpenChange={(o) => setAlertConfig({ ...alertConfig, isOpen: o })}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {alertConfig.type === "delete"
                ? "Delete Selected Users?"
                : alertConfig.type === "deactivate"
                ? "Deactivate Selected Users?"
                : "Activate Selected Users?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {alertConfig.type === "delete"
                ? "This action cannot be undone. This will permanently remove the users from the system."
                : "This will update the user status."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmAction}
              className={
                alertConfig.type === "delete"
                  ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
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