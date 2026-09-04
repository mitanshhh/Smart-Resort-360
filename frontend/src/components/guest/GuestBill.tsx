'use client';

import * as React from 'react';
import { 
  Printer, 
  Sparkles, 
  CheckCircle2, 
  Building2, 
  Receipt,
  Heart,
  Calendar,
  User,
  DoorOpen,
  Info,
  Clock,
  UtensilsCrossed,
  Car,
  Tag
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { GuestBillData } from '@/types';

interface GuestBillProps {
  bill: GuestBillData;
  onTipChange?: (newTip: number) => Promise<void>;
  allowTipEditing?: boolean;
}

export default function GuestBill({ bill, onTipChange, allowTipEditing = true }: GuestBillProps) {
  const [currentTip, setCurrentTip] = React.useState<number>(bill.tip || 0);
  const [selectedTipPreset, setSelectedTipPreset] = React.useState<string>(
    bill.tip > 0 ? 'custom' : 'none'
  );
  const [customTipInput, setCustomTipInput] = React.useState<string>(
    bill.tip > 0 ? String(bill.tip) : ''
  );
  const [isUpdatingTip, setIsUpdatingTip] = React.useState<boolean>(false);
  const [tipSavedNotice, setTipSavedNotice] = React.useState<boolean>(false);

  const subtotal = bill.subtotal || 0;
  const serviceCharge = bill.serviceCharge || 0;
  const tax = bill.tax || 0;
  const grandTotal = Math.round((subtotal + serviceCharge + tax + currentTip) * 100) / 100;

  const tipPresets = [
    { id: 'none', label: 'No Tip', amount: 0 },
    { id: '250', label: '₹250', amount: 250 },
    { id: '500', label: '₹500', amount: 500 },
    { id: '1000', label: '₹1,000', amount: 1000 },
    { id: 'custom', label: 'Custom', amount: null },
  ];

  const handleApplyTip = async (amount: number, presetId: string) => {
    setSelectedTipPreset(presetId);
    setCurrentTip(amount);
    if (presetId !== 'custom') {
      setCustomTipInput(String(amount));
    }

    if (onTipChange) {
      setIsUpdatingTip(true);
      try {
        await onTipChange(amount);
        setTipSavedNotice(true);
        setTimeout(() => setTipSavedNotice(false), 3000);
      } catch (e) {
        console.error('Failed to update tip:', e);
      } finally {
        setIsUpdatingTip(false);
      }
    }
  };

  const handleCustomTipBlur = async () => {
    const parsed = parseFloat(customTipInput) || 0;
    const finalTip = Math.max(0, parsed);
    setCurrentTip(finalTip);
    if (onTipChange) {
      setIsUpdatingTip(true);
      try {
        await onTipChange(finalTip);
        setTipSavedNotice(true);
        setTimeout(() => setTipSavedNotice(false), 3000);
      } catch (e) {
        console.error('Failed to update tip:', e);
      } finally {
        setIsUpdatingTip(false);
      }
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const formatCurrency = (val: number) => {
    return `₹${val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <div className="w-full max-w-md mx-auto space-y-4 font-sans">
      {/* Print-specific style overrides */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-invoice, #printable-invoice * {
            visibility: visible;
          }
          #printable-invoice {
            position: absolute;
            left: 0;
            top: 0;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 24px !important;
            background: #ffffff !important;
            color: #0f172a !important;
            box-shadow: none !important;
            border: none !important;
          }
          .no-print {
            display: none !important;
          }
          .print-dark-text {
            color: #0f172a !important;
          }
          .print-muted-text {
            color: #64748b !important;
          }
          .print-border {
            border-color: #e2e8f0 !important;
          }
          .print-bg-light {
            background-color: #f8fafc !important;
          }
        }
      `}</style>

      {/* Screen action header */}
      <div className="flex items-center justify-between bg-slate-900/90 p-3.5 rounded-2xl border border-slate-800 backdrop-blur-md no-print">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
            <Receipt className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-white font-display leading-tight">Digital Folio</h3>
            <p className="text-[10px] text-slate-400 font-mono">{bill.invoiceNumber}</p>
          </div>
        </div>

        <Button
          onClick={handlePrint}
          variant="gradient"
          size="sm"
          className="rounded-xl text-[11px] gap-1.5 shadow-md shadow-emerald-500/20 px-3 h-8"
        >
          <Printer className="h-3.5 w-3.5" />
          Print Folio
        </Button>
      </div>

      {/* Gratuity Tip Widget (Mobile Optimized) */}
      {allowTipEditing && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-slate-900 to-emerald-500/10 border border-amber-500/20 backdrop-blur-md no-print space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Heart className="h-3.5 w-3.5 text-amber-400" />
              <span className="text-[11px] font-bold text-white uppercase tracking-wider">
                Staff Gratuity / Tip
              </span>
            </div>
            {tipSavedNotice && (
              <span className="text-[10px] text-emerald-400 flex items-center gap-1 font-medium animate-in fade-in duration-200">
                <CheckCircle2 className="h-3 w-3" /> Updated!
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400 leading-snug">
            Appreciation for housekeeping, in-room chefs, and travel desk attendants.
          </p>

          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {tipPresets.map((p) => {
              const isSelected = selectedTipPreset === p.id;
              return (
                <button
                  key={p.id}
                  disabled={isUpdatingTip}
                  onClick={() => {
                    if (p.amount !== null) {
                      handleApplyTip(p.amount, p.id);
                    } else {
                      setSelectedTipPreset('custom');
                    }
                  }}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-all ${
                    isSelected
                      ? 'bg-amber-500 text-slate-950 font-bold shadow-sm shadow-amber-500/20'
                      : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80 border border-slate-700/60'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}

            {selectedTipPreset === 'custom' && (
              <div className="flex items-center gap-1 w-full pt-1">
                <span className="text-xs text-slate-400 font-mono">₹</span>
                <input
                  type="number"
                  min="0"
                  step="50"
                  value={customTipInput}
                  onChange={(e) => setCustomTipInput(e.target.value)}
                  onBlur={handleCustomTipBlur}
                  placeholder="Amount"
                  className="flex-1 px-2.5 py-1 text-xs bg-slate-800 border border-amber-500/40 rounded-xl text-white font-mono focus:outline-none focus:ring-1 focus:ring-amber-400"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleCustomTipBlur}
                  disabled={isUpdatingTip}
                  className="h-7 text-[11px] px-2.5 rounded-lg border-amber-500/30 text-amber-300 hover:bg-amber-500/10"
                >
                  Save
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* The Mobile Digital Folio / Receipt Card */}
      <div 
        id="printable-invoice"
        className="bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-6 relative overflow-hidden text-xs"
      >
        {/* 1. Header: Resort Crest & Details */}
        <div className="text-center space-y-2 border-b border-slate-800 pb-5 print-border">
          {bill.resort?.logoUrl ? (
            <img 
              src={bill.resort.logoUrl} 
              alt="Resort Logo" 
              className="w-14 h-14 object-contain rounded-2xl bg-white/5 p-1 border border-white/10 mx-auto"
            />
          ) : (
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-300 flex items-center justify-center text-slate-950 font-black mx-auto shadow-lg shadow-amber-500/20">
              <Building2 className="h-6 w-6" />
            </div>
          )}

          <div>
            <h2 className="text-base font-bold text-white tracking-tight font-display print-dark-text">
              {bill.resort?.name || 'Celestial 360 Luxury Resort & Spa'}
            </h2>
            <p className="text-[11px] text-slate-400 print-muted-text mt-0.5">
              {bill.resort?.address || '108 Coastal Ocean Boulevard, South Goa, India'}
            </p>
            <p className="text-[10px] text-slate-500 font-mono print-muted-text">
              Tel: {bill.resort?.phone || '+91 832 287 9000'}
            </p>
          </div>

          <div className="pt-2 flex items-center justify-center gap-2">
            <Badge variant="outline" className="text-emerald-400 border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
              <CheckCircle2 className="h-3 w-3 mr-1 inline" />
              {bill.paymentStatus || 'PAID / SETTLED'}
            </Badge>
            <span className="text-[11px] text-slate-400 font-mono print-muted-text">
              Folio #{bill.invoiceNumber}
            </span>
          </div>
        </div>

        {/* 2. Guest & Stay Information Banner */}
        <div className="bg-slate-800/50 p-3.5 rounded-2xl border border-slate-700/60 print-bg-light print-border space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-slate-400 text-[10px] font-semibold uppercase tracking-wider print-muted-text">Guest Name</span>
            <span className="font-bold text-white text-xs print-dark-text">
              {bill.guest ? `${bill.guest.firstName} ${bill.guest.lastName}` : 'Valued Guest'}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-400 text-[10px] font-semibold uppercase tracking-wider print-muted-text">Room &amp; Suite</span>
            <span className="font-semibold text-white text-xs print-dark-text">
              Room {bill.room?.number || '302'} ({bill.room?.type || 'Suite'})
            </span>
          </div>

          <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-700/40 print-border">
            <span className="text-slate-400 print-muted-text">Dates:</span>
            <span className="font-mono text-slate-300 print-dark-text">
              {bill.stay?.checkIn ? new Date(bill.stay.checkIn).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }) : 'Arrival'}
              {' → '}
              {bill.stay?.checkOut ? new Date(bill.stay.checkOut).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Departure'}
            </span>
          </div>
        </div>

        {/* 3. Itemized Charges (Mobile Stacked List) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-[10px] uppercase font-bold text-slate-400 tracking-wider print-muted-text">
            <span>Itemized Services</span>
            <span>Amount</span>
          </div>

          <div className="space-y-2.5">
            {bill.lineItems?.map((item, idx) => {
              const isDining = item.category === 'FOOD_AND_BEVERAGE';
              const isTransport = item.category === 'TRANSPORTATION';
              const isSpa = item.category === 'SPA_AND_WELLNESS';
              const isExp = item.category === 'RESORT_EXPERIENCES';
              const isRoom = item.category === 'ROOM_ACCOMMODATION';

              return (
                <div 
                  key={item.id || idx}
                  className="p-3.5 rounded-2xl bg-slate-800/30 border border-slate-800 hover:border-slate-700/70 transition-colors print-border space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider print-border ${
                          isDining ? 'bg-amber-500/10 text-amber-300 border border-amber-500/30' :
                          isTransport ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/30' :
                          isSpa ? 'bg-purple-500/10 text-purple-300 border border-purple-500/30' :
                          isExp ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30' :
                          isRoom ? 'bg-indigo-500/10 text-indigo-300 border border-indigo-500/30' :
                          'bg-slate-800 text-slate-400 border border-slate-700/50'
                        }`}>
                          {item.category?.replace(/_/g, ' ') || 'SERVICE'}
                        </span>

                        {item.date && item.date !== 'Complimentary' && (
                          <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1 bg-slate-800/60 px-2 py-0.5 rounded-md border border-slate-700/40 print-muted-text">
                            <Clock className="h-3 w-3 text-slate-500" />
                            Ordered: {item.date}
                          </span>
                        )}
                      </div>

                      <p className="font-semibold text-white text-xs print-dark-text leading-tight">
                        {item.description}
                      </p>

                      {item.details && (
                        <p className="text-[10px] text-slate-400 print-muted-text">
                          {item.details}
                        </p>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <span className="font-bold text-white font-mono text-xs print-dark-text">
                        {item.amount === 0 ? '₹0.00' : formatCurrency(item.amount)}
                      </span>
                      {item.quantity > 1 && (
                        <p className="text-[10px] text-slate-400 font-mono print-muted-text">
                          {item.quantity} × {formatCurrency(item.unitPrice)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 4. Financial Calculations & Summary */}
        <div className="space-y-2 pt-3 border-t border-slate-800 print-border">
          <div className="flex justify-between text-slate-400 print-muted-text">
            <span>Accommodation Subtotal:</span>
            <span className="font-mono text-white print-dark-text">{formatCurrency(subtotal)}</span>
          </div>

          <div className="flex justify-between text-slate-400 print-muted-text">
            <span>Resort Service Charge ({Math.round((bill.serviceChargeRate || 0.10) * 100)}%):</span>
            <span className="font-mono text-white print-dark-text">{formatCurrency(serviceCharge)}</span>
          </div>

          <div className="flex justify-between text-slate-400 print-muted-text">
            <span>{bill.taxLabel || 'GST (18%)'}:</span>
            <span className="font-mono text-white print-dark-text">{formatCurrency(tax)}</span>
          </div>

          {currentTip > 0 && (
            <div className="flex justify-between text-amber-400 font-semibold print-dark-text">
              <span>Hospitality Tip:</span>
              <span className="font-mono">{formatCurrency(currentTip)}</span>
            </div>
          )}

          <div className="flex justify-between items-baseline text-sm font-bold text-white border-t border-slate-800 pt-2.5 print-border print-dark-text">
            <span>Grand Total Paid:</span>
            <span className="font-mono text-emerald-400 text-base print-dark-text">
              {formatCurrency(grandTotal)}
            </span>
          </div>
        </div>

        {/* 5. Mobile Folio Footer */}
        <div className="text-center pt-4 border-t border-slate-800 print-border space-y-1">
          <p className="text-[10px] text-slate-400 leading-relaxed print-muted-text">
            {bill.notes || 'Thank you for vacationing at Celestial Resort. All charges settled upon departure inspection.'}
          </p>
          <p className="text-[10px] font-semibold text-amber-400/90 font-display print-dark-text">
            ✦ CELESTIAL RESORT &amp; SPA ✦
          </p>
        </div>
      </div>
    </div>
  );
}
