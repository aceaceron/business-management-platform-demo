import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { X, Printer, Download, CheckSquare } from "lucide-react";
import { AcknowledgementReceipt, Client } from "@/types";
import {
  backdropVariants,
  modalVariants,
  handleDownloadInvoicePDF,
} from "@/lib/utils-invoices";
import { generateDummyData } from "@/lib/dummyData"; // Adjust path if needed

const PRINT_STYLE_ID = "ar-print-styles";
function ensurePrintStyles() {
  if (document.getElementById(PRINT_STYLE_ID)) return;
  const s = document.createElement("style");
  s.id = PRINT_STYLE_ID;
  s.textContent = `
    @media print {
      html, body {
        margin: 0 !important;
        padding: 0 !important;
        background: #fff !important;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      body > * { display: none !important; }
      #__ar_print_clone__ {
        display: block !important;
        position: static !important;
        width: 210mm !important;
        min-height: 297mm !important;
        margin: 0 auto !important;
        box-shadow: none !important;
        background: #fff !important;
        padding: 20mm 18mm !important;
        box-sizing: border-box !important;
      }
      #__ar_print_clone__ .print-grey-row {
        background-color: #f3f4f6 !important;
      }
      @page { size: A4 portrait; margin: 0; }
    }
  `;
  document.head.appendChild(s);
}

// Convert all <img> src values inside an element to base64 data URLs so they
// render correctly when the innerHTML is copied into a sandboxed iframe/PDF.
async function convertImagesToBase64(elementId: string): Promise<() => void> {
  const el = document.getElementById(elementId);
  if (!el) return () => {};
  const imgs = Array.from(el.querySelectorAll<HTMLImageElement>("img"));
  const originals = imgs.map((img) => img.src);
  await Promise.all(
    imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (!img.src || img.src.startsWith("data:")) return resolve();
          const canvas = document.createElement("canvas");
          const image = new Image();
          image.crossOrigin = "anonymous";
          image.onload = () => {
            canvas.width = image.naturalWidth;
            canvas.height = image.naturalHeight;
            canvas.getContext("2d")?.drawImage(image, 0, 0);
            try { img.src = canvas.toDataURL("image/png"); } catch {}
            resolve();
          };
          image.onerror = () => resolve();
          image.src = img.src;
        }),
    ),
  );
  // Return a restore function
  return () => { imgs.forEach((img, i) => { img.src = originals[i]; }); };
}

function handlePrint(sourceId: string) {
  ensurePrintStyles();
  const src = document.getElementById(sourceId);
  if (!src) return;
  const clone = src.cloneNode(true) as HTMLElement;
  clone.id = "__ar_print_clone__";
  clone.removeAttribute("data-source-id");
  document.body.appendChild(clone);
  requestAnimationFrame(() => {
    window.print();
    const done = () => {
      clone.remove();
      window.removeEventListener("afterprint", done);
    };
    window.addEventListener("afterprint", done);
    setTimeout(() => clone.remove(), 2000);
  });
}

interface ViewAcknowledgementReceiptModalProps {
  data: AcknowledgementReceipt | null;
  onClose: () => void;
  clients: Client[];
}

interface InvoiceDetail {
  invoice_number: string;
  amount: number;
  date: string;
  client_name: string; // Added field for specific client name
}

export function ViewAcknowledgementReceiptModal({
  data,
  onClose,
  clients,
}: ViewAcknowledgementReceiptModalProps) {
  const [invoiceDetails, setInvoiceDetails] = useState<InvoiceDetail[]>([]);
  const [preparedByName, setPreparedByName] = useState<string>("");
  const [checkedByName, setCheckedByName] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  
  // --- Dynamic Company Settings ---
  const [companyInfo, setCompanyInfo] = useState({
    company_name: "",
    address: "",
    proprietor: "",
    tin: "",
    phone: "",
    email: "",
    logo_url: "",
    show_company_name_pdf: true,
    show_address_pdf: true,
    show_proprietor_pdf: true,
    show_tin_pdf: true,
    show_phone_pdf: true,
    show_email_pdf: true,
    show_logo_pdf: true,
  });

  useEffect(() => {
    function fetchCompanySettings() {
      if (!data) return;
      
      const { companyInfo: cData } = generateDummyData();

      if (cData) {
        setCompanyInfo({
          company_name: cData.company_name || "",
          address: cData.address || "",
          proprietor: cData.proprietor || "",
          tin: cData.tin || "",
          phone: cData.phone || "",
          email: cData.email || "",
          logo_url: cData.logo_url || "",
          show_company_name_pdf: cData.show_company_name_pdf ?? true,
          show_address_pdf: cData.show_address_pdf ?? true,
          show_proprietor_pdf: cData.show_proprietor_pdf ?? true,
          show_tin_pdf: cData.show_tin_pdf ?? true,
          show_phone_pdf: cData.show_phone_pdf ?? true,
          show_email_pdf: cData.show_email_pdf ?? true,
          show_logo_pdf: cData.show_logo_pdf ?? true,
        });
      }
    }
    fetchCompanySettings();
  }, [data]);

  useEffect(() => {
    if (!data) return;

    const fetchData = async () => {
      setIsLoading(true);
      try {
        const dummy = generateDummyData();

        if (data.linked_invoices) {
          let invoiceIds: string[] = [];
          try {
            invoiceIds =
              typeof data.linked_invoices === "string"
                ? JSON.parse(data.linked_invoices)
                : data.linked_invoices;
          } catch (e) {
            console.error("Failed to parse linked invoices", e);
            invoiceIds = [];
          }

          if (invoiceIds.length > 0) {
            // Fetch from dummy data instead of supabase
            const invoices = dummy.invoices.filter(inv => invoiceIds.includes(inv.id.toString()));

            if (invoices && invoices.length > 0) {
              const details: InvoiceDetail[] = invoices.map((inv: any) => {
                // Find specific client for this invoice
                const specificClient = clients.find(c => c.id === inv.client_id);
                return {
                  invoice_number: inv.invoice_number || `INV-${inv.id}`,
                  amount: inv.amount,
                  date: inv.date,
                  client_name: specificClient?.name || "Unknown Client", // Use specific name
                };
              });
              setInvoiceDetails(details);
            } else {
                setInvoiceDetails([]);
            }
          } else {
            setInvoiceDetails([]);
          }
        } else {
          setInvoiceDetails([]);
        }

        // Fetch Prepared By
        if ((data as any).prepared_by_id) {
          const employee = dummy.employees.find((e) => e.id.toString() === (data as any).prepared_by_id.toString());
          if (employee) setPreparedByName(employee.name);
        }

        // Fetch Checked By
        if ((data as any).checked_by_id) {
          const employee = dummy.employees.find((e) => e.id.toString() === (data as any).checked_by_id.toString());
          if (employee) setCheckedByName(employee.name);
        }

      } catch (error) {
        console.error("Error loading receipt details:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [data, clients]); // Added clients to dependency array

  if (!data) return null;

  // Main client for filename (optional)
  const client = clients.find((c) => c.id === data.client_id);
  const mainClientName = client?.name || data.client || "Unknown Client";

  const totalAmount = data.amount;
  const vatPercentage = 12;
  const vatableAmount = totalAmount / 1.12;
  const vatAmount = totalAmount - vatableAmount;

  const fmt = (n: number) =>
    n.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  const formatDateLong = (d: string) =>
    d
      ? new Date(d).toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        })
      : "";

  const downloadFilename = `${data.dr_number || "SR"}_${mainClientName}_${data.receipt_type || "SalesReport"}`;

  return (
    <AnimatePresence>
      <motion.div
        key="ar-backdrop"
        variants={backdropVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        className="fixed inset-0 bg-black/60 z-50 backdrop-blur-sm"
        onClick={onClose}
      />

      <motion.div
        key="ar-modal"
        variants={modalVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        className="fixed inset-0 z-50 flex flex-col items-center justify-start overflow-y-auto py-4 md:py-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-[210mm] max-w-full bg-background border border-border rounded-lg shadow-lg mb-4 p-3 flex items-center justify-between shrink-0">
          <h3 className="font-semibold text-lg flex items-center gap-2 text-foreground">
            <CheckSquare className="w-5 h-5 text-primary" />
            {data.receipt_type || "Sales Report"}
          </h3>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={() => handlePrint("ar-modal-content")}
            >
              <Printer className="w-4 h-4" /> Print PDF
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={async () => {
                const restore = await convertImagesToBase64("ar-modal-content");
                handleDownloadInvoicePDF(
                  data as any,
                  "ar-modal-content",
                  mainClientName,
                  downloadFilename,
                );
                setTimeout(restore, 5000);
              }}
            >
              <Download className="w-4 h-4" /> Download PDF
            </Button>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>
        </div>

        <div
          id="ar-modal-content"
          className="bg-white text-black font-sans shadow-2xl relative shrink-0"
          style={{
            width: "210mm",
            minHeight: "297mm",
            padding: "20mm 18mm",
            boxSizing: "border-box",
          }}
        >
          {/* HEADER */}
          <div style={{ marginBottom: "1.5rem" }}>
            {companyInfo.show_logo_pdf && companyInfo.logo_url && (
              <div style={{ marginTop: "-10mm", marginBottom: "4px" }}>
                <img
                  src={companyInfo.logo_url}
                  alt="Company Logo"
                  style={{ maxHeight: "70px", objectFit: "contain" }}
                />
              </div>
            )}
          <div className="flex justify-between items-start">
            <div style={{ width: "65%" }}>
              <h1
                className="font-bold"
                style={{
                  fontSize: "19px",
                  lineHeight: "1.2",
                  marginBottom: "4px",
                }}
              >
                {companyInfo.company_name}
              </h1>
              <p className="italic text-[11px] text-gray-800 leading-snug">
                {companyInfo.address}
              </p>
              <p className="italic text-[11px] text-gray-800 leading-snug">
                {companyInfo.proprietor}
              </p>
              <p className="italic text-[11px] text-gray-800 leading-snug">
                {companyInfo.tin}
              </p>
              {companyInfo.show_phone_pdf && companyInfo.phone && (
                <p className="italic text-[11px] text-gray-800 leading-snug">
                  {companyInfo.phone}
                </p>
              )}
              {companyInfo.show_email_pdf && companyInfo.email && (
                <p className="italic text-[11px] text-gray-800 leading-snug">
                  {companyInfo.email}
                </p>
              )}
            </div>

            <div className="text-right" style={{ width: "45%" }}>
              <h2
                style={{
                  fontSize: "34px",
                  fontWeight: 400,
                  lineHeight: "1.1",
                }}
              >
                {data.receipt_type || "Sales Report"}
              </h2>
            </div>
          </div>
          </div>

          <div className="flex justify-end" style={{ marginBottom: "10mm" }}>
            <table style={{ fontSize: "13px" }}>
              <tbody>
                <tr>
                  <td
                    className="font-bold"
                    style={{
                      paddingRight: "12px",
                      paddingBottom: "2px",
                      textAlign: "left",
                    }}
                  >
                    Date:
                  </td>
                  <td style={{ paddingBottom: "2px", minWidth: "140px" }}>
                    {formatDateLong(data.date)}
                  </td>
                </tr>
                <tr>
                  <td
                    className="font-bold"
                    style={{
                      paddingRight: "12px",
                      paddingBottom: "2px",
                      textAlign: "left",
                    }}
                  >
                    Sales Report #:
                  </td>
                  <td style={{ paddingBottom: "2px" }}>
                    {data.dr_number || "-"}
                  </td>
                </tr>
                <tr>
                  <td
                    className="font-bold"
                    style={{ paddingRight: "12px", textAlign: "left" }}
                  >
                    Business Type:
                  </td>
                  <td>{data.business_type || "Consignment"}</td>
                </tr>
              </tbody>
            </table>
          </div>

           {/* TITLE label */}
            {((data as any).title || "").trim() && (
            <p
                className="font-bold"
                style={{ fontSize: "14px", marginBottom: "3mm" }}
            >
                {((data as any).title as string).trim()}
            </p>
            )}

          <div className="mb-8">
            <table className="w-full border-2 border-gray-900 border-collapse text-sm">
              <thead>
                <tr className="border-b-2 border-gray-900 bg-gray-50">
                  <th className="border-r-2 border-gray-900 p-3 text-left font-bold w-[30%]">
                    CLIENT
                  </th>
                  <th className="border-r-2 border-gray-900 p-3 text-left font-bold w-[25%]">
                    INVOICE NUMBER
                  </th>
                  <th className="border-r-2 border-gray-900 p-3 text-left font-bold w-[20%]">
                    DATE
                  </th>
                  <th className="p-3 text-right font-bold w-[25%]">AMOUNT</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={4} className="p-4 text-center">
                      Loading details...
                    </td>
                  </tr>
                ) : invoiceDetails.length > 0 ? (
                  invoiceDetails.map((invoice, idx) => (
                    <tr key={idx} className="border-b border-gray-900">
                      <td className="border-r-2 border-gray-900 p-3 font-medium">
                        {/* Use specific client name instead of main report client */}
                        {invoice.client_name}
                      </td>
                      <td className="border-r-2 border-gray-900 p-3">
                        {invoice.invoice_number}
                      </td>
                      <td className="border-r-2 border-gray-900 p-3">
                        {invoice.date}
                      </td>
                      <td className="p-3 text-right font-mono">
                        ₱ {fmt(invoice.amount)}
                      </td>
                    </tr>
                  ))
                ) : (
                  [1, 2].map((_, i) => (
                    <tr key={i} className="border-b border-gray-900 h-12">
                      <td className="border-r-2 border-gray-900"></td>
                      <td className="border-r-2 border-gray-900"></td>
                      <td className="border-r-2 border-gray-900"></td>
                      <td></td>
                    </tr>
                  ))
                )}
                
                {/* Connected Total Row */}
                <tr className="border-t-2 border-gray-900 font-bold bg-gray-50">
                  <td colSpan={3} className="p-3 text-right border-r-2 border-gray-900">
                    TOTAL AMOUNT
                  </td>
                  <td className="p-3 text-right font-mono">
                    ₱ {fmt(totalAmount)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mb-4 mt-auto">
            <div className="flex justify-between items-end">
                {/* Left - Prepared By */}
              <div className="flex items-end gap-3">
                <div className="pb-6 text-sm">Prepared by:</div>
                <div className="text-center">
                  <div className="text-sm border-b-2 border-gray-900 min-w-40 px-2">
                    {preparedByName || " "}
                  </div>
                  <div className="mt-1 space-y-0.5">
                    <div className="text-xs italic">Print Name & Signature</div>
                  </div>
                </div>
              </div>

               {/* Right - Checked By */}
               <div className="flex items-end gap-3">
                <div className="pb-6 text-sm">Checked by:</div>
                <div className="text-center">
                  <div className="text-sm border-b-2 border-gray-900 min-w-40 px-2">
                    {checkedByName || " "}
                  </div>
                  <div className="mt-1 space-y-0.5">
                    <div className="text-xs italic">Print Name & Signature</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="text-center text-xs font-bold border-gray-900 pt-4 mt-8">
            "THIS DOCUMENT IS NOT VALID FOR CLAIMING INPUT TAX"
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}