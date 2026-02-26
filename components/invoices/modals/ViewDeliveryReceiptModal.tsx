import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { X, Download, Printer, Truck } from "lucide-react";
import { DeliveryReceipt, Client } from "@/types";
import {
  backdropVariants,
  modalVariants,
  handleDownloadInvoicePDF,
} from "@/lib/utils-invoices";
import { generateDummyData } from "@/lib/dummyData"; // Adjust path if needed

// Print stylesheet
const PRINT_STYLE_ID = "dr-print-styles";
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
      #__dr_print_clone__ {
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
      #__dr_print_clone__ .print-grey-row {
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
  clone.id = "__dr_print_clone__";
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

// Types
interface Employee {
  id: string;
  full_name: string;
}

interface ViewDRModalProps {
  data: DeliveryReceipt | null;
  onClose: () => void;
  clients: Client[];
  employees: Employee[];
}

// Component
export function ViewDeliveryReceiptModal({
  data,
  onClose,
  clients,
  employees,
}: ViewDRModalProps) {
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

  const getEmployeeName = (id?: string) => {
    if (!id) return "";
    const e = employees.find((e) => e.id === id);
    return e ? e.full_name : "";
  };

  // helpers
  const formatDateLong = (d: string) =>
    d
      ? new Date(d).toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        })
      : "";

  const client = data
    ? clients.find((c) => c.id === data.client_id)
    : undefined;

  // derived
  const VISIBLE_ROWS = 15;
  const itemCount = data?.items?.length ?? 0;
  const fillerCount = Math.max(0, VISIBLE_ROWS - itemCount);
  const totalQty =
    data?.items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0;

  // render
  return (
    <AnimatePresence>
      {data && (
        <>
          {/* Backdrop */}
          <motion.div
            variants={backdropVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed inset-0 bg-black/60 z-50 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Scrollable wrapper */}
          <motion.div
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed inset-0 z-50 flex flex-col items-center justify-start overflow-y-auto py-4 md:py-8"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Toolbar */}
            <div className="w-[210mm] max-w-full bg-background border border-border rounded-lg shadow-lg mb-4 p-3 flex items-center justify-between shrink-0">
              <h3 className="font-semibold text-lg flex items-center gap-2 text-foreground">
                <Truck className="w-5 h-5 text-primary" /> DR Preview
              </h3>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  onClick={() => handlePrint("dr-modal-content")}
                >
                  <Printer className="w-4 h-4" /> Print PDF
                </Button>

                {/* Download PDF */}
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  onClick={async () => {
                    const restore = await convertImagesToBase64("dr-modal-content");
                    handleDownloadInvoicePDF(
                      data as any,
                      "dr-modal-content",
                      data.client,
                      `${data.dr_number}-${data.client}-DeliveryReceipt`,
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

            {/* DR Sheet */}
            <div
              id="dr-modal-content"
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

                {/* Right – title */}
                <div className="text-right" style={{ width: "45%" }}>
                  <h2
                    style={{
                      fontSize: "34px",
                      fontWeight: 400,
                      lineHeight: "1.1",
                    }}
                  >
                    Delivery Receipt
                  </h2>
                </div>
              </div>
              </div>

              {/* DATE / RECEIPT # / BUSINESS TYPE block */}
              <div className="flex justify-end" style={{ marginBottom: "5mm" }}>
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
                        Receipt #
                      </td>
                      <td style={{ paddingBottom: "2px" }}>{data.dr_number}</td>
                    </tr>
                    <tr>
                      <td
                        className="font-bold"
                        style={{ paddingRight: "12px", textAlign: "left" }}
                      >
                        Business Type:
                      </td>
                      <td>{(data as any).business_type || "Consignment"}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* CLIENT SECTION */}
              <div style={{ marginBottom: "4mm", fontSize: "13px" }}>
                <p>
                  <span className="font-bold">Delivered to: </span>
                  {data.client}
                </p>
                <p>
                  <span className="font-bold">TIN:</span>{" "}
                  {client?.tin || "N/A"}
                </p>
                <p>
                  <span className="font-bold">Address:</span>{" "}
                  {client?.address || ""}
                </p>
              </div>

              {/* TITLE label */}
              {((data as any).title || "").trim() && (
                <p
                  className="font-bold"
                  style={{ fontSize: "14px", marginBottom: "3mm" }}
                >
                  {((data as any).title as string).trim().toUpperCase()}
                </p>
              )}

              {/* ITEMS TABLE */}
              <div style={{ marginBottom: "6mm" }}>
                <table
                  className="w-full"
                  style={{
                    fontSize: "13px",
                    borderCollapse: "collapse",
                    border: "1px solid #000",
                    tableLayout: "fixed",
                  }}
                >
                  <colgroup>
                    <col style={{ width: "8%" }} />
                    <col style={{ width: "9%" }} />
                    <col style={{ width: "40%" }} />
                    <col style={{ width: "24%" }} />
                    <col style={{ width: "19%" }} />
                  </colgroup>

                  {/* thead */}
                  <thead>
                    <tr
                      style={{
                        borderBottom: "2px solid #000",
                        background: "#fff",
                      }}
                    >
                      <th
                        className="font-bold"
                        style={{
                          padding: "6px 4px",
                          textAlign: "center",
                          borderRight: "1px solid #000",
                        }}
                      >
                        QTY
                      </th>
                      <th
                        className="font-bold"
                        style={{
                          padding: "6px 4px",
                          textAlign: "center",
                          borderRight: "1px solid #000",
                        }}
                      >
                        UNIT
                      </th>
                      <th
                        className="font-bold"
                        style={{
                          padding: "6px 8px",
                          textAlign: "center",
                          borderRight: "1px solid #000",
                        }}
                      >
                        ITEM DESCRIPTION
                      </th>
                      <th
                        className="font-bold"
                        style={{
                          padding: "6px 4px",
                          textAlign: "center",
                          borderRight: "1px solid #000",
                        }}
                      >
                        SKU NO.
                      </th>
                      <th
                        className="font-bold"
                        style={{ padding: "6px 4px", textAlign: "center" }}
                      >
                        TOTAL
                      </th>
                    </tr>
                  </thead>

                  {/* tbody */}
                  <tbody>
                    {/* Data rows */}
                    {data.items &&
                      data.items.map((item, i) => {
                        const isGrey = i % 2 === 0;
                        return (
                          <tr
                            key={i}
                            className={isGrey ? "print-grey-row" : ""}
                            style={{ background: isGrey ? "#f3f4f6" : "#fff" }}
                          >
                            <td
                              style={{
                                padding: "5px 4px",
                                textAlign: "center",
                                borderRight: "1px solid #000",
                              }}
                            >
                              {item.quantity}
                            </td>
                            <td
                              style={{
                                padding: "5px 4px",
                                textAlign: "center",
                                borderRight: "1px solid #000",
                              }}
                            >
                              {item.unit || "PCS"}
                            </td>
                            <td
                              style={{
                                padding: "5px 8px",
                                textAlign: "left",
                                borderRight: "1px solid #000",
                              }}
                            >
                              {item.name}
                            </td>
                            <td
                              style={{
                                padding: "5px 4px",
                                textAlign: "center",
                                borderRight: "1px solid #000",
                              }}
                            >
                              {(item as any).sku || ""}
                            </td>
                            <td
                              style={{
                                padding: "5px 4px",
                                textAlign: "center",
                              }}
                            >
                              {item.quantity}
                            </td>
                          </tr>
                        );
                      })}

                    {/* Filler rows */}
                    {Array.from({ length: fillerCount }).map((_, i) => {
                      const rowIndex = itemCount + i;
                      const isGrey = rowIndex % 2 === 0;
                      return (
                        <tr
                          key={`filler-${i}`}
                          className={isGrey ? "print-grey-row" : ""}
                          style={{ background: isGrey ? "#f3f4f6" : "#fff" }}
                        >
                          <td
                            style={{
                              padding: "5px 4px",
                              borderRight: "1px solid #000",
                              height: "22px",
                            }}
                          ></td>
                          <td
                            style={{
                              padding: "5px 4px",
                              borderRight: "1px solid #000",
                            }}
                          ></td>
                          <td
                            style={{
                              padding: "5px 8px",
                              borderRight: "1px solid #000",
                            }}
                          ></td>
                          <td
                            style={{
                              padding: "5px 4px",
                              borderRight: "1px solid #000",
                            }}
                          ></td>
                          <td style={{ padding: "5px 4px" }}></td>
                        </tr>
                      );
                    })}

                    {/* TOTAL QTY row */}
                    <tr
                      style={{
                        background: "#fff",
                        borderTop: "1px solid #000",
                      }}
                    >
                      <td
                        colSpan={3}
                        style={{
                          padding: "5px 4px",
                          borderRight: "1px solid #000",
                          borderBottom: "hidden",
                          borderLeft: "hidden",
                        }}
                      ></td>
                      <td
                        style={{
                          padding: "5px 8px",
                          textAlign: "left",
                          fontWeight: 700,
                          borderRight: "1px solid #000",
                        }}
                      >
                        TOTAL QTY
                      </td>
                      <td
                        style={{
                          padding: "5px 4px",
                          textAlign: "center",
                          fontWeight: 700,
                        }}
                      >
                        {totalQty}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* FOOTER */}
              <div
                style={{
                  fontSize: "13px",
                  display: "flex",
                  justifyContent: "space-between",
                  marginTop: "6mm",
                }}
              >
                {/* Left column */}
                <div style={{ width: "48%" }}>
                  <p style={{ marginBottom: "14px" }}>
                    Received above goods in good order and condition.
                  </p>

                  {/* -------- START FIX: RECEIVED BY -------- */}
                  <div style={{ marginBottom: "12px", display: "flex" }}>
                    {/* Label */}
                    <span
                      className="font-bold"
                      style={{ marginRight: "8px", paddingTop: "2px" }}
                    >
                      Received By:
                    </span>

                    {/* Signature Area: Line with Text below it */}
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                      }}
                    >
                      <div
                        style={{
                          borderBottom: "1px solid",
                          width: "180px",
                          height: "20px",
                        }}
                      />
                      <div
                        style={{
                          fontSize: "11px",
                          fontStyle: "italic",
                          color: "#555",
                          marginTop: "2px",
                          textAlign: "center",
                        }}
                      >
                        Print name & Signature
                      </div>
                    </div>
                  </div>

                  {/* Date */}
                  <p>
                    <span className="font-bold">Date:</span>
                    <span
                      style={{
                        display: "inline-block",
                        borderBottom: "1px solid #000",
                        width: "180px",
                        marginLeft: "4px",
                      }}
                    >
                      &nbsp;
                    </span>
                  </p>
                </div>

                {/* Right column */}
                <div style={{ width: "48%" }}>
                  <p style={{ marginBottom: "14px" }}>
                    <span className="font-bold">Prepared By:</span>{" "}
                    {getEmployeeName((data as any).prepared_by_id)}
                  </p>

                  {/* Checked and Released By */}
                  <p style={{ marginBottom: "12px" }}>
                    <span className="font-bold">Checked and Released By:</span>{" "}
                    {getEmployeeName((data as any).checked_by_id)}
                  </p>

                  {/* Date */}
                  <p>
                    <span className="font-bold">Date:</span>
                    <span
                      style={{
                        display: "inline-block",
                        borderBottom: "1px solid #000",
                        width: "140px",
                        marginLeft: "4px",
                      }}
                    >
                      &nbsp;
                    </span>
                  </p>
                </div>
              </div>

              {/* TAX DISCLAIMER */}
              <p
                className="font-bold text-center"
                style={{ fontSize: "13px", marginTop: "14mm" }}
              >
                "THIS DOCUMENT IS NOT VALID FOR CLAIMING INPUT TAX"
              </p>
            </div>
            {/* end DR sheet */}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}