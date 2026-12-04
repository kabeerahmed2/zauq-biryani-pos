import React, { useState } from 'react';
import { Printer, Share2, X, Check } from 'lucide-react';
import type { Bill, PakwanBooking } from '../types';
import { formatDisplayDateTime, formatQty, formatRs } from '../utils/format';

interface ReceiptModalProps {
  bill?: Bill | null;
  pakwan?: PakwanBooking | null;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ bill, pakwan, onClose }) => {
  const [copied, setCopied] = useState(false);

  if (!bill && !pakwan) return null;

  const buildShareText = () => {
    if (bill) {
      const lines = [
        '*Zauq — Biryani & Catering Center*',
        '_Biryani & Catering Center for Aala Zauq_',
        `Bill #: ${bill.billNumber} (${bill.billType})`,
        `Date: ${formatDisplayDateTime(bill.createdAt)}`,
        bill.customerName ? `Customer: ${bill.customerName} ${bill.customerPhone || ''}` : '',
        '--------------------------------',
        ...bill.items.map(
          (i) =>
            `${i.name}${i.portion !== 'Standard' ? ` (${i.portion})` : ''} x ${formatQty(i.quantity)} ${i.unit} = ${formatRs(i.quantity * i.unitPrice)}`
        ),
        '--------------------------------',
        `Subtotal: ${formatRs(bill.subtotal)}`,
        bill.discount > 0 ? `Discount: -${formatRs(bill.discount)}` : '',
        `*Total: ${formatRs(bill.total)}*`,
        `Cash Received: ${formatRs(bill.cashReceived)}`,
        bill.changeReturned > 0 ? `Change: ${formatRs(bill.changeReturned)}` : '',
        bill.pendingBalance > 0 ? `*Pending Balance: ${formatRs(bill.pendingBalance)}*` : '',
        'Thank you for choosing Zauq!',
      ];
      return lines.filter(Boolean).join('\n');
    }

    if (pakwan) {
      const lines = [
        '*Zauq — Biryani & Catering Center*',
        '_PAKWAN / DAIG BOOKING SLIP_',
        `Booking #: ${pakwan.bookingNumber}`,
        `Customer: ${pakwan.customerName} (${pakwan.customerPhone})`,
        `Due: ${pakwan.dueDate} at ${pakwan.dueTime} (${pakwan.deliveryType})`,
        pakwan.deliveryAddress ? `Address: ${pakwan.deliveryAddress}` : '',
        '--------------------------------',
        ...pakwan.items.map(
          (i) =>
            `${i.name} x ${formatQty(i.quantity)} ${i.unit} = ${formatRs(i.quantity * i.unitPrice)}`
        ),
        '--------------------------------',
        `*Total Amount: ${formatRs(pakwan.totalAmount)}*`,
        `Advance Paid: ${formatRs(pakwan.advancePaid)}`,
        `*Pending Balance: ${formatRs(pakwan.pendingBalance)}*`,
        `Status: ${pakwan.status}`,
      ];
      return lines.filter(Boolean).join('\n');
    }
    return '';
  };

  const handleShare = async () => {
    const text = buildShareText();
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Zauq Receipt', text });
      } else {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        // ignore
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden my-auto">
        {/* Modal Action Bar (hidden when printing) */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#1A1A1D] text-white no-print">
          <span className="font-bold text-sm">
            {bill ? `Receipt ${bill.billNumber}` : `Pakwan Slip ${pakwan?.bookingNumber}`}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={handleShare}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
              {copied ? 'Copied!' : 'Share'}
            </button>
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D9821B] hover:bg-[#B86B11] text-xs font-bold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/10 text-zinc-300 cursor-pointer"
              aria-label="Close receipt"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Receipt Area */}
        <div className="p-5 font-mono text-xs text-[#1A1A1D] receipt-print-area">
          <div className="text-center border-b-2 border-dashed border-zinc-300 pb-3 mb-3">
            <img
              src="/zauq-logo.jpg"
              alt="Zauq"
              className="w-16 h-16 mx-auto rounded-xl object-cover mb-2 bg-black"
            />
            <h2 className="text-base font-extrabold tracking-tight font-sans">
              Zauq — Biryani &amp; Catering Center
            </h2>
            <p className="text-[11px] text-zinc-600 font-sans">
              Biryani &amp; Catering Center for Aala Zauq
            </p>
          </div>

          {bill && (
            <>
              <div className="space-y-1 border-b border-dashed border-zinc-300 pb-2.5 mb-2.5">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Bill #:</span>
                  <span className="font-bold">{bill.billNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Type:</span>
                  <span className="font-bold">{bill.billType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Date:</span>
                  <span>{formatDisplayDateTime(bill.createdAt)}</span>
                </div>
                {bill.customerName && (
                  <div className="flex justify-between">
                    <span className="text-zinc-500">Customer:</span>
                    <span className="font-bold">
                      {bill.customerName} {bill.customerPhone ? `(${bill.customerPhone})` : ''}
                    </span>
                  </div>
                )}
              </div>

              <table className="w-full mb-3">
                <thead>
                  <tr className="border-b border-zinc-300 text-zinc-500 text-[11px]">
                    <th className="text-left py-1">Item</th>
                    <th className="text-right py-1">Qty</th>
                    <th className="text-right py-1">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-dashed divide-zinc-200">
                  {bill.items.map((item) => (
                    <tr key={item.lineId}>
                      <td className="py-1.5 pr-2">
                        <div className="font-bold">
                          {item.name}
                          {item.portion !== 'Standard' ? ` (${item.portion})` : ''}
                        </div>
                        <div className="text-[10px] text-zinc-500">
                          @ {formatRs(item.unitPrice)} / {item.unit}
                        </div>
                      </td>
                      <td className="py-1.5 text-right whitespace-nowrap align-top">
                        {formatQty(item.quantity)} {item.unit}
                      </td>
                      <td className="py-1.5 text-right font-bold whitespace-nowrap align-top">
                        {formatRs(item.quantity * item.unitPrice)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="border-t-2 border-dashed border-zinc-300 pt-2.5 space-y-1">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatRs(bill.subtotal)}</span>
                </div>
                {bill.discount > 0 && (
                  <div className="flex justify-between text-rose-600">
                    <span>Discount</span>
                    <span>-{formatRs(bill.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-extrabold pt-1 border-t border-zinc-200">
                  <span>NET TOTAL</span>
                  <span>{formatRs(bill.total)}</span>
                </div>
                <div className="flex justify-between pt-1">
                  <span>Cash Received</span>
                  <span className="font-bold">{formatRs(bill.cashReceived)}</span>
                </div>
                {bill.changeReturned > 0 && (
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>Change Returned</span>
                    <span>{formatRs(bill.changeReturned)}</span>
                  </div>
                )}
                {bill.pendingBalance > 0 && (
                  <div className="flex justify-between text-rose-600 font-extrabold">
                    <span>PENDING BALANCE</span>
                    <span>{formatRs(bill.pendingBalance)}</span>
                  </div>
                )}
              </div>
            </>
          )}

          {pakwan && (
            <>
              <div className="text-center font-sans font-extrabold text-xs uppercase tracking-wider bg-amber-100 text-amber-900 py-1 rounded mb-2.5">
                Pakwan / Daig Booking Slip
              </div>
              <div className="space-y-1 border-b border-dashed border-zinc-300 pb-2.5 mb-2.5">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Booking #:</span>
                  <span className="font-bold">{pakwan.bookingNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Customer:</span>
                  <span className="font-bold">{pakwan.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Phone:</span>
                  <span>{pakwan.customerPhone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Event / Due:</span>
                  <span className="font-bold">
                    {pakwan.dueDate} • {pakwan.dueTime}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Method:</span>
                  <span className="font-bold">{pakwan.deliveryType}</span>
                </div>
                {pakwan.deliveryAddress && (
                  <div className="text-[11px] text-zinc-700 pt-0.5">
                    Address: {pakwan.deliveryAddress}
                  </div>
                )}
              </div>

              <table className="w-full mb-3">
                <thead>
                  <tr className="border-b border-zinc-300 text-zinc-500 text-[11px]">
                    <th className="text-left py-1">Item</th>
                    <th className="text-right py-1">Qty</th>
                    <th className="text-right py-1">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-dashed divide-zinc-200">
                  {pakwan.items.map((item) => (
                    <tr key={item.lineId}>
                      <td className="py-1.5 pr-2 font-bold">{item.name}</td>
                      <td className="py-1.5 text-right whitespace-nowrap">
                        {formatQty(item.quantity)} {item.unit}
                      </td>
                      <td className="py-1.5 text-right font-bold whitespace-nowrap">
                        {formatRs(item.quantity * item.unitPrice)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="border-t-2 border-dashed border-zinc-300 pt-2.5 space-y-1">
                <div className="flex justify-between text-sm font-extrabold">
                  <span>TOTAL AMOUNT</span>
                  <span>{formatRs(pakwan.totalAmount)}</span>
                </div>
                <div className="flex justify-between text-emerald-700 font-bold">
                  <span>Advance Paid</span>
                  <span>{formatRs(pakwan.advancePaid)}</span>
                </div>
                <div className="flex justify-between text-rose-600 font-extrabold">
                  <span>BALANCE DUE</span>
                  <span>{formatRs(pakwan.pendingBalance)}</span>
                </div>
              </div>
              {pakwan.notes && (
                <div className="mt-2.5 p-2 bg-zinc-100 rounded text-[11px]">
                  <span className="font-bold">Note:</span> {pakwan.notes}
                </div>
              )}
            </>
          )}

          <div className="text-center border-t-2 border-dashed border-zinc-300 mt-4 pt-3 text-[11px] text-zinc-600 font-sans">
            <p className="font-bold text-[#1A1A1D]">Shukriya! Visit Again</p>
            <p>Zauq — Biryani &amp; Catering Center</p>
          </div>
        </div>
      </div>
    </div>
  );
};
