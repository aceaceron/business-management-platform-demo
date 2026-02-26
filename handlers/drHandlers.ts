import { DeliveryReceipt, Client, LineItem } from "@/types";

interface DRHandlersProps {
  clients: Client[];
  deliveryReceipts: DeliveryReceipt[];
  setDeliveryReceipts: (receipts: DeliveryReceipt[]) => void;
  drFormData: any;
  editingDrId: string | null;
  setEditingDrId: (id: string | null) => void;
  setDrFormVisible: (visible: boolean) => void;
  setDrFormData: (data: any) => void;
  setValidationError: (error: string | null) => void;
  resetForms: () => void;
  setViewingDR: (dr: DeliveryReceipt | null) => void;
  deductStock: (items: LineItem[]) => Promise<void>;
}

export function createDRHandlers(props: DRHandlersProps) {
  const {
    clients,
    deliveryReceipts,
    setDeliveryReceipts,
    drFormData,
    editingDrId,
    setEditingDrId,
    setDrFormVisible,
    setDrFormData,
    setValidationError,
    resetForms,
    setViewingDR,
  } = props;

  const handleSaveDR = async () => {
    setValidationError(null);
    if (!drFormData.client_id || drFormData.items.length === 0) {
      setValidationError("Receipt number, account and items required.");
      return;
    }

    // Local duplicate check
    const existing = deliveryReceipts.find(dr => dr.dr_number === drFormData.dr_number);
    if (existing) {
      if (!editingDrId || existing.id !== editingDrId) {
        setValidationError(
          `DR number "${drFormData.dr_number}" already exists. Please use a different DR number.`,
        );
        return;
      }
    }

    const clientName =
      clients.find((c) => c.id === drFormData.client_id)?.name || "Unknown";

    const totalQty = drFormData.items.reduce(
      (s: number, i: any) => s + i.quantity,
      0,
    );

    const baseData = {
      dr_number:
        drFormData.dr_number ||
        `DR-${String(deliveryReceipts.length + 1).padStart(4, "0")}`,
      title: drFormData.title || "", 
      client_id: drFormData.client_id,
      amount: totalQty,
      date: drFormData.date || new Date().toISOString().split("T")[0],
      status: drFormData.status,
      currency: drFormData.currency,
      business_type: drFormData.business_type,
      prepared_by_id: drFormData.prepared_by_id || null,
      checked_by_id: drFormData.checked_by_id || null,
    };

    if (editingDrId) {
      // Update locally
      setDeliveryReceipts(
        deliveryReceipts.map((d) =>
          d.id === editingDrId ? { ...d, ...baseData, client: clientName, items: drFormData.items } : d,
        ),
      );
    } else {
      // Insert locally
      const newDR = {
        id: `dr-${Date.now()}`,
        ...baseData,
        archived: false,
        client: clientName,
        items: drFormData.items
      };
      setDeliveryReceipts([newDR as any, ...deliveryReceipts]);
    }
    resetForms();
  };

  const handleEditDR = async (dr: DeliveryReceipt) => {
    // Utilize items stored within the DR local object
    const items = (dr.items || []).map((i: any) => ({
      item_id: i.item_id,
      name: i.name,
      sku: i.sku,
      quantity: Number(i.quantity),
      price: 0,
      total: 0,
      unit: i.unit || "pcs",
    }));

    setDrFormData({
      dr_number: dr.dr_number,
      title: (dr as any).title || "", 
      client_id: dr.client_id || "",
      amount: Number(dr.amount),
      date: dr.date,
      status: dr.status,
      currency: dr.currency,
      items: items,
      business_type: (dr as any).business_type || "Consignment",
      prepared_by_id: (dr as any).prepared_by_id || "",
      checked_by_id: (dr as any).checked_by_id || "",
    });
    setEditingDrId(dr.id);
    setDrFormVisible(true);
  };

  const handleDuplicateDR = async (dr: DeliveryReceipt) => {
    const items = (dr.items || []).map((i: any) => ({
      item_id: i.item_id,
      name: i.name,
      sku: i.sku,
      quantity: Number(i.quantity),
      price: 0,
      total: 0,
      unit: i.unit || "pcs",
    }));

    setDrFormData({
      dr_number: "",
      title: (dr as any).title || "",
      client_id: dr.client_id || "",
      amount: Number(dr.amount),
      date: new Date().toISOString().split("T")[0],
      status: "pending",
      currency: dr.currency,
      items: items,
      business_type: (dr as any).business_type || "Consignment",
      prepared_by_id: (dr as any).prepared_by_id || "",
      checked_by_id: (dr as any).checked_by_id || "",
    });
    setEditingDrId(null);
    setDrFormVisible(true);
  };

  const handleViewDR = async (dr: DeliveryReceipt) => {
    const items = (dr.items || []).map((i: any) => ({
      ...i,
      quantity: Number(i.quantity),
      price: Number(i.price),
      total: Number(i.total),
      unit: i.unit || "pcs",
    }));
    setViewingDR({ ...dr, items: items });
  };

  return {
    handleSaveDR,
    handleEditDR,
    handleDuplicateDR,
    handleViewDR,
  };
}