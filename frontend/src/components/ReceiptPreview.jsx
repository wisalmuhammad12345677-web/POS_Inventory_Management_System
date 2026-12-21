import { useEffect } from "react";
import { Download, Printer, X } from "lucide-react";
import "../receipt.css";

function ReceiptPreview({ receipt, onClose }) {
  useEffect(() => {
    if (!receipt) return undefined;
    const handleKeyDown = (event) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [receipt, onClose]);

  if (!receipt) return null;

  const currency = receipt.currency || "PKR";
  const money = (value) => value === null || value === undefined
    ? "Not recorded"
    : new Intl.NumberFormat(undefined, { style: "currency", currency, minimumFractionDigits: 2 }).format(Number(value));
  const receiptDate = receipt.sale_date
    ? new Date(String(receipt.sale_date).replace(" ", "T")).toLocaleString()
    : "Not recorded";
  const invoiceNumber = `INV-${String(receipt.id).padStart(6, "0")}`;
  const monogram = (receipt.store_name || "Store").trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

  const printReceipt = (pdf = false) => {
    const previousTitle = document.title;
    if (pdf) document.title = `receipt-${invoiceNumber}`;
    const restoreTitle = () => { document.title = previousTitle; window.removeEventListener("afterprint", restoreTitle); };
    window.addEventListener("afterprint", restoreTitle);
    window.print();
    window.setTimeout(restoreTitle, 30000);
  };

  return (
    <div className="receipt-print-root fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4" onClick={onClose}>
      <section className="receipt-dialog w-full max-w-md overflow-hidden rounded-2xl bg-slate-100 shadow-2xl" onClick={(event) => event.stopPropagation()} aria-label={`Receipt ${invoiceNumber}`}>
        <div className="receipt-screen-actions flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <div><p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Receipt preview</p><h2 className="font-bold text-slate-800">{invoiceNumber}</h2></div>
          <button type="button" className="receipt-close rounded-lg p-2 text-slate-500 hover:bg-slate-100" onClick={onClose} aria-label="Close receipt"><X size={19} /></button>
        </div>

        <article className="receipt-sheet mx-auto my-5 w-[80mm] max-w-full bg-white px-5 py-6 font-mono text-[11px] leading-relaxed text-slate-900 shadow-lg">
          <header className="text-center">
            {receipt.logo_url ? <img className="mx-auto mb-2 h-14 max-w-32 object-contain" src={receipt.logo_url} alt={`${receipt.store_name} logo`} /> : <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 text-lg font-black tracking-tight text-white">{monogram}</div>}
            <h1 className="text-base font-bold uppercase tracking-wide">{receipt.store_name}</h1>
            {receipt.store_address && <p className="mt-1 whitespace-pre-wrap">{receipt.store_address}</p>}
            {receipt.store_phone && <p>Phone: {receipt.store_phone}</p>}
            <p className="mt-2 border-y border-dashed border-slate-400 py-2 font-bold tracking-widest">SALES RECEIPT</p>
          </header>

          <section className="space-y-0.5 py-3">
            <div className="flex justify-between gap-2"><span>Receipt</span><strong>{invoiceNumber}</strong></div>
            <div className="flex justify-between gap-2"><span>Date</span><span className="text-right">{receiptDate}</span></div>
            <div className="flex justify-between gap-2"><span>Cashier</span><span className="text-right">{receipt.cashier_name || "Not recorded"}</span></div>
            <div className="flex justify-between gap-2"><span>Customer</span><span className="text-right">{receipt.customer_name}</span></div>
          </section>

          <div className="border-y border-dashed border-slate-400 py-2">
            <div className="mb-2 grid grid-cols-[1fr_auto] gap-2 font-bold"><span>ITEM</span><span>AMOUNT</span></div>
            {receipt.items.map((item, index) => (
              <div key={`${item.product_id}-${index}`} className="mb-2 last:mb-0">
                <p className="break-words font-semibold">{item.product_name}</p>
                <div className="flex justify-between gap-2"><span>{item.quantity} × {money(item.unit_price)}</span><span>{money(item.subtotal)}</span></div>
              </div>
            ))}
          </div>

          <section className="space-y-1 py-3">
            <div className="flex justify-between gap-2"><span>Subtotal</span><span>{money(receipt.subtotal)}</span></div>
            <div className="flex justify-between gap-2"><span>Discount</span><span>− {money(receipt.discount)}</span></div>
            <div className="flex justify-between gap-2"><span>Tax</span><span>{money(receipt.tax)}</span></div>
            <div className="flex justify-between gap-2 border-t border-dashed border-slate-400 pt-2 text-sm font-bold"><span>GRAND TOTAL</span><span>{money(receipt.total_amount)}</span></div>
          </section>

          <section className="space-y-1 border-t border-dashed border-slate-400 py-3">
            <div className="flex justify-between gap-2"><span>Payment</span><span>{receipt.payment_method || "Not recorded"}</span></div>
            <div className="flex justify-between gap-2"><span>Amount paid</span><span>{money(receipt.amount_paid)}</span></div>
            <div className="flex justify-between gap-2"><span>Change returned</span><span>{money(receipt.change_amount)}</span></div>
          </section>

          <footer className="border-t border-dashed border-slate-400 pt-3 text-center">
            <p className="font-bold">Thank you for your business!</p>
            <p className="mt-1">{receipt.store_name} · {receipt.status}</p>
          </footer>
        </article>

        <div className="receipt-screen-actions flex flex-wrap justify-end gap-2 border-t border-slate-200 bg-white px-5 py-4">
          <button type="button" onClick={() => printReceipt(false)} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"><Printer size={16} />Print Receipt</button>
          <button type="button" onClick={() => printReceipt(true)} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Download size={16} />Download PDF</button>
        </div>
        <p className="receipt-screen-actions bg-white px-5 pb-4 text-right text-xs text-slate-500">For PDF, choose “Save as PDF” in the print dialog.</p>
      </section>
    </div>
  );
}

export default ReceiptPreview;
