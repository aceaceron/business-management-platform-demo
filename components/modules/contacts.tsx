"use client";

import { useState, useEffect, Fragment } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Search,
  RefreshCw,
  Mail,
  Phone,
  MapPin,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Plus,
  Loader2,
  StickyNote,
  X,
  AlertTriangle,
  Edit2,
  Trash2,
  Archive,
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

// --- Interface ---
interface Contact {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  notes: string;
  archived: boolean;
}

// --- Dummy Data ---
const initialDummyContacts: Contact[] = [
  {
    id: "1",
    name: "John Doe",
    email: "john.doe@example.com",
    phone: "+1 555-0100",
    address: "123 Main St, Springfield, IL 62701",
    notes: "VIP customer",
    archived: false,
  },
  {
    id: "2",
    name: "Jane Smith",
    email: "jane.smith@example.com",
    phone: "+1 555-0101",
    address: "456 Oak Ave, Metropolis, NY 10001",
    notes: "Prefers email communication",
    archived: false,
  },
  {
    id: "3",
    name: "Acme Corp",
    email: "contact@acmecorp.com",
    phone: "+1 555-0102",
    address: "789 Industrial Pkwy, Gotham, NJ 07001",
    notes: "Primary supplier",
    archived: false,
  },
  {
    id: "4",
    name: "Old Contact",
    email: "old.contact@example.com",
    phone: "+1 555-0103",
    address: "101 Vintage Ln, Retro City, CA 90210",
    notes: "Hasn't ordered since 2022",
    archived: true,
  },
  {
    id: "5",
    name: "Alice Johnson",
    email: "alice.j@example.com",
    phone: "+1 555-0104",
    address: "222 Pine St, Seattle, WA 98101",
    notes: "Interested in new products",
    archived: false,
  },
];

// --- Animation Variants ---
const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const modalVariants: Variants = {
  hidden: { 
    opacity: 0, 
    scale: 0.95, 
    x: "-50%", 
    y: "-45%" 
  },
  visible: { 
    opacity: 1, 
    scale: 1, 
    x: "-50%", 
    y: "-50%", 
    transition: { duration: 0.2, ease: "easeOut" } 
  },
  exit: { 
    opacity: 0, 
    scale: 0.95, 
    x: "-50%", 
    y: "-45%", 
    transition: { duration: 0.1 } 
  },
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
    console.error("Error reading sort config:", error);
    return defaultSort;
  }
};

export function Contacts() {
  // --- State ---
  const [loading, setLoading] = useState(true);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [viewArchived, setViewArchived] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Sort State
  const [sortConfig, setSortConfig] = useState<{ key: keyof Contact; direction: "asc" | "desc" }>(
    () => getSavedSortConfig("contacts_sort", { key: "name", direction: "asc" })
  );

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    notes: "",
  });
  const [validationError, setValidationError] = useState<string | null>(null);

  // Alert State
  const [alertConfig, setAlertConfig] = useState<{ 
    isOpen: boolean; 
    ids: string[]; 
    type: 'delete' | 'archive' | 'unarchive' | null 
  }>({
    isOpen: false,
    ids: [],
    type: null
  });

  // --- Effects ---
  useEffect(() => {
    localStorage.setItem("contacts_sort", JSON.stringify(sortConfig));
  }, [sortConfig]);

  // --- Fetch Data ---
  async function fetchData() {
    setLoading(true);
    // Simulate network delay
    setTimeout(() => {
      // If we don't have contacts yet, load from initial dummy data. 
      // Otherwise keep current state to preserve edits during session.
      setContacts((prev) => prev.length > 0 ? prev : [...initialDummyContacts].sort((a, b) => a.name.localeCompare(b.name)));
      setLoading(false);
    }, 500);
  }

  useEffect(() => {
    fetchData();
  }, []);

  // --- Actions ---
  const handleSort = (key: keyof Contact) => {
    let direction: "asc" | "desc" = "asc";
    if (sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  const getSortIcon = (columnKey: keyof Contact) => {
    if (sortConfig.key !== columnKey) return <ArrowUpDown className="ml-2 h-4 w-4" />;
    return sortConfig.direction === "asc" ? <ArrowUp className="ml-2 h-4 w-4" /> : <ArrowDown className="ml-2 h-4 w-4" />;
  };

  const resetForm = () => {
    setFormData({
      name: "",
      email: "",
      phone: "",
      address: "",
      notes: "",
    });
    setEditingId(null);
    setValidationError(null);
    setIsModalOpen(false);
  };

  const handleEditClick = (item: Contact) => {
    setFormData({
      name: item.name,
      email: item.email || "",
      phone: item.phone || "",
      address: item.address || "",
      notes: item.notes || "",
    });
    setEditingId(item.id);
    setIsModalOpen(true);
  };

  const handleSaveContact = async () => {
    setValidationError(null);
    
    if (!formData.name.trim()) {
      setValidationError("Name is required.");
      return;
    }

    try {
      if (editingId) {
        // Dummy Update
        setContacts(prev => prev.map(c => 
          c.id === editingId ? { ...c, ...formData } : c
        ));
      } else {
        // Dummy Insert
        const newContact: Contact = {
          id: Math.random().toString(36).substr(2, 9),
          ...formData,
          archived: false
        };
        setContacts(prev => [...prev, newContact]);
      }
      
      resetForm();
    } catch (err: any) {
      setValidationError(err.message || "Failed to save contact.");
    }
  };

  const handleAlertAction = async () => {
    const { ids, type } = alertConfig;
    if (ids.length === 0 || !type) return;

    try {
        if (type === 'delete') {
             // Dummy Delete
             setContacts(prev => prev.filter(c => !ids.includes(c.id)));
        } else {
            // Dummy Archive/Unarchive
            const archived = type === 'archive';
            setContacts(prev => prev.map(c => 
                ids.includes(c.id) ? { ...c, archived } : c
            ));
        }
        setSelectedIds([]); // Clear selection after action
    } catch (error) {
        console.error("Error performing action:", error);
    } finally {
        setAlertConfig({ isOpen: false, ids: [], type: null });
    }
  };

  // --- Selection Logic ---
  const handleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };
  
  const filteredContacts = contacts.filter(item => {
    const search = searchTerm.toLowerCase();
    const matchesSearch = 
        item.name.toLowerCase().includes(search) || 
        item.email?.toLowerCase().includes(search) ||
        item.phone?.toLowerCase().includes(search);
    
    const matchesArchive = viewArchived ? item.archived : !item.archived;
    return matchesSearch && matchesArchive;
  });

  const sortedContacts = [...filteredContacts].sort((a, b) => {
    const aVal = a[sortConfig.key] || "";
    const bVal = b[sortConfig.key] || "";
    return sortConfig.direction === "asc" ? (aVal > bVal ? 1 : -1) : (aVal < bVal ? 1 : -1);
  });

  const handleSelectAll = () => setSelectedIds(sortedContacts.map((c) => c.id));
  const handleUnselectAll = () => setSelectedIds([]);

  if (loading) return <div className="p-8 flex justify-center"><Loader2 className="animate-spin" /></div>;

  return (
    <motion.div
      className="h-screen flex flex-col p-8 overflow-hidden relative"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      {/* Header */}
      <div className="mb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shrink-0">
        <h1 className="text-3xl font-bold">General Contacts</h1>
        <Button onClick={() => { resetForm(); setIsModalOpen(true); }} className="gap-2">
            <Plus className="w-4 h-4" /> New Contact
        </Button>
      </div>

      <div className="flex flex-col flex-1 min-h-0">
            <Card className="flex flex-col flex-1 border-primary/20 shadow-sm overflow-hidden gap-0 py-1.5">
                {/* Toolbar */}
                <div className="px-4 py-2 flex flex-col md:flex-row gap-4 justify-between items-center shrink-0 border-b">
                     <div className="relative w-full md:w-72">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <input 
                            type="text" 
                            placeholder="Search contacts..." 
                            value={searchTerm} 
                            onChange={(e) => setSearchTerm(e.target.value)} 
                            className="w-full pl-9 pr-4 py-2 border rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20" 
                        />
                      </div>
                      
                      {/* Action Bar */}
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
                                    {/* Single Selection Actions */}
                                    <AnimatePresence>
                                        {selectedIds.length === 1 && (
                                            <motion.div
                                                initial={{ width: 0, opacity: 0, scale: 0.9 }}
                                                animate={{ width: "auto", opacity: 1, scale: 1 }}
                                                exit={{ width: 0, opacity: 0, scale: 0.9 }}
                                                transition={{ duration: 0.2 }}
                                                className="flex items-center gap-2"
                                            >
                                                <Button
                                                    variant="secondary"
                                                    size="sm"
                                                    onClick={() => {
                                                        const item = contacts.find(c => c.id === selectedIds[0]);
                                                        if (item) handleEditClick(item);
                                                    }}
                                                    className="gap-2"
                                                >
                                                    <Edit2 className="w-4 h-4" /> Edit
                                                </Button>
                                                <div className="h-6 w-px bg-border mx-2" />
                                            </motion.div>
                                        )}
                                    </AnimatePresence>

                                    {/* Bulk Actions */}
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        onClick={() => setAlertConfig({ 
                                            isOpen: true, 
                                            ids: selectedIds, 
                                            type: viewArchived ? 'unarchive' : 'archive' 
                                        })}
                                        className="gap-2"
                                    >
                                        <Archive className="w-4 h-4" /> {viewArchived ? "Unarchive" : "Archive"}
                                    </Button>
                                    <Button
                                        variant="destructive"
                                        size="sm"
                                        onClick={() => setAlertConfig({ 
                                            isOpen: true, 
                                            ids: selectedIds, 
                                            type: 'delete' 
                                        })}
                                        className="gap-2"
                                    >
                                        <Trash2 className="w-4 h-4" /> Delete
                                    </Button>
                                    
                                    <div className="h-6 w-px bg-border mx-2" />
                                    <span className="text-sm text-muted-foreground whitespace-nowrap">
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
                                        onClick={() => setViewArchived(!viewArchived)}
                                        className={viewArchived ? "bg-amber-100 text-amber-900 hover:bg-amber-200" : "text-muted-foreground"}
                                    >
                                        <Archive className="w-4 h-4" />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>{viewArchived ? "View Active" : "View Archived"}</p>
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                        
                        <Button variant="ghost" size="icon" onClick={fetchData} title="Refresh">
                            <RefreshCw className="w-4 h-4" />
                        </Button>
                      </div>
                </div>

                {/* Table */}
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
                                                sortedContacts.length > 0 &&
                                                selectedIds.length === sortedContacts.length
                                            }
                                            onChange={() =>
                                                selectedIds.length === sortedContacts.length
                                                ? handleUnselectAll()
                                                : handleSelectAll()
                                            }
                                        />
                                    </TableHead>
                                    <TableHead className="py-1 px-4 w-[1%] whitespace-nowrap">
                                        <Button variant="ghost" onClick={() => handleSort("name")} className="px-0 font-bold hover:bg-transparent text-left">
                                            Name {getSortIcon("name")}
                                        </Button>
                                    </TableHead>
                                    <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                                        <Button variant="ghost" onClick={() => handleSort("email")} className="px-0 font-bold hover:bg-transparent text-left">
                                            Email {getSortIcon("email")}
                                        </Button>
                                    </TableHead>
                                    <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                                        <Button variant="ghost" onClick={() => handleSort("phone")} className="px-0 font-bold hover:bg-transparent text-left">
                                            Phone {getSortIcon("phone")}
                                        </Button>
                                    </TableHead>
                                    <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap text-left">
                                        <Button variant="ghost" onClick={() => handleSort("address")} className="px-0 font-bold hover:bg-transparent text-left">
                                            Address {getSortIcon("address")}
                                        </Button>
                                    </TableHead>
                                    <TableHead className="py-1 px-2 w-auto whitespace-nowrap text-left">Notes</TableHead>
                                    <TableHead />
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                <AnimatePresence mode="popLayout">
                                    {sortedContacts.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center py-8 text-muted-foreground italic">
                                                No contacts found.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        sortedContacts.map((contact) => {
                                            const isSelected = selectedIds.includes(contact.id);
                                            return (
                                                <motion.tr 
                                                    key={contact.id} 
                                                    layout 
                                                    initial={{ opacity: 0 }} 
                                                    animate={{ opacity: 1 }} 
                                                    exit={{ opacity: 0 }} 
                                                    className={`border-b transition-colors cursor-pointer group ${isSelected ? "bg-primary/5" : "hover:bg-muted/50"}`}
                                                    onClick={() => handleEditClick(contact)}
                                                >
                                                    <TableCell className="py-1 pl-4" onClick={(e) => e.stopPropagation()}>
                                                        <input
                                                            type="checkbox"
                                                            checked={isSelected}
                                                            onChange={() => handleSelect(contact.id)}
                                                            className="accent-primary h-4 w-4 rounded border-gray-300"
                                                        />
                                                    </TableCell>
                                                    <TableCell className="font-medium py-2 px-4 whitespace-nowrap align-middle">
                                                        {contact.name}
                                                    </TableCell>
                                                    <TableCell className="py-2 px-2 whitespace-nowrap align-middle">
                                                        {contact.email ? (
                                                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                                                <Mail className="w-3.5 h-3.5" /> {contact.email}
                                                            </div>
                                                        ) : <span className="text-muted-foreground text-sm">-</span>}
                                                    </TableCell>
                                                    <TableCell className="py-2 px-2 whitespace-nowrap align-middle">
                                                        {contact.phone ? (
                                                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                                                <Phone className="w-3.5 h-3.5" /> {contact.phone}
                                                            </div>
                                                        ) : <span className="text-muted-foreground text-sm">-</span>}
                                                    </TableCell>
                                                    <TableCell className="py-2 px-2 text-sm text-muted-foreground whitespace-nowrap align-middle">
                                                        {contact.address ? (
                                                            <div className="flex items-center gap-2" title={contact.address}>
                                                                <MapPin className="w-3.5 h-3.5 flex-shrink-0" /> <span className="truncate max-w-[200px]">{contact.address}</span>
                                                            </div>
                                                        ) : "-"}
                                                    </TableCell>
                                                    <TableCell className="py-2 px-2 text-sm text-muted-foreground align-middle max-w-xs truncate">
                                                        {contact.notes ? (
                                                            <div className="flex items-center gap-2" title={contact.notes}>
                                                                <StickyNote className="w-3.5 h-3.5 flex-shrink-0" /> <span className="truncate">{contact.notes}</span>
                                                            </div>
                                                        ) : "-"}
                                                    </TableCell>
                                                    <TableCell />
                                                </motion.tr>
                                            );
                                        })
                                    )}
                                </AnimatePresence>
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
      </div>

      {/* Add/Edit Contact Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <>
            <motion.div variants={backdropVariants} initial="hidden" animate="visible" exit="exit" className="fixed inset-0 bg-black/20 z-50 backdrop-blur-sm" onClick={resetForm} />
            <motion.div variants={modalVariants} initial="hidden" animate="visible" exit="exit" className="fixed left-1/2 top-1/2 w-full max-w-2xl z-50">
              <Card className="border-primary/20 shadow-2xl relative max-h-[90vh] flex flex-col overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between border-b">
                  <CardTitle className="text-lg">{editingId ? "Edit Contact" : "Create New Contact"}</CardTitle>
                  <Button variant="ghost" size="icon" onClick={resetForm} className="h-8 w-8 rounded-full"><X className="w-4 h-4" /></Button>
                </CardHeader>
                <CardContent className="overflow-y-auto px-6 space-y-6 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Name (Full Width) */}
                    <div className="flex flex-col gap-2 md:col-span-2">
                        <label className="text-sm font-medium">Name <span className="text-red-500">*</span></label>
                        <input 
                            className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20" 
                            value={formData.name} 
                            onChange={e => setFormData({...formData, name: e.target.value})} 
                            placeholder="Full Name" 
                            autoFocus
                        />
                    </div>
                    
                    {/* Email */}
                    <div className="flex flex-col gap-2">
                        <label className="text-sm font-medium">Email</label>
                        <input 
                            className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20" 
                            value={formData.email} 
                            onChange={e => setFormData({...formData, email: e.target.value})} 
                            placeholder="email@example.com" 
                        />
                    </div>

                    {/* Phone */}
                    <div className="flex flex-col gap-2">
                        <label className="text-sm font-medium">Phone</label>
                        <input 
                            className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20" 
                            value={formData.phone} 
                            onChange={e => setFormData({...formData, phone: e.target.value})} 
                            placeholder="+1 234 567 890" 
                        />
                    </div>

                    {/* Address (Full Width) */}
                    <div className="flex flex-col gap-2 md:col-span-2">
                        <label className="text-sm font-medium">Address</label>
                        <input 
                            className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20" 
                            value={formData.address} 
                            onChange={e => setFormData({...formData, address: e.target.value})} 
                            placeholder="Street, City, Zip Code" 
                        />
                    </div>

                    {/* Notes (Full Width) */}
                    <div className="flex flex-col gap-2 md:col-span-2">
                        <label className="text-sm font-medium">Notes</label>
                        <textarea 
                            className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 min-h-[80px] resize-none" 
                            value={formData.notes} 
                            onChange={e => setFormData({...formData, notes: e.target.value})} 
                            placeholder="Additional information..." 
                        />
                    </div>
                  </div>
                </CardContent>

                {/* Footer */}
                <div className="px-4 py-4 pb-0 border-t flex items-center justify-between bg-card">
                    <div className="flex gap-3">
                        <Button onClick={handleSaveContact} className="px-8">
                            {editingId ? "Update Contact" : "Save Contact"}
                        </Button>
                        <Button variant="outline" onClick={resetForm}>Cancel</Button>
                    </div>
                    {validationError && (
                        <div className="flex items-center gap-2 text-red-600 bg-red-50 px-3 py-1.5 rounded-md border border-red-200 text-xs font-medium animate-in fade-in slide-in-from-right-2">
                        <AlertTriangle className="w-3.5 h-3.5" /> {validationError}
                        </div>
                    )}
                </div>
              </Card>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Confirmation Dialog */}
      <AlertDialog open={alertConfig.isOpen} onOpenChange={(open) => !open && setAlertConfig({ ...alertConfig, isOpen: false })}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                <AlertDialogDescription>
                    {alertConfig.type === 'delete' 
                        ? `This action cannot be undone. This will permanently delete ${alertConfig.ids.length} contact(s).`
                        : `This will ${alertConfig.type} ${alertConfig.ids.length} contact(s).`}
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleAlertAction} className={alertConfig.type === 'delete' ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : ""}>
                    Confirm
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
}