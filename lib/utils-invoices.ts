import { Variants } from "framer-motion";
import { Invoice } from "@/types";

// --- Animations ---
export const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

export const itemVariants: Variants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { type: "spring", stiffness: 100 },
  },
};

export const formVariants: Variants = {
  hidden: { opacity: 0, height: 0, overflow: "hidden" },
  visible: {
    opacity: 1,
    height: "auto",
    transition: { duration: 0.3, ease: "easeInOut" },
  },
  exit: { opacity: 0, height: 0, transition: { duration: 0.2 } },
};

export const modalVariants: Variants = {
  hidden: { opacity: 0, scale: 0.95, y: -20 },
  visible: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.2 } },
  exit: { opacity: 0, scale: 0.95, y: 20, transition: { duration: 0.1 } },
};

export const backdropVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

// --- Formatters & Helpers ---

export const getInvoiceStatusColor = (status: string) => {
  switch (status) {
    case "paid":
      return "bg-green-100 text-green-800";
    case "pending":
      return "bg-yellow-100 text-yellow-800";
    case "overdue":
      return "bg-red-100 text-red-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
};

export const getClientStatusColor = (status: string) => {
  switch (status) {
    case "active":
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
    case "inactive":
      return "bg-slate-100 text-slate-800 border-slate-200";
    case "suspended":
      return "bg-orange-100 text-orange-800 border-orange-200";
    default:
      return "bg-gray-100 text-gray-800";
  }
};

export const getCategoryColor = (cat: string) => {
  switch (cat) {
    case "Mall":
      return "text-purple-600 bg-purple-50 border-purple-200";
    case "Wholesaler":
      return "text-blue-600 bg-blue-50 border-blue-200";
    case "Government":
      return "text-amber-600 bg-amber-50 border-amber-200";
    case "Retailer":
      return "text-green-600 bg-green-50 border-green-200";
    case "Consumer":
      return "text-rose-600 bg-rose-50 border-rose-200";
    case "Reseller":
      return "text-indigo-600 bg-indigo-50 border-indigo-200";

    default:
      return "text-gray-600 bg-gray-50 border-gray-200";
  }
};

export const formatCurrency = (amount: number, currency: string) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency,
    minimumFractionDigits: 2,
  }).format(amount);
};
export const convertAmount = (
  amount: number,
  sourceCurrency: string,
  targetCurrency: string | "ORIGINAL",
  status: string,
  exchangeRates: Record<string, number>,
  savedRate?: number | null,
  useRealTimeForPaid: boolean = false,
): { value: number; symbol: string } => {
  const symbols: Record<string, string> = {
    PHP: "₱",
    USD: "$",
    CAD: "C$",
    EUR: "€",
    AUD: "A$",
  };

  if (targetCurrency === "ORIGINAL") {
    return { value: amount, symbol: symbols[sourceCurrency] || "$" };
  }

  const symbol = symbols[targetCurrency] || "$";

  if (!exchangeRates[sourceCurrency] || !exchangeRates[targetCurrency]) {
    return { value: amount, symbol };
  }

  let rateSourceVsBase = exchangeRates[sourceCurrency];

  if (status === "paid" && !useRealTimeForPaid && savedRate) {
    rateSourceVsBase = savedRate;
  }

  const valueInBase = amount / rateSourceVsBase;
  const convertedValue = valueInBase * exchangeRates[targetCurrency];

  return { value: convertedValue, symbol };
};

// --- Print & Download ---

/** Strip characters that are illegal or awkward in file-names across all major OSes. */
const sanitizeFileName = (str: string): string =>
  (str || "")
    .replace(/[/\\?%*:|"<>]/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** Canonical file-name: <InvoiceNumber>-<ClientName>-SalesInvoice */
const buildInvoiceFileName = (invoice: Invoice, clientName: string): string => {
  // Gracefully handle missing invoice_number (e.g. if DR passed)
  const num = invoice.invoice_number || (invoice as any).dr_number || "DOC";
  return `${sanitizeFileName(num)}-${sanitizeFileName(clientName)}-SalesInvoice`;
};

// UPDATED: Added `fileNameOverride` parameter
export const handlePrintInvoice = (
  invoice: Invoice,
  elementId: string,
  clientName: string = "",
  fileNameOverride?: string,
) => {
  const printContent = document.getElementById(elementId);
  if (!printContent) return;

  const finalFileName =
    fileNameOverride || buildInvoiceFileName(invoice, clientName);

  const printContents = printContent.innerHTML;
  const iframe = document.createElement("iframe");
  iframe.style.position = "absolute";
  iframe.style.width = "0px";
  iframe.style.height = "0px";
  iframe.style.border = "none";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (doc) {
    doc.open();
    doc.write(`
      <html>
        <head>
          <title>${finalFileName}</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <style>
            body { font-family: sans-serif; padding: 40px; }
            @media print { @page { margin: 20mm; } }
          </style>
        </head>
        <body>
          ${printContents}
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    doc.close();
    setTimeout(() => document.body.removeChild(iframe), 1000);
  }
};

// UPDATED: Added `fileNameOverride` parameter
export const handleDownloadInvoicePDF = (
  invoice: Invoice,
  elementId: string,
  clientName: string = "",
  fileNameOverride?: string,
) => {
  const printContent = document.getElementById(elementId);
  if (!printContent) return;

  const finalFileName =
    fileNameOverride || buildInvoiceFileName(invoice, clientName);

  const printContents = printContent.innerHTML;
  const iframe = document.createElement("iframe");
  iframe.style.position = "absolute";
  iframe.style.width = "0px";
  iframe.style.height = "0px";
  iframe.style.border = "none";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (doc) {
    doc.open();
    doc.write(`
      <html>
        <head>
          <title>${finalFileName}</title>
          <script src="https://cdn.tailwindcss.com"></script>
          <script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js"></script>
          <style>body { font-family: sans-serif; padding: 40px; }</style>
        </head>
        <body>
          ${printContents}
          <script>
            window.onload = function() {
              const element = document.body;
              const opt = {
                margin: 10,
                filename: '${finalFileName}.pdf',
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: { scale: 2 },
                jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
              };
              html2pdf().set(opt).from(element).save();
            };
          </script>
        </body>
      </html>
    `);
    doc.close();
    setTimeout(() => document.body.removeChild(iframe), 5000);
  }
};
