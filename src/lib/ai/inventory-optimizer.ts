import { memoryStore, persistStore } from '@/lib/db/store';
import { queryNeon } from '@/lib/db/neon';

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
  menuDishNames: string[];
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

/**
 * Calculates real-time 30-day consumable demand, EOQ restocking, and batch shelf-life spoilage risks
 * grounded in resort dining menu dishes and persistent stock in memoryStore / Neon DB.
 */
export function getInventoryIntelligence(): InventoryIntelligenceMetrics {
  const stays = memoryStore.stays;
  const inHouseGuestCount = Math.max(
    stays.filter(s => s.status === 'ACTIVE').reduce((sum, s) => sum + s.adults + (s.children || 0), 0),
    12 // realistic baseline guests in luxury resort
  );

  // 30-Day Projected in-house guest days
  const projected30DayGuestCount = inHouseGuestCount * 30;

  const nowTime = Date.now();
  let totalStockVal = 0;
  let totalOrderBudget = 0;
  let lowStockCount = 0;
  let spoilageCount = 0;
  let potentialSpoilageLoss = 0;

  const rawInventory = memoryStore.inventoryItems || [];

  const calculatedItems = rawInventory.map(item => {
    // 1. Daily consumption pace based on active guests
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

    const dishesList = item.menuDishNames && item.menuDishNames.length > 0
      ? item.menuDishNames.join(', ')
      : 'Main Restaurant Specials';

    if (daysToExpiry <= 5 && dir > daysToExpiry) {
      spoilageRisk = 'HIGH_SPOILAGE_RISK';
      const atRiskQty = Math.round(item.currentStock - (dailyDemand * daysToExpiry));
      const atRiskLossINR = Math.round(atRiskQty * item.unitCostINR);
      spoilageCount++;
      potentialSpoilageLoss += atRiskLossINR;

      spoilageWarning = `Batch ${item.batchNumber} expires in ${daysToExpiry} days. At current consumption rate, ${atRiskQty} ${item.unit} will spoil before usage.`;
      kitchenMitigationAction = `Kitchen Action: Feature ${dishesList} as Chef's Special or Dinner Buffet promotion to prevent ₹${atRiskLossINR.toLocaleString('en-IN')} food waste.`;
    } else if (daysToExpiry <= 10 && dir > daysToExpiry * 0.8) {
      spoilageRisk = 'MODERATE';
      spoilageWarning = `Moderate shelf-life alert: ${daysToExpiry} days until batch expiration. Monitor pace for ${dishesList}.`;
    }

    if (item.currentStock <= rop) {
      lowStockCount++;
    }

    const currentItemVal = Math.round(item.currentStock * item.unitCostINR);
    totalStockVal += currentItemVal;
    totalOrderBudget += restockCost;

    return {
      id: item.id,
      name: item.name,
      category: item.category as FBItemCategory,
      currentStock: item.currentStock,
      unit: item.unit as any,
      unitCostINR: item.unitCostINR,
      batchNumber: item.batchNumber,
      batchExpiryDate: item.batchExpiryDate,
      dailyUsagePerGuest: item.dailyUsagePerGuest,
      supplierLeadTimeDays: item.supplierLeadTimeDays,
      minSafetyStock: item.minSafetyStock,
      menuDishNames: item.menuDishNames || [],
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
 * Executes restocking order, updating inventory in memoryStore and Neon Cloud DB.
 */
export function restockInventoryItem(itemId: string, quantityToAdd: number): { success: boolean; item?: any; message: string } {
  const item = memoryStore.inventoryItems.find(i => i.id === itemId);
  if (!item) {
    return { success: false, message: 'Item not found in inventory catalog' };
  }

  item.currentStock += quantityToAdd;
  item.batchExpiryDate = new Date(Date.now() + 86400000 * 30).toISOString();
  item.batchNumber = `BCH-${item.category.slice(0, 3)}-${Math.floor(100 + Math.random() * 900)}`;
  item.updatedAt = new Date().toISOString();

  persistStore();

  // Async sync to Neon DB
  queryNeon(`
    UPDATE "InventoryItem"
    SET "currentStock" = $1, "batchNumber" = $2, "batchExpiryDate" = $3, "updatedAt" = NOW()
    WHERE "id" = $4
  `, [item.currentStock, item.batchNumber, item.batchExpiryDate, item.id]).catch(err => {
    console.warn('[Neon Inventory Update Sync]', err?.message || err);
  });

  return {
    success: true,
    item,
    message: `Restocked ${quantityToAdd} ${item.unit} of ${item.name} for menu dishes (${item.menuDishNames.join(', ')}). New stock: ${item.currentStock} ${item.unit}.`,
  };
}
