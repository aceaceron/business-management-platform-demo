import { supabase } from "@/lib/supabase";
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
  updateClientStatistics?: (clientId: string) => Promise<void>; // NEW: optional callback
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

    // Server-side duplicate check
    const { data: existing } = await supabase
      .from("invoices")
      .select("id")
      .eq("invoice_number", invoiceFormData.invoice_number)
      .limit(1);

    if (existing && existing.length > 0) {
      const foundId = existing[0].id;
      if (!editingInvoiceId || foundId !== editingInvoiceId) {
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

    const prepareItems = (invId: string, items: LineItem[]) => {
      return items.map((i) => ({
        invoice_id: invId,
        item_id: i.item_id,
        name: i.name,
        sku: i.sku,
        quantity: i.quantity,
        price: i.price,
        total: i.total,
        unit: i.unit || "pcs", // Added unit to saved items
      }));
    };

    let affectedClientId: string | null = null;

    if (editingInvoiceId) {
      // Get the old invoice to check if client changed
      const oldInvoice = invoices.find((inv) => inv.id === editingInvoiceId);
      const oldClientId = oldInvoice?.client_id;

      await supabase
        .from("invoices")
        .update(baseData)
        .eq("id", editingInvoiceId);
      await supabase
        .from("invoice_items")
        .delete()
        .eq("invoice_id", editingInvoiceId);
      await supabase
        .from("invoice_items")
        .insert(prepareItems(editingInvoiceId, invoiceFormData.items));
      setInvoices(
        invoices.map((inv) =>
          inv.id === editingInvoiceId
            ? { ...inv, ...baseData, client: clientName }
            : inv,
        ),
      );

      // Update statistics for the new client
      if (invoiceFormData.client_id) {
        affectedClientId = invoiceFormData.client_id;
      }

      // If client changed, also update the old client's statistics
      if (oldClientId && oldClientId !== invoiceFormData.client_id && updateClientStatistics) {
        await updateClientStatistics(oldClientId);
      }
    } else {
      const { data } = await supabase
        .from("invoices")
        .insert([{ ...baseData, archived: false }])
        .select();
      if (data && data[0]) {
        await supabase
          .from("invoice_items")
          .insert(prepareItems(data[0].id, invoiceFormData.items));
        setInvoices([
          {
            ...data[0],
            client: clientName,
            currency: baseData.currency,
          } as Invoice,
          ...invoices,
        ]);

        // For new invoices, update client statistics
        if (invoiceFormData.client_id) {
          affectedClientId = invoiceFormData.client_id;
        }
      }
    }

    // Update client statistics if we have the callback
    if (affectedClientId && updateClientStatistics) {
      await updateClientStatistics(affectedClientId);
    }

    resetForms();
  };

  const handleEditInvoice = async (inv: Invoice) => {
    const { data } = await supabase
      .from("invoice_items")
      .select("*")
      .eq("invoice_id", inv.id);
    const items = (data || []).map((i: any) => ({
      ...i,
      quantity: Number(i.quantity),
      price: Number(i.price),
      total: Number(i.total),
      unit: i.unit || "pcs", // Map unit from DB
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
    const { data } = await supabase
      .from("invoice_items")
      .select("*")
      .eq("invoice_id", inv.id);
    const items = (data || []).map((i: any) => ({
      ...i,
      quantity: Number(i.quantity),
      price: Number(i.price),
      total: Number(i.total),
      unit: i.unit || "pcs", // Map unit from DB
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
    const { data } = await supabase
      .from("invoice_items")
      .select("*")
      .eq("invoice_id", inv.id);
    const items = (data || []).map((i: any) => ({
      ...i,
      quantity: Number(i.quantity),
      price: Number(i.price),
      total: Number(i.total),
      unit: i.unit || "pcs", // Map unit from DB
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