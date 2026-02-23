import { useState } from "react";
import { Client, LineItem, SupportedCurrency } from "@/types";

export function useFormState() {
  // View States
  const [viewingInvoice, setViewingInvoice] = useState<any | null>(null);
  const [viewingDR, setViewingDR] = useState<any | null>(null);
  const [viewingReceipt, setViewingReceipt] = useState<{
    data: any;
    type: "ar";
  } | null>(null);

  // Forms
  const [invoiceFormVisible, setInvoiceFormVisible] = useState(false);
  const [drFormVisible, setDrFormVisible] = useState(false);
  const [arFormVisible, setArFormVisible] = useState(false);
  const [clientFormVisible, setClientFormVisible] = useState(false);

  // Editing IDs
  const [editingInvoiceId, setEditingInvoiceId] = useState<string | null>(null);
  const [editingDrId, setEditingDrId] = useState<string | null>(null);
  const [editingArId, setEditingArId] = useState<string | null>(null);
  const [editingClientId, setEditingClientId] = useState<string | null>(null);

  // Form Data
  const [invoiceFormData, setInvoiceFormData] = useState({
    invoice_number: "",
    title: "", // NEW FIELD
    client_id: "",
    amount: 0,
    date: "",
    due_date: "",
    business_type: "Consignment",
    tax_status: "inclusive" as any,
    tax_percentage: 12,
    tax_amount: 0,
    currency: "PHP" as SupportedCurrency,
    items: [] as LineItem[],
    prepared_by_id: "",
    checked_by_id: "",
  });

  const [drFormData, setDrFormData] = useState({
    dr_number: "",
    title: "",
    client_id: "",
    amount: 0,
    date: "",
    status: "pending" as any,
    currency: "PHP" as SupportedCurrency,
    business_type: "Consignment",
    prepared_by_id: "",
    checked_by_id: "",
    items: [] as (LineItem & { unit?: string })[],
  });

  const [arFormData, setArFormData] = useState({
    ar_number: "",
    manual_receipt_number: "",
    dr_number: "",
    client_id: "",
    amount: 0,
    date: "",
    payment_mode: "cash" as any,
    payment_mode_details: "",
    status: "pending" as any,
    currency: "PHP" as SupportedCurrency,
    receipt_type: "Acknowledgement Receipt",
    business_type: "Consignment",
    payment_terms: "",
    received_by_id: "",
    linked_invoices: [] as string[],
  });

  const [clientFormData, setClientFormData] = useState({
    name: "",
    category: "Reseller" as string,
    status: "active" as Client["status"],
    tin: "",
    email: "",
    phone: "",
    address: "",
  });

  // Selector & Search
  const [isClientSelectorOpen, setIsClientSelectorOpen] = useState(false);
  const [clientSelectorSearchTerm, setClientSelectorSearchTerm] = useState("");
  const [selectorTarget, setSelectorTarget] = useState<"invoice" | "dr" | "ar">(
    "invoice",
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [viewArchived, setViewArchived] = useState(false);

  // Sorting State
  const [invoiceSort, setInvoiceSort] = useState<any>({
    key: "invoice_number",
    direction: "desc",
  });
  const [drSort, setDrSort] = useState<any>({
    key: "dr_number",
    direction: "desc",
  });
  const [arSort, setArSort] = useState<any>({
    key: "ar_number",
    direction: "desc",
  });
  const [clientSort, setClientSort] = useState<any>({
    key: "name",
    direction: "asc",
  });

  const [validationError, setValidationError] = useState<string | null>(null);

  // Alert Config
  const [alertConfig, setAlertConfig] = useState<{
    isOpen: boolean;
    id: string | null;
    type: "archive" | "unarchive" | "delete" | null;
    target: "invoice" | "client" | "dr" | "ar";
  }>({ isOpen: false, id: null, type: null, target: "invoice" });

  const resetForms = () => {
    setInvoiceFormData({
      invoice_number: "",
      title: "", // RESET NEW FIELD
      client_id: "",
      amount: 0,
      date: "",
      due_date: "",
      business_type: "Consignment",
      tax_status: "inclusive",
      tax_percentage: 12,
      tax_amount: 0,
      currency: "PHP",
      items: [],
      prepared_by_id: "",
      checked_by_id: "",
    });

    setDrFormData({
      dr_number: "",
      title: "",
      client_id: "",
      amount: 0,
      date: "",
      status: "pending",
      currency: "PHP",
      items: [],
      business_type: "Consignment",
      prepared_by_id: "",
      checked_by_id: "",
    });

    setArFormData({
      ar_number: "",
      manual_receipt_number: "",
      dr_number: "",
      client_id: "",
      amount: 0,
      date: "",
      payment_mode: "cash",
      payment_mode_details: "",
      status: "pending",
      currency: "PHP",
      receipt_type: "Acknowledgement Receipt",
      business_type: "Consignment",
      payment_terms: "",
      received_by_id: "",
      linked_invoices: [],
    });

    setClientFormData({
      name: "",
      category: "Reseller",
      status: "active",
      tin: "",
      email: "",
      phone: "",
      address: "",
    });
    setEditingInvoiceId(null);
    setEditingDrId(null);
    setEditingArId(null);
    setEditingClientId(null);
    setInvoiceFormVisible(false);
    setDrFormVisible(false);
    setArFormVisible(false);
    setClientFormVisible(false);
    setValidationError(null);
    setIsClientSelectorOpen(false);
    setClientSelectorSearchTerm("");
  };

  return {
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
    alertConfig,
    setAlertConfig,
    resetForms,
  };
}
