import { supabase } from "@/lib/supabase";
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

    // Server-side duplicate check
    const { data: existing } = await supabase
      .from("delivery_receipts")
      .select("id")
      .eq("dr_number", drFormData.dr_number)
      .limit(1);

    if (existing && existing.length > 0) {
      const foundId = existing[0].id;
      if (!editingDrId || foundId !== editingDrId) {
        setValidationError(
          `DR number "${drFormData.dr_number}" already exists in the database. Please use a different DR number.`,
        );
        return;
      }
    }

    const clientName =
      clients.find((c) => c.id === drFormData.client_id)?.name || "Unknown";

    // Calculate Total Quantity
    const totalQty = drFormData.items.reduce(
      (s: number, i: any) => s + i.quantity,
      0,
    );

    const baseData = {
      dr_number:
        drFormData.dr_number ||
        `DR-${String(deliveryReceipts.length + 1).padStart(4, "0")}`,
      title: drFormData.title || "", // [!code ++] ADDED: Allows title to be saved to DB
      client_id: drFormData.client_id,
      amount: totalQty,
      date: drFormData.date || new Date().toISOString().split("T")[0],
      status: drFormData.status,
      currency: drFormData.currency,
      business_type: drFormData.business_type,
      prepared_by_id: drFormData.prepared_by_id || null,
      checked_by_id: drFormData.checked_by_id || null,
    };

    const prepareDRItems = (drId: string, items: any[]) => {
      return items.map((i) => ({
        dr_id: drId,
        item_id: i.item_id,
        name: i.name,
        sku: i.sku,
        quantity: i.quantity,
        price: 0,
        total: 0,
        unit: i.unit || "pcs", // Changed to use dynamic unit
      }));
    };

    if (editingDrId) {
      // Update existing record
      await supabase
        .from("delivery_receipts")
        .update(baseData)
        .eq("id", editingDrId);
      await supabase.from("dr_items").delete().eq("dr_id", editingDrId);
      await supabase
        .from("dr_items")
        .insert(prepareDRItems(editingDrId, drFormData.items));
      setDeliveryReceipts(
        deliveryReceipts.map((d) =>
          d.id === editingDrId ? { ...d, ...baseData, client: clientName } : d,
        ),
      );
    } else {
      // Insert new record
      const { data } = await supabase
        .from("delivery_receipts")
        .insert([{ ...baseData, archived: false }])
        .select();
      if (data && data[0]) {
        await supabase
          .from("dr_items")
          .insert(prepareDRItems(data[0].id, drFormData.items));
        setDeliveryReceipts([
          {
            ...data[0],
            client: clientName,
            currency: baseData.currency,
          } as DeliveryReceipt,
          ...deliveryReceipts,
        ]);
      }
    }
    resetForms();
  };

  const handleEditDR = async (dr: DeliveryReceipt) => {
    // [!code ++] Fetch specific DR to ensure we get the 'title' field
    const { data: fullDR } = await supabase
      .from("delivery_receipts")
      .select("*")
      .eq("id", dr.id)
      .single();

    const { data: itemData } = await supabase
      .from("dr_items")
      .select("*")
      .eq("dr_id", dr.id);

    // Use fetched data (fullDR) if available, otherwise fallback to the list item (dr)
    const source = fullDR || dr;

    const items = (itemData || []).map((i: any) => ({
      item_id: i.item_id,
      name: i.name,
      sku: i.sku,
      quantity: Number(i.quantity),
      price: 0,
      total: 0,
      unit: i.unit || "pcs",
    }));

    setDrFormData({
      dr_number: source.dr_number,
      title: (source as any).title || "", // [!code ++] Now maps correctly from fetched data
      client_id: source.client_id || "",
      amount: Number(source.amount),
      date: source.date,
      status: source.status,
      currency: source.currency,
      items: items,
      business_type: (source as any).business_type || "Consignment",
      prepared_by_id: (source as any).prepared_by_id || "",
      checked_by_id: (source as any).checked_by_id || "",
    });
    setEditingDrId(dr.id);
    setDrFormVisible(true);
  };

  const handleDuplicateDR = async (dr: DeliveryReceipt) => {
    // [!code ++] Fetch specific DR for duplication to get 'title'
    const { data: fullDR } = await supabase
      .from("delivery_receipts")
      .select("*")
      .eq("id", dr.id)
      .single();

    const { data: itemData } = await supabase
      .from("dr_items")
      .select("*")
      .eq("dr_id", dr.id);

    const source = fullDR || dr;

    const items = (itemData || []).map((i: any) => ({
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
      title: (source as any).title || "", // [!code ++] Carry over title on duplicate
      client_id: source.client_id || "",
      amount: Number(source.amount),
      date: new Date().toISOString().split("T")[0],
      status: "pending",
      currency: source.currency,
      items: items,
      business_type: (source as any).business_type || "Consignment",
      prepared_by_id: (source as any).prepared_by_id || "",
      checked_by_id: (source as any).checked_by_id || "",
    });
    setEditingDrId(null);
    setDrFormVisible(true);
  };

  const handleViewDR = async (dr: DeliveryReceipt) => {
    const { data } = await supabase
      .from("dr_items")
      .select("*")
      .eq("dr_id", dr.id);
    const items = (data || []).map((i: any) => ({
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