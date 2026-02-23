"use client"

import { useState, useEffect } from "react"
import { useTheme } from "next-themes"
import { Sidebar, type UserRole } from "@/components/layout/sidebar"
import { Dashboard } from "@/components/modules/dashboard" 
import { Invoices } from "@/components/modules/invoices"
import { Inventory } from "@/components/modules/inventory"
import { Contacts } from "@/components/modules/contacts"
import { Scheduling } from "@/components/modules/scheduling"
import { Roster } from "@/components/modules/roster"
import { Payroll } from "@/components/modules/payroll"
import { ExpensesClaims } from "@/components/modules/expenses-claims"
import { Reports } from "@/components/modules/reports"
import { Changelogs } from "@/components/modules/changelogs"
import { SystemSettings } from "@/components/modules/system-settings"
import { Button } from "@/components/ui/button"
import { 
  User, 
  Settings, 
  X, 
  Mail, 
  Shield, 
  Moon, 
  Sun, 
  Lock, 
  Key, 
  CheckCircle,
  AlertCircle 
} from "lucide-react"

// --- Interfaces ---

interface UserProfileData {
  id: string
  name: string
  email: string
  role: UserRole
  username: string
  allowed_modules: string[] 
}

// --- Modal Components ---

function ProfileModal({ 
  isOpen, 
  onClose, 
  user,
  onUpdateName 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  user: UserProfileData | null;
  onUpdateName: (newName: string) => Promise<void>;
}) {
  const [name, setName] = useState("")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (user) {
      setName(user.name)
    }
  }, [user])

  if (!isOpen || !user) return null

  const handleSave = async () => {
    setSaving(true)
    await onUpdateName(name)
    setSaving(false)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-md bg-background border border-border rounded-lg shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="flex justify-between items-center p-6 border-b border-border bg-muted/30">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <User className="w-5 h-5" /> User Profile
          </h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
             <div className="space-y-2 col-span-2 md:col-span-1">
                <label className="text-sm font-medium">Username</label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                  <input 
                    type="text" 
                    value={user.username} 
                    disabled
                    className="w-full pl-9 px-3 py-2 border border-border rounded-md bg-muted text-muted-foreground cursor-not-allowed text-sm"
                  />
                </div>
             </div>

             <div className="space-y-2 col-span-2 md:col-span-1">
                <label className="text-sm font-medium">Role</label>
                <div className="relative">
                  <Shield className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                  <input 
                    type="text" 
                    value={user.role.toUpperCase()} 
                    disabled
                    className="w-full pl-9 px-3 py-2 border border-border rounded-md bg-muted text-muted-foreground cursor-not-allowed text-sm font-semibold"
                  />
                </div>
             </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
              <input 
                type="email" 
                value={user.email} 
                disabled
                className="w-full pl-9 px-3 py-2 border border-border rounded-md bg-muted text-muted-foreground cursor-not-allowed text-sm"
              />
            </div>
          </div>

          <div className="border-t border-border my-4" />

          <div className="space-y-2">
            <label className="text-sm font-medium">Full Name</label>
            <input 
              type="text" 
              value={name} 
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary text-sm"
            />
          </div>
        </div>

        <div className="p-6 border-t border-border flex justify-end gap-3 bg-muted/30">
          <Button variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>
    </div>
  )
}

function SettingsModal({ 
  isOpen, 
  onClose,
  userEmail 
}: { 
  isOpen: boolean; 
  onClose: () => void;
  userEmail?: string;
}) {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [activeTab, setActiveTab] = useState("general")
  
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  })
  const [passLoading, setPassLoading] = useState(false)
  const [passMessage, setPassMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (isOpen) {
      setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" })
      setPassMessage(null)
      setActiveTab("general")
    }
  }, [isOpen])

  const handlePasswordChange = async () => {
    setPassMessage(null)
    
    if (!passwordData.currentPassword) {
       setPassMessage({ type: 'error', text: "Please enter your current password." })
       return
    }
    if (passwordData.newPassword.length < 6) {
       setPassMessage({ type: 'error', text: "New password must be at least 6 characters." })
       return
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
       setPassMessage({ type: 'error', text: "New passwords do not match." })
       return
    }

    setPassLoading(true)
    
    // Simulate network delay for demo
    setTimeout(() => {
      setPassMessage({ type: 'success', text: "Password updated successfully!" })
      setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" })
      setPassLoading(false)
    }, 1000)
  }

  if (!isOpen) return null

  const isDark = theme === 'dark'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-3xl bg-background border border-border rounded-lg shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 h-[600px] flex flex-col">
        <div className="flex justify-between items-center p-6 border-b border-border bg-muted/30 shrink-0">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Settings className="w-5 h-5" /> Account Settings
          </h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
          <div className="w-full md:w-56 border-r border-border bg-muted/10 p-4 space-y-1">
            <button 
              onClick={() => setActiveTab("general")}
              className={`w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'general' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted'}`}
            >
              General
            </button>
            <button 
              onClick={() => setActiveTab("security")}
              className={`w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'security' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted'}`}
            >
              Security
            </button>
          </div>

          <div className="flex-1 p-6 overflow-y-auto bg-background">
            {activeTab === 'general' && (
              <div className="space-y-6 animate-in fade-in duration-300">
                <div>
                  <h3 className="text-lg font-medium mb-1">Appearance</h3>
                  <p className="text-sm text-muted-foreground mb-4">Customize how the application looks on your device.</p>
                  
                  <div className="flex items-center justify-between py-4 border rounded-lg px-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-full">
                        {mounted && isDark ? (
                          <Moon className="w-4 h-4 text-purple-600 dark:text-purple-300" />
                        ) : (
                          <Sun className="w-4 h-4 text-purple-600 dark:text-purple-300" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium">Dark Mode</p>
                        <p className="text-sm text-muted-foreground">Toggle application theme</p>
                      </div>
                    </div>
                    
                    {mounted && (
                      <button
                        onClick={() => setTheme(isDark ? 'light' : 'dark')}
                        className={`
                          relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2
                          ${isDark ? 'bg-primary' : 'bg-muted-foreground/30'}
                        `}
                      >
                        <span className="sr-only">Toggle dark mode</span>
                        <span
                          aria-hidden="true"
                          className={`
                            pointer-events-none inline-block h-5 w-5 transform rounded-full bg-background shadow ring-0 transition duration-200 ease-in-out
                            ${isDark ? 'translate-x-5' : 'translate-x-0'}
                          `}
                        />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'security' && (
              <div className="space-y-6 animate-in fade-in duration-300">
                <div>
                   <h3 className="text-lg font-medium mb-1">Password</h3>
                   <p className="text-sm text-muted-foreground mb-4">Update your password associated with this account.</p>

                   <div className="space-y-4 border rounded-lg p-4">
                      <div className="space-y-2">
                         <label className="text-sm font-medium">Current Password</label>
                         <div className="relative">
                            <Lock className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                            <input 
                              type="password"
                              value={passwordData.currentPassword}
                              onChange={(e) => setPasswordData({...passwordData, currentPassword: e.target.value})}
                              className="w-full pl-9 px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                              placeholder="Enter current password"
                            />
                         </div>
                      </div>
                      
                      <div className="border-t border-border my-2" />

                      <div className="space-y-2">
                         <label className="text-sm font-medium">New Password</label>
                         <div className="relative">
                            <Lock className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                            <input 
                              type="password"
                              value={passwordData.newPassword}
                              onChange={(e) => setPasswordData({...passwordData, newPassword: e.target.value})}
                              className="w-full pl-9 px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                              placeholder="Enter new password"
                            />
                         </div>
                      </div>

                      <div className="space-y-2">
                         <label className="text-sm font-medium">Confirm New Password</label>
                         <div className="relative">
                            <Key className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                            <input 
                              type="password"
                              value={passwordData.confirmPassword}
                              onChange={(e) => setPasswordData({...passwordData, confirmPassword: e.target.value})}
                              className="w-full pl-9 px-3 py-2 border border-border rounded-md bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                              placeholder="Confirm new password"
                            />
                         </div>
                      </div>

                      {passMessage && (
                        <div className={`flex items-center gap-2 text-sm p-3 rounded-md ${passMessage.type === 'success' ? 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400' : 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400'}`}>
                           {passMessage.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                           {passMessage.text}
                        </div>
                      )}

                      <div className="flex justify-end pt-2">
                         <Button onClick={handlePasswordChange} disabled={passLoading}>
                            {passLoading ? "Updating..." : "Update Password"}
                         </Button>
                      </div>
                   </div>
                </div>
              </div>
            )}            
          </div>
        </div>

        <div className="p-6 border-t border-border flex justify-end bg-muted/30 shrink-0">
          <Button onClick={onClose}>Done</Button>
        </div>
      </div>
    </div>
  )
}

// --- Main Component ---

type Module = "dashboard" | "invoices" | "inventory" | "contacts" | "scheduling" | "roster" | "payroll" | "expenses" | "reports" | "changelogs" | "settings"

export default function Home() {
  const [currentModule, setCurrentModule] = useState<Module>("dashboard")
  
  const [userProfile, setUserProfile] = useState<UserProfileData | null>(null)
  const [loading, setLoading] = useState(true)

  const [showProfileModal, setShowProfileModal] = useState(false)
  const [showSettingsModal, setShowSettingsModal] = useState(false)

  // Demo user data fetch
  useEffect(() => {
    const fetchUser = async () => {
      // Simulate network request
      await new Promise((res) => setTimeout(res, 500))

      const isAuth = localStorage.getItem("demo_auth")
      if (!isAuth) {
        window.location.href = "/login"
        return
      }

      setUserProfile({
        id: "demo-id",
        name: "Demo Admin",
        email: "admin@crownfoods.demo",
        role: "admin",
        username: "admin",
        allowed_modules: ["dashboard", "invoices", "inventory", "contacts", "scheduling", "roster", "payroll", "expenses", "reports", "changelogs", "settings"]
      })
      setLoading(false)
    }

    fetchUser()
  }, [])

  const handleModuleChange = (module: string) => {
    setCurrentModule(module as Module)
  }

  const handleUpdateName = async (newName: string) => {
    if (!userProfile) return

    // Simulate save delay
    await new Promise((res) => setTimeout(res, 600))
    setUserProfile(prev => prev ? { ...prev, name: newName } : null)
  }

  const handleLogout = () => {
    localStorage.removeItem("demo_auth")
    window.location.href = "/login"
  }

  const displayName = userProfile?.name || "Loading..."
  const displayRole = userProfile?.role || "operations" 

  if (loading) return null

  return (
    <div className="flex h-screen bg-background relative">
      <Sidebar 
        currentModule={currentModule} 
        setCurrentModule={setCurrentModule} 
        profileName={displayName}
        userRole={displayRole} 
        allowedModules={userProfile?.allowed_modules || []}
        onOpenProfile={() => setShowProfileModal(true)}
        onOpenSettings={() => setShowSettingsModal(true)}
        onLogout={handleLogout}
      />
      
      <ProfileModal 
        isOpen={showProfileModal} 
        onClose={() => setShowProfileModal(false)} 
        user={userProfile}
        onUpdateName={handleUpdateName}
      />
      
      <SettingsModal 
        isOpen={showSettingsModal} 
        onClose={() => setShowSettingsModal(false)} 
        userEmail={userProfile?.email}
      />

      <main className="flex-1 overflow-auto flex flex-col">
        <div className="flex-1 overflow-auto">
          {currentModule === "dashboard" && <Dashboard setCurrentModule={handleModuleChange} />}
          {currentModule === "invoices" && <Invoices />}
          {currentModule === "inventory" && <Inventory />}
          {currentModule === "contacts" && <Contacts />}
          {currentModule === "scheduling" && <Scheduling />}
          {currentModule === "roster" && <Roster />}
          {currentModule === "payroll" && <Payroll />}
          {currentModule === "expenses" && <ExpensesClaims />}
          {currentModule === "reports" && <Reports />}
          {currentModule === "changelogs" && <Changelogs />}
          {currentModule === "settings" && <SystemSettings />} 
        </div>
      </main>
    </div>
  )
}