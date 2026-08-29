import { describe, it, expect } from 'vitest';
import { calculateDemandScore, calculateDynamicPrice, generateRevenueIntelligence, applyDynamicRates } from '@/lib/ai/revenue-engine';
import { calculateDayLaborForecast, getStaffScheduleIntelligence } from '@/lib/ai/staff-forecaster';
import { getInventoryIntelligence, restockInventoryItem } from '@/lib/ai/inventory-optimizer';

describe('Revenue Intelligence & Dynamic Pricing Engine', () => {
  it('calculates demand score within 0.15 and 0.98 bounds', () => {
    const today = new Date();
    const score = calculateDemandScore(today, 10, 8);
    expect(score).toBeGreaterThanOrEqual(0.15);
    expect(score).toBeLessThanOrEqual(0.98);
  });

  it('adjusts room rates dynamically based on demand while respecting floor and ceiling bounds', () => {
    // Normal / Base Demand
    const basePrice = 4500;
    const normalPrice = calculateDynamicPrice('STANDARD', basePrice, 0.50);
    expect(normalPrice).toBe(4500);

    // High Surge Demand (0.85)
    const surgePrice = calculateDynamicPrice('STANDARD', basePrice, 0.85);
    expect(surgePrice).toBeGreaterThan(basePrice);
    expect(surgePrice).toBeLessThanOrEqual(8999); // max ceiling for standard room

    // Low Demand (0.20)
    const lowPrice = calculateDynamicPrice('STANDARD', basePrice, 0.20);
    expect(lowPrice).toBeLessThan(basePrice);
    expect(lowPrice).toBeGreaterThanOrEqual(2999); // min floor for standard room
  });

  it('generates 7-day revenue metrics with positive projected RevPAR', () => {
    const metrics = generateRevenueIntelligence();
    expect(metrics.currency).toBe('INR');
    expect(metrics.projectedRevPAR).toBeGreaterThan(0);
    expect(metrics.dailyProjections.length).toBe(7);
    expect(metrics.dailyProjections[0].roomRates.length).toBe(5);
  });
});

describe('Intelligent Staff Scheduling & Labor Forecaster', () => {
  it('computes housekeeping and peak check-in labor hours accurately', () => {
    const today = new Date();
    const forecast = calculateDayLaborForecast(today);

    expect(forecast.peakArrivalWindow).toBe('14:00 - 18:00');
    expect(forecast.shifts.length).toBeGreaterThanOrEqual(3);
    expect(forecast.totalLaborHoursNeeded).toBeGreaterThan(0);
  });

  it('provides multi-day schedule forecast with on-duty staff task load balancing', () => {
    const schedule = getStaffScheduleIntelligence();
    expect(schedule.dayForecasts.length).toBe(5);
    expect(schedule.onDutyStaff.length).toBeGreaterThan(0);
    expect(schedule.summary.netLaborEfficiencyScore).toBeGreaterThan(0);
  });
});

describe('F&B Inventory & Monthly Restocking Optimization', () => {
  it('projects 30-day consumable demand and identifies expiring batches', () => {
    const inventory = getInventoryIntelligence();
    expect(inventory.currency).toBe('INR');
    expect(inventory.items.length).toBeGreaterThan(0);
    expect(inventory.totalMonthlyProcurementBudgetINR).toBeGreaterThan(0);

    // Verify shelf-life evaluation exists
    const milkItem = inventory.items.find(i => i.name.includes('Milk'));
    expect(milkItem).toBeDefined();
    expect(milkItem?.daysToExpiry).toBeDefined();
  });

  it('executes restock order and increases stock count', () => {
    const before = getInventoryIntelligence();
    const targetItem = before.items[0];
    const initialStock = targetItem.currentStock;

    const restockRes = restockInventoryItem(targetItem.id, 10);
    expect(restockRes.success).toBe(true);

    const after = getInventoryIntelligence();
    const updated = after.items.find(i => i.id === targetItem.id);
    expect(updated?.currentStock).toBe(initialStock + 10);
  });
});
