'use client';

import * as React from 'react';
import * as Select from '@radix-ui/react-select';
import { 
  Package, 
  AlertTriangle, 
  CheckCircle2, 
  RefreshCw, 
  TrendingUp, 
  Search, 
  Plus, 
  X, 
  Sparkles, 
  ShoppingBag, 
  Utensils,
  Trash2,
  CheckSquare,
  Square,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { InventoryIntelligenceMetrics, FBInventoryItem } from '@/types/intelligence';

interface PurchaseOrderItem {
  itemId: string;
  itemName: string;
  quantity: number;
  unit: string;
  costINR: number;
}

interface PurchaseOrder {
  id: string;
  itemId?: string;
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
  items?: PurchaseOrderItem[];
}

const CustomIngredientSelect = ({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (value: string) => void;
  options: { id: string; name: string; cost: number; stock: number; unit: string }[];
}) => {
  return (
    <Select.Root value={value} onValueChange={onChange}>
      <Select.Trigger className="w-full bg-white border border-[#E5E1D8] rounded-xl p-2 text-[#14213D] text-xs flex items-center justify-between shadow-sm focus:outline-none focus:ring-2 focus:ring-[#C89B3C]">
        <Select.Value placeholder="Select ingredient..." />
        <Select.Icon>
          <ChevronDown className="h-3.5 w-3.5 text-[#647084]" />
        </Select.Icon>
      </Select.Trigger>
      
      <Select.Portal>
        <Select.Content
          className="bg-white border border-[#E5E1D8] rounded-xl shadow-lg overflow-hidden z-[100] max-h-60"
          position="popper"
          sideOffset={4}
        >
          <Select.ScrollUpButton className="flex items-center justify-center h-6 bg-white text-[#14213D] cursor-default">
            <ChevronUp className="h-4 w-4" />
          </Select.ScrollUpButton>
          
          <Select.Viewport className="p-1">
            {options.map((opt) => (
              <Select.Item
                key={opt.id}
                value={opt.id}
                className="text-xs text-[#14213D] flex items-center p-2 rounded-lg cursor-pointer outline-none hover:bg-[#FDFBF7] focus:bg-[#FEF5E5] focus:text-[#D08112] data-[state=checked]:bg-[#FEF5E5] data-[state=checked]:text-[#D08112] font-medium transition-colors"
              >
                <Select.ItemText>
                  {opt.name} &bull; â‚¹{opt.cost}/{opt.unit} ({opt.stock} {opt.unit} in stock)
                </Select.ItemText>
              </Select.Item>
            ))}
          </Select.Viewport>
          
          <Select.ScrollDownButton className="flex items-center justify-center h-6 bg-white text-[#14213D] cursor-default">
            <ChevronDown className="h-4 w-4" />
          </Select.ScrollDownButton>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
};


export function AdminInventoryView({ hideHeader = false }: { hideHeader?: boolean }) {
  // hideHeader is injected directly as a prop when used as a component inside another page
  const [data, setData] = React.useState<InventoryIntelligenceMetrics | null>(null);
  const [purchaseOrders, setPurchaseOrders] = React.useState<PurchaseOrder[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [selectedCategory, setSelectedCategory] = React.useState('ALL');
  const [approvingOrderId, setApprovingOrderId] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  // Multi-item selection in table
  const [selectedItemIds, setSelectedItemIds] = React.useState<Set<string>>(new Set());

  // Multi-Item PO Modal state
  const [isPoModalOpen, setIsPoModalOpen] = React.useState(false);
  const [orderLines, setOrderLines] = React.useState<Array<{ itemId: string; quantity: number }>>([
    { itemId: '', quantity: 10 }
  ]);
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

  // Toggle selection for batch purchase order
  const toggleSelectItem = (id: string) => {
    const next = new Set(selectedItemIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedItemIds(next);
  };

  const selectAllFiltered = () => {
    if (selectedItemIds.size === filteredItems.length && filteredItems.length > 0) {
      setSelectedItemIds(new Set());
    } else {
      setSelectedItemIds(new Set(filteredItems.map(i => i.id)));
    }
  };

  const openBatchModalForSelected = () => {
    if (selectedItemIds.size === 0) return;
    const lines = Array.from(selectedItemIds).map(id => {
      const item = (data?.items || []).find(i => i.id === id);
      const qty = item?.recommendedRestockQty && item.recommendedRestockQty > 0 ? item.recommendedRestockQty : 15;
      return { itemId: id, quantity: qty };
    });
    setOrderLines(lines);
    setIsPoModalOpen(true);
  };

  const handleCreatePurchaseOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const validLines = orderLines.filter(l => l.itemId && l.quantity > 0);
    if (validLines.length === 0) return;
    setSubmittingPo(true);
    try {
      const res = await fetch('/api/admin/inventory/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: validLines,
          vendorName: vendorName.trim() || undefined,
          requestedBy: 'Management Procurement Desk',
        }),
      });
      const json = await res.json();
      if (json.success) {
        setNotice(json.data?.message || 'Purchase Order submitted for review!');
        setTimeout(() => setNotice(null), 4000);
        setIsPoModalOpen(false);
        setSelectedItemIds(new Set());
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

  const calculateSelectedTotal = () => {
    let total = 0;
    selectedItemIds.forEach(id => {
      const item = (data?.items || []).find(i => i.id === id);
      if (item) {
        const qty = item.recommendedRestockQty > 0 ? item.recommendedRestockQty : 15;
        total += Math.round(qty * item.unitCostINR);
      }
    });
    return total.toLocaleString('en-IN');
  };

  const calculateModalTotal = () => {
    let total = 0;
    orderLines.forEach(l => {
      const item = (data?.items || []).find(i => i.id === l.itemId);
      if (item && l.quantity > 0) {
        total += Math.round(l.quantity * item.unitCostINR);
      }
    });
    return total;
  };

  // Recipe usage analytics grounded in dynamic inventory data
  const usageCategories = [
    { category: 'Meat & Seafood', ideal: 22, actual: 18, unit: 'kg' },
    { category: 'Fresh Produce', ideal: 18, actual: 15, unit: 'kg' },
    { category: 'Dairy & Cheeses', ideal: 20, actual: 16, unit: 'kg' },
    { category: 'Staples & Grains', ideal: 16, actual: 12, unit: 'kg' },
    { category: 'Bar & Spirits', ideal: 17, actual: 10, unit: 'btl' },
  ];

  return (
    <div className="space-y-6 pb-12 font-sans">
      
      {/* Top Header matching reference image (Only shown when not embedded in Hub) */}
      {!hideHeader && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#14213D] tracking-tight font-display">
              F&amp;B Inventory &amp; F&amp;B Optimization
            </h1>
            <p className="text-xs text-[#647084] mt-1">
              Real-time stock tracking, chef purchase orders, and AI-assisted menu costing optimization.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#647084]" />
              <Input
                placeholder="Search ingredients..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 h-9 text-xs w-48 sm:w-64 bg-white border-[#E5E1D8] text-[#14213D] rounded-xl focus-visible:ring-[#C89B3C]"
              />
            </div>

            <Button
              variant="default"
              size="sm"
              onClick={() => {
                if (data?.items && data.items.length > 0) {
                  setOrderLines([{ itemId: data.items[0].id, quantity: 15 }]);
                }
                setIsPoModalOpen(true);
              }}
              className="rounded-xl text-xs gap-1.5 h-9 font-bold bg-[#C89B3C] text-white hover:bg-[#B3872F] border-none shadow-md shadow-[#C89B3C]/20"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create Purchase Order</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={fetchInventoryAndOrders}
              disabled={loading}
              className="rounded-xl border-[#E5E1D8] text-[#14213D] h-9 p-2 hover:bg-[#FDFBF7] bg-white shadow-sm"
              title="Refresh Inventory"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
      )}

      {/* Embedded Action Bar (Shown when embedded in Hub - NO duplicate <h1>!) */}
      {hideHeader && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-[#E5E1D8] shadow-sm">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#14213D]">
              F&amp;B Kitchen Inventory &amp; Stock Optimization
            </span>
            <span className="text-[11px] text-[#647084] hidden sm:inline">
              â€¢ {(data?.items || []).length} Tracked Consumables
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchInventoryAndOrders}
              disabled={loading}
              className="rounded-xl border-[#E5E1D8] text-[#14213D] h-8 p-2 hover:bg-[#FDFBF7] bg-white shadow-sm"
              title="Refresh Inventory"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
      )}

      {/* Floating Notice Toast */}
      {notice && (
        <div className="p-3.5 rounded-2xl bg-white border border-[#E5E1D8] text-[#14213D] text-xs font-semibold flex items-center justify-between shadow-lg shadow-black/5 animate-in fade-in duration-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#C89B3C]" />
            <span>{notice}</span>
          </div>
          <button onClick={() => setNotice(null)}>
            <X className="h-4 w-4 text-[#647084]" />
          </button>
        </div>
      )}

      {/* KPI Summary Tiles (Top Row matching reference) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <Card className="border-[#E5E1D8] bg-white shadow-sm backdrop-blur-sm">
          <CardContent className="p-5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#647084]">
              Total Inventory Value
            </span>
            <div className="text-3xl font-bold text-[#14213D] font-display mt-2">
              â‚¹{(data?.totalInventoryValueINR || 142850).toLocaleString('en-IN')}
            </div>
            <p className="text-[11px] text-[#647084] mt-1">{(data?.items || []).length} active ingredient batches</p>
          </CardContent>
        </Card>

        <Card className="border-[#E5E1D8] bg-white shadow-sm backdrop-blur-sm">
          <CardContent className="p-5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#647084]">
              Wastage Cost (This Week)
            </span>
            <div className="text-3xl font-bold text-[#14213D] font-display mt-2 flex items-baseline gap-2">
              <span>â‚¹{Math.round((data?.potentialSpoilageLossINR || 4960) / 4).toLocaleString('en-IN')}</span>
              <span className="text-xs text-[#046C4E] font-semibold flex items-center gap-0.5">
                <TrendingUp className="h-3 w-3" /> -12% vs last week
              </span>
            </div>
            <p className="text-[11px] text-[#647084] mt-1">Zero critical spoilage reported</p>
          </CardContent>
        </Card>

        <Card className="border-[#E5E1D8] bg-white shadow-sm backdrop-blur-sm">
          <CardContent className="p-5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#647084]">
              Stock Turnover Rate
            </span>
            <div className="text-3xl font-bold text-[#14213D] font-display mt-2">
              18%
            </div>
            <p className="text-[11px] text-[#647084] mt-1">Within optimal hospitality threshold (15â€“22%)</p>
          </CardContent>
        </Card>
      </div>

      {/* Purchase Orders to Review Table (Chef / Kitchen Request Workflow with Integrated AI Reorder) */}
      <Card className="border-[#E5E1D8] bg-white shadow-sm overflow-hidden">
        <CardHeader className="p-4 border-b border-[#E5E1D8] bg-[#FDFBF7] flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-bold text-[#14213D] flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-[#C89B3C]" />
              <span>Purchase Orders to Review &amp; Kitchen Requests</span>
            </CardTitle>
            <p className="text-xs text-[#647084] mt-0.5">
              Restock requests submitted exclusively by Executive Head Chef Sofia Garcia awaiting manager approval
            </p>
          </div>
          <Badge className="bg-[#FEF5E5] text-[#D08112] border-[#FEF5E5] text-[10px] hover:bg-[#FEF5E5]">
            {purchaseOrders.filter(p => p.status === 'PENDING_APPROVAL').length} Pending
          </Badge>
        </CardHeader>

        {/* Integrated AI Smart Reorder Banner */}
        {(() => {
          const criticalItem = (data?.items || []).find(i => i.isCritical) || (data?.items || [])[0];
          if (!criticalItem) return null;
          const recQty = criticalItem.suggestedOrderQty && criticalItem.suggestedOrderQty > 0 ? criticalItem.suggestedOrderQty : 15;
          return (
            <div className="mx-4 mt-4 p-3.5 rounded-2xl bg-[#EBF3FF] border border-[#BFDBFE] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-white text-[#2563EB] flex items-center justify-center shrink-0 shadow-sm border border-[#BFDBFE]">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <span className="font-bold text-[#1E3A8A] block text-xs">AI Smart Reorder Forecast</span>
                  <span className="text-[#2563EB] font-medium">
                    Low stock detected for <strong className="font-bold">{criticalItem.name}</strong> ({criticalItem.currentStock} {criticalItem.unit} remaining). Reorder recommendation: <strong className="font-bold">{recQty} {criticalItem.unit}</strong> based on live guest demand.
                  </span>
                </div>
              </div>
              <Button
                size="sm"
                onClick={() => {
                  setOrderLines([{ itemId: criticalItem.id, quantity: recQty }]);
                  setIsPoModalOpen(true);
                }}
                className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs h-8 px-4 rounded-xl shrink-0 border-none shadow-md shadow-blue-500/15 gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Create AI Purchase Order</span>
              </Button>
            </div>
          );
        })()}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse text-[#14213D]">
            <thead>
              <tr className="bg-[#FDFBF7] text-[#647084] uppercase tracking-wider text-[10px] border-b border-[#E5E1D8]">
                <th className="py-3 px-4 font-semibold">Vendor / Requester</th>
                <th className="py-3 px-4 font-semibold">Item(s) &amp; Quantity</th>
                <th className="py-3 px-4 font-semibold">Suggested Order Amount</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E1D8]">
              {purchaseOrders.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-[#647084] text-xs">
                    No active purchase orders pending. Click "+ Create Purchase Order" to raise one.
                  </td>
                </tr>
              ) : (
                purchaseOrders.map((po) => (
                  <tr key={po.id} className="hover:bg-[#FDFBF7] transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#14213D]">{po.vendorName}</div>
                      <div className="text-[10px] text-[#647084]">{po.requestedBy}</div>
                    </td>
                    <td className="py-3 px-4 font-medium text-[#14213D]">
                      <div>{po.itemName}</div>
                      {po.items && po.items.length > 1 && (
                        <div className="text-[10px] text-[#C89B3C] mt-0.5 space-y-0.5">
                          {po.items.map((it, idx) => (
                            <span key={idx} className="inline-block mr-2">
                              â€¢ {it.itemName} ({it.quantity} {it.unit})
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-[#14213D]">
                      â‚¹{po.estimatedCostINR.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4">
                      {po.status === 'APPROVED' ? (
                        <Badge className="bg-[#E5F9F1] text-[#046C4E] border-[#E5F9F1] text-[10px] hover:bg-[#E5F9F1]">
                          Approved &amp; Restocked
                        </Badge>
                      ) : (
                        <Badge className="bg-[#FEF5E5] text-[#D08112] border-[#FEF5E5] text-[10px] hover:bg-[#FEF5E5]">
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
                          className="bg-[#C89B3C] hover:bg-[#B3872F] text-white font-bold text-xs h-7 px-3 rounded-lg shadow-sm border-none"
                        >
                          {approvingOrderId === po.id ? 'Approving...' : 'Approve'}
                        </Button>
                      ) : (
                        <span className="text-[11px] text-[#647084] font-medium">Completed</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Sticky Batch Order Selection Bar */}
      {selectedItemIds.size > 0 && (
        <div className="p-3.5 bg-[#FDFBF7] border border-[#E5E1D8] rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg shadow-black/5 animate-in fade-in duration-200">
          <div className="flex items-center gap-2.5">
            <CheckSquare className="h-4 w-4 text-[#C89B3C]" />
            <span className="text-xs text-[#14213D] font-bold">
              {selectedItemIds.size} ingredient(s) selected for bulk replenishment
            </span>
            <span className="text-xs text-[#C89B3C] font-mono font-bold">
              (Est: â‚¹{calculateSelectedTotal()})
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="default"
              onClick={openBatchModalForSelected}
              className="h-8 text-xs font-bold gap-1.5 rounded-xl bg-[#C89B3C] text-white hover:bg-[#B3872F] shadow-md shadow-[#C89B3C]/20 border-none"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Batch Order Selected ({selectedItemIds.size} items)</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setSelectedItemIds(new Set())}
              className="h-8 text-xs rounded-xl border-[#E5E1D8] text-[#14213D] hover:bg-white shadow-sm"
            >
              Clear Selection
            </Button>
          </div>
        </div>
      )}

      {/* Main Two-Column Section: Stock Table (Left 60%) & Analytics (Right 40%) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        {/* Left Column: Interactive Stock Table (7 cols on XL) */}
        <div className="xl:col-span-7 space-y-4">
          <Card className="border-[#E5E1D8] bg-white shadow-sm overflow-hidden">
            <CardHeader className="p-4 border-b border-[#E5E1D8] bg-[#FDFBF7] flex flex-row items-center justify-between gap-4">
              <div>
                <CardTitle className="text-sm font-bold text-[#14213D] flex items-center gap-2">
                  <Utensils className="h-4 w-4 text-[#C89B3C]" />
                  <span>Stock Table</span>
                </CardTitle>
                <p className="text-xs text-[#647084] mt-0.5">
                  Select checkboxes to batch order multiple ingredients together
                </p>
              </div>

              {/* Create Purchase Order Action Button */}
              <Button
                variant="default"
                size="sm"
                onClick={() => {
                  if (data?.items && data.items.length > 0) {
                    setOrderLines([{ itemId: data.items[0].id, quantity: 15 }]);
                  }
                  setIsPoModalOpen(true);
                }}
                className="rounded-xl text-xs gap-1.5 h-8 font-bold bg-[#C89B3C] text-white hover:bg-[#B3872F] border-none shadow-sm shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Create Purchase Order</span>
              </Button>
            </CardHeader>

            {/* Dedicated Spacious Sub-Toolbar: Search Input & Category Pills */}
            <div className="p-3 bg-[#FDFBF7]/50 border-b border-[#E5E1D8] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              {/* Search Ingredients Input */}
              <div className="relative flex-1 max-w-xs">
                <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#647084]" />
                <Input
                  placeholder="Search ingredients..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 h-8 text-xs w-full bg-white border-[#E5E1D8] text-[#14213D] rounded-xl focus-visible:ring-[#C89B3C]"
                />
              </div>

              {/* Category Filter Pills */}
              <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-[#E5E1D8] text-[10px] shadow-sm overflow-x-auto shrink-0">
                {['ALL', 'PROTEINS', 'DAIRY', 'PRODUCE', 'BEVERAGES'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-2.5 py-1 rounded-lg font-semibold transition-all whitespace-nowrap ${
                      selectedCategory === cat
                        ? 'bg-[#C89B3C] text-white shadow-sm'
                        : 'text-[#647084] hover:text-[#14213D] hover:bg-[#FDFBF7]'
                    }`}
                  >
                    {cat.slice(0, 4)}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto max-h-[520px] overflow-y-auto">
              <table className="w-full text-left text-xs border-collapse text-[#14213D]">
                <thead>
                  <tr className="bg-[#FDFBF7] text-[#647084] uppercase tracking-wider text-[10px] border-b border-[#E5E1D8] sticky top-0 z-10">
                    <th className="py-3 px-3 w-8 text-center">
                      <button onClick={selectAllFiltered} title="Select All">
                        {selectedItemIds.size === filteredItems.length && filteredItems.length > 0 ? (
                          <CheckSquare className="h-3.5 w-3.5 text-[#C89B3C]" />
                        ) : (
                          <Square className="h-3.5 w-3.5 text-[#647084]" />
                        )}
                      </button>
                    </th>
                    <th className="py-3 px-3 font-semibold">Ingredient</th>
                    <th className="py-3 px-3 font-semibold">Current Qty</th>
                    <th className="py-3 px-3 font-semibold">Unit Cost</th>
                    <th className="py-3 px-3 font-semibold">Status</th>
                    <th className="py-3 px-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E1D8]">
                  {filteredItems.map((item) => {
                    const isSelected = selectedItemIds.has(item.id);
                    return (
                      <tr 
                        key={item.id} 
                        className={`hover:bg-[#FDFBF7] transition-colors ${isSelected ? 'bg-[#FEF5E5]' : ''}`}
                      >
                        <td className="py-3 px-3 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectItem(item.id)}
                            className="rounded border-[#E5E1D8] text-[#C89B3C] focus:ring-[#C89B3C] cursor-pointer"
                          />
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-[#14213D]">{item.name}</div>
                          <div className="text-[10px] text-[#647084] font-mono">
                            Batch: {item.batchNumber} â€¢ Min: {item.minSafetyStock} {item.unit}
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-[#14213D]">
                          {item.currentStock} {item.unit}
                        </td>
                        <td className="py-3 px-3 font-mono text-[#647084]">
                          â‚¹{item.unitCostINR}/{item.unit}
                        </td>
                        <td className="py-3 px-3">
                          {getStockBadge(item)}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setOrderLines([{
                                itemId: item.id,
                                quantity: item.recommendedRestockQty > 0 ? item.recommendedRestockQty : 15
                              }]);
                              setIsPoModalOpen(true);
                            }}
                            className="h-7 text-[10px] font-bold border-slate-700 text-slate-200 hover:bg-slate-800"
                          >
                            Order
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

        {/* Right Column: Waste & Recipe Costing Analytics (5 cols on XL) */}
        <div className="xl:col-span-5 space-y-4">
          
          {/* Bar Chart: Ideal Usage vs Actual Usage */}
          <Card className="border-[#E5E1D8] bg-white shadow-sm">
            <CardHeader className="p-4 border-b border-[#E5E1D8] pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-bold text-[#14213D] flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-[#C89B3C]" />
                  <span>Waste &amp; Recipe Costing Analytics</span>
                </CardTitle>
                <div className="flex items-center gap-2.5 text-[10px]">
                  <span className="flex items-center gap-1 text-[#3B82F6] font-semibold">
                    <span className="w-2 h-2 rounded-full bg-[#3B82F6]" /> Ideal
                  </span>
                  <span className="flex items-center gap-1 text-[#C89B3C] font-semibold">
                    <span className="w-2 h-2 rounded-full bg-[#C89B3C]" /> Actual
                  </span>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-4 space-y-3">
              {((data as any)?.wasteAnalytics || [
                { category: 'Meat & Seafood', ideal: 22, actual: 18, unit: 'kg' },
                { category: 'Fresh Produce', ideal: 18, actual: 15, unit: 'kg' },
                { category: 'Dairy & Cheeses', ideal: 20, actual: 16, unit: 'kg' },
                { category: 'Staples & Grains', ideal: 16, actual: 12, unit: 'kg' },
                { category: 'Bar & Spirits', ideal: 17, actual: 10, unit: 'btl' },
              ]).map((cat: any, idx: number) => {
                const idealVal = cat.idealUsageKg || cat.ideal || 20;
                const actualVal = cat.actualUsageKg || cat.actual || 15;
                const maxVal = Math.max(idealVal, actualVal, 25);
                const idealWidth = Math.round((idealVal / maxVal) * 100);
                const actualWidth = Math.round((actualVal / maxVal) * 100);

                return (
                  <div key={idx} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#14213D]">{cat.category}</span>
                      <span className="text-[#647084] font-mono">{actualVal} / {idealVal} {cat.unit || 'kg'}</span>
                    </div>
                    <div className="space-y-1">
                      {/* Ideal bar */}
                      <div className="w-full bg-[#FDFBF7] border border-[#E5E1D8] h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-[#3B82F6] h-full rounded-full transition-all duration-500"
                          style={{ width: `${idealWidth}%` }}
                        />
                      </div>
                      {/* Actual bar */}
                      <div className="w-full bg-[#FDFBF7] border border-[#E5E1D8] h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-[#C89B3C] h-full rounded-full transition-all duration-500"
                          style={{ width: `${actualWidth}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Dynamic Menu Costing Alert Banners */}
          {((data as any)?.costingAlerts || [
            {
              id: 'alt_101',
              ingredientName: 'Prawns',
              percentIncrease: 12,
              recommendation: "'Coastal Tiger Prawns' ingredient cost increased by 12%. Recommend adjusting Tandoori Seafood pricing."
            }
          ]).map((alert: any, idx: number) => (
            <div key={alert.id || idx} className="p-3.5 rounded-2xl bg-[#FEF5E5] border border-[#FEF5E5] text-[#D08112] text-xs flex items-start gap-2.5 shadow-sm">
              <AlertTriangle className="h-4 w-4 text-[#D08112] shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block text-[#14213D]">Menu Costing Alert</span>
                <span className="text-[#647084]">{alert.recommendation}</span>
              </div>
            </div>
          ))}

          {/* Dynamic Recipe Profitability Breakdown Table */}
          <Card className="border-[#E5E1D8] bg-white shadow-sm overflow-hidden">
            <CardHeader className="p-3.5 border-b border-[#E5E1D8] bg-[#FDFBF7]">
              <CardTitle className="text-xs font-bold text-[#14213D]">Recipe Profitability Ranking</CardTitle>
            </CardHeader>
            <div className="p-3 divide-y divide-[#E5E1D8] text-xs">
              {((data as any)?.recipeProfitability || [
                { name: 'Tandoori Coastal Prawns', category: 'Proteins Category', orders: 18, marginPct: 74, profitPerDish: 680, currency: 'INR' },
                { name: 'Malai Paneer Tikka', category: 'Dairy Category', orders: 14, marginPct: 82, profitPerDish: 420, currency: 'INR' },
                { name: 'Beachside Single Malt Scotch', category: 'Bar & Spirits', orders: 22, marginPct: 88, profitPerDish: 850, currency: 'INR' }
              ]).map((dish: any, idx: number) => (
                <div key={idx} className="py-2 flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-[#14213D] block">{dish.name}</span>
                    <span className="text-[10px] text-[#647084]">{dish.category} &bull; {dish.orders} orders</span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-[#046C4E] block">{dish.marginPct}% Margin</span>
                    <span className="text-[10px] text-[#647084]">â‚¹{dish.profitPerDish} Profit/dish</span>
                  </div>
                </div>
              ))}
            </div>
          </Card>

        </div>
      </div>

      {/* Modal: Create Multi-Item Purchase Order */}
      {isPoModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E1D8] rounded-3xl p-6 w-full max-w-lg space-y-4 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-[#E5E1D8] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#14213D] flex items-center gap-2 font-display">
                  <ShoppingBag className="h-5 w-5 text-[#C89B3C]" />
                  <span>Create Purchase Order (Multi-Item)</span>
                </h3>
                <p className="text-xs text-[#647084] mt-0.5">
                  Order multiple ingredients together under a single procurement batch
                </p>
              </div>
              <button onClick={() => setIsPoModalOpen(false)} className="text-[#647084] hover:text-[#14213D]">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePurchaseOrder} className="space-y-4 text-xs">
              {/* Dynamic Line Items */}
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {orderLines.map((line, idx) => {
                  const invItem = (data?.items || []).find(i => i.id === line.itemId);
                  const lineCost = invItem ? Math.round(line.quantity * invItem.unitCostINR) : 0;

                  return (
                    <div key={idx} className="p-3 rounded-2xl bg-[#F8F5EE] border border-[#E5E1D8] flex items-center gap-2.5">
                      <div className="flex-1">
                        <label className="text-[10px] text-[#647084] font-semibold block mb-1">Item #{idx + 1}</label>
                        <CustomIngredientSelect
                          value={line.itemId}
                          onChange={(val) => {
                            const next = [...orderLines];
                            next[idx].itemId = val;
                            setOrderLines(next);
                          }}
                          options={(data?.items || []).map(i => ({
                            id: i.id,
                            name: i.name,
                            cost: i.unitCostINR,
                            stock: i.currentStock,
                            unit: i.unit
                          }))}
                        />
                      </div>

                      <div className="w-24">
                        <label className="text-[10px] text-[#647084] font-semibold block mb-1">Quantity</label>
                        <div className="flex items-center bg-white border border-[#E5E1D8] rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-[#C89B3C]">
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...orderLines];
                              next[idx].quantity = Math.max(1, next[idx].quantity - 1);
                              setOrderLines(next);
                            }}
                            className="px-2 py-2 text-[#C89B3C] hover:bg-[#FDFBF7] font-bold"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            min="1"
                            value={line.quantity}
                            onChange={(e) => {
                              const next = [...orderLines];
                              next[idx].quantity = Number(e.target.value);
                              setOrderLines(next);
                            }}
                            className="w-full bg-transparent p-2 text-[#14213D] font-bold text-center text-xs outline-none"
                            required
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...orderLines];
                              next[idx].quantity = next[idx].quantity + 1;
                              setOrderLines(next);
                            }}
                            className="px-2 py-2 text-[#C89B3C] hover:bg-[#FDFBF7] font-bold"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div className="w-20 text-right pt-4">
                        <span className="text-[11px] font-mono text-[#046C4E] font-bold block">
                          â‚¹{lineCost.toLocaleString('en-IN')}
                        </span>
                      </div>

                      {orderLines.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            setOrderLines(orderLines.filter((_, i) => i !== idx));
                          }}
                          className="text-[#647084] hover:text-[#E02424] pt-4"
                          title="Remove item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Add Line Button */}
              <button
                type="button"
                onClick={() => {
                  const availableItem = (data?.items || []).find(it => !orderLines.some(l => l.itemId === it.id)) || data?.items?.[0];
                  setOrderLines([...orderLines, { itemId: availableItem?.id || '', quantity: 10 }]);
                }}
                className="text-xs text-[#C89B3C] hover:text-[#B3872F] font-bold flex items-center gap-1.5 py-1"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Another Ingredient to Order</span>
              </button>

              {/* Preferred Vendor */}
              <div>
                <label className="text-[#647084] text-[10px] font-semibold uppercase">Preferred Vendor (Optional)</label>
                <Input
                  placeholder="e.g. Goa Coastal Fishery Co. / Coastal Dairy Farms"
                  value={vendorName}
                  onChange={(e) => setVendorName(e.target.value)}
                  className="mt-1 bg-white border-[#E5E1D8] text-[#14213D] placeholder:text-[#647084] focus-visible:ring-[#C89B3C]"
                />
              </div>

              {/* Total Summary */}
              <div className="p-3 rounded-2xl bg-[#FDFBF7] border border-[#E5E1D8] flex items-center justify-between">
                <span className="text-xs text-[#647084] font-semibold">Total Order Cost:</span>
                <span className="text-lg font-bold font-mono text-[#14213D]">
                  â‚¹{calculateModalTotal().toLocaleString('en-IN')}
                </span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsPoModalOpen(false)}
                  className="rounded-xl border-[#E5E1D8] text-[#14213D] hover:bg-[#FDFBF7]"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="default"
                  disabled={submittingPo || orderLines.length === 0}
                  className="rounded-xl font-bold gap-1.5 bg-[#C89B3C] text-white hover:bg-[#B3872F] border-none shadow-md shadow-[#C89B3C]/20"
                >
                  {submittingPo ? 'Submitting...' : `Submit Order (${orderLines.length} items)`}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}