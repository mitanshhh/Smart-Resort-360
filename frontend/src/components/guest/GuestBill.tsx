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
  Download,
  Loader2,
  ShieldCheck,
  FileCheck
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { GuestBillData } from '@/types';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

interface GuestBillProps {
  bill: GuestBillData;
  onTipChange?: (newTip: number) => Promise<void>;
  allowTipEditing?: boolean;
  theme?: 'dark' | 'resort';
}

export default function GuestBill({ 
  bill, 
  onTipChange, 
  allowTipEditing = true,
  theme = 'dark' 
}: GuestBillProps) {
  const [currentTip, setCurrentTip] = React.useState<number>(bill.tip || 0);
  const [selectedTipPreset, setSelectedTipPreset] = React.useState<string>(
    bill.tip > 0 ? 'custom' : 'none'
  );
  const [customTipInput, setCustomTipInput] = React.useState<string>(
    bill.tip > 0 ? String(bill.tip) : ''
  );
  const [isUpdatingTip, setIsUpdatingTip] = React.useState<boolean>(false);
  const [tipSavedNotice, setTipSavedNotice] = React.useState<boolean>(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = React.useState<boolean>(false);

  // Hidden pristine A4 ref for PDF capture
  const a4TemplateRef = React.useRef<HTMLDivElement>(null);

  const isResortTheme = theme === 'resort';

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

  const handleDownloadPdf = async () => {
    if (!a4TemplateRef.current) return;
    setIsGeneratingPdf(true);

    try {
      // Temporarily reveal the A4 template container offscreen for html2canvas
      const el = a4TemplateRef.current;
      el.style.display = 'block';
      el.style.position = 'absolute';
      el.style.left = '-9999px';
      el.style.top = '0px';

      const canvas = await html2canvas(el, {
        scale: 2, // High resolution (300 DPI equivalence)
        useCORS: true,
        logging: false,
        backgroundColor: '#FFFFFF',
        windowWidth: 800,
      });

      // Hide template container again
      el.style.display = 'none';

      const imgData = canvas.toDataURL('image/jpeg', 0.98);
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const pdfWidth = 210;
      const pdfHeight = 297;
      const imgWidth = pdfWidth;
      const imgHeight = (canvas.height * pdfWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
      heightLeft -= pdfHeight;

      while (heightLeft > 5) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, position, imgWidth, imgHeight);
        heightLeft -= pdfHeight;
      }

      const filename = `Tax_Invoice_${bill.invoiceNumber || 'Folio'}_${bill.guest?.lastName || 'Guest'}.pdf`;
      pdf.save(filename);
    } catch (err) {
      console.error('PDF export error:', err);
      window.print();
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const formatCurrency = (val: number) => {
    return `₹${val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const getCategoryBadge = (category: string) => {
    if (isResortTheme) {
      switch (category) {
        case 'ROOM_ACCOMMODATION':
          return <Badge variant="outline" className="bg-[#16824B]/10 text-[#16824B] border-[#16824B]/30 text-[10px]">Room Suite</Badge>;
        case 'FOOD_AND_BEVERAGE':
          return <Badge variant="outline" className="bg-[#C89B3C]/10 text-[#C89B3C] border-[#C89B3C]/30 text-[10px]">In-Room Dining</Badge>;
        case 'SPA_AND_WELLNESS':
          return <Badge variant="outline" className="bg-purple-600/10 text-purple-700 border-purple-300 text-[10px]">Spa & Wellness</Badge>;
        case 'TRANSPORTATION':
          return <Badge variant="outline" className="bg-blue-600/10 text-blue-700 border-blue-300 text-[10px]">Transport</Badge>;
        default:
          return <Badge variant="outline" className="bg-slate-200 text-slate-700 border-slate-300 text-[10px]">Amenity</Badge>;
      }
    }

    switch (category) {
      case 'ROOM_ACCOMMODATION':
        return <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/30 text-[10px]">Room Suite</Badge>;
      case 'FOOD_AND_BEVERAGE':
        return <Badge variant="outline" className="bg-amber-500/10 text-amber-400 border-amber-500/30 text-[10px]">In-Room Dining</Badge>;
      case 'SPA_AND_WELLNESS':
        return <Badge variant="outline" className="bg-purple-500/10 text-purple-400 border-purple-500/30 text-[10px]">Spa & Wellness</Badge>;
      case 'TRANSPORTATION':
        return <Badge variant="outline" className="bg-blue-500/10 text-blue-400 border-blue-500/30 text-[10px]">Transport</Badge>;
      case 'RESORT_EXPERIENCES':
        return <Badge variant="outline" className="bg-teal-500/10 text-teal-400 border-teal-500/30 text-[10px]">Experience</Badge>;
      default:
        return <Badge variant="outline" className="bg-slate-500/10 text-slate-400 border-slate-500/30 text-[10px]">Amenity</Badge>;
    }
  };

  return (
    <>
      {/* Global CSS for Clean Browser Printing */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 10mm 12mm;
          }
          body * {
            visibility: hidden !important;
          }
          #printable-a4-folio, #printable-a4-folio * {
            visibility: visible !important;
          }
          #printable-a4-folio {
            display: block !important;
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            color: #14213D !important;
            box-shadow: none !important;
            border: none !important;
          }
          .print\\:hidden {
            display: none !important;
          }
        }
      `}</style>

      {/* Screen UI Display Container */}
      <div className={`w-full max-w-xl mx-auto space-y-4 font-sans ${isResortTheme ? 'text-[#14213D]' : 'text-slate-100'}`}>
        {/* On-screen Modal Card */}
        <div 
          className={`rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-xl ${
            isResortTheme 
              ? 'bg-[#FDFBF7] border border-[#E2D9C8] text-[#14213D]' 
              : 'bg-slate-900 border border-slate-800 shadow-2xl shadow-slate-950 text-slate-100'
          }`}
        >
          {/* Top Decorative Glow */}
          <div className={`absolute top-0 left-0 right-0 h-1.5 ${
            isResortTheme 
              ? 'bg-gradient-to-r from-[#C89B3C] via-[#16824B] to-[#14213D]' 
              : 'bg-gradient-to-r from-emerald-500 via-teal-400 to-amber-400'
          }`} />

          {/* Header Section */}
          <div className={`flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b ${
            isResortTheme ? 'border-[#E2D9C8]' : 'border-slate-800'
          }`}>
            <div>
              <div className="flex items-center gap-2">
                <Building2 className={`h-6 w-6 ${isResortTheme ? 'text-[#C89B3C]' : 'text-emerald-400'}`} />
                <h1 className={`text-xl font-bold tracking-tight ${isResortTheme ? 'text-[#14213D]' : 'text-white'}`}>
                  {bill.resort?.name || 'Celestial Resort & Spa'}
                </h1>
              </div>
              <p className={`text-xs mt-1 ${isResortTheme ? 'text-slate-600' : 'text-slate-400'}`}>
                {bill.resort?.address || '108 Coastal Ocean Drive, Goa'}
              </p>
              <p className={`text-xs ${isResortTheme ? 'text-slate-600' : 'text-slate-400'}`}>
                Phone: {bill.resort?.phone || '+91 832 987 6543'} &bull; Email: {bill.resort?.email || 'concierge@celestialresort.com'}
              </p>
            </div>

            <div className="sm:text-right space-y-1">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                isResortTheme 
                  ? 'bg-[#16824B]/10 text-[#16824B] border border-[#16824B]/20' 
                  : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
              }`}>
                <CheckCircle2 className="h-3.5 w-3.5" />
                {bill.paymentStatus || 'PAID'}
              </span>
              <p className={`text-xs font-mono font-bold pt-1 ${isResortTheme ? 'text-[#14213D]' : 'text-slate-300'}`}>
                {bill.invoiceNumber}
              </p>
              <p className={`text-[11px] ${isResortTheme ? 'text-slate-500' : 'text-slate-400'}`}>
                Date: {bill.generatedAt ? new Date(bill.generatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Today'}
              </p>
            </div>
          </div>

          {/* Guest & Stay Meta Grid */}
          <div className={`grid grid-cols-2 sm:grid-cols-3 gap-3 py-5 border-b text-xs ${
            isResortTheme ? 'border-[#E2D9C8]' : 'border-slate-800'
          }`}>
            <div>
              <span className={`text-[10px] uppercase font-bold flex items-center gap-1 ${
                isResortTheme ? 'text-slate-500' : 'text-slate-400'
              }`}>
                <User className="h-3 w-3" /> Guest Name
              </span>
              <p className={`font-semibold mt-0.5 ${isResortTheme ? 'text-[#14213D]' : 'text-white'}`}>
                {bill.guest?.firstName || 'Valued'} {bill.guest?.lastName || 'Guest'}
              </p>
            </div>

            <div>
              <span className={`text-[10px] uppercase font-bold flex items-center gap-1 ${
                isResortTheme ? 'text-slate-500' : 'text-slate-400'
              }`}>
                <DoorOpen className="h-3 w-3" /> Suite / Room
              </span>
              <p className={`font-semibold mt-0.5 ${isResortTheme ? 'text-[#14213D]' : 'text-white'}`}>
                Room #{bill.room?.number || '101'} ({bill.room?.type || 'DELUXE'})
              </p>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <span className={`text-[10px] uppercase font-bold flex items-center gap-1 ${
                isResortTheme ? 'text-slate-500' : 'text-slate-400'
              }`}>
                <Calendar className="h-3 w-3" /> Stay Duration
              </span>
              <p className={`font-medium mt-0.5 ${isResortTheme ? 'text-slate-700' : 'text-slate-300'}`}>
                {bill.stay?.checkIn ? new Date(bill.stay.checkIn).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }) : 'Check-in'} - {bill.stay?.checkOut ? new Date(bill.stay.checkOut).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }) : 'Check-out'}
              </p>
            </div>
          </div>

          {/* Itemized Line Items Table */}
          <div className="py-6 space-y-3">
            <h2 className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
              isResortTheme ? 'text-[#14213D]' : 'text-slate-400'
            }`}>
              <Receipt className={`h-4 w-4 ${isResortTheme ? 'text-[#C89B3C]' : 'text-emerald-400'}`} />
              Itemized Folio Charges
            </h2>

            <div className={`divide-y ${isResortTheme ? 'divide-[#E2D9C8]' : 'divide-slate-800/80'}`}>
              {bill.lineItems && bill.lineItems.length > 0 ? (
                bill.lineItems.map((item, idx) => (
                  <div key={item.id || idx} className="py-3 flex items-start justify-between gap-3 text-xs">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`font-semibold ${isResortTheme ? 'text-[#14213D]' : 'text-white'}`}>
                          {item.description}
                        </span>
                        {getCategoryBadge(item.category)}
                      </div>
                      {item.details && (
                        <p className={`text-[11px] ${isResortTheme ? 'text-slate-600' : 'text-slate-400'}`}>
                          {item.details}
                        </p>
                      )}
                      {item.date && (
                        <p className={`text-[10px] ${isResortTheme ? 'text-slate-500' : 'text-slate-400'}`}>
                          {item.date}
                        </p>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <p className={`font-semibold ${isResortTheme ? 'text-[#14213D]' : 'text-white'}`}>
                        {formatCurrency(item.amount)}
                      </p>
                      {item.quantity > 1 && (
                        <p className={`text-[10px] ${isResortTheme ? 'text-slate-500' : 'text-slate-400'}`}>
                          {item.quantity} x {formatCurrency(item.unitPrice)}
                        </p>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <p className={`text-xs py-4 text-center ${isResortTheme ? 'text-slate-500' : 'text-slate-400'}`}>
                  No line items found for this stay.
                </p>
              )}
            </div>
          </div>

          {/* Financial Totals Breakdown */}
          <div className={`pt-4 border-t space-y-2 text-xs ${
            isResortTheme ? 'border-[#E2D9C8]' : 'border-slate-800'
          }`}>
            <div className={`flex items-center justify-between ${
              isResortTheme ? 'text-slate-600' : 'text-slate-400'
            }`}>
              <span>Subtotal</span>
              <span className={`font-medium ${isResortTheme ? 'text-[#14213D]' : 'text-slate-200'}`}>
                {formatCurrency(subtotal)}
              </span>
            </div>

            <div className={`flex items-center justify-between ${
              isResortTheme ? 'text-slate-600' : 'text-slate-400'
            }`}>
              <span>Resort Service Charge ({Math.round((bill.serviceChargeRate || 0.1) * 100)}%)</span>
              <span className={`font-medium ${isResortTheme ? 'text-[#14213D]' : 'text-slate-200'}`}>
                {formatCurrency(serviceCharge)}
              </span>
            </div>

            <div className={`flex items-center justify-between ${
              isResortTheme ? 'text-slate-600' : 'text-slate-400'
            }`}>
              <span>{bill.taxLabel || 'GST / Resort Tax (18%)'}</span>
              <span className={`font-medium ${isResortTheme ? 'text-[#14213D]' : 'text-slate-200'}`}>
                {formatCurrency(tax)}
              </span>
            </div>

            {currentTip > 0 && (
              <div className={`flex items-center justify-between font-medium ${
                isResortTheme ? 'text-[#C89B3C]' : 'text-amber-400'
              }`}>
                <span>Staff Appreciation & Gratuity</span>
                <span>{formatCurrency(currentTip)}</span>
              </div>
            )}

            <div className={`pt-3 border-t flex items-center justify-between text-base font-bold ${
              isResortTheme ? 'border-[#E2D9C8] text-[#14213D]' : 'border-slate-800 text-white'
            }`}>
              <span>Grand Total Amount</span>
              <span className={isResortTheme ? 'text-[#C89B3C] font-extrabold text-lg' : 'text-emerald-400'}>
                {formatCurrency(grandTotal)}
              </span>
            </div>
          </div>

          {/* Footer Notes */}
          {bill.notes && (
            <div className={`mt-6 p-3 rounded-2xl text-[11px] ${
              isResortTheme 
                ? 'bg-[#F7F3E9] border border-[#E2D9C8] text-slate-700' 
                : 'bg-slate-950/60 border border-slate-800 text-slate-400'
            }`}>
              <p className="font-medium">{bill.notes}</p>
            </div>
          )}
        </div>

        {/* Staff Tip Selector & Action Bar */}
        <div className={`rounded-3xl p-5 space-y-4 print:hidden ${
          isResortTheme 
            ? 'bg-[#FDFBF7] border border-[#E2D9C8] text-[#14213D] shadow-md' 
            : 'bg-slate-900 border border-slate-800 text-slate-100'
        }`}>
          {allowTipEditing && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                  isResortTheme ? 'text-[#14213D]' : 'text-slate-300'
                }`}>
                  <Heart className="h-4 w-4 text-rose-500" />
                  Staff Appreciation Gratuity
                </span>
                {tipSavedNotice && (
                  <span className={`text-[11px] font-medium flex items-center gap-1 animate-pulse ${
                    isResortTheme ? 'text-[#16824B]' : 'text-emerald-400'
                  }`}>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Tip updated
                  </span>
                )}
              </div>

              <div className="grid grid-cols-5 gap-1.5">
                {tipPresets.map((preset) => (
                  <Button
                    key={preset.id}
                    variant={selectedTipPreset === preset.id ? 'default' : 'outline'}
                    size="sm"
                    disabled={isUpdatingTip}
                    onClick={() => {
                      if (preset.id === 'custom') {
                        setSelectedTipPreset('custom');
                      } else if (preset.amount !== null) {
                        handleApplyTip(preset.amount, preset.id);
                      }
                    }}
                    className={`text-xs rounded-xl font-medium transition-all ${
                      selectedTipPreset === preset.id
                        ? isResortTheme
                          ? 'bg-[#14213D] hover:bg-[#1A2E56] text-white border-[#14213D]'
                          : 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500'
                        : isResortTheme
                          ? 'border-[#E2D9C8] hover:bg-[#F7F3E9] text-[#14213D]'
                          : 'border-slate-800 hover:bg-slate-800 text-slate-300'
                    }`}
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>

              {selectedTipPreset === 'custom' && (
                <div className="flex items-center gap-2 pt-1">
                  <div className="relative flex-1">
                    <span className={`absolute left-3 top-2.5 text-xs font-bold ${
                      isResortTheme ? 'text-slate-500' : 'text-slate-400'
                    }`}>₹</span>
                    <input
                      type="number"
                      value={customTipInput}
                      onChange={(e) => setCustomTipInput(e.target.value)}
                      onBlur={handleCustomTipBlur}
                      placeholder="Enter custom tip amount"
                      className={`w-full border rounded-xl pl-7 pr-3 py-2 text-xs placeholder:text-slate-400 focus:outline-none ${
                        isResortTheme
                          ? 'bg-white border-[#E2D9C8] text-[#14213D] focus:border-[#C89B3C]'
                          : 'bg-slate-950 border-slate-800 text-white focus:border-emerald-500'
                      }`}
                    />
                  </div>
                  <Button
                    size="sm"
                    onClick={handleCustomTipBlur}
                    disabled={isUpdatingTip}
                    className={`rounded-xl text-xs text-white ${
                      isResortTheme ? 'bg-[#14213D] hover:bg-[#1A2E56]' : 'bg-emerald-600 hover:bg-emerald-500'
                    }`}
                  >
                    Apply Tip
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className={`flex items-center justify-between pt-2 border-t ${
            isResortTheme ? 'border-[#E2D9C8]' : 'border-slate-800/80'
          }`}>
            <p className={`text-[11px] ${isResortTheme ? 'text-slate-500' : 'text-slate-400'}`}>
              Need bill modifications? Contact Concierge Front Desk.
            </p>
            <div className="flex items-center gap-2">
              <Button
                onClick={handleDownloadPdf}
                disabled={isGeneratingPdf}
                size="sm"
                className={`rounded-xl text-xs gap-1.5 font-semibold text-white transition-all ${
                  isResortTheme
                    ? 'bg-[#C89B3C] hover:bg-[#B08732] shadow-sm'
                    : 'bg-emerald-600 hover:bg-emerald-500 shadow-md'
                }`}
              >
                {isGeneratingPdf ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Generating PDF...
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5" />
                    Download PDF
                  </>
                )}
              </Button>
              <Button
                onClick={handlePrint}
                variant="outline"
                size="sm"
                className={`rounded-xl text-xs gap-1.5 ${
                  isResortTheme
                    ? 'border-[#E2D9C8] text-[#14213D] hover:bg-[#F7F3E9]'
                    : 'border-slate-700 text-slate-200 hover:bg-slate-800'
                }`}
              >
                <Printer className={`h-3.5 w-3.5 ${isResortTheme ? 'text-[#14213D]' : 'text-emerald-400'}`} />
                Print
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* 
        PRISTINE 1:1 A4 TAX INVOICE TEMPLATE
        Used for both jsPDF Download (via html2canvas) and Browser Printing (via #printable-a4-folio)
      */}
      <div 
        id="printable-a4-folio"
        ref={a4TemplateRef}
        style={{ display: 'none', width: '794px', background: '#FFFFFF' }}
        className="p-10 text-[#14213D] font-sans border-t-8 border-[#C89B3C] box-border"
      >
        {/* Brand Letterhead Header */}
        <div className="flex items-start justify-between pb-6 border-b-2 border-[#C89B3C]">
          <div className="space-y-1 max-w-[65%]">
            <div className="flex items-center gap-3">
              {bill.resort?.logoUrl ? (
                <img 
                  src={bill.resort.logoUrl} 
                  alt="Resort Logo" 
                  className="h-12 w-auto max-w-[120px] object-contain"
                  onError={(e) => {
                    // Fallback to building icon if image URL fails
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
              ) : (
                <div className="w-10 h-10 rounded-xl bg-[#F8F5EE] flex items-center justify-center border border-[#C89B3C]/30 text-[#C89B3C]">
                  <Building2 className="h-6 w-6 text-[#C89B3C]" />
                </div>
              )}
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-[#14213D] font-serif uppercase leading-tight">
                  {bill.resort?.name || 'Grand Paradise Resort'}
                </h1>
                <p className="text-[11px] font-semibold text-[#C89B3C]">
                  {bill.resort?.legalEntityName || 'Grand Paradise Hospitality Pvt Ltd'}
                </p>
              </div>
            </div>
            
            <p className="text-xs text-[#556379] pt-1 leading-snug">
              {bill.resort?.address || '123 Paradise Beach, Tropical Bay'}
            </p>
            <p className="text-xs text-[#556379]">
              Phone: {bill.resort?.phone || '+1-800-PARADISE'} &bull; Email: {bill.resort?.email || 'concierge@paradiseresort.com'}
              {bill.resort?.website ? ` • Web: ${bill.resort.website}` : ''}
            </p>
            
            {/* Indian GST / Legal Accreditation Metadata */}
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-[#14213D] font-mono pt-2 bg-[#F9F8F5] p-2 rounded-lg border border-[#E2D9C8]">
              <span><strong>GSTIN:</strong> {bill.resort?.gstNumber || '30AABCC1234D1Z5'}</span>
              <span><strong>PAN:</strong> {bill.resort?.panNumber || 'AABCC1234D'}</span>
              <span><strong>FSSAI Lic:</strong> {bill.resort?.fssaiNumber || '10020021000123'}</span>
              <span><strong>SAC:</strong> {bill.resort?.sacCode || '996311'} / {bill.resort?.sacCodeDining || '996331'}</span>
            </div>
          </div>

          <div className="text-right space-y-1.5">
            <div className="inline-block bg-[#E8F7EF] text-[#16824B] border border-[#16824B]/30 px-3 py-1 rounded-md text-xs font-extrabold tracking-wider uppercase">
              {bill.paymentStatus || 'OFFICIAL TAX INVOICE — PAID'}
            </div>
            <h2 className="text-sm font-mono font-bold text-[#14213D] pt-2">
              INVOICE #: {bill.invoiceNumber}
            </h2>
            <p className="text-xs text-[#556379]">
              Invoice Date: {bill.generatedAt ? new Date(bill.generatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Today'}
            </p>
            <p className="text-[10px] text-[#7E8B9E] font-mono">
              Original for Recipient (Guest)
            </p>
          </div>
        </div>

        {/* Guest & Stay Metadata Card */}
        <div className="my-6 p-4 rounded-xl bg-[#FAF9F5] border border-[#E2D9C8] grid grid-cols-3 gap-4 text-xs">
          <div>
            <span className="text-[10px] uppercase font-bold text-[#7E8B9E] tracking-wider block mb-1">
              GUEST DETAILS
            </span>
            <p className="font-bold text-[#14213D] text-sm">
              {bill.guest?.firstName || 'Valued'} {bill.guest?.lastName || 'Guest'}
            </p>
            <p className="text-[11px] text-[#556379] font-mono">{bill.guest?.phone || ''}</p>
            <p className="text-[11px] text-[#556379]">{bill.guest?.email || ''}</p>
          </div>

          <div>
            <span className="text-[10px] uppercase font-bold text-[#7E8B9E] tracking-wider block mb-1">
              ACCOMMODATION
            </span>
            <p className="font-bold text-[#14213D] text-sm">
              Room #{bill.room?.number || '101'}
            </p>
            <p className="text-[11px] text-[#556379]">Category: {bill.room?.type || 'DELUXE'} Suite</p>
          </div>

          <div>
            <span className="text-[10px] uppercase font-bold text-[#7E8B9E] tracking-wider block mb-1">
              STAY DURATION
            </span>
            <p className="font-semibold text-[#14213D]">
              Check-In: {bill.stay?.checkIn ? new Date(bill.stay.checkIn).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Check-In'}
            </p>
            <p className="font-semibold text-[#14213D]">
              Check-Out: {bill.stay?.checkOut ? new Date(bill.stay.checkOut).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Check-Out'}
            </p>
          </div>
        </div>

        {/* Itemized Folio Table */}
        <div className="my-6">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#14213D] text-white uppercase text-[10px] tracking-wider font-bold">
                <th className="p-3 rounded-tl-lg">Sl.</th>
                <th className="p-3">Description & Service Items</th>
                <th className="p-3">Category</th>
                <th className="p-3 text-center">Qty</th>
                <th className="p-3 text-right">Unit Price (₹)</th>
                <th className="p-3 text-right rounded-tr-lg">Amount (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2D9C8] border-b border-[#E2D9C8]">
              {bill.lineItems && bill.lineItems.length > 0 ? (
                bill.lineItems.map((item, idx) => (
                  <tr key={item.id || idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#FAF9F5]'}>
                    <td className="p-3 text-[#7E8B9E] font-mono">{idx + 1}</td>
                    <td className="p-3 font-semibold text-[#14213D]">
                      {item.description}
                      {item.details && (
                        <p className="text-[10px] font-normal text-[#556379] mt-0.5">{item.details}</p>
                      )}
                    </td>
                    <td className="p-3 text-[#556379] text-[11px]">{item.category?.replace(/_/g, ' ')}</td>
                    <td className="p-3 text-center font-mono">{item.quantity || 1}</td>
                    <td className="p-3 text-right font-mono">{formatCurrency(item.unitPrice || item.amount)}</td>
                    <td className="p-3 text-right font-mono font-bold text-[#14213D]">{formatCurrency(item.amount)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-[#7E8B9E]">
                    No line items recorded for this stay.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Financial Summary & Totals Box */}
        <div className="flex items-start justify-between pt-4 border-t border-[#E2D9C8]">
          <div className="w-1/2 space-y-2 text-xs pr-6">
            <div className="p-3 rounded-lg bg-[#FAF9F5] border border-[#E2D9C8] space-y-1">
              <p className="font-bold text-[#14213D] uppercase text-[10px] tracking-wider">Payment & Tax Information</p>
              <p className="text-[11px] text-[#556379]">Payment Mode: Integrated Room Folio Charge</p>
              <p className="text-[11px] text-[#556379]">Tax Type: Integrated GST (18%) + Resort Service Fee (10%)</p>
              <p className="text-[11px] text-[#556379]">Status: Fully Settled &amp; Verified</p>
            </div>
            {bill.notes && (
              <p className="text-[11px] text-[#556379] italic pt-1">&quot;{bill.notes}&quot;</p>
            )}
          </div>

          <div className="w-1/2 space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b border-gray-200 text-[#556379]">
              <span>Subtotal</span>
              <span className="font-mono font-semibold text-[#14213D]">{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-gray-200 text-[#556379]">
              <span>Resort Service Charge ({Math.round((bill.serviceChargeRate || 0.1) * 100)}%)</span>
              <span className="font-mono font-semibold text-[#14213D]">{formatCurrency(serviceCharge)}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-gray-200 text-[#556379]">
              <span>{bill.taxLabel || 'GST / Resort Tax (18%)'}</span>
              <span className="font-mono font-semibold text-[#14213D]">{formatCurrency(tax)}</span>
            </div>
            {currentTip > 0 && (
              <div className="flex justify-between py-1 border-b border-gray-200 text-[#C89B3C] font-semibold">
                <span>Staff Gratuity</span>
                <span className="font-mono">{formatCurrency(currentTip)}</span>
              </div>
            )}
            <div className="flex justify-between py-2 border-t-2 border-[#14213D] text-sm font-extrabold text-[#14213D] pt-2">
              <span>GRAND TOTAL AMOUNT</span>
              <span className="font-mono text-[#C89B3C] text-base">{formatCurrency(grandTotal)}</span>
            </div>
          </div>
        </div>

        {/* Footer & Signature Authorization */}
        <div className="mt-12 pt-6 border-t border-[#E2D9C8] flex items-end justify-between text-xs text-[#7E8B9E]">
          <div className="space-y-1">
            <p className="font-semibold text-[#14213D]">{bill.resort?.legalEntityName || bill.resort?.name || 'Grand Paradise Resort'} &bull; Accounts &amp; Billing Dept</p>
            <p className="text-[10px]">Thank you for your stay! This is a valid computer-generated legal tax invoice.</p>
          </div>
          <div className="text-right space-y-6">
            <div className="border-b border-[#14213D] w-48 ml-auto"></div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#14213D]">Authorized Signatory</p>
          </div>
        </div>
      </div>
    </>
  );
}
