import { useState, useEffect, useMemo } from "react";
// Import dummy data to power the state globally
import { generateDummyData } from "@/lib/dummyData";
import {
  Invoice,
  Client,
  DeliveryReceipt,
  AcknowledgementReceipt,
  InventoryItem,
  LineItem,
  SupportedCurrency,
} from "@/types";

interface Employee {
  id: string;
  full_name: string;
  department: string;
  position: string;
}

export function useInvoiceData() {
  const [loading, setLoading] = useState(true);
  const [exchangeRates, setExchangeRates] = useState<Record<string, number>>({});
  const [displayCurrency, setDisplayCurrency] = useState<SupportedCurrency | "ORIGINAL">("ORIGINAL");
  const [useRealTimeForPaid, setUseRealTimeForPaid] = useState(false);
  const [selectedYear, setSelectedYear] = useState<string>("all");

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [deliveryReceipts, setDeliveryReceipts] = useState<DeliveryReceipt[]>([]);
  const [acknowledgementReceipts, setAcknowledgementReceipts] = useState<AcknowledgementReceipt[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  const fetchRates = async () => {
    try {
      const res = await fetch("https://api.exchangerate-api.com/v4/latest/PHP");
      const data = await res.json();
      if (data?.rates) setExchangeRates(data.rates);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchData = async () => {
    setLoading(true);

    // Simulate network delay but pull strictly from local dummyData
    setTimeout(() => {
      const dummyStore = generateDummyData();
      
      // We map the raw dummy structure to the shape required by the Invoice views
      const dummyClients = dummyStore.invoices
        .map(inv => ({ id: inv.client_id, name: `Client ${inv.client_id}`, status: 'active', archived: false } as any))
        .filter((c, i, a) => a.findIndex(x => x.id === c.id) === i); // quick deduplication

      // Or you can define them explicitly if your dummyData starts expanding!
      const explicitClients: Client[] = [
        { id: "c1", name: "Starbucks Ind.", category: "Retailer", status: "active", tin: "123-456-789", email: "contact@sb.com", phone: "+63 912 345 6789", address: "Metro Manila", archived: false, start_date: "2024-01-01", purchase_count: 5, total_spent: 120000, last_order_date: "2026-02-15" },
        { id: "c2", name: "Coffee Bean & Tea", category: "Retailer", status: "active", tin: "987-654-321", email: "contact@cbt.com", phone: "+63 998 765 4321", address: "Makati City", archived: false, start_date: "2024-03-15", purchase_count: 2, total_spent: 45000, last_order_date: "2026-01-20" },
      ];

      const mappedInvoices = dummyStore.invoices.map((inv: any) => ({
        ...inv,
        invoice_number: `INV26-${String(inv.id).padStart(4, '0')}`,
        title: "Standard Order",
        client: explicitClients.find(c => c.id === inv.client_id)?.name || "Unknown",
        due_date: inv.date, // simple fallback
        currency: "PHP",
        archived: false,
        items: []
      }));

      // Set states from explicitly requested dummy structure or generateDummyData payload
      setClients(explicitClients);
      setInventory(dummyStore.inventory as unknown as InventoryItem[]); // Cast to match types
      setEmployees(dummyStore.employees as unknown as Employee[]); // Cast to match types
      setInvoices(mappedInvoices);
      
      // We seed DRs and ARs as empty initially or mock them if necessary
      const dummyDRs: any[] = [
        { id: "dr1", dr_number: "DR26-0001", client_id: "c1", client: "Starbucks Ind.", amount: 45000, date: "2026-02-11", status: "delivered", currency: "PHP", archived: false, items: [] },
      ];

      const dummyARs: any[] = [
        { id: "ar1", ar_number: "AR26-0001", dr_number: "AR26-0001", client_id: "c1", client: "Starbucks Ind.", amount: 45000, date: "2026-02-12", status: "paid", currency: "PHP", archived: false, linked_invoices: [mappedInvoices[0]?.id] },
      ];

      setDeliveryReceipts(dummyDRs);
      
      const formattedAcknowledgements = dummyARs.map((x: any) => {
        const linkedClients = x.linked_invoices
          .map((invoiceId: string) => {
            const found = mappedInvoices.find((inv: any) => inv.id === invoiceId);
            return found?.client || null;
          })
          .filter(Boolean);

        return {
          ...x,
          linked_clients: Array.from(new Set(linkedClients)),
        };
      });

      setAcknowledgementReceipts(formattedAcknowledgements);
      setLoading(false);
    }, 600);
  };

  useEffect(() => {
    fetchRates();
    fetchData();
  }, []);

  const availableYears = useMemo(() => {
    const dates = [
      ...invoices.map((i) => i.date),
      ...deliveryReceipts.map((d) => d.date),
      ...acknowledgementReceipts.map((a) => a.date),
    ];
    const years = new Set(
      dates.filter((d) => d && d.length > 0).map((d) => d.substring(0, 4)),
    );
    return Array.from(years).sort().reverse();
  }, [invoices, deliveryReceipts, acknowledgementReceipts]);

  // Mock deduct stock logic directly updating local state
  const deductStock = async (items: LineItem[]) => {
    setInventory(prev => {
      const updated = [...prev];
      items.forEach(item => {
        const idx = updated.findIndex(i => i.id === item.item_id);
        if (idx !== -1) {
          updated[idx] = { 
            ...updated[idx], 
            quantity: Math.max(0, updated[idx].quantity - item.quantity) 
          };
        }
      });
      return updated;
    });
  };

  return {
    loading,
    exchangeRates,
    displayCurrency,
    setDisplayCurrency,
    useRealTimeForPaid,
    setUseRealTimeForPaid,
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
    setInventory,
    employees,
    setEmployees,
    availableYears,
    deductStock,
    fetchData,
  };
}