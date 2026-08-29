'use client';

import * as React from 'react';
import { 
  Utensils, 
  Package, 
  AlertTriangle, 
  CheckCircle2, 
  RefreshCw, 
  Calendar, 
  Sparkles, 
  DollarSign, 
  ArrowUpRight, 
  Truck, 
  Clock, 
  ShieldAlert, 
  Coffee,
  Plus
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { InventoryIntelligenceMetrics, FBInventoryItem, FBItemCategory } from '@/lib/ai/inventory-optimizer';

export default function AdminInventoryPage() {
  const [data, setData] = React.useState<InventoryIntelligenceMetrics | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [selectedCategory, setSelectedCategory] = React.useState<string>('ALL');
  const [restockingId, setRestockingId] = React.useState<string | null>(null);
  const [successNotice, setSuccessNotice] = React.useState<string | null>(null);

  const fetchInventory = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/inventory');
      const json = await res.json();
      if (json.success && json.data) {
        setData(json.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchInventory();
  }, []);

  const handleRestock = async (item: FBInventoryItem) => {
    setRestockingId(item.id);
    setSuccessNotice(null);
    const orderQty = item.recommendedRestockQty > 0 ? item.recommendedRestockQty : item.minSafetyStock;

    try {
      const res = await fetch('/api/admin/inventory/restock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId: item.id, quantity: orderQty }),
      });
      const json = await res.json();
      if (json.success) {
        setSuccessNotice(`Successfully received shipment of ${orderQty} ${item.unit} for ${item.name}!`);
        await fetchInventory();
        setTimeout(() => setSuccessNotice(null), 5000);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setRestockingId(null);
    }
  };

  const filteredItems = data?.items.filter(i => {
    if (selectedCategory === 'ALL') return true;
    return i.category === selectedCategory;
  }) || [];

  const highRiskItems = data?.items.filter(i => i.spoilageRisk === 'HIGH_SPOILAGE_RISK') || [];

  return (
    <div className="space-y-8 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-amber-500/10 text-amber-400 border border-amber-500/20">
              Procurement & Sustainability
            </span>
            <span className="text-xs text-slate-400 flex items-center gap-1">
              <Package className="h-3 w-3 text-emerald-400" /> 30-Day Monthly Replenishment Forecaster
            </span>
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight font-display mt-1">
            F&B Inventory & Monthly Restocking Optimization
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Calculates 30-day consumable demand, Economic Order Quantity (EOQ), and automated shelf-life expiration alerts to minimize food waste.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchInventory}
            disabled={loading}
            className="rounded-xl border-slate-700 text-slate-200 gap-2 text-xs hover:bg-slate-800"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Sync Stock
          </Button>
        </div>
      </div>

      {/* Success Notice */}
      {successNotice && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between animate-in fade-in duration-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>{successNotice}</span>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setSuccessNotice(null)} className="h-6 text-xs text-emerald-400">
            Dismiss
          </Button>
        </div>
      )}

      {/* Top Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Card className="border-slate-800 bg-slate-900/90 shadow-xl backdrop-blur-sm">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Total Inventory Value
              </span>
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                <DollarSign className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold text-white font-display">
                ₹{data?.totalInventoryValueINR.toLocaleString('en-IN') || 0}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Current Kitchen & Bar Assets
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-800 bg-slate-900/90 shadow-xl backdrop-blur-sm">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                30-Day Restock Budget
              </span>
              <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
                <Truck className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold text-blue-300 font-display">
                ₹{data?.totalMonthlyProcurementBudgetINR.toLocaleString('en-IN') || 0}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Based on ~{data?.projected30DayGuestCount || 0} guest-days
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-800 bg-slate-900/90 shadow-xl backdrop-blur-sm">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Reorder Point Alerts
              </span>
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
                <AlertTriangle className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <div className="text-2xl font-bold text-amber-400 font-display">
                {data?.criticalLowStockItemsCount || 0} items
              </div>
              <span className="text-xs text-slate-400">Below Safety Stock</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-800 bg-slate-900/90 shadow-xl backdrop-blur-sm">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Potential Spoilage Risk
              </span>
              <div className="w-8 h-8 rounded-lg bg-red-500/10 text-red-400 flex items-center justify-center">
                <ShieldAlert className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold text-red-400 font-display">
                ₹{data?.potentialSpoilageLossINR.toLocaleString('en-IN') || 0}
              </div>
              <div className="text-[11px] text-red-300/80 mt-0.5 font-medium">
                {data?.itemsAtSpoilageRiskCount || 0} batches expiring &lt; 5 days
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Proactive Kitchen Spoilage Mitigation Alerts */}
      {highRiskItems.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-red-400" />
            <span>Active Shelf-Life & Spoilage Prevention Alerts</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {highRiskItems.map(item => (
              <div key={item.id} className="p-4 rounded-2xl bg-gradient-to-r from-red-950/40 via-slate-900 to-slate-900 border border-red-500/30 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-sm">{item.name}</span>
                  <Badge className="bg-red-500/20 text-red-300 border-red-500/30 text-[10px]">
                    Expires in {item.daysToExpiry} days
                  </Badge>
                </div>
                <p className="text-slate-300 text-[11px] leading-relaxed">
                  {item.spoilageWarning}
                </p>
                <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 text-emerald-400 text-[11px] font-medium flex items-center gap-2">
                  <Sparkles className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{item.kitchenMitigationAction}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Category Tabs & Inventory Catalog Table */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white font-display">
              F&B Consumables & Monthly Replenishment Planner
            </h2>
            <p className="text-xs text-slate-400">
              Grounded in resort batch expiry dates and monthly forecast consumption.
            </p>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
            {['ALL', 'DAIRY', 'PROTEINS', 'BEVERAGES', 'STAPLES', 'PRODUCE'].map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedCategory === cat
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                    : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <Card className="border-slate-800 bg-slate-900/90 shadow-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/60 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4 font-semibold">Item & Batch</th>
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-4 font-semibold">Current Stock vs ROP</th>
                  <th className="py-3 px-4 font-semibold">Expiry Date</th>
                  <th className="py-3 px-4 font-semibold">30-Day Demand</th>
                  <th className="py-3 px-4 font-semibold">Suggested Restock</th>
                  <th className="py-3 px-4 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredItems.map(item => {
                  const isLow = item.currentStock <= item.reorderPoint;
                  return (
                    <tr key={item.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-white">{item.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          Batch: {item.batchNumber} | ₹{item.unitCostINR}/{item.unit}
                        </div>
                        {item.menuDishNames && item.menuDishNames.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {item.menuDishNames.map((dish, dIdx) => (
                              <span key={dIdx} className="px-1.5 py-0.5 rounded text-[9px] bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 font-medium">
                                🍽️ {dish}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge variant="outline" className="text-[10px] border-slate-700 text-slate-300 bg-slate-800/50">
                          {item.category}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span className={`font-mono font-bold text-sm ${isLow ? 'text-amber-400' : 'text-white'}`}>
                            {item.currentStock} {item.unit}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            (ROP: {item.reorderPoint} {item.unit})
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          {item.daysOfInventoryRemaining} days cover remaining
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-mono text-slate-300">
                          {item.batchExpiryDate.slice(0, 10)}
                        </div>
                        <div className="text-[10px] mt-0.5">
                          {item.spoilageRisk === 'HIGH_SPOILAGE_RISK' ? (
                            <span className="text-red-400 font-semibold">Expiring in {item.daysToExpiry}d (High Risk)</span>
                          ) : item.spoilageRisk === 'MODERATE' ? (
                            <span className="text-amber-400 font-semibold">{item.daysToExpiry}d remaining</span>
                          ) : (
                            <span className="text-slate-400">{item.daysToExpiry}d remaining</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-200">
                        {item.monthlyForecastDemand} {item.unit}
                      </td>
                      <td className="py-3.5 px-4 font-mono">
                        {item.recommendedRestockQty > 0 ? (
                          <div>
                            <span className="text-emerald-400 font-bold">
                              +{item.recommendedRestockQty} {item.unit}
                            </span>
                            <div className="text-[10px] text-slate-400">
                              (₹{item.estimatedRestockCostINR.toLocaleString('en-IN')})
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[11px]">Optimal</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleRestock(item)}
                          disabled={restockingId === item.id}
                          className="h-8 text-xs rounded-xl border-slate-700 text-slate-200 hover:border-emerald-500 hover:text-emerald-400 gap-1.5"
                        >
                          <Plus className="h-3 w-3" />
                          {restockingId === item.id ? 'Ordering...' : 'Order Restock'}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
