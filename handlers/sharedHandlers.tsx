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

  // Recalculate client statistics based on local paid invoices
  const updateClientStatistics = async (clientId: string) => {
    // Filter all paid invoices for this client from local state
    const paidInvoices = invoices.filter(
      (inv: Invoice) => inv.client_id === clientId && inv.status === "paid" && !inv.archived
    );

    // Calculate statistics
    const purchase_count = paidInvoices.length;
    const total_spent = paidInvoices.reduce((sum: number, inv: Invoice) => sum + (inv.amount || 0), 0);
    
    // Get the most recent order date
    const last_order_date = paidInvoices.length > 0
      ? [...paidInvoices].sort((a, b) => b.date.localeCompare(a.date))[0].date
      : null;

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
    // Update Local State directly
    if (type === "invoice") {
      const invoice = invoices.find((i: Invoice) => i.id === id);
      
      setInvoices(
        invoices.map((i: Invoice) =>
          i.id === id ? { ...i, status: s as any } : i,
        ),
      );

      // If invoice status changed and it has a client, update client statistics
      if (invoice && invoice.client_id) {
        // Run after state update cycle using a short timeout for simulation
        setTimeout(() => updateClientStatistics(invoice.client_id!), 0);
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
    // Left empty as per original template logic
  };

  return {
    handleUpdateStatus,
    handleConfirmAction,
    updateClientStatistics, 
  };
}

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