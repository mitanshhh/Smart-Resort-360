import { RoomType } from './index';

export interface FBInventoryItem {
  id: string;
  name: string;
  category: 'BEVERAGES' | 'DAIRY' | 'PROTEINS' | 'STAPLES' | 'PRODUCE';
  currentStock: number;
  unit: 'L' | 'kg' | 'bottles' | 'packs' | 'crates';
  unitCostINR: number;
  batchNumber: string;
  batchExpiryDate: string;
  dailyUsagePerGuest: number;
  supplierLeadTimeDays: number;
  minSafetyStock: number;
  menuDishNames: string[];
  createdAt: string;
  updatedAt: string;

  // Intelligence calculations
  daysToExpiry: number;
  projected30DayConsumption: number;
  daysOfStockRemaining: number;
  reorderPoint: number;
  reorderQuantityEOQ: number;
  recommendedRestockQty: number;
  stockStatus: 'OPTIMAL' | 'LOW_STOCK' | 'CRITICAL_REORDER';
  spoilageRiskAmountINR: number;
  spoilageAlertText?: string;
  spoilageActionableRecommendation?: string;
  /** True when stockStatus is CRITICAL_REORDER — convenience flag used by the UI */
  isCritical?: boolean;
  /** AI-suggested reorder quantity based on live guest demand */
  suggestedOrderQty?: number;
}

export interface InventoryIntelligenceMetrics {
  totalSkus: number;
  totalStockValueINR: number;
  totalInventoryValueINR: number;
  criticalReorderItemsCount: number;
  spoilageRiskTotalINR: number;
  potentialSpoilageLossINR: number;
  projectedMonthlyRestockCostINR: number;
  activeOccupancyCount: number;
  items: FBInventoryItem[];
  purchaseOrders: Array<{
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
    items?: Array<{ itemId: string; itemName: string; quantity: number; unit: string; costINR: number }>;
  }>;
  aiProcurementSummary: string;
  topPopularDishes: Array<{ dishName: string; count: number }>;
}

export interface DailyRateProjection {
  date: string;
  dayOfWeek: string;
  occupancyRate: number;
  demandScore: number;
  demandLevel: 'LOW' | 'NORMAL' | 'HIGH' | 'SURGE';
  roomRates: {
    roomType: RoomType;
    basePrice: number;
    recommendedPrice: number;
    delta: number;
    deltaPercent: number;
  }[];
}

export interface ModelTelemetry {
  version: string;
  accuracyScore: number;
  lastTrainedAt: string;
  nextRetrainDate: string;
  sampleSize: number;
  weights: {
    occupancy: number;
    velocity: number;
    leadTime: number;
    weekend: number;
    seasonality: number;
  };
  trigger: string;
  status: 'ACTIVE' | 'RETRAINING';
}

export interface RevenueMetrics {
  currentOccupancy: number;
  projectedOccupancy: number;
  currentADR: number;
  projectedADR: number;
  currentRevPAR: number;
  projectedRevPAR: number;
  projectedMonthlyRevenue: number;
  estimatedMonthlyLiftAmount: number;
  estimatedLiftPercent: number;
  currency: string;
  executiveSummary: string;
  dailyProjections: DailyRateProjection[];
  modelTelemetry: ModelTelemetry;
  /** Optional 12-month forward projection data, populated by the revenue engine */
  monthlyProjections?: Array<{
    month: string;
    revPAR: number;
    occupancy: number;
    revenue: number;
  }>;
}
