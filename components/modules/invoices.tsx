"use client"

import { useState } from "react";
import { motion, AnimatePresence, Variants } from "framer-motion";
import {
  Loader2,
  Plus,
  FileText,
  Users,
  Truck,
  CheckSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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

// Hooks
import { useInvoiceData } from "@/hooks/useInvoiceData";
import { useFormState } from "@/hooks/useFormState";

// Components
import { InvoiceStats } from "@/components/invoices/sales-invoices/InvoiceStats";
import { InvoiceForm } from "@/components/invoices/sales-invoices/InvoiceForm";
import { InvoiceTable } from "@/components/invoices/sales-invoices/InvoiceTable";
import { ViewInvoiceModal } from "@/components/invoices/modals/ViewInvoiceModal";

import { ClientStats } from "@/components/invoices/clients/ClientStats";
import { ClientForm } from "@/components/invoices/clients/ClientForm";
import { ClientTable } from "@/components/invoices/clients/ClientTable";
import { ClientSelector } from "@/components/shared/ClientSelector";

import { DeliveryReceiptStats } from "@/components/invoices/delivery/DeliveryReceiptStats";
import { DeliveryReceiptTable } from "@/components/invoices/delivery/DeliveryReceiptTable";
import { DeliveryReceiptForm } from "@/components/invoices/delivery/DeliveryReceiptForm";
import { ViewDeliveryReceiptModal } from "@/components/invoices/modals/ViewDeliveryReceiptModal";

import { ReceiptStats } from "@/components/invoices/acknowledgement/ReceiptStats";
import { AcknowledgementReceiptTable } from "@/components/invoices/acknowledgement/AcknowledgementReceiptTable";
import { AcknowledgementReceiptForm } from "@/components/invoices/acknowledgement/AcknowledgementReceiptForm";
import { ViewAcknowledgementReceiptModal } from "@/components/invoices/modals/ViewAcknowledgementReceiptModal";

const tabVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.2, when: "beforeChildren", staggerChildren: 0.1 },
  },
  exit: { opacity: 0, y: -20, transition: { duration: 0.2 } },
};

const itemVariants: Variants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { type: "spring", stiffness: 100 },
  },
};

// --- Inlined Local Helpers (Replaces external handlers) ---
const filterList = (list: any[], numKey: string, searchTerm: string, viewArchived: boolean, selectedYear: string) => {
  return list.filter((item) => {
    if (!!item.archived !== viewArchived) return false;
    if (selectedYear !== "all" && !(item.date || "").startsWith(selectedYear)) return false;
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (item[numKey]?.toLowerCase().includes(term) || item.client?.toLowerCase().includes(term));
  });
};

const sortData = (list: any[], sortConfig: any) => {
  return [...list].sort((a, b) => {
    let aVal = a[sortConfig.key] || "";
    let bVal = b[sortConfig.key] || "";
    if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortConfig.direction === 'asc' ? aVal - bVal : bVal - aVal;
    }
    return sortConfig.direction === 'asc' 
      ? String(aVal).localeCompare(String(bVal))
      : String(bVal).localeCompare(String(aVal));
  });
};

export function Invoices() {
  const [activeTab, setActiveTab] = useState<
    "invoices" | "dr" | "ar" | "accounts"
  >("invoices");
  const [categories] = useState<string[]>([
    "Retailer",
    "Reseller",
    "Wholesaler",
    "Consumer",
    "Government",
  ]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [confirmationModal, setConfirmationModal] = useState<{
    isOpen: boolean;
    title: string;
    description: React.ReactNode;
    actionType: "delete" | "archive" | "unarchive";
    onConfirm: () => Promise<void>;
  }>({
    isOpen: false,
    title: "",
    description: "",
    actionType: "delete",
    onConfirm: async () => {},
  });

  const dataHook = useInvoiceData();
  const formHook = useFormState();

  const {
    loading,
    exchangeRates,
    displayCurrency,
    useRealTimeForPaid,
    selectedYear,
    setSelectedYear,
    invoices,
    setInvoices,
    deliveryReceipts,
    setDeliveryReceipts,
    acknowledgementReceipts,
    setAcknowledgementReceipts,
    clients,
    setClients,
    inventory,
    employees,
    availableYears,
    deductStock,
    fetchData,
  } = dataHook;

  const {
    viewingInvoice,
    setViewingInvoice,
    viewingDR,
    setViewingDR,
    viewingReceipt,
    setViewingReceipt,
    invoiceFormVisible,
    setInvoiceFormVisible,
    drFormVisible,
    setDrFormVisible,
    arFormVisible,
    setArFormVisible,
    clientFormVisible,
    setClientFormVisible,
    editingInvoiceId,
    setEditingInvoiceId,
    editingDrId,
    setEditingDrId,
    editingArId,
    setEditingArId,
    editingClientId,
    setEditingClientId,
    invoiceFormData,
    setInvoiceFormData,
    drFormData,
    setDrFormData,
    arFormData,
    setArFormData,
    clientFormData,
    setClientFormData,
    isClientSelectorOpen,
    setIsClientSelectorOpen,
    clientSelectorSearchTerm,
    setClientSelectorSearchTerm,
    selectorTarget,
    setSelectorTarget,
    searchTerm,
    setSearchTerm,
    viewArchived,
    setViewArchived,
    invoiceSort,
    setInvoiceSort,
    drSort,
    setDrSort,
    arSort,
    setArSort,
    clientSort,
    setClientSort,
    validationError,
    setValidationError,
    resetForms,
  } = formHook;

  const sortedInvoices = sortData(
    filterList(invoices, "invoice_number", searchTerm, viewArchived, selectedYear),
    invoiceSort
  );
  const sortedDRs = sortData(
    filterList(deliveryReceipts, "dr_number", searchTerm, viewArchived, selectedYear),
    drSort
  );
  const sortedClients = sortData(
    filterList(clients, "name", searchTerm, viewArchived, selectedYear),
    clientSort
  );
  const sortedARs = sortData(
    acknowledgementReceipts.filter((item: any) => {
      if (!!item.archived !== viewArchived) return false;
      if (selectedYear !== "all" && !(item.date || "").startsWith(selectedYear))
        return false;
      if (!searchTerm) return true;
      const lowerTerm = searchTerm.toLowerCase();
      return (
        (item.dr_number || "").toLowerCase().includes(lowerTerm) ||
        (item.manual_receipt_number || "").toLowerCase().includes(lowerTerm) ||
        (item.client || "").toLowerCase().includes(lowerTerm)
      );
    }),
    arSort
  );

  const overdueInvoiceCount = invoices.filter((inv) => {
    if (inv.archived || inv.status === "paid") return false;
    const today = new Date().toISOString().split("T")[0];
    return inv.due_date <= today;
  }).length;

  const actionRequiredDRCount = deliveryReceipts.filter((dr) => {
    if (dr.archived || dr.status === "delivered" || dr.status === "cancelled")
      return false;
    const today = new Date().toISOString().split("T")[0];
    if (dr.date < today) return true;
    if (dr.date === today && dr.status !== "outgoing") return true;
    return false;
  }).length;

  const pendingARCount = acknowledgementReceipts.filter((ar) => {
    return !ar.archived && ar.status === "pending";
  }).length;

  const inactiveAccountCount = clients.filter((c) => {
    return !c.archived && c.status === "inactive";
  }).length;

  const handleSelect = (id: string) =>
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  const handleSelectAll = () => {
    let allVisibleIds: string[] = [];
    if (activeTab === "invoices")
      allVisibleIds = sortedInvoices.map((i) => i.id);
    else if (activeTab === "dr") allVisibleIds = sortedDRs.map((d) => d.id);
    else if (activeTab === "ar") allVisibleIds = sortedARs.map((a) => a.id);
    else if (activeTab === "accounts")
      allVisibleIds = sortedClients.map((c) => c.id);
    setSelectedIds(allVisibleIds);
  };
  const handleUnselectAll = () => setSelectedIds([]);
  
  const handleTabChange = (tab: any) => {
    setActiveTab(tab);
    setSearchTerm("");
    setViewArchived(false);
    setSelectedIds([]);
  };

  // --- LOCAL MUTATION HANDLERS (Replaces external files and Supabase calls) ---

  const handleUpdateStatus = (id: string, status: string, targetTable: string) => {
    if (targetTable === "invoice") setInvoices(prev => prev.map(i => i.id === id ? { ...i, status } : i));
    if (targetTable === "dr") setDeliveryReceipts(prev => prev.map(d => d.id === id ? { ...d, status } : d));
    if (targetTable === "ar") setAcknowledgementReceipts(prev => prev.map(a => a.id === id ? { ...a, status } : a));
    if (targetTable === "client") setClients(prev => prev.map(c => c.id === id ? { ...c, status } : c));
  };

  const handleSaveInvoice = () => {
    setValidationError(null);
    if (!invoiceFormData.client_id) {
      setValidationError("Client is required.");
      return;
    }
    const clientName = clients.find(c => c.id === invoiceFormData.client_id)?.name || "Unknown";
    const subtotal = invoiceFormData.items.reduce((sum: number, item: any) => sum + item.total, 0);
    
    let taxAmount = 0;
    let grandTotal = subtotal;
    const taxRate = Number(invoiceFormData.tax_percentage) || 0;

    if (invoiceFormData.tax_status === "exclusive") {
      taxAmount = subtotal * (taxRate / 100);
      grandTotal = subtotal + taxAmount;
    } else if (invoiceFormData.tax_status === "inclusive") {
      taxAmount = subtotal - subtotal / (1 + taxRate / 100);
      grandTotal = subtotal;
    }

    const baseData = {
      ...invoiceFormData,
      amount: grandTotal,
      client: clientName,
    };

    if (editingInvoiceId) {
      setInvoices(invoices.map(inv => inv.id === editingInvoiceId ? { ...inv, ...baseData } as any : inv));
    } else {
      const newInvoice = {
        ...baseData,
        id: `inv_${Math.random()}`,
        status: "pending",
        archived: false
      };
      setInvoices([newInvoice as any, ...invoices]);
      deductStock(invoiceFormData.items);
    }
    resetForms();
  };

  const handleSaveDR = () => {
    setValidationError(null);
    if (!drFormData.client_id) {
      setValidationError("Client is required.");
      return;
    }
    const clientName = clients.find(c => c.id === drFormData.client_id)?.name || "Unknown";
    const subtotal = drFormData.items.reduce((sum: number, item: any) => sum + item.total, 0);

    const baseData = {
      ...drFormData,
      amount: subtotal,
      client: clientName,
    };

    if (editingDrId) {
      setDeliveryReceipts(deliveryReceipts.map(dr => dr.id === editingDrId ? { ...dr, ...baseData } as any : dr));
    } else {
      const newDr = {
        ...baseData,
        id: `dr_${Math.random()}`,
        status: "pending",
        archived: false
      };
      setDeliveryReceipts([newDr as any, ...deliveryReceipts]);
      deductStock(drFormData.items);
    }
    resetForms();
  };

  const executeAction = async (
    ids: string[],
    type: "archive" | "unarchive" | "delete",
    targetTable: string
  ) => {
    const isArchiving = type === "archive";

    if (type === "delete") {
      if (targetTable === "invoices") setInvoices(invoices.filter((inv) => !ids.includes(inv.id)));
      if (targetTable === "delivery_receipts") setDeliveryReceipts(deliveryReceipts.filter((d) => !ids.includes(d.id)));
      if (targetTable === "acknowledgement_receipts") setAcknowledgementReceipts(acknowledgementReceipts.filter((a) => !ids.includes(a.id)));
      if (targetTable === "clients") setClients(clients.filter((c) => !ids.includes(c.id)));
    } else {
      const updateFn = (item: any) => ids.includes(item.id) ? { ...item, archived: isArchiving } : item;
      if (targetTable === "invoices") setInvoices(invoices.map(updateFn));
      if (targetTable === "delivery_receipts") setDeliveryReceipts(deliveryReceipts.map(updateFn));
      if (targetTable === "acknowledgement_receipts") setAcknowledgementReceipts(acknowledgementReceipts.map(updateFn));
      if (targetTable === "clients") setClients(clients.map(updateFn));
    }

    setSelectedIds([]);
  };

  const handleBulkActionClick = (type: "archive" | "unarchive" | "delete") => {
    if (selectedIds.length === 0) return;
    const count = selectedIds.length;
    const targetTable =
      activeTab === "invoices"
        ? "invoices"
        : activeTab === "dr"
        ? "delivery_receipts"
        : activeTab === "ar"
        ? "acknowledgement_receipts"
        : "clients";

    let title = "";
    let description: React.ReactNode = "";

    if (type === "delete") {
      title = "Delete Multiple Items";
      description = (
        <span>
          You are about to permanently delete{" "}
          <strong className="text-destructive">{count} items</strong>. This
          action cannot be undone.
        </span>
      );
    } else if (type === "archive") {
      title = "Archive Multiple Items";
      description = (
        <span>
          Are you sure you want to archive <strong>{count} items</strong>? They
          will be hidden from the main view.
        </span>
      );
    } else {
      title = "Unarchive Multiple Items";
      description = (
        <span>
          Are you sure you want to unarchive <strong>{count} items</strong>?
          They will be restored to the active list.
        </span>
      );
    }

    setConfirmationModal({
      isOpen: true,
      title,
      actionType: type,
      description,
      onConfirm: async () => {
        await executeAction(selectedIds, type, targetTable);
      },
    });
  };

  const handleSingleActionClick = (
    id: string,
    type: "archive" | "unarchive" | "delete",
    referenceNumber: string
  ) => {
    const targetTable =
      activeTab === "invoices"
        ? "invoices"
        : activeTab === "dr"
        ? "delivery_receipts"
        : activeTab === "ar"
        ? "acknowledgement_receipts"
        : "clients";
    let title = "",
      description: React.ReactNode = "";
    if (type === "delete") {
      title = "Delete Item";
      description = (
        <span>
          Are you sure you want to delete{" "}
          <strong className="text-foreground">{referenceNumber}</strong>? This
          action cannot be undone.
        </span>
      );
    } else if (type === "archive") {
      title = "Archive Item";
      description = (
        <span>
          Are you sure you want to archive{" "}
          <strong className="text-foreground">{referenceNumber}</strong>? It
          will be moved to the archives.
        </span>
      );
    } else {
      title = "Unarchive Item";
      description = (
        <span>
          Are you sure you want to unarchive{" "}
          <strong className="text-foreground">{referenceNumber}</strong>? It
          will return to the active list.
        </span>
      );
    }
    setConfirmationModal({
      isOpen: true,
      title,
      description,
      actionType: type,
      onConfirm: async () => {
        await executeAction([id], type, targetTable);
      },
    });
  };

  const handleSaveClient = async () => {
    setValidationError(null);
    if (!clientFormData.name?.trim()) {
      setValidationError("Account Name is required.");
      return;
    }
    const today = new Date().toISOString().split("T")[0];

    let finalTin = clientFormData.tin ? clientFormData.tin.trim() : null;
    if (finalTin === "" || finalTin?.toLowerCase() === "n/a") {
      finalTin = null;
    }

    const baseData = {
      name: clientFormData.name,
      category: clientFormData.category || "Reseller",
      status: clientFormData.status || "active",
      email: clientFormData.email || "",
      phone: clientFormData.phone || "",
      address: clientFormData.address || "",
      tin: finalTin,
    };

    if (editingClientId) {
        setClients(clients.map((c: any) => c.id === editingClientId ? { ...c, ...baseData } : c));
        
        if (invoices.length > 0)
          setInvoices(invoices.map((inv: any) => inv.client_id === editingClientId ? { ...inv, client: baseData.name } : inv));
        if (deliveryReceipts.length > 0)
          setDeliveryReceipts(deliveryReceipts.map((dr: any) => dr.client_id === editingClientId ? { ...dr, client: baseData.name } : dr));
        if (acknowledgementReceipts.length > 0)
          setAcknowledgementReceipts(acknowledgementReceipts.map((ar: any) => ar.client_id === editingClientId ? { ...ar, client: baseData.name } : ar));
    } else {
        const newClient = {
            ...baseData,
            id: `c_${Math.random()}`,
            start_date: today,
            purchase_count: 0,
            total_spent: 0,
            last_order_date: null,
            archived: false,
        };
        setClients([newClient as any, ...clients]);
    }
    resetForms();
  };

  const handleDuplicateAR = (ar: any) => {
    let parsedLinkedInvoices: string[] = [];
    try {
      parsedLinkedInvoices = Array.isArray(ar.linked_invoices)
        ? ar.linked_invoices
        : JSON.parse(ar.linked_invoices || "[]");
    } catch {
      parsedLinkedInvoices = [];
    }

    setArFormData({
      ...ar,
      id: "",
      ar_number: "",
      manual_receipt_number: "",
      dr_number: "", 
      date: new Date().toISOString().split("T")[0],
      status: "pending",
      amount: Number(ar.amount),
      linked_invoices: parsedLinkedInvoices,
    });
    setEditingArId(null);
    setArFormVisible(true);
  };

  const handleSaveAR = async () => {
    setValidationError(null);
    if (!arFormData.client_id) {
      setValidationError("Sales invoice is required.");
      return;
    }
    const clientName = clients.find((c: any) => c.id === arFormData.client_id)?.name || "Unknown";

    let finalDrNumber: string;
    if (editingArId) {
      finalDrNumber = arFormData.dr_number || arFormData.ar_number || "";
    } else {
      const yearShort = new Date().getFullYear().toString().slice(-2);
      const prefix = `SR${yearShort}-`;
      const regex = new RegExp(`^${prefix}(\\d+)$`, "i");
      let maxNum = 0;
      acknowledgementReceipts.forEach((item: any) => {
        if (
          item.dr_number &&
          typeof item.dr_number === "string" &&
          item.dr_number.startsWith(prefix)
        ) {
          const match = item.dr_number.match(regex);
          if (match) {
            const num = parseInt(match[1], 10);
            if (num > maxNum) maxNum = num;
          }
        }
      });
      finalDrNumber = `${prefix}${String(maxNum + 1).padStart(4, "0")}`;
    }

    const linkedInvoicesForDb = Array.isArray(arFormData.linked_invoices)
      ? JSON.stringify(arFormData.linked_invoices)
      : arFormData.linked_invoices || "[]";

    const baseData = {
      ar_number: finalDrNumber,
      dr_number: finalDrNumber, 
      manual_receipt_number: arFormData.manual_receipt_number || null,
      client_id: arFormData.client_id,
      amount: Number(arFormData.amount),
      date: arFormData.date || new Date().toISOString().split("T")[0],
      payment_mode: arFormData.payment_mode,
      payment_mode_details:
        arFormData.payment_mode === "others"
          ? arFormData.payment_mode_details
          : null,
      status: arFormData.status || "pending",
      currency: arFormData.currency,
      receipt_type: arFormData.receipt_type,
      business_type: arFormData.business_type,
      payment_terms: arFormData.payment_terms,
      received_by_id: arFormData.received_by_id || null,
      linked_invoices: linkedInvoicesForDb,
      prepared_by_id: arFormData.prepared_by_id || null,
      checked_by_id: arFormData.checked_by_id || null,
      title: arFormData.title || null,
    };

    if (editingArId) {
        setAcknowledgementReceipts(acknowledgementReceipts.map((a: any) => a.id === editingArId ? { ...a, ...baseData, client: clientName } : a));
    } else {
        const newAR = { ...baseData, id: `ar_${Math.random()}`, archived: false, client: clientName, currency: baseData.currency };
        setAcknowledgementReceipts([newAR as any, ...acknowledgementReceipts]);
    }
    resetForms();
  };

  const getSelectedClientName = (clientId: string | null | undefined) => {
    if (!clientId) return null;
    return (
      clients.find((c: { id: string }) => c.id === clientId)?.name ||
      "Unknown Client"
    );
  };
  
  const isActiveFormOpen =
    activeTab === "invoices"
      ? invoiceFormVisible
      : activeTab === "dr"
      ? drFormVisible
      : activeTab === "ar"
      ? arFormVisible
      : clientFormVisible;

  if (loading)
    return (
      <div className="p-8 flex justify-center">
        <Loader2 className="animate-spin" />
      </div>
    );

  return (
    <div className="h-screen flex flex-col p-8 overflow-hidden relative">
      <div className="mb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shrink-0">
        <h1 className="text-3xl font-bold">
          {activeTab === "invoices"
            ? "Sales Invoices"
            : activeTab === "dr"
            ? "Delivery Receipts"
            : activeTab === "ar"
            ? "Sales Reports"
            : "Account Directory"}
        </h1>
        <Button
          onClick={() => {
            if (isActiveFormOpen) resetForms();
            else {
              resetForms();
              setTimeout(() => {
                if (activeTab === "invoices") setInvoiceFormVisible(true);
                if (activeTab === "dr") setDrFormVisible(true);
                if (activeTab === "ar") setArFormVisible(true);
                if (activeTab === "accounts") setClientFormVisible(true);
              }, 0);
            }
          }}
          className="gap-2"
        >
          <motion.span
            animate={{ rotate: isActiveFormOpen ? 45 : 0 }}
            transition={{ duration: 0.2 }}
            style={{ display: "inline-flex" }}
          >
            <Plus className="w-4 h-4" />
          </motion.span>
          New{" "}
          {activeTab === "invoices"
            ? "Invoice"
            : activeTab === "dr"
            ? "DR"
            : activeTab === "ar"
            ? "Report"
            : "Account"}
        </Button>
      </div>

      <div className="mb-4 flex gap-4 overflow-x-auto shrink-0 border-border pb-1">
        {[
          { id: "invoices", label: "Sales Invoices", icon: FileText },
          { id: "dr", label: "Delivery Receipts", icon: Truck },
          { id: "ar", label: "Sales Report", icon: CheckSquare },
          { id: "accounts", label: "Accounts", icon: Users },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => handleTabChange(tab.id)}
            className={`pb-3 px-2 font-medium transition-colors flex items-center whitespace-nowrap ${
              activeTab === tab.id
                ? "border-b-2 border-primary text-primary"
                : "text-foreground/60 hover:text-foreground"
            }`}
          >
            <tab.icon className="w-4 h-4 inline mr-2" />
            {tab.label}
            {tab.id === "invoices" && overdueInvoiceCount > 0 && (
              <span className="ml-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-100 text-xs font-bold text-red-600">
                {overdueInvoiceCount}
              </span>
            )}
            {tab.id === "dr" && actionRequiredDRCount > 0 && (
              <span className="ml-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-100 text-xs font-bold text-red-600">
                {actionRequiredDRCount}
              </span>
            )}
            {tab.id === "ar" && pendingARCount > 0 && (
              <span className="ml-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-100 text-xs font-bold text-red-600">
                {pendingARCount}
              </span>
            )}

            {tab.id === "accounts" && inactiveAccountCount > 0 && (
              <span className="ml-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-100 text-xs font-bold text-red-600">
                {inactiveAccountCount}
              </span>
            )}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === "invoices" && (
          <motion.div
            key="invoices"
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={tabVariants}
            className="flex flex-col flex-1 min-h-0"
          >
            <motion.div variants={itemVariants} className="shrink-0">
              <InvoiceStats
                invoices={invoices}
                displayCurrency={displayCurrency}
                exchangeRates={exchangeRates}
                useRealTimeForPaid={useRealTimeForPaid}
              />
            </motion.div>

            <InvoiceForm
              isVisible={invoiceFormVisible}
              isEditing={!!editingInvoiceId}
              formData={invoiceFormData}
              setFormData={setInvoiceFormData}
              onSubmit={handleSaveInvoice}
              onCancel={resetForms}
              validationError={validationError}
              onClearValidation={() => setValidationError(null)}
              selectedClientName={getSelectedClientName(
                invoiceFormData.client_id
              )}
              onClientSelectorClick={() => {
                setSelectorTarget("invoice");
                setIsClientSelectorOpen(true);
              }}
              onClearClientSelection={(e) => {
                e.stopPropagation();
                setInvoiceFormData({ ...invoiceFormData, client_id: "" });
              }}
              inventory={inventory}
              employees={employees}
              existingInvoices={invoices.map((i: any) => ({
                invoice_number: i.invoice_number,
              }))}
            />
            <motion.div
              variants={itemVariants}
              className="flex-1 flex flex-col min-h-0"
            >
              <InvoiceTable
                invoices={sortedInvoices}
                sortConfig={invoiceSort}
                onSort={(k) =>
                  setInvoiceSort({
                    key: k,
                    direction: invoiceSort.direction === "asc" ? "desc" : "asc",
                  })
                }
                onUpdateStatus={(id, s) => handleUpdateStatus(id, s, "invoice")}
                onView={(inv) => setViewingInvoice(inv)}
                onEdit={(inv) => {
                  setEditingInvoiceId(inv.id);
                  setInvoiceFormData(inv as any);
                  setInvoiceFormVisible(true);
                }}
                onDuplicate={(inv) => {
                  setEditingInvoiceId(null);
                  setInvoiceFormData({ ...inv, invoice_number: '' } as any);
                  setInvoiceFormVisible(true);
                }}
                onAction={(id, t, ref) => handleSingleActionClick(id, t, ref)}
                displayCurrency={displayCurrency}
                exchangeRates={exchangeRates}
                selectedIds={selectedIds}
                onSelect={handleSelect}
                onSelectAll={handleSelectAll}
                onUnselectAll={handleUnselectAll}
                onBulkAction={handleBulkActionClick}
                onRefresh={fetchData}
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                isArchivedView={viewArchived}
                onToggleArchived={() => setViewArchived(!viewArchived)}
                selectedYear={selectedYear}
                setSelectedYear={setSelectedYear}
                availableYears={availableYears}
              />
            </motion.div>
          </motion.div>
        )}

        {activeTab === "dr" && (
          <motion.div
            key="dr"
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={tabVariants}
            className="flex flex-col flex-1 min-h-0"
          >
            <motion.div variants={itemVariants} className="shrink-0">
              <DeliveryReceiptStats receipts={deliveryReceipts} />
            </motion.div>
            <DeliveryReceiptForm
              isVisible={drFormVisible}
              isEditing={!!editingDrId}
              formData={drFormData}
              setFormData={setDrFormData}
              onSubmit={handleSaveDR}
              onCancel={resetForms}
              validationError={validationError}
              onClearValidation={() => setValidationError(null)}
              selectedClientName={getSelectedClientName(drFormData.client_id)}
              onClientSelectorClick={() => {
                setSelectorTarget("dr");
                setIsClientSelectorOpen(true);
              }}
              onClearClientSelection={(e) => {
                e.stopPropagation();
                setDrFormData({ ...drFormData, client_id: "" });
              }}
              inventory={inventory}
              employees={employees}
              existingDRs={deliveryReceipts.map((d: any) => ({
                dr_number: d.dr_number,
              }))}
            />
            <motion.div
              variants={itemVariants}
              className="flex-1 flex flex-col min-h-0"
            >
              <DeliveryReceiptTable
                data={sortedDRs}
                sortConfig={drSort}
                onSort={(k) =>
                  setDrSort({
                    key: k,
                    direction: drSort.direction === "asc" ? "desc" : "asc",
                  })
                }
                onUpdateStatus={(id, s) => handleUpdateStatus(id, s, "dr")}
                onView={(dr) => setViewingDR(dr)}
                onEdit={(dr) => {
                  setEditingDrId(dr.id);
                  setDrFormData(dr as any);
                  setDrFormVisible(true);
                }}
                onDuplicate={(dr) => {
                  setEditingDrId(null);
                  setDrFormData({ ...dr, dr_number: '' } as any);
                  setDrFormVisible(true);
                }}
                onAction={(id, t, ref) => handleSingleActionClick(id, t, ref)}
                displayCurrency={displayCurrency}
                exchangeRates={exchangeRates}
                selectedIds={selectedIds}
                onSelect={handleSelect}
                onSelectAll={handleSelectAll}
                onUnselectAll={handleUnselectAll}
                isArchivedView={viewArchived}
                onBulkAction={handleBulkActionClick}
                onRefresh={fetchData}
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                onToggleArchived={() => setViewArchived(!viewArchived)}
                selectedYear={selectedYear}
                setSelectedYear={setSelectedYear}
                availableYears={availableYears}
              />
            </motion.div>
          </motion.div>
        )}

        {activeTab === "ar" && (
          <motion.div
            key="ar"
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={tabVariants}
            className="flex flex-col flex-1 min-h-0"
          >
            <motion.div variants={itemVariants} className="shrink-0">
              <ReceiptStats
                data={acknowledgementReceipts}
                type="ar"
                displayCurrency={displayCurrency}
                exchangeRates={exchangeRates}
              />
            </motion.div>

            <AcknowledgementReceiptForm
              isVisible={arFormVisible}
              isEditing={!!editingArId}
              formData={arFormData}
              setFormData={setArFormData}
              onSubmit={handleSaveAR}
              onCancel={resetForms}
              validationError={validationError}
              selectedClientName={getSelectedClientName(arFormData.client_id)}
              onClientSelectorClick={() => {
                setSelectorTarget("ar");
                setIsClientSelectorOpen(true);
              }}
              onClearClientSelection={(e) => {
                e.stopPropagation();
                setArFormData({ ...arFormData, client_id: "" });
              }}
              invoices={invoices}
              employees={employees}
              existingReceipts={acknowledgementReceipts}
            />
            <motion.div
              variants={itemVariants}
              className="flex-1 flex flex-col min-h-0"
            >
              <AcknowledgementReceiptTable
                data={sortedARs}
                sortConfig={arSort}
                onSort={(k) =>
                  setArSort({
                    key: k,
                    direction: arSort.direction === "asc" ? "desc" : "asc",
                  })
                }
                onUpdateStatus={(id, s) => handleUpdateStatus(id, s, "ar")}
                onView={(a) => setViewingReceipt({ data: a, type: "ar" })}
                onEdit={(a) => {
                  let parsedLinkedInvoices: string[] = [];
                  try {
                    parsedLinkedInvoices = Array.isArray(a.linked_invoices)
                      ? a.linked_invoices
                      : JSON.parse(a.linked_invoices || "[]");
                  } catch {
                    parsedLinkedInvoices = [];
                  }

                  setEditingArId(a.id);
                  setArFormData({
                    ...a,
                    amount: Number(a.amount),
                    linked_invoices: parsedLinkedInvoices,
                    payment_mode: a.payment_mode || "cash",
                    receipt_type: a.receipt_type || "Sales Report",
                  } as any);
                  setArFormVisible(true);
                }}
                onDuplicate={handleDuplicateAR}
                onAction={(id, t, ref) => handleSingleActionClick(id, t, ref)}
                displayCurrency={displayCurrency}
                exchangeRates={exchangeRates}
                selectedIds={selectedIds}
                onSelect={handleSelect}
                onSelectAll={handleSelectAll}
                onUnselectAll={handleUnselectAll}
                isArchivedView={viewArchived}
                onBulkAction={handleBulkActionClick}
                onRefresh={fetchData}
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                onToggleArchived={() => setViewArchived(!viewArchived)}
                selectedYear={selectedYear}
                setSelectedYear={setSelectedYear}
                availableYears={availableYears}
              />
            </motion.div>
          </motion.div>
        )}

        {activeTab === "accounts" && (
          <motion.div
            key="clients"
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={tabVariants}
            className="flex flex-col flex-1 min-h-0"
          >
            <motion.div variants={itemVariants} className="shrink-0">
              <ClientStats clients={clients} />
            </motion.div>

            <ClientForm
              isVisible={clientFormVisible}
              isEditing={!!editingClientId}
              formData={clientFormData}
              setFormData={setClientFormData}
              onSubmit={handleSaveClient}
              onCancel={resetForms}
              validationError={validationError}
              categories={categories}
            />
            <motion.div
              variants={itemVariants}
              className="flex-1 flex flex-col min-h-0"
            >
              <ClientTable
                clients={sortedClients}
                sortConfig={clientSort}
                onSort={(k) =>
                  setClientSort({
                    key: k,
                    direction: clientSort.direction === "asc" ? "desc" : "asc",
                  })
                }
                onUpdateStatus={(id, s) => handleUpdateStatus(id, s, "client")}
                onEdit={(c) => {
                  setEditingClientId(c.id);
                  setClientFormData({ ...c } as any);
                  setClientFormVisible(true);
                }}
                onAction={(id, t, ref) => handleSingleActionClick(id, t, ref)}
                selectedIds={selectedIds}
                onSelect={handleSelect}
                onSelectAll={handleSelectAll}
                onUnselectAll={handleUnselectAll}
                isArchivedView={viewArchived}
                onBulkAction={handleBulkActionClick}
                onRefresh={fetchData}
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                onToggleArchived={() => setViewArchived(!viewArchived)}
                selectedYear={selectedYear}
                setSelectedYear={setSelectedYear}
                availableYears={availableYears}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ClientSelector
        isOpen={isClientSelectorOpen}
        onClose={() => setIsClientSelectorOpen(false)}
        clients={clients}
        searchTerm={clientSelectorSearchTerm}
        setSearchTerm={setClientSelectorSearchTerm}
        selectedClientId={null}
        onSelect={(c) => {
          if (selectorTarget === "invoice")
            setInvoiceFormData({ ...invoiceFormData, client_id: c.id });
          else if (selectorTarget === "dr")
            setDrFormData({ ...drFormData, client_id: c.id });
          else setArFormData({ ...arFormData, client_id: c.id });
          setIsClientSelectorOpen(false);
        }}
        onRegisterNew={() => {
          resetForms();
          setActiveTab("accounts");
          setClientFormVisible(true);
        }}
      />

      <AlertDialog
        open={confirmationModal.isOpen}
        onOpenChange={(o) =>
          !o && setConfirmationModal({ ...confirmationModal, isOpen: false })
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmationModal.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmationModal.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                await confirmationModal.onConfirm();
                setConfirmationModal({ ...confirmationModal, isOpen: false });
              }}
              className={
                confirmationModal.actionType === "delete"
                  ? "bg-destructive hover:bg-destructive/90"
                  : ""
              }
            >
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ViewInvoiceModal
        invoice={viewingInvoice}
        onClose={() => setViewingInvoice(null)}
        clients={clients}
        employees={employees}
      />
      <ViewDeliveryReceiptModal
        data={viewingDR}
        onClose={() => setViewingDR(null)}
        clients={clients}
        employees={employees}
      />
      {viewingReceipt && viewingReceipt.type === "ar" && (
        <ViewAcknowledgementReceiptModal
          data={viewingReceipt.data}
          onClose={() => setViewingReceipt(null)}
          clients={clients}
        />
      )}
    </div>
  );
}