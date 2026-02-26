import { Invoice, Client, LineItem } from "@/types";

interface InvoiceHandlersProps {
  clients: Client[];
  invoices: Invoice[];
  setInvoices: (invoices: Invoice[]) => void;
  invoiceFormData: any;
  editingInvoiceId: string | null;
  setEditingInvoiceId: (id: string | null) => void;
  setInvoiceFormVisible: (visible: boolean) => void;
  setInvoiceFormData: (data: any) => void;
  setValidationError: (error: string | null) => void;
  resetForms: () => void;
  setViewingInvoice: (invoice: Invoice | null) => void;
  updateClientStatistics?: (clientId: string) => Promise<void>; 
}

export function createInvoiceHandlers(props: InvoiceHandlersProps) {
  const {
    clients,
    invoices,
    setInvoices,
    invoiceFormData,
    editingInvoiceId,
    setEditingInvoiceId,
    setInvoiceFormVisible,
    setInvoiceFormData,
    setValidationError,
    resetForms,
    setViewingInvoice,
    updateClientStatistics,
  } = props;

  const handleSaveInvoice = async () => {
    setValidationError(null);
    if (!invoiceFormData.client_id || invoiceFormData.items.length === 0) {
      setValidationError("Receipt number, account and items required.");
      return;
    }

    // Local duplicate check
    const existing = invoices.find(inv => inv.invoice_number === invoiceFormData.invoice_number);
    if (existing) {
      if (!editingInvoiceId || existing.id !== editingInvoiceId) {
        setValidationError(
          `Invoice number "${invoiceFormData.invoice_number}" already exists in the database. Please use a different invoice number.`,
        );
        return;
      }
    }

    const totalAmount = invoiceFormData.items.reduce(
      (s: number, i: LineItem) => s + i.total,
      0,
    );
    const rate = Number(invoiceFormData.tax_percentage) || 0;
    let taxAmt = 0;
    if (invoiceFormData.tax_status === "exclusive")
      taxAmt = totalAmount * (rate / 100);
    else if (invoiceFormData.tax_status === "inclusive")
      taxAmt = totalAmount - totalAmount / (1 + rate / 100);

    const clientName =
      clients.find((c) => c.id === invoiceFormData.client_id)?.name ||
      "Unknown";

    const baseData = {
      invoice_number:
        invoiceFormData.invoice_number ||
        `INV-${String(invoices.length + 1).padStart(4, "0")}`,
      title: invoiceFormData.title || "",
      client_id: invoiceFormData.client_id,
      amount: totalAmount,
      date: invoiceFormData.date || new Date().toISOString().split("T")[0],
      due_date:
        invoiceFormData.due_date || new Date().toISOString().split("T")[0],
      business_type: invoiceFormData.business_type,
      tax_status: invoiceFormData.tax_status,
      tax_amount: taxAmt,
      currency: invoiceFormData.currency,
      status: "pending" as any,
      prepared_by_id: invoiceFormData.prepared_by_id || null,
      checked_by_id: invoiceFormData.checked_by_id || null,
    };

    let affectedClientId: string | null = null;

    if (editingInvoiceId) {
      const oldInvoice = invoices.find((inv) => inv.id === editingInvoiceId);
      const oldClientId = oldInvoice?.client_id;

      setInvoices(
        invoices.map((inv) =>
          inv.id === editingInvoiceId
            ? { ...inv, ...baseData, client: clientName, items: invoiceFormData.items }
            : inv,
        ),
      );

      if (invoiceFormData.client_id) {
        affectedClientId = invoiceFormData.client_id;
      }

      if (oldClientId && oldClientId !== invoiceFormData.client_id && updateClientStatistics) {
        setTimeout(() => updateClientStatistics(oldClientId), 0);
      }
    } else {
      const newInvoice = {
        id: `inv-${Date.now()}`,
        ...baseData,
        archived: false,
        client: clientName,
        items: invoiceFormData.items
      };
      
      setInvoices([newInvoice as any, ...invoices]);

      if (invoiceFormData.client_id) {
        affectedClientId = invoiceFormData.client_id;
      }
    }

    if (affectedClientId && updateClientStatistics) {
      setTimeout(() => updateClientStatistics(affectedClientId!), 0);
    }

    resetForms();
  };

  const handleEditInvoice = async (inv: Invoice) => {
    const items = (inv.items || []).map((i: any) => ({
      ...i,
      quantity: Number(i.quantity),
      price: Number(i.price),
      total: Number(i.total),
      unit: i.unit || "pcs",
    }));

    let taxPerc = 0;
    if (inv.tax_status === "exclusive" && inv.amount > 0)
      taxPerc = (inv.tax_amount! / inv.amount) * 100;
    if (
      inv.tax_status === "inclusive" &&
      inv.amount > 0 &&
      inv.amount !== inv.tax_amount!
    )
      taxPerc = (inv.amount / (inv.amount - inv.tax_amount!) - 1) * 100;

    setInvoiceFormData({
      invoice_number: inv.invoice_number,
      title: (inv as any).title || "",
      client_id: inv.client_id || "",
      amount: inv.amount,
      date: inv.date,
      due_date: inv.due_date,
      business_type: (inv as any).business_type || "Consignment",
      tax_status: inv.tax_status || "inclusive",
      tax_percentage: Math.round(taxPerc * 100) / 100,
      tax_amount: inv.tax_amount || 0,
      currency: inv.currency,
      items: items,
      prepared_by_id: (inv as any).prepared_by_id || "",
      checked_by_id: (inv as any).checked_by_id || "",
    });
    setEditingInvoiceId(inv.id);
    setInvoiceFormVisible(true);
  };

  const handleDuplicateInvoice = async (inv: Invoice) => {
    const items = (inv.items || []).map((i: any) => ({
      ...i,
      quantity: Number(i.quantity),
      price: Number(i.price),
      total: Number(i.total),
      unit: i.unit || "pcs",
    }));

    let taxPerc = 0;
    if (inv.tax_status === "exclusive" && inv.amount > 0)
      taxPerc = (inv.tax_amount! / inv.amount) * 100;
    if (
      inv.tax_status === "inclusive" &&
      inv.amount > 0 &&
      inv.amount !== inv.tax_amount!
    )
      taxPerc = (inv.amount / (inv.amount - inv.tax_amount!) - 1) * 100;

    setInvoiceFormData({
      invoice_number: "",
      title: (inv as any).title || "",
      client_id: inv.client_id || "",
      amount: inv.amount,
      date: new Date().toISOString().split("T")[0],
      due_date: "",
      business_type: (inv as any).business_type || "Consignment",
      tax_status: inv.tax_status || "inclusive",
      tax_percentage: Math.round(taxPerc * 100) / 100,
      tax_amount: inv.tax_amount || 0,
      currency: inv.currency,
      items: items,
      prepared_by_id: (inv as any).prepared_by_id || "",
      checked_by_id: (inv as any).checked_by_id || "",
    });
    setEditingInvoiceId(null);
    setInvoiceFormVisible(true);
  };

  const handleViewInvoice = async (inv: Invoice) => {
    const items = (inv.items || []).map((i: any) => ({
      ...i,
      quantity: Number(i.quantity),
      price: Number(i.price),
      total: Number(i.total),
      unit: i.unit || "pcs",
    }));
    setViewingInvoice({ ...inv, items: items });
  };

  return {
    handleSaveInvoice,
    handleEditInvoice,
    handleDuplicateInvoice,
    handleViewInvoice,
  };
}