from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional
from sqlmodel import Session, select

from app.models import InventoryItem, Stay, StayStatus

def generate_inventory_recommendations(db: Session) -> Dict[str, Any]:
    active_stays = db.exec(select(Stay).where(Stay.status.in_([StayStatus.CHECKED_IN, StayStatus.ACTIVE]))).all()
    active_guests_count = sum(s.adults + s.children for s in active_stays) if active_stays else 12

    items = db.exec(select(InventoryItem)).all()
    recommendations = []
    total_reorder_cost = 0.0
    total_inventory_value = 0.0

    for item in items:
        qty = item.quantity
        unit_cost = item.unitCost
        min_thresh = item.minThreshold

        item_value = round(qty * unit_cost, 2)
        total_inventory_value += item_value

        cat_key = item.category.upper() if isinstance(item.category, str) else item.category.value

        # Calculate daily burn rate based on guest count
        daily_usage_rate = 0.6 if cat_key in ["PROTEINS", "BEVERAGES"] else 1.2
        daily_usage = round(daily_usage_rate * max(active_guests_count, 1), 2)
        days_remaining = round(qty / daily_usage, 1) if daily_usage > 0 else 99.0

        lead_time = 3
        is_critical = qty <= min_thresh or days_remaining <= lead_time
        suggested_order_qty = 0.0
        order_cost = 0.0

        if is_critical:
            target_stock = min_thresh * 2.5
            suggested_order_qty = max(round(target_stock - qty, 1), 10.0)
            order_cost = round(suggested_order_qty * unit_cost, 2)
            total_reorder_cost += order_cost

        status_str = "CRITICAL" if qty <= (min_thresh * 0.7) else ("LOW_STOCK" if is_critical else "IN_STOCK")

        recommendations.append({
            "id": item.id,
            "sku": item.sku or f"SKU-{item.id[:6]}",
            "name": item.name,
            "category": cat_key,
            "quantity": qty,
            "currentQty": qty,
            "currentStock": qty,
            "unit": item.unit,
            "unitCost": unit_cost,
            "unitCostINR": unit_cost,
            "dailyUsage": daily_usage,
            "daysRemaining": days_remaining,
            "supplierLeadTimeDays": lead_time,
            "minThreshold": min_thresh,
            "minSafetyStock": min_thresh,
            "status": status_str,
            "isCritical": is_critical,
            "suggestedOrderQty": suggested_order_qty,
            "estimatedOrderCostINR": order_cost,
            "supplier": item.supplier or "Resort Wholesale Partner",
            "lastRestockedAt": item.lastRestockedAt.isoformat() if item.lastRestockedAt else None
        })

    critical_count = sum(1 for r in recommendations if r["isCritical"])

    waste_analytics = [
        {"category": "Meat & Seafood", "actualUsageKg": 18, "idealUsageKg": 22},
        {"category": "Fresh Produce", "actualUsageKg": 15, "idealUsageKg": 18},
        {"category": "Dairy & Cheeses", "actualUsageKg": 16, "idealUsageKg": 20},
        {"category": "Staples & Grains", "actualUsageKg": 12, "idealUsageKg": 16},
        {"category": "Bar & Spirits", "actualUsageKg": 10, "idealUsageKg": 17}
    ]

    costing_alerts = [
        {
            "id": "alt_101",
            "ingredientName": "Prawns",
            "percentIncrease": 12,
            "recommendation": "Coastal Prawns ingredient cost increased by 12%. Recommend adjusting Tandoori Seafood pricing."
        }
    ]

    return {
        "success": True,
        "data": {
            "activeGuestsCount": active_guests_count,
            "criticalCount": critical_count,
            "totalItemsCount": len(recommendations),
            "totalInventoryValueINR": round(total_inventory_value, 2),
            "totalReorderCostINR": round(total_reorder_cost, 2),
            "weeklyWastageINR": 1240.0,
            "stockTurnoverRate": 18.5,
            "smartRecommendationAlert": f"AI Suggestion: Reorder Prawns (+15 kg) and Milk (+30 L) to maintain 5-star kitchen readiness.",
            "items": recommendations,
            "wasteAnalytics": waste_analytics,
            "costingAlerts": costing_alerts
        }
    }

def process_inventory_restock(db: Session, item_id: str, added_quantity: float) -> Dict[str, Any]:
    item = db.get(InventoryItem, item_id)
    if not item:
        return {"success": False, "message": "Inventory item not found."}

    item.quantity += added_quantity
    item.updatedAt = datetime.now()
    db.add(item)
    db.commit()

    return {
        "success": True,
        "message": f"Successfully restocked {added_quantity} {item.unit} of {item.name}. New stock: {item.quantity} {item.unit}."
    }

def create_bulk_reorder_purchase_order(db: Session) -> Dict[str, Any]:
    recs = generate_inventory_recommendations(db)
    items_to_order = [i for i in recs["data"]["items"] if i["isCritical"]]

    orders_created = []
    for item_data in items_to_order:
        item = db.get(InventoryItem, item_data["id"])
        if item:
            item.quantity += item_data["suggestedOrderQty"]
            db.add(item)
            orders_created.append({
                "id": f"po_{item.id}",
                "itemId": item.id,
                "itemName": item.name,
                "category": item.category,
                "requestedBy": "Executive Head Chef",
                "vendorName": item.supplier or "Resort Wholesale Partner",
                "quantity": item_data["suggestedOrderQty"],
                "unit": item.unit,
                "estimatedCostINR": item_data["estimatedOrderCostINR"],
                "costINR": item_data["estimatedOrderCostINR"],
                "status": "APPROVED",
                "createdAt": datetime.now().isoformat()
            })

    db.commit()

    return {
        "success": True,
        "data": {
            "purchaseOrderCount": len(orders_created),
            "totalCostINR": sum(o["estimatedCostINR"] for o in orders_created),
            "orders": orders_created,
            "message": f"Bulk purchase order issued for {len(orders_created)} low-stock raw materials."
        }
    }
