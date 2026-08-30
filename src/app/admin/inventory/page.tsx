'use client';

import * as React from 'react';
import { 
  Package, 
  AlertTriangle, 
  CheckCircle2, 
  RefreshCw, 
  TrendingUp, 
  DollarSign, 
  Search, 
  Plus, 
  Check, 
  X, 
  Sparkles, 
  ShoppingBag, 
  Clock, 
  ArrowUpRight,
  Utensils,
  ChevronRight
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { InventoryIntelligenceMetrics, FBInventoryItem } from '@/lib/ai/inventory-optimizer';

interface PurchaseOrder {
  id: string;
  itemId: string;
  itemName: string;
  category: string;
  requestedBy: string;
  vendorName: string;
  quantity: number;
  unit: string;
  estimatedCostINR: number;
  status: 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'RECEIVED';
  createdAt: string;
  approvedAt?: string;
}

export default function AdminInventoryPage() {
  const [data, setData] = React.useState<InventoryIntelligenceMetrics | null>(null);
  const [purchaseOrders, setPurchaseOrders] = React.useState<PurchaseOrder[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [selectedCategory, setSelectedCategory] = React.useState('ALL');
  const [approvingOrderId, setApprovingOrderId] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  // New PO Modal state
  const [isPoModalOpen, setIsPoModalOpen] = React.useState(false);
  const [selectedItemId, setSelectedItemId] = React.useState('');
  const [orderQuantity, setOrderQuantity] = React.useState('10');
  const [vendorName, setVendorName] = React.useState('');
  const [submittingPo, setSubmittingPo] = React.useState(false);

  const fetchInventoryAndOrders = async () => {
    setLoading(true);
    try {
      const [invRes, poRes] = await Promise.all([
        fetch('/api/admin/inventory'),
        fetch('/api/admin/inventory/orders')
      ]);
      const invJson = await invRes.json();
      const poJson = await poRes.json();

      if (invJson.success && invJson.data) {
        setData(invJson.data);
      }
      if (poJson.success && poJson.data?.orders) {
        setPurchaseOrders(poJson.data.orders);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchInventoryAndOrders();
  }, []);

  const handleApproveOrder = async (orderId: string) => {
    setApprovingOrderId(orderId);
    try {
      const res = await fetch('/api/admin/inventory/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, action: 'APPROVE' }),
      });
      const json = await res.json();
      if (json.success) {
        setNotice(json.data?.message || 'Purchase order approved and stock updated!');
        setTimeout(() => setNotice(null), 4000);
        await fetchInventoryAndOrders();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setApprovingOrderId(null);
    }
  };

  const handleCreatePurchaseOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItemId || Number(orderQuantity) <= 0) return;
    setSubmittingPo(true);
    try {
      const res = await fetch('/api/admin/inventory/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: selectedItemId,
          quantity: Number(orderQuantity),
          vendorName: vendorName.trim() || undefined,
          requestedBy: 'Management Procurement Desk',
        }),
      });
      const json = await res.json();
      if (json.success) {
        setNotice('New Purchase Order submitted for review!');
        setTimeout(() => setNotice(null), 4000);
        setIsPoModalOpen(false);
        setVendorName('');
        await fetchInventoryAndOrders();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSubmittingPo(false);
    }
  };

  const filteredItems = (data?.items || []).filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          item.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = selectedCategory === 'ALL' || item.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  const getStockBadge = (item: FBInventoryItem) => {
    if (item.currentStock <= item.minSafetyStock || item.daysToExpiry <= 3) {
      return (
        <Badge variant="destructive" className="text-[10px] uppercase font-bold">
          Critical (Expiring)
        </Badge>
      );
    }
    if (item.currentStock <= item.reorderPoint) {
      return (
        <Badge variant="warning" className="text-[10px] uppercase font-bold">
          Low Stock
        </Badge>
      );
    }
    return (
      <Badge variant="success" className="text-[10px] uppercase font-bold">
        In Stock
      </Badge>
    );
  };

  // Recipe usage analytics mock data
  const usageCategories = [
    { category: 'Meat & Seafood', ideal: 22, actual: 18, unit: 'kg' },
    { category: 'Fresh Produce', ideal: 18, actual: 14, unit: 'kg' },
    { category: 'Dairy & Cheeses', ideal: 20, actual: 15, unit: 'kg' },
    { category: 'Staples & Grains', ideal: 16, actual: 11, unit: 'kg' },
    { category: 'Bar & Spirits', ideal: 17, actual: 9, unit: 'btl' },
  ];

  return (
    <div className="space-y-6 pb-12 font-sans">
      
      {/* Top Header matching reference image */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight font-display">
            F&amp;B Inventory &amp; F&amp;B Optimization
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Real-time stock tracking, chef purchase orders, and AI-assisted menu costing optimization.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Search ingredients..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-9 text-xs w-48 sm:w-64 bg-slate-900 border-slate-800 text-white rounded-xl"
            />
          </div>

          <Button
            variant="gradient"
            size="sm"
            onClick={() => {
              if (data?.items && data.items.length > 0 && !selectedItemId) {
                setSelectedItemId(data.items[0].id);
              }
              setIsPoModalOpen(true);
            }}
            className="rounded-xl text-xs gap-1.5 h-9 font-bold shadow-md shadow-emerald-500/20"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create Purchase Order</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={fetchInventoryAndOrders}
            disabled={loading}
            className="rounded-xl border-slate-800 text-slate-300 h-9 p-2 hover:bg-slate-800"
            title="Refresh Inventory"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {/* Floating Notice Toast */}
      {notice && (
        <div className="p-3.5 rounded-2xl bg-emerald-600 text-white text-xs font-semibold flex items-center justify-between shadow-lg shadow-emerald-600/20 animate-in fade-in duration-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            <span>{notice}</span>
          </div>
          <button onClick={() => setNotice(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* KPI Summary Tiles (Top Row matching reference) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <Card className="border-slate-800 bg-slate-900/90 shadow-xl backdrop-blur-sm">
          <CardContent className="p-5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Total Inventory Value
            </span>
            <div className="text-3xl font-bold text-white font-display mt-2">
              ₹{(data?.totalInventoryValueINR || 142850).toLocaleString('en-IN')}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">9 active ingredient batches</p>
          </CardContent>
        </Card>

        <Card className="border-slate-800 bg-slate-900/90 shadow-xl backdrop-blur-sm">
          <CardContent className="p-5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Wastage Cost (This Week)
            </span>
            <div className="text-3xl font-bold text-white font-display mt-2 flex items-baseline gap-2">
              <span>₹{Math.round((data?.potentialSpoilageLossINR || 4960) / 4).toLocaleString('en-IN')}</span>
              <span className="text-xs text-emerald-400 font-semibold flex items-center gap-0.5">
                <TrendingUp className="h-3 w-3" /> -12% vs last week
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Zero critical spoilage reported</p>
          </CardContent>
        </Card>

        <Card className="border-slate-800 bg-slate-900/90 shadow-xl backdrop-blur-sm">
          <CardContent className="p-5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Stock Turnover Rate
            </span>
            <div className="text-3xl font-bold text-white font-display mt-2">
              18%
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Within optimal hospitality threshold (15–22%)</p>
          </CardContent>
        </Card>
      </div>

      {/* Smart Reorder & AI Predictions Banner (Matching reference) */}
      <Card className="border-blue-500/30 bg-gradient-to-r from-blue-950/40 via-slate-900/80 to-slate-900/80 p-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="text-xs">
              <span className="font-bold text-white block text-sm">Smart Reorder &amp; Demand Forecast</span>
              <span className="text-blue-300">
                *AI Suggestion: Increase 'Coastal Tiger Prawns' order by 15 kg for next Friday, forecasted high dinner demand for Tandoori Seafood.*
              </span>
            </div>
          </div>

          <Button
            size="sm"
            onClick={() => {
              if (data?.items && data.items.length > 1) {
                const target = data.items[1];
                setSelectedItemId(target.id);
                setOrderQuantity('15');
                setIsPoModalOpen(true);
              }
            }}
            className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl px-4 py-2 shrink-0 shadow-md shadow-blue-600/20"
          >
            Approve Recommended Purchase Orders
          </Button>
        </div>
      </Card>

      {/* Purchase Orders to Review Table (Chef / Kitchen Request Workflow) */}
      <Card className="border-slate-800 bg-slate-900/90 shadow-xl overflow-hidden">
        <CardHeader className="p-4 border-b border-slate-800 bg-slate-950/40 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-bold text-white flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-emerald-400" />
              <span>Purchase Orders to Review &amp; Kitchen Requests</span>
            </CardTitle>
            <p className="text-xs text-slate-400 mt-0.5">
              Restock requests submitted by Kitchen Chefs (Sofia Garcia, Arjun Kapoor) awaiting manager approval
            </p>
          </div>
          <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30 text-[10px]">
            {purchaseOrders.filter(p => p.status === 'PENDING_APPROVAL').length} Pending
          </Badge>
        </CardHeader>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-950/60 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-800">
                <th className="py-3 px-4 font-semibold">Vendor / Requester</th>
                <th className="py-3 px-4 font-semibold">Item &amp; Quantity</th>
                <th className="py-3 px-4 font-semibold">Suggested Order Amount</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {purchaseOrders.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-500 text-xs">
                    No active purchase orders pending. Click "+ Create Purchase Order" to raise one.
                  </td>
                </tr>
              ) : (
                purchaseOrders.map((po) => (
                  <tr key={po.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-white">{po.vendorName}</div>
                      <div className="text-[10px] text-slate-400">{po.requestedBy}</div>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-200">
                      <span>{po.itemName}</span>
                      <span className="text-emerald-400 font-bold ml-1.5">({po.quantity} {po.unit})</span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-white">
                      ₹{po.estimatedCostINR.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4">
                      {po.status === 'APPROVED' ? (
                        <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[10px]">
                          Approved &amp; Restocked
                        </Badge>
                      ) : (
                        <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30 text-[10px]">
                          Pending Approval
                        </Badge>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {po.status === 'PENDING_APPROVAL' ? (
                        <Button
                          size="sm"
                          onClick={() => handleApproveOrder(po.id)}
                          disabled={approvingOrderId === po.id}
                          className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs h-7 px-3 rounded-lg shadow-sm"
                        >
                          {approvingOrderId === po.id ? 'Approving...' : 'Approve'}
                        </Button>
                      ) : (
                        <span className="text-[11px] text-slate-500 font-medium">Completed</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Main Two-Column Section: Stock Table (Left 60%) & Analytics (Right 40%) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        {/* Left Column: Interactive Stock Table (7 cols on XL) */}
        <div className="xl:col-span-7 space-y-4">
          <Card className="border-slate-800 bg-slate-900/90 shadow-xl overflow-hidden">
            <CardHeader className="p-4 border-b border-slate-800 bg-slate-950/40 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-bold text-white flex items-center gap-2">
                  <Utensils className="h-4 w-4 text-emerald-400" />
                  <span>Interactive Stock Table</span>
                </CardTitle>
                <p className="text-xs text-slate-400 mt-0.5">
                  Consumable raw stock on hand and batch safety thresholds
                </p>
              </div>

              {/* Category Filter Pills */}
              <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-[10px]">
                {['ALL', 'PROTEINS', 'DAIRY', 'PRODUCE', 'BEVERAGES'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-2 py-1 rounded-lg font-semibold transition-all ${
                      selectedCategory === cat
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {cat.slice(0, 4)}
                  </button>
                ))}
              </div>
            </CardHeader>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-950/60 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-800">
                    <th className="py-3 px-4 font-semibold">Ingredient</th>
                    <th className="py-3 px-3 font-semibold">Current Qty</th>
                    <th className="py-3 px-3 font-semibold">Unit Cost</th>
                    <th className="py-3 px-3 font-semibold">Status</th>
                    <th className="py-3 px-3 font-semibold text-right">Quick Restock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredItems.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white">{item.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          Batch: {item.batchNumber} • Min: {item.minSafetyStock} {item.unit}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-white">
                        {item.currentStock} {item.unit}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-300">
                        ₹{item.unitCostINR}/{item.unit}
                      </td>
                      <td className="py-3 px-3">
                        {getStockBadge(item)}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedItemId(item.id);
                            setOrderQuantity(String(item.recommendedRestockQty > 0 ? item.recommendedRestockQty : 10));
                            setIsPoModalOpen(true);
                          }}
                          className="h-7 text-[10px] font-bold border-slate-700 text-slate-200 hover:bg-slate-800"
                        >
                          Order
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* Right Column: Waste & Recipe Costing Analytics (5 cols on XL) */}
        <div className="xl:col-span-5 space-y-4">
          
          {/* Bar Chart: Ideal Usage vs Actual Usage */}
          <Card className="border-slate-800 bg-slate-900/90 shadow-xl">
            <CardHeader className="p-4 border-b border-slate-800 pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold text-white flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-cyan-400" />
                  <span>Waste &amp; Recipe Costing Analytics</span>
                </CardTitle>
                <div className="flex items-center gap-2.5 text-[10px]">
                  <span className="flex items-center gap-1 text-blue-400 font-semibold">
                    <span className="w-2 h-2 rounded-full bg-blue-500" /> Ideal
                  </span>
                  <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" /> Actual
                  </span>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-4 space-y-3">
              {usageCategories.map((cat, idx) => {
                const maxVal = 25;
                const idealWidth = Math.round((cat.ideal / maxVal) * 100);
                const actualWidth = Math.round((cat.actual / maxVal) * 100);

                return (
                  <div key={idx} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-white">{cat.category}</span>
                      <span className="text-slate-400 font-mono">{cat.actual} / {cat.ideal} {cat.unit}</span>
                    </div>
                    <div className="space-y-1">
                      {/* Ideal bar */}
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-blue-500 h-full rounded-full transition-all duration-500"
                          style={{ width: `${idealWidth}%` }}
                        />
                      </div>
                      {/* Actual bar */}
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                          style={{ width: `${actualWidth}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Menu Costing Alert Banner */}
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block text-white">Menu Costing Alert</span>
              <span>'Coastal Tiger Prawns' ingredient cost increased by 12%. Recommend adjusting Tandoori Seafood pricing.</span>
            </div>
          </div>

          {/* Recipe Profitability Breakdown Table */}
          <Card className="border-slate-800 bg-slate-900/90 shadow-xl overflow-hidden">
            <CardHeader className="p-3.5 border-b border-slate-800 bg-slate-950/40">
              <CardTitle className="text-xs font-bold text-white">Recipe Profitability</CardTitle>
            </CardHeader>
            <div className="p-3 divide-y divide-slate-800/60 text-xs">
              <div className="py-2 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-white block">Tandoori Coastal Prawns</span>
                  <span className="text-[10px] text-slate-400">Proteins Category</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-emerald-400 block">74% Margin</span>
                  <span className="text-[10px] text-slate-400">₹680 Profit/dish</span>
                </div>
              </div>

              <div className="py-2 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-white block">Malai Paneer Tikka</span>
                  <span className="text-[10px] text-slate-400">Dairy Category</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-emerald-400 block">82% Margin</span>
                  <span className="text-[10px] text-slate-400">₹420 Profit/dish</span>
                </div>
              </div>

              <div className="py-2 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-white block">Beachside Single Malt Scotch</span>
                  <span className="text-[10px] text-slate-400">Bar &amp; Spirits</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-emerald-400 block">88% Margin</span>
                  <span className="text-[10px] text-slate-400">₹850 Profit/shot</span>
                </div>
              </div>
            </div>
          </Card>

        </div>
      </div>

      {/* Modal: Create Purchase Order */}
      {isPoModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-md space-y-4 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2 font-display">
                <ShoppingBag className="h-5 w-5 text-emerald-400" />
                <span>Create Purchase Order</span>
              </h3>
              <button onClick={() => setIsPoModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePurchaseOrder} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-400 font-semibold uppercase">Select Ingredient *</label>
                <select
                  value={selectedItemId}
                  onChange={(e) => setSelectedItemId(e.target.value)}
                  className="mt-1 w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white"
                  required
                >
                  {(data?.items || []).map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} ({item.currentStock} {item.unit} in stock) &bull; ₹{item.unitCostINR}/{item.unit}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-slate-400 font-semibold uppercase">Quantity to Order *</label>
                <Input
                  type="number"
                  min="1"
                  value={orderQuantity}
                  onChange={(e) => setOrderQuantity(e.target.value)}
                  className="mt-1 bg-slate-800 border-slate-700 text-white"
                  required
                />
              </div>

              <div>
                <label className="text-slate-400 font-semibold uppercase">Preferred Vendor</label>
                <Input
                  placeholder="e.g. Goa Coastal Fishery Co."
                  value={vendorName}
                  onChange={(e) => setVendorName(e.target.value)}
                  className="mt-1 bg-slate-800 border-slate-700 text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsPoModalOpen(false)}
                  className="rounded-xl border-slate-700 text-slate-300"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="gradient"
                  disabled={submittingPo}
                  className="rounded-xl font-bold gap-1.5"
                >
                  {submittingPo ? 'Submitting...' : 'Submit Purchase Order'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
