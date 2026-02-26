import { useState, useEffect } from "react";
// IMPORT DUMMY DATA
import { generateDummyData } from "@/lib/dummyData";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { X, Download, FileText, Printer } from "lucide-react";
import { Invoice, Client } from "@/types";
import {
  backdropVariants,
  modalVariants,
  handleDownloadInvoicePDF,
} from "@/lib/utils-invoices";

// Print stylesheet
const PRINT_STYLE_ID = "invoice-print-styles";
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
      /* hide everything */
      body > * { display: none !important; }
      /* except our clone */
      #__invoice_print_clone__ {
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
      #__invoice_print_clone__ .print-grey-row {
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
  clone.id = "__invoice_print_clone__";
  clone.removeAttribute("data-source-id");
  document.body.appendChild(clone);
  requestAnimationFrame(() => {
    window.print();
    const done = () => {
      clone.remove();
      window.removeEventListener("afterprint", done);
    };
    window.addEventListener("afterprint", done);
    setTimeout(() => clone.remove(), 2000); // fallback
  });
}

// Types
interface Employee {
  id: string;
  full_name: string;
}
interface ViewInvoiceModalProps {
  invoice: Invoice | null;
  onClose: () => void;
  clients: Client[];
  employees: Employee[];
}

// Component
export function ViewInvoiceModal({
  invoice,
  onClose,
  clients,
  employees,
}: ViewInvoiceModalProps) {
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
    async function fetchCompanySettings() {
      if (!invoice) return;
      const dummyData = generateDummyData();
      const data = dummyData.companyInfo;

      if (data) {
        setCompanyInfo({
          company_name: data.company_name || "",
          address: data.address || "",
          proprietor: data.proprietor || "",
          tin: data.tin || "",
          phone: data.phone || "",
          email: data.email || "",
          logo_url: data.logo_url || "",
          show_company_name_pdf: data.show_company_name_pdf ?? true,
          show_address_pdf: data.show_address_pdf ?? true,
          show_proprietor_pdf: data.show_proprietor_pdf ?? true,
          show_tin_pdf: data.show_tin_pdf ?? true,
          show_phone_pdf: data.show_phone_pdf ?? true,
          show_email_pdf: data.show_email_pdf ?? true,
          show_logo_pdf: data.show_logo_pdf ?? true,
        });
      }
    }
    fetchCompanySettings();
  }, [invoice]);

  // helpers
  const formatDateLong = (d: string) =>
    d
      ? new Date(d).toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        })
      : "";

  const fmt = (n: number) =>
    n.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const getEmployeeName = (id?: string) => {
    if (!id) return "";
    const e = employees.find((e) => e.id === id);
    return e ? e.full_name : "";
  };

  // derived
  const client = invoice
    ? clients.find((c) => c.id === invoice.client_id)
    : undefined;

  const { vatableSales, vatAmount, total, taxPercentage } = (() => {
    if (!invoice)
      return { vatableSales: 0, vatAmount: 0, total: 0, taxPercentage: 0 };

    // If tax status is none, return 0 for tax values and just use the amount for total
    if (invoice.tax_status === "none") {
      return {
        vatableSales: 0,
        vatAmount: 0,
        total: invoice.amount,
        taxPercentage: 0,
      };
    }

    // Calculate tax percentage from the invoice data
    let taxPerc = 0;
    if (invoice.tax_status === "exclusive" && invoice.amount > 0) {
      taxPerc = ((invoice.tax_amount || 0) / invoice.amount) * 100;
    } else if (
      invoice.tax_status === "inclusive" &&
      invoice.amount > 0 &&
      invoice.amount !== (invoice.tax_amount || 0)
    ) {
      taxPerc =
        (invoice.amount / (invoice.amount - (invoice.tax_amount || 0)) - 1) *
        100;
    }

    const t =
      invoice.amount +
      (invoice.tax_status === "exclusive" ? invoice.tax_amount || 0 : 0);
    const taxRate = taxPerc / 100;
    const vs =
      invoice.tax_status === "exclusive" ? invoice.amount : t / (1 + taxRate);
    return {
      vatableSales: vs,
      vatAmount: invoice.tax_amount || 0,
      total: t,
      taxPercentage: taxPerc,
    };
  })();

  const VISIBLE_ROWS = 12;
  const itemCount = invoice?.items?.length ?? 0;
  const fillerCount = Math.max(0, VISIBLE_ROWS - itemCount);

  // render
  return (
    <AnimatePresence>
      {invoice && (
        <>
          {/* Backdrop */}
          <motion.div
            key="view-invoice-backdrop"
            variants={backdropVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed inset-0 bg-black/60 z-50 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Scrollable wrapper */}
          <motion.div
            id="view-invoice-modal-root"
            key="view-invoice-modal"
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
                <FileText className="w-5 h-5 text-primary" /> Invoice Preview
              </h3>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  onClick={() => handlePrint("invoice-modal-content")}
                >
                  <Printer className="w-4 h-4" /> Print PDF
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  className="gap-2"
                  onClick={async () => {
                    const restore = await convertImagesToBase64("invoice-modal-content");
                    handleDownloadInvoicePDF(
                      invoice,
                      "invoice-modal-content",
                      invoice.client,
                      `${invoice.invoice_number}-${invoice.client}-SalesInvoice`,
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

            {/* Invoice Sheet */}
            <div
              id="invoice-modal-content"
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

                  {/* Right - Receipt Type Aligned to Company Name */}
                  <div className="text-right" style={{ width: "45%" }}>
                    <h2
                      style={{
                        fontSize: "34px",
                        fontWeight: 400,
                        lineHeight: "1.1",
                      }}
                    >
                      Sales Invoice
                    </h2>
                  </div>
                </div>
              </div>

              {/* DATE / INVOICE # / BUSINESS TYPE - Left Aligned Labels */}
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
                        {formatDateLong(invoice.date)}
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
                        Invoice #
                      </td>
                      <td style={{ paddingBottom: "2px" }}>
                        {invoice.invoice_number}
                      </td>
                    </tr>
                    <tr>
                      <td
                        className="font-bold"
                        style={{ paddingRight: "12px", textAlign: "left" }}
                      >
                        Business Type:
                      </td>
                      <td>{(invoice as any).business_type || "Consignment"}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* CLIENT SECTION */}
              <div style={{ marginBottom: "4mm", fontSize: "13px" }}>
                <p>
                  <span className="font-bold">Sold to: </span>
                  {invoice.client}
                </p>
                <p>
                  <span className="font-bold">TIN:</span> {client?.tin || "N/A"}
                </p>
                <p>
                  <span className="font-bold">Address:</span>{" "}
                  {client?.address || ""}
                </p>
              </div>

              {/* TITLE SECTION (Replaces Sales Report) */}
              <p
                className="font-bold text-left"
                style={{ fontSize: "14px", marginBottom: "3mm" }}
              >
                {(invoice as any).title || ""}
              </p>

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
                    <col style={{ width: "45%" }} />
                    <col style={{ width: "19%" }} />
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
                        UNIT PRICE
                      </th>
                      <th
                        className="font-bold"
                        style={{ padding: "6px 4px", textAlign: "center" }}
                      >
                        AMOUNT
                      </th>
                    </tr>
                  </thead>

                  {/* tbody */}
                  <tbody>
                    {invoice.items &&
                      invoice.items.map((item, i) => {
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
                                textAlign: "left",
                                borderRight: "1px solid #000",
                                whiteSpace: "nowrap",
                              }}
                            >
                              ₱&nbsp;&nbsp;{fmt(item.price)}
                            </td>
                            <td
                              style={{
                                padding: "5px 4px",
                                textAlign: "left",
                                whiteSpace: "nowrap",
                              }}
                            >
                              ₱&nbsp;&nbsp;{fmt(item.total)}
                            </td>
                          </tr>
                        );
                      })}

                    {/* Filler rows to pad to VISIBLE_ROWS */}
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
                    {/* VAT SUMMARY ROW */}
                    <tr style={{ borderTop: "1px solid #000" }}>
                      <td
                        colSpan={3}
                        style={{
                          padding: "0",
                          borderRight: "1px solid #000",
                          borderBottom: "hidden",
                          borderLeft: "hidden",
                        }}
                      ></td>
                      <td
                        colSpan={2}
                        style={{ padding: "0", verticalAlign: "top" }}
                      >
                        <table
                          style={{
                            fontSize: "13px",
                            borderCollapse: "collapse",
                            width: "100%",
                            tableLayout: "fixed",
                          }}
                        >
                          <colgroup>
                            <col style={{ width: "50%" }} />
                            <col style={{ width: "50%" }} />
                          </colgroup>
                          <tbody>
                            {/* ONLY SHOW TAX BREAKDOWN IF TAX IS NOT "NONE" */}
                            {invoice.tax_status !== "none" && (
                              <>
                                {/* VATABLE SALES */}
                                <tr style={{ borderBottom: "1px solid #000" }}>
                                  <td
                                    style={{
                                      padding: "4px 10px",
                                      textAlign: "left",
                                      fontWeight: 600,
                                      borderRight: "1px solid #000",
                                    }}
                                  >
                                    VATABLE SALES
                                  </td>
                                  <td
                                    style={{
                                      padding: "4px 10px",
                                      textAlign: "left",
                                      whiteSpace: "nowrap",
                                    }}
                                  >
                                    ₱&nbsp;&nbsp;{fmt(vatableSales)}
                                  </td>
                                </tr>
                                {/* VAT % */}
                                <tr style={{ borderBottom: "1px solid #000" }}>
                                  <td
                                    style={{
                                      padding: "4px 10px",
                                      textAlign: "left",
                                      fontWeight: 600,
                                      borderRight: "1px solid #000",
                                    }}
                                  >
                                    VAT %
                                  </td>
                                  <td
                                    style={{
                                      padding: "4px 10px",
                                      textAlign: "left",
                                    }}
                                  >
                                    {taxPercentage.toFixed(2)}%
                                  </td>
                                </tr>
                                {/* ADD: VAT */}
                                <tr style={{ borderBottom: "1px solid #000" }}>
                                  <td
                                    style={{
                                      padding: "4px 10px",
                                      textAlign: "left",
                                      fontWeight: 600,
                                      borderRight: "1px solid #000",
                                    }}
                                  >
                                    ADD: VAT
                                  </td>
                                  <td
                                    style={{
                                      padding: "4px 10px",
                                      textAlign: "left",
                                      whiteSpace: "nowrap",
                                    }}
                                  >
                                    ₱&nbsp;&nbsp;{fmt(vatAmount)}
                                  </td>
                                </tr>
                              </>
                            )}

                            {/* OTHER */}
                            <tr style={{ borderBottom: "1px solid #000" }}>
                              <td
                                style={{
                                  padding: "4px 10px",
                                  textAlign: "left",
                                  fontWeight: 600,
                                  borderRight: "1px solid #000",
                                }}
                              >
                                OTHER
                              </td>
                              <td
                                style={{ padding: "4px 10px", height: "22px" }}
                              ></td>
                            </tr>
                            {/* TOTAL AMOUNT */}
                            <tr
                              style={{ background: "#f3f4f6" }}
                              className="print-grey-row"
                            >
                              <td
                                style={{
                                  padding: "5px 10px",
                                  textAlign: "left",
                                  fontWeight: 700,
                                  fontSize: "12px",
                                  borderRight: "1px solid #000",
                                }}
                              >
                                TOTAL AMOUNT
                              </td>
                              <td
                                style={{
                                  padding: "5px 10px",
                                  textAlign: "left",
                                  fontWeight: 700,
                                  fontSize: "14px",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                ₱&nbsp;&nbsp;{fmt(total)}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* SIGNATURE FOOTER */}
              <div style={{ marginBottom: "6mm", fontSize: "13px" }}>
                {/* Prepared By */}
                <div style={{ marginBottom: "18px" }}>
                  <span className="font-bold">Prepared By:</span>
                  <span style={{ marginLeft: "16px" }}>
                    {(invoice as any).prepared_by_id
                      ? getEmployeeName((invoice as any).prepared_by_id)
                      : ""}
                  </span>
                </div>

                {/* Checked By + Print name & Signature */}
                <div style={{ marginBottom: "8px" }}>
                  <div>
                    <span className="font-bold">Checked By:</span>
                    <span style={{ marginLeft: "20px" }}>
                      {(invoice as any).checked_by_id
                        ? getEmployeeName((invoice as any).checked_by_id)
                        : ""}
                    </span>
                  </div>
                  <div
                    style={{
                      marginLeft: "93px",
                      fontSize: "11px",
                      fontStyle: "italic",
                      color: "#555",
                    }}
                  >
                    Print name &amp; Signature
                  </div>
                </div>

                {/* Date line */}
                <div style={{ marginTop: "4px" }}>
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
                </div>
              </div>

              {/* THANK YOU*/}
              <p
                className="font-bold text-center"
                style={{
                  fontSize: "12px",
                  marginTop: "auto",
                  paddingTop: "2mm",
                }}
              >
                THANK YOU FOR YOUR BUSINESS!
              </p>
            </div>
            {/* end invoice sheet */}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}