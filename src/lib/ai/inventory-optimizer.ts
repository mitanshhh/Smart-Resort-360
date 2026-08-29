import { memoryStore } from '@/lib/db/store';

export type FBItemCategory = 'BEVERAGES' | 'DAIRY' | 'PROTEINS' | 'STAPLES' | 'PRODUCE';

export interface FBInventoryItem {
  id: string;
  name: string;
  category: FBItemCategory;
  currentStock: number;
  unit: 'L' | 'kg' | 'bottles' | 'packs' | 'crates';
  unitCostINR: number;
  batchNumber: string;
  batchExpiryDate: string; // ISO date
  dailyUsagePerGuest: number; // e.g. 0.15 L per guest per day
  supplierLeadTimeDays: number;
  minSafetyStock: number;
  reorderPoint: number;
  monthlyForecastDemand: number;
  recommendedRestockQty: number;
  estimatedRestockCostINR: number;
  daysOfInventoryRemaining: number;
  daysToExpiry: number;
  spoilageRisk: 'NONE' | 'MODERATE' | 'HIGH_SPOILAGE_RISK';
  spoilageWarning?: string;
  kitchenMitigationAction?: string;
}

export interface InventoryIntelligenceMetrics {
  totalInventoryValueINR: number;
  totalMonthlyProcurementBudgetINR: number;
  criticalLowStockItemsCount: number;
  itemsAtSpoilageRiskCount: number;
  potentialSpoilageLossINR: number;
  currency: string;
  projected30DayGuestCount: number;
  items: FBInventoryItem[];
  categorySummaries: {
    category: FBItemCategory;
    itemsCount: number;
    totalStockValueINR: number;
    recommendedOrderCostINR: number;
  }[];
}

// In-memory F&B inventory catalog initialized with realistic resort items and batch expiry dates
let INVENTORY_DB: FBInventoryItem[] = [
  {
    id: 'fnb_01',
    name: 'Organic Full Cream Milk',
    category: 'DAIRY',
    currentStock: 45,
    unit: 'L',
    unitCostINR: 65,
    batchNumber: 'BCH-MLK-882',
    batchExpiryDate: new Date(Date.now() + 86400000 * 4).toISOString(), // Expires in 4 days!
    dailyUsagePerGuest: 0.25,
    supplierLeadTimeDays: 2,
    minSafetyStock: 20,
    reorderPoint: 0,
    monthlyForecastDemand: 0,
    recommendedRestockQty: 0,
    estimatedRestockCostINR: 0,
    daysOfInventoryRemaining: 0,
    daysToExpiry: 0,
    spoilageRisk: 'NONE',
  },
  {
    id: 'fnb_02',
    name: 'Artisanal Mozzarella & Cheddar',
    category: 'DAIRY',
    currentStock: 18,
    unit: 'kg',
    unitCostINR: 480,
    batchNumber: 'BCH-CHS-441',
    batchExpiryDate: new Date(Date.now() + 86400000 * 18).toISOString(),
    dailyUsagePerGuest: 0.08,
    supplierLeadTimeDays: 4,
    minSafetyStock: 10,
    reorderPoint: 0,
    monthlyForecastDemand: 0,
    recommendedRestockQty: 0,
    estimatedRestockCostINR: 0,
    daysOfInventoryRemaining: 0,
    daysToExpiry: 0,
    spoilageRisk: 'NONE',
  },
  {
    id: 'fnb_03',
    name: 'Fresh Coastal Sea Bass & Salmon',
    category: 'PROTEINS',
    currentStock: 12,
    unit: 'kg',
    unitCostINR: 850,
    batchNumber: 'BCH-FSH-901',
    batchExpiryDate: new Date(Date.now() + 86400000 * 3).toISOString(), // Expires in 3 days!
    dailyUsagePerGuest: 0.12,
    supplierLeadTimeDays: 1,
    minSafetyStock: 15,
    reorderPoint: 0,
    monthlyForecastDemand: 0,
    recommendedRestockQty: 0,
    estimatedRestockCostINR: 0,
    daysOfInventoryRemaining: 0,
    daysToExpiry: 0,
    spoilageRisk: 'NONE',
  },
  {
    id: 'fnb_04',
    name: 'Free-Range Poultry & Eggs',
    category: 'PROTEINS',
    currentStock: 35,
    unit: 'crates',
    unitCostINR: 320,
    batchNumber: 'BCH-EGG-223',
    batchExpiryDate: new Date(Date.now() + 86400000 * 12).toISOString(),
    dailyUsagePerGuest: 0.30,
    supplierLeadTimeDays: 2,
    minSafetyStock: 25,
    reorderPoint: 0,
    monthlyForecastDemand: 0,
    recommendedRestockQty: 0,
    estimatedRestockCostINR: 0,
    daysOfInventoryRemaining: 0,
    daysToExpiry: 0,
    spoilageRisk: 'NONE',
  },
  {
    id: 'fnb_05',
    name: 'Single-Estate Arabica Coffee Beans',
    category: 'BEVERAGES',
    currentStock: 28,
    unit: 'kg',
    unitCostINR: 1150,
    batchNumber: 'BCH-COF-109',
    batchExpiryDate: new Date(Date.now() + 86400000 * 90).toISOString(),
    dailyUsagePerGuest: 0.05,
    supplierLeadTimeDays: 5,
    minSafetyStock: 15,
    reorderPoint: 0,
    monthlyForecastDemand: 0,
    recommendedRestockQty: 0,
    estimatedRestockCostINR: 0,
    daysOfInventoryRemaining: 0,
    daysToExpiry: 0,
    spoilageRisk: 'NONE',
  },
  {
    id: 'fnb_06',
    name: 'Cold-Pressed Tropical Fruit Juice',
    category: 'BEVERAGES',
    currentStock: 30,
    unit: 'bottles',
    unitCostINR: 140,
    batchNumber: 'BCH-JCE-502',
    batchExpiryDate: new Date(Date.now() + 86400000 * 5).toISOString(), // Expires in 5 days!
    dailyUsagePerGuest: 0.35,
    supplierLeadTimeDays: 2,
    minSafetyStock: 25,
    reorderPoint: 0,
    monthlyForecastDemand: 0,
    recommendedRestockQty: 0,
    estimatedRestockCostINR: 0,
    daysOfInventoryRemaining: 0,
    daysToExpiry: 0,
    spoilageRisk: 'NONE',
  },
  {
    id: 'fnb_07',
    name: 'Aged Basmati Rice & Grain Stock',
    category: 'STAPLES',
    currentStock: 120,
    unit: 'kg',
    unitCostINR: 110,
    batchNumber: 'BCH-RCE-003',
    batchExpiryDate: new Date(Date.now() + 86400000 * 180).toISOString(),
    dailyUsagePerGuest: 0.20,
    supplierLeadTimeDays: 7,
    minSafetyStock: 80,
    reorderPoint: 0,
    monthlyForecastDemand: 0,
    recommendedRestockQty: 0,
    estimatedRestockCostINR: 0,
    daysOfInventoryRemaining: 0,
    daysToExpiry: 0,
    spoilageRisk: 'NONE',
  },
  {
    id: 'fnb_08',
    name: 'Hydroponic Greens & Exotic Herbs',
    category: 'PRODUCE',
    currentStock: 16,
    unit: 'kg',
    unitCostINR: 220,
    batchNumber: 'BCH-GRN-771',
    batchExpiryDate: new Date(Date.now() + 86400000 * 4).toISOString(), // Expires in 4 days!
    dailyUsagePerGuest: 0.10,
    supplierLeadTimeDays: 2,
    minSafetyStock: 12,
    reorderPoint: 0,
    monthlyForecastDemand: 0,
    recommendedRestockQty: 0,
    estimatedRestockCostINR: 0,
    daysOfInventoryRemaining: 0,
    daysToExpiry: 0,
    spoilageRisk: 'NONE',
  }
];

/**
 * Calculates real-time 30-day consumable demand, EOQ restocking, and batch shelf-life spoilage risks.
 */
export function getInventoryIntelligence(): InventoryIntelligenceMetrics {
  const stays = memoryStore.stays;
  const inHouseGuestCount = Math.max(
    stays.filter(s => s.status === 'ACTIVE').reduce((sum, s) => sum + s.adults + (s.children || 0), 0),
    12 // realistic baseline guests in resort
  );

  // 30-Day Projected in-house guest days (based on occupancy averages)
  const projected30DayGuestCount = inHouseGuestCount * 30;

  const nowTime = Date.now();
  let totalStockVal = 0;
  let totalOrderBudget = 0;
  let lowStockCount = 0;
  let spoilageCount = 0;
  let potentialSpoilageLoss = 0;

  const calculatedItems = INVENTORY_DB.map(item => {
    // 1. Daily consumption pace based on current in-house guests
    const dailyDemand = Math.max(item.dailyUsagePerGuest * inHouseGuestCount, 0.5);

    // 2. 30-Day Monthly Forecast Demand
    const monthlyForecast = Math.ceil(item.dailyUsagePerGuest * projected30DayGuestCount);

    // 3. Reorder Point (ROP) = (Daily Demand * Lead Time) + Safety Stock
    const rop = Math.ceil((dailyDemand * item.supplierLeadTimeDays) + item.minSafetyStock);

    // 4. Recommended Monthly Restock Quantity = (Monthly Demand + Safety Stock) - Current Stock
    const targetStock = monthlyForecast + item.minSafetyStock;
    const restockQty = Math.max(targetStock - item.currentStock, 0);
    const restockCost = Math.round(restockQty * item.unitCostINR);

    // 5. Days of Inventory Remaining (DIR)
    const dir = Math.round((item.currentStock / dailyDemand) * 10) / 10;

    // 6. Days to Batch Expiry
    const expiryTime = new Date(item.batchExpiryDate).getTime();
    const daysToExpiry = Math.max(Math.round((expiryTime - nowTime) / (1000 * 60 * 60 * 24)), 0);

    // 7. Grounded Spoilage Risk Evaluation
    let spoilageRisk: FBInventoryItem['spoilageRisk'] = 'NONE';
    let spoilageWarning: string | undefined = undefined;
    let kitchenMitigationAction: string | undefined = undefined;

    if (daysToExpiry <= 5 && dir > daysToExpiry) {
      spoilageRisk = 'HIGH_SPOILAGE_RISK';
      const atRiskQty = Math.round(item.currentStock - (dailyDemand * daysToExpiry));
      const atRiskLossINR = Math.round(atRiskQty * item.unitCostINR);
      spoilageCount++;
      potentialSpoilageLoss += atRiskLossINR;

      spoilageWarning = `Batch ${item.batchNumber} expires in ${daysToExpiry} days, but current pace will only consume ${Math.round(dailyDemand * daysToExpiry)} ${item.unit}.`;
      kitchenMitigationAction = `Immediate Kitchen Action: Re-route surplus ${atRiskQty} ${item.unit} to daily Chef's Specials or buffet station to avoid ₹${atRiskLossINR.toLocaleString('en-IN')} food waste.`;
    } else if (daysToExpiry <= 10 && dir > daysToExpiry * 0.8) {
      spoilageRisk = 'MODERATE';
      spoilageWarning = `Moderate shelf-life alert: ${daysToExpiry} days until batch expiration.`;
    }

    if (item.currentStock <= rop) {
      lowStockCount++;
    }

    const currentItemVal = Math.round(item.currentStock * item.unitCostINR);
    totalStockVal += currentItemVal;
    totalOrderBudget += restockCost;

    return {
      ...item,
      reorderPoint: rop,
      monthlyForecastDemand: monthlyForecast,
      recommendedRestockQty: restockQty,
      estimatedRestockCostINR: restockCost,
      daysOfInventoryRemaining: dir,
      daysToExpiry,
      spoilageRisk,
      spoilageWarning,
      kitchenMitigationAction,
    };
  });

  // Categories summaries
  const categories: FBItemCategory[] = ['DAIRY', 'PROTEINS', 'BEVERAGES', 'STAPLES', 'PRODUCE'];
  const categorySummaries = categories.map(cat => {
    const catItems = calculatedItems.filter(i => i.category === cat);
    return {
      category: cat,
      itemsCount: catItems.length,
      totalStockValueINR: catItems.reduce((sum, i) => sum + (i.currentStock * i.unitCostINR), 0),
      recommendedOrderCostINR: catItems.reduce((sum, i) => sum + i.estimatedRestockCostINR, 0),
    };
  });

  return {
    totalInventoryValueINR: totalStockVal,
    totalMonthlyProcurementBudgetINR: totalOrderBudget,
    criticalLowStockItemsCount: lowStockCount,
    itemsAtSpoilageRiskCount: spoilageCount,
    potentialSpoilageLossINR: potentialSpoilageLoss,
    currency: 'INR',
    projected30DayGuestCount,
    items: calculatedItems,
    categorySummaries,
  };
}

/**
 * Executes restocking order, updating item inventory.
 */
export function restockInventoryItem(itemId: string, quantityToAdd: number): { success: boolean; item?: FBInventoryItem; message: string } {
  const item = INVENTORY_DB.find(i => i.id === itemId);
  if (!item) {
    return { success: false, message: 'Item not found in inventory catalog' };
  }

  item.currentStock += quantityToAdd;
  // Refresh batch expiry for newly received stock (e.g. +30 days)
  item.batchExpiryDate = new Date(Date.now() + 86400000 * 30).toISOString();
  item.batchNumber = `BCH-${item.category.slice(0, 3)}-${Math.floor(100 + Math.random() * 900)}`;

  return {
    success: true,
    item,
    message: `Restocked ${quantityToAdd} ${item.unit} of ${item.name}. New stock: ${item.currentStock} ${item.unit}.`,
  };
}
