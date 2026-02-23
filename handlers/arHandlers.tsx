// ============================================
// AR Handlers - Complete with JSON handling
// Use this to replace or update your AR handler functions
// ============================================

import { supabase } from "@/lib/supabase";
import { AcknowledgementReceipt, Client } from "@/types";

interface ARHandlersProps {
  clients: Client[];
  acknowledgementReceipts: AcknowledgementReceipt[];
  setAcknowledgementReceipts: (receipts: AcknowledgementReceipt[]) => void;
  arFormData: any;
  editingArId: string | null;
  setEditingArId: (id: string | null) => void;
  setArFormVisible: (visible: boolean) => void;
  setArFormData: (data: any) => void;
  setValidationError: (error: string | null) => void;
  resetForms: () => void;
  setViewingAR: (ar: AcknowledgementReceipt | null) => void;
}

export function createARHandlers(props: ARHandlersProps) {
  const {
    clients,
    acknowledgementReceipts,
    setAcknowledgementReceipts,
    arFormData,
    editingArId,
    setEditingArId,
    setArFormVisible,
    setArFormData,
    setValidationError,
    resetForms,
    setViewingAR,
  } = props;

  const handleSaveAR = async () => {
    setValidationError(null);

    // Validation
    if (!arFormData.client_id) {
      setValidationError("Please select a client.");
      return;
    }

    if (
      !arFormData.linked_invoices ||
      arFormData.linked_invoices.length === 0
    ) {
      setValidationError("Please select at least one invoice.");
      return;
    }

    // Server-side duplicate check for DR number
    const { data: existing } = await supabase
      .from("acknowledgement_receipts")
      .select("id")
      .eq("dr_number", arFormData.dr_number)
      .limit(1);

    if (existing && existing.length > 0) {
      const foundId = existing[0].id;
      if (!editingArId || foundId !== editingArId) {
        setValidationError(
          `AR number "${arFormData.dr_number}" already exists. Please use a different AR number.`,
        );
        return;
      }
    }

    const clientName =
      clients.find((c) => c.id === arFormData.client_id)?.name || "Unknown";

    // ✨ Prepare data with JSON stringification for linked_invoices
    const baseData = {
      ar_number: arFormData.ar_number || "AUTO",
      manual_receipt_number: arFormData.manual_receipt_number || null,
      dr_number: arFormData.dr_number,
      client_id: arFormData.client_id,
      amount: arFormData.amount,
      date: arFormData.date || new Date().toISOString().split("T")[0],
      payment_mode: arFormData.payment_mode,
      status: arFormData.status || "pending",
      currency: arFormData.currency,
      business_type: arFormData.business_type || "Consignment",
      payment_terms: arFormData.payment_terms || "30 Days",
      payment_mode_details: arFormData.payment_mode_details || null,

      // ✨ CRITICAL: Convert array to JSON string for JSONB storage
      linked_invoices: JSON.stringify(arFormData.linked_invoices || []),

      received_by_id: arFormData.received_by_id || null,
      receipt_type: arFormData.receipt_type || "Acknowledgement Receipt",
    };

    if (editingArId) {
      // Update existing AR
      await supabase
        .from("acknowledgement_receipts")
        .update(baseData)
        .eq("id", editingArId);

      setAcknowledgementReceipts(
        acknowledgementReceipts.map((ar) =>
          ar.id === editingArId
            ? { ...ar, ...baseData, client: clientName }
            : ar,
        ),
      );
    } else {
      // Create new AR
      const { data, error } = await supabase
        .from("acknowledgement_receipts")
        .insert([{ ...baseData, archived: false }])
        .select();

      if (error) {
        setValidationError(error.message);
        return;
      }

      if (data && data[0]) {
        setAcknowledgementReceipts([
          { ...data[0], client: clientName } as AcknowledgementReceipt,
          ...acknowledgementReceipts,
        ]);
      }
    }

    resetForms();
  };

  const handleEditAR = async (ar: AcknowledgementReceipt) => {
    // ✨ Parse JSON string back to array for form
    let parsedInvoices: string[] = [];
    try {
      parsedInvoices = ar.linked_invoices ? JSON.parse(ar.linked_invoices) : [];
    } catch (error) {
      console.error("Error parsing linked_invoices:", error);
      parsedInvoices = [];
    }

    // Parse payment_mode_details if it exists
    let parsedPaymentDetails = null;
    if (ar.payment_mode_details) {
      try {
        parsedPaymentDetails =
          typeof ar.payment_mode_details === "string"
            ? JSON.parse(ar.payment_mode_details)
            : ar.payment_mode_details;
      } catch (error) {
        console.error("Error parsing payment_mode_details:", error);
      }
    }

    setArFormData({
      ar_number: ar.ar_number,
      manual_receipt_number: ar.manual_receipt_number || "",
      dr_number: ar.dr_number || "",
      client_id: ar.client_id || "",
      amount: Number(ar.amount),
      date: ar.date,
      payment_mode: ar.payment_mode,
      status: ar.status,
      currency: ar.currency,
      business_type: ar.business_type || "Consignment",
      payment_terms: ar.payment_terms || "30 Days",
      payment_mode_details: parsedPaymentDetails,
      linked_invoices: parsedInvoices, // ✨ Array for form
      received_by_id: ar.received_by_id || "",
      receipt_type: ar.receipt_type || "Acknowledgement Receipt",
    });

    setEditingArId(ar.id);
    setArFormVisible(true);
  };

  const handleDuplicateAR = async (ar: AcknowledgementReceipt) => {
    // ✨ Parse JSON string back to array
    let parsedInvoices: string[] = [];
    try {
      parsedInvoices = ar.linked_invoices ? JSON.parse(ar.linked_invoices) : [];
    } catch (error) {
      console.error("Error parsing linked_invoices:", error);
      parsedInvoices = [];
    }

    let parsedPaymentDetails = null;
    if (ar.payment_mode_details) {
      try {
        parsedPaymentDetails =
          typeof ar.payment_mode_details === "string"
            ? JSON.parse(ar.payment_mode_details)
            : ar.payment_mode_details;
      } catch (error) {
        console.error("Error parsing payment_mode_details:", error);
      }
    }

    setArFormData({
      ar_number: "", // Clear AR number for duplicate
      manual_receipt_number: "", // Clear receipt number
      dr_number: "", // Will auto-generate
      client_id: ar.client_id || "",
      amount: Number(ar.amount),
      date: new Date().toISOString().split("T")[0], // Today's date
      payment_mode: ar.payment_mode,
      status: "pending", // Reset to pending
      currency: ar.currency,
      business_type: ar.business_type || "Consignment",
      payment_terms: ar.payment_terms || "30 Days",
      payment_mode_details: parsedPaymentDetails,
      linked_invoices: parsedInvoices, // ✨ Same invoices
      received_by_id: ar.received_by_id || "",
      receipt_type: ar.receipt_type || "Acknowledgement Receipt",
    });

    setEditingArId(null); // Not editing, creating new
    setArFormVisible(true);
  };

  const handleViewAR = (ar: AcknowledgementReceipt) => {
    // View doesn't need parsing - modal will handle it
    setViewingAR(ar);
  };

  const handleUpdateARStatus = async (id: string, newStatus: string) => {
    await supabase
      .from("acknowledgement_receipts")
      .update({ status: newStatus })
      .eq("id", id);

    setAcknowledgementReceipts(
      acknowledgementReceipts.map((ar) =>
        ar.id === id ? { ...ar, status: newStatus as any } : ar,
      ),
    );
  };

  const handleARAction = async (
    id: string,
    action: "archive" | "unarchive" | "delete",
  ) => {
    if (action === "delete") {
      if (confirm("Are you sure you want to delete this receipt?")) {
        await supabase.from("acknowledgement_receipts").delete().eq("id", id);
        setAcknowledgementReceipts(
          acknowledgementReceipts.filter((ar) => ar.id !== id),
        );
      }
    } else {
      const archived = action === "archive";
      await supabase
        .from("acknowledgement_receipts")
        .update({ archived })
        .eq("id", id);
      setAcknowledgementReceipts(
        acknowledgementReceipts.map((ar) =>
          ar.id === id ? { ...ar, archived } : ar,
        ),
      );
    }
  };

  return {
    handleSaveAR,
    handleEditAR,
    handleDuplicateAR,
    handleViewAR,
    handleUpdateARStatus,
    handleARAction,
  };
}

// ============================================
// Helper function to generate next manual receipt number
// ============================================
export const getNextManualReceiptNumber = (
  existingReceipts: AcknowledgementReceipt[],
): string => {
  const numbers = existingReceipts
    .map((ar) => {
      const num = ar.manual_receipt_number;
      if (!num) return 0;
      const parsed = parseInt(num);
      return isNaN(parsed) ? 0 : parsed;
    })
    .filter((n) => n > 0);

  const maxNumber = numbers.length > 0 ? Math.max(...numbers) : 0;
  return String(maxNumber + 1).padStart(4, "0");
};

// ============================================
// Helper function to generate next DR number
// ============================================
export const getNextDRNumber = (
  existingReceipts: AcknowledgementReceipt[],
): string => {
  const yearShort = new Date().getFullYear().toString().slice(-2);
  const prefix = `DR${yearShort}-`;
  const regex = new RegExp(`^${prefix}(\\d+)$`, "i");

  const maxNum = existingReceipts.reduce((max, item) => {
    if (!item || !item.dr_number) return max;
    const match = item.dr_number.match(regex);
    if (match) {
      const numPart = parseInt(match[1], 10);
      return numPart > max ? numPart : max;
    }
    return max;
  }, 0);

  return `${prefix}${(maxNum + 1).toString().padStart(4, "0")}`;
};
