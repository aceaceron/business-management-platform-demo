import { supabase } from "@/lib/supabase";
import {
  Invoice,
  DeliveryReceipt,
  AcknowledgementReceipt,
  Client,
} from "@/types";

export function createSharedHandlers(props: any) {
  const {
    invoices,
    setInvoices,
    deliveryReceipts,
    setDeliveryReceipts,
    acknowledgementReceipts,
    setAcknowledgementReceipts,
    clients,
    setClients,
    setAlertConfig,
    deductStock,
  } = props;

  // NEW: Function to recalculate client statistics based on paid invoices
  const updateClientStatistics = async (clientId: string) => {
    // Fetch all paid invoices for this client
    const { data: paidInvoices, error } = await supabase
      .from("invoices")
      .select("amount, date")
      .eq("client_id", clientId)
      .eq("status", "paid")
      .eq("archived", false);

    if (error) {
      console.error("Error fetching paid invoices:", error);
      return;
    }

    // Calculate statistics
    const purchase_count = paidInvoices?.length || 0;
    const total_spent = paidInvoices?.reduce((sum, inv) => sum + (inv.amount || 0), 0) || 0;
    
    // Get the most recent order date
    const last_order_date = paidInvoices && paidInvoices.length > 0
      ? paidInvoices.sort((a, b) => b.date.localeCompare(a.date))[0].date
      : null;

    // Update the client record in the database
    const { error: updateError } = await supabase
      .from("clients")
      .update({
        purchase_count,
        total_spent,
        last_order_date,
      })
      .eq("id", clientId);

    if (updateError) {
      console.error("Error updating client statistics:", updateError);
      return;
    }

    // Update local state
    setClients(
      clients.map((c: Client) =>
        c.id === clientId
          ? {
              ...c,
              purchase_count,
              total_spent,
              last_order_date,
            }
          : c
      )
    );
  };

  const handleUpdateStatus = async (
    id: string,
    s: string,
    type: "invoice" | "dr" | "ar" | "client",
  ) => {
    let table = "";

    // Logic to determine table name
    if (type === "invoice") table = "invoices";
    else if (type === "dr") table = "delivery_receipts";
    else if (type === "ar") table = "acknowledgement_receipts";
    else if (type === "client") table = "clients";

    if (!table) return;

    // Update Database
    const { error } = await supabase
      .from(table)
      .update({ status: s })
      .eq("id", id);

    if (error) {
      console.error(`Error updating ${type} status:`, error);
      return;
    }

    // Update Local State
    if (type === "invoice") {
      // Find the invoice to get the client_id
      const invoice = invoices.find((i: Invoice) => i.id === id);
      
      setInvoices(
        invoices.map((i: Invoice) =>
          i.id === id ? { ...i, status: s as any } : i,
        ),
      );

      // If invoice status changed and it has a client, update client statistics
      if (invoice && invoice.client_id) {
        await updateClientStatistics(invoice.client_id);
      }
    } else if (type === "dr") {
      setDeliveryReceipts(
        deliveryReceipts.map((d: DeliveryReceipt) =>
          d.id === id ? { ...d, status: s as any } : d,
        ),
      );
    } else if (type === "ar") {
      setAcknowledgementReceipts(
        acknowledgementReceipts.map((a: AcknowledgementReceipt) =>
          a.id === id ? { ...a, status: s as any } : a,
        ),
      );
    } else if (type === "client") {
      setClients(
        clients.map((c: Client) =>
          c.id === id ? { ...c, status: s as any } : c,
        ),
      );
    }
  };

  const handleConfirmAction = async (
    id: string,
    action: "delete" | "archive" | "unarchive",
    type: "invoice" | "dr" | "ar" | "client",
  ) => {
    // ... existing logic ...
  };

  return {
    handleUpdateStatus,
    handleConfirmAction,
    updateClientStatistics, // Export this so it can be called after creating/editing invoices
  };
}

// ... rest of the file (filterList, sortData)
export function filterList(
  list: any[],
  searchKey: string,
  searchTerm: string,
  viewArchived: boolean,
  selectedYear: string,
) {
  return list.filter((item) => {
    const val = item[searchKey] ? item[searchKey].toString().toLowerCase() : "";
    const clientName = item.client ? item.client.toLowerCase() : "";
    const matchesSearch =
      val.includes(searchTerm.toLowerCase()) ||
      clientName.includes(searchTerm.toLowerCase());
    const matchesArchive = viewArchived ? item.archived : !item.archived;
    const matchesYear =
      selectedYear === "all" ||
      (item.date && item.date.startsWith(selectedYear)) ||
      !item.date;
    return matchesSearch && matchesArchive && matchesYear;
  });
}

export function sortData<T>(
  data: T[],
  config: { key: keyof T; direction: "asc" | "desc" },
): T[] {
  return [...data].sort((a, b) => {
    const aVal = a[config.key];
    const bVal = b[config.key];

    if (aVal === bVal) return 0;

    // Handle strings case-insensitively
    if (typeof aVal === "string" && typeof bVal === "string") {
      return config.direction === "asc"
        ? aVal.localeCompare(bVal)
        : bVal.localeCompare(aVal);
    }

    // Handle numbers/booleans
    if (aVal < bVal) return config.direction === "asc" ? -1 : 1;
    if (aVal > bVal) return config.direction === "asc" ? 1 : -1;
    return 0;
  });
}