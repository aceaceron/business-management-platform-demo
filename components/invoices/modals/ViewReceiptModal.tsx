import { useState, useEffect } from "react";
import { generateDummyData } from "@/lib/dummyData";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { X, Printer, Truck, CheckSquare } from "lucide-react";
import { Client } from "@/types";
import {
  backdropVariants,
  modalVariants,
  formatCurrency,
} from "@/lib/utils-invoices";

interface ViewReceiptModalProps {
  data: any;
  type: "dr" | "ar";
  onClose: () => void;
  clients: Client[];
}

const RECEIPT_PRINT_STYLE_ID = "receipt-modal-print-styles";

function ensureReceiptPrintStyles() {
  if (typeof document === "undefined") return;
  if (document.getElementById(RECEIPT_PRINT_STYLE_ID)) return;

  const s = document.createElement("style");
  s.id = RECEIPT_PRINT_STYLE_ID;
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
      #__receipt_print_clone__ {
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
      @page { size: A4 portrait; margin: 0; }
    }
  `;
  document.head.appendChild(s);
}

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
            try {
              img.src = canvas.toDataURL("image/png");
            } catch {}
            resolve();
          };

          image.onerror = () => resolve();
          image.src = img.src;
        })
    )
  );

  return () => {
    imgs.forEach((img, i) => {
      img.src = originals[i];
    });
  };
}

export function ViewReceiptModal({
  data,
  type,
  onClose,
  clients,
}: ViewReceiptModalProps) {
  const [companyInfo, setCompanyInfo] = useState({
    company_name: "",
    address: "",
    proprietor: "",
    tin: "",
    phone: "",
    email: "",
    logo_url: "",
    show_logo_pdf: true,
    show_phone_pdf: true,
    show_email_pdf: true,
  });

  useEffect(() => {
    async function fetchCompanySettings() {
      if (!data) return;

      const dummyData = generateDummyData();
      const cData = dummyData.companyInfo;

      if (cData) {
        setCompanyInfo({
          company_name: cData.company_name || "",
          address: cData.address || "",
          proprietor: cData.proprietor || "",
          tin: cData.tin || "",
          phone: cData.phone || "",
          email: cData.email || "",
          logo_url: cData.logo_url || "",
          show_logo_pdf: cData.show_logo_pdf ?? true,
          show_phone_pdf: cData.show_phone_pdf ?? true,
          show_email_pdf: cData.show_email_pdf ?? true,
        });
      }
    }

    fetchCompanySettings();
  }, [data]);

  const handlePrint = async () => {
    ensureReceiptPrintStyles();

    const src = document.getElementById("receipt-modal-print-sheet");
    if (!src) return;

    const restore = await convertImagesToBase64(
      "receipt-modal-print-sheet"
    );

    const clone = src.cloneNode(true) as HTMLElement;
    clone.id = "__receipt_print_clone__";
    document.body.appendChild(clone);

    requestAnimationFrame(() => {
      window.print();

      const done = () => {
        clone.remove();
        window.removeEventListener("afterprint", done);
        restore();
      };

      window.addEventListener("afterprint", done);

      setTimeout(() => {
        clone.remove();
        restore();
      }, 2000);
    });
  };

  if (!data) return null;

  const Icon = type === "dr" ? Truck : CheckSquare;
  const title =
    type === "dr"
      ? "DELIVERY RECEIPT"
      : "ACKNOWLEDGEMENT RECEIPT";
  const number =
    type === "dr" ? data.dr_number : data.ar_number;

  return (
    <AnimatePresence>
      <>
        <motion.div
          variants={backdropVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 bg-black/20 z-50 backdrop-blur-sm"
          onClick={onClose}
        />

        <motion.div
          variants={modalVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl z-50 bg-background border rounded-xl shadow-2xl flex flex-col max-h-[90vh]"
        >
          <div className="p-4 border-b flex items-center justify-between bg-muted/10 rounded-t-xl">
            <h3 className="font-semibold text-lg flex items-center gap-2">
              <Icon className="w-5 h-5 text-primary" />
              {type.toUpperCase()} Details
            </h3>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={handlePrint}
              >
                <Printer className="w-4 h-4" />
                Print
              </Button>

              <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <div className="overflow-y-auto p-8">
            <div className="flex justify-between items-start border-b pb-8 mb-8">
              <div>
                <h1 className="text-3xl font-bold text-primary mb-2">
                  {title}
                </h1>
                <p className="text-muted-foreground font-medium">
                  #{number}
                </p>
              </div>

              <div className="text-right">
                <span className="px-4 py-2 rounded-lg text-sm font-bold uppercase tracking-wide bg-gray-100">
                  {data.status}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8 mb-8">
              <div>
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                  Issued To
                </h4>
                <p className="text-lg font-bold">
                  {data.client}
                </p>

                {(() => {
                  const c = clients.find(
                    (cl) => cl.id === data.client_id
                  );

                  return c ? (
                    <div className="text-sm text-muted-foreground mt-1">
                      <p>{c.email}</p>
                      <p>{c.address}</p>
                    </div>
                  ) : null;
                })()}
              </div>

              <div className="text-right">
                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                    Date
                  </h4>
                  <p className="font-medium">{data.date}</p>
                </div>

                {type === "ar" && (
                  <div>
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1 mt-2">
                      Mode
                    </h4>
                    <p className="font-medium capitalize">
                      {data.payment_mode}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <Card className="border-0 shadow-none bg-muted/20 mb-8">
              <CardContent className="p-6">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-lg">
                    Total Amount
                  </span>
                  <span className="font-bold text-2xl font-mono text-primary">
                    {formatCurrency(
                      data.amount,
                      data.currency
                    )}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </motion.div>
      </>
    </AnimatePresence>
  );
}