"use client";

import * as React from "react";
import {
  BarChart3,
  FileText,
  Package,
  Clock,
  Receipt,
  TrendingUp,
  ScrollText,
  Menu,
  X,
  User,
  Settings,
  LogOut,
  ChevronUp,
  Users,
  Wallet,
  ShieldCheck,
  UserCog
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

// Define the valid roles type
export type UserRole = "admin" | "sales" | "operations" | "staff" | "hr";

// Module Definitions
// Note: allowedRoles is no longer strictly used for filtering, 
// as we now rely on the database 'allowed_modules' list.
const MODULES = [
  { 
    id: "dashboard", 
    label: "Dashboard", 
    icon: BarChart3 
  },
  { 
    id: "invoices", 
    label: "Sales", 
    icon: FileText 
  },
  { 
    id: "inventory", 
    label: "Inventory", 
    icon: Package 
  },
  { 
    id: "scheduling", 
    label: "Scheduling", 
    icon: Clock 
  },
  { 
    id: "payroll", 
    label: "Payroll", 
    icon: Wallet 
  },
  { 
    id: "expenses", 
    label: "Expenses", 
    icon: Receipt 
  },
  { 
    id: "reports", 
    label: "Reports", 
    icon: TrendingUp 
  },
  { 
    id: "contacts", 
    label: "Contacts", 
    icon: Users 
  },
  { 
    id: "settings", 
    label: "Settings", 
    icon: UserCog 
  },
];

interface SidebarProps {
  currentModule: string;
  setCurrentModule: (m: any) => void;
  profileName: string;
  userRole: UserRole;
  allowedModules: string[]; // [!code ++] Added prop
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onLogout: () => void;
}

export function Sidebar({
  currentModule,
  setCurrentModule,
  profileName,
  userRole,
  allowedModules, // [!code ++] Destructure new prop
  onOpenProfile,
  onOpenSettings,
  onLogout,
}: SidebarProps) {
  const [mounted, setMounted] = React.useState(false);
  const [isCollapsed, setIsCollapsed] = React.useState(false);
  const [hoveredModule, setHoveredModule] = React.useState<string | null>(null);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    const stored = localStorage.getItem("sidebar-collapsed");
    if (stored) {
      setIsCollapsed(JSON.parse(stored));
    }
  }, []);

  const toggleSidebar = () => {
    const newState = !isCollapsed;
    setIsCollapsed(newState);
    localStorage.setItem("sidebar-collapsed", JSON.stringify(newState));
  };

  // [!code change] Filter based on the allowedModules list from DB instead of hardcoded roles
  // If allowedModules is empty (e.g. loading), we show nothing or fallbacks
  const visibleModules = MODULES.filter(module => 
    allowedModules?.includes(module.id)
  );

  if (!mounted) return null;

  return (
    <>
      <style jsx global>{`
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
      `}</style>

      <motion.aside
        initial={false}
        animate={{ width: isCollapsed ? 80 : 256 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="bg-sidebar border-r border-sidebar-border flex flex-col h-full relative z-20 shrink-0"
      >
        {/* --- HEADER --- */}
        <div
          className={cn(
            "p-4 mb-2 flex flex-col gap-4 transition-all",
            isCollapsed && "items-center"
          )}
        >
          <div
            className={cn(
              "flex items-center w-full",
              isCollapsed ? "justify-center" : "justify-between"
            )}
          >
            <AnimatePresence mode="wait">
              {!isCollapsed ? (
                <motion.div
                  key="logo-full"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                  className="flex items-center gap-2"
                >
                  <img 
                    src="/icon.png" 
                    alt="WorkFlow360 Logo" 
                    className="h-10 w-auto object-contain rounded"
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="logo-collapsed"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="flex items-center justify-center"
                >
                  <img 
                    src="/icon.png" 
                    alt="W" 
                    className="h-auto w-auto object-cover rounded shadow-sm"
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {!isCollapsed && (
              <button
                onClick={toggleSidebar}
                className={cn(
                  "text-sidebar-foreground/50 hover:text-sidebar-primary transition-colors p-1 rounded-md hover:bg-sidebar-accent"
                )}
                title="Collapse Sidebar"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
          
          {/* Expanded Sidebar Collapse Button (Relocated for better UI flow) */}
          {isCollapsed && (
             <button
                onClick={toggleSidebar}
                className="mt-2 text-sidebar-foreground/50 hover:text-sidebar-primary p-1"
             >
                <Menu className="w-5 h-5" />
             </button>
          )}
        </div>

        {/* --- NAVIGATION --- */}
        <nav className="space-y-2 flex-1 px-3 overflow-y-auto overflow-x-hidden hide-scrollbar">
          {visibleModules.map((module) => {
            const Icon = module.icon;
            const isActive = currentModule === module.id;

            return (
              <div
                key={module.id}
                className="relative flex items-center"
                onMouseEnter={() => setHoveredModule(module.id)}
                onMouseLeave={() => setHoveredModule(null)}
              >
                <button
                  onClick={() => setCurrentModule(module.id)}
                  className={cn(
                    "w-full flex items-center py-3 rounded-lg transition-all duration-200 relative z-10",
                    isActive
                      ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium"
                      : "text-sidebar-foreground hover:bg-sidebar-accent/50",
                    isCollapsed ? "justify-center px-0" : "px-4 gap-3"
                  )}
                >
                  <Icon
                    className={cn(
                      "w-5 h-5 shrink-0",
                      isActive ? "text-current" : ""
                    )}
                  />

                  <AnimatePresence>
                    {!isCollapsed && (
                      <motion.span
                        initial={{ opacity: 0, width: 0 }}
                        animate={{ opacity: 1, width: "auto" }}
                        exit={{ opacity: 0, width: 0 }}
                        transition={{ duration: 0.2 }}
                        className="whitespace-nowrap overflow-hidden"
                      >
                        {module.label}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </button>

                {/* Tooltip (Only visible when collapsed) */}
                <AnimatePresence>
                  {isCollapsed && hoveredModule === module.id && (
                    <motion.div
                      initial={{ opacity: 0, x: 10, scale: 0.95 }}
                      animate={{ opacity: 1, x: 20, scale: 1 }}
                      exit={{ opacity: 0, x: 10, scale: 0.95 }}
                      transition={{ duration: 0.15, ease: "easeOut" }}
                      className="absolute left-full top-1/2 -translate-y-1/2 z-50 ml-2 px-3 py-1.5 rounded-md bg-popover text-popover-foreground text-sm font-medium shadow-md border border-border whitespace-nowrap"
                    >
                      {module.label}
                      <div className="absolute left-0 top-1/2 -translate-x-1 -translate-y-1/2 w-2 h-2 bg-popover border-l border-b border-border rotate-45 transform" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </nav>

        {/* --- PROFILE FOOTER --- */}
        <div className="p-3 border-t border-sidebar-border mt-auto">
          <div className="relative">
            <button
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              className={cn(
                "w-full flex items-center rounded-lg hover:bg-sidebar-accent transition-colors",
                isCollapsed ? "justify-center p-2" : "px-3 py-2 gap-3"
              )}
            >
              <div className="w-8 h-8 rounded-full bg-sidebar-primary/10 flex items-center justify-center shrink-0 border border-sidebar-border">
                <User className="w-4 h-4 text-sidebar-primary" />
              </div>

              <AnimatePresence>
                {!isCollapsed && (
                  <motion.div
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: "auto" }}
                    exit={{ opacity: 0, width: 0 }}
                    className="flex flex-1 items-center justify-between overflow-hidden"
                  >
                    <span className="text-sm font-medium truncate text-sidebar-foreground">
                      {profileName}
                    </span>
                    <ChevronUp className="w-4 h-4 text-muted-foreground" />
                  </motion.div>
                )}
              </AnimatePresence>
            </button>

            {/* Profile Dropdown */}
            <AnimatePresence>
              {isProfileMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30 hide-scrollbar overflow-auto"
                    onClick={() => setIsProfileMenuOpen(false)}
                  />

                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className={cn(
                      "absolute z-40 bg-popover border border-border rounded-lg shadow-lg overflow-hidden min-w-[180px]",
                      isCollapsed
                        ? "left-full bottom-0 ml-3 mb-0"
                        : "bottom-full left-0 w-full mb-2"
                    )}
                  >
                    <div className="p-1">
                      <button
                        onClick={() => {
                          onOpenProfile();
                          setIsProfileMenuOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 text-sm rounded-md hover:bg-accent hover:text-accent-foreground flex items-center gap-2 transition-colors"
                      >
                        <User className="w-4 h-4" />
                        Profile
                      </button>

                      <button
                        onClick={() => {
                          onOpenSettings();
                          setIsProfileMenuOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 text-sm rounded-md hover:bg-accent hover:text-accent-foreground flex items-center gap-2 transition-colors"
                      >
                        <Settings className="w-4 h-4" />
                        Account
                      </button>

                      <div className="h-px bg-border my-1" />

                      <button
                        onClick={() => {
                          onLogout();
                          setIsProfileMenuOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 text-sm rounded-md hover:bg-destructive/10 text-destructive hover:text-destructive flex items-center gap-2 transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        Logout
                      </button>
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.aside>
    </>
  );
}