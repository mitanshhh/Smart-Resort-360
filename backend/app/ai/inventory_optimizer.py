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

    for item in items:
        # Calculate daily burn rate
        daily_usage = item.dailyUsagePerGuest * max(active_guests_count, 1)
        days_remaining = round(item.currentStock / daily_usage, 1) if daily_usage > 0 else 99.0

        is_critical = item.currentStock <= item.minSafetyStock or days_remaining <= item.supplierLeadTimeDays
        suggested_order_qty = 0.0
        order_cost = 0.0

        if is_critical:
            target_stock = item.minSafetyStock * 2.5
            suggested_order_qty = max(round(target_stock - item.currentStock, 1), 5.0)
            order_cost = round(suggested_order_qty * item.unitCostINR, 2)
            total_reorder_cost += order_cost

        recommendations.append({
            "id": item.id,
            "name": item.name,
            "category": item.category.value if hasattr(item.category, 'value') else str(item.category),
            "currentStock": item.currentStock,
            "unit": item.unit,
            "unitCostINR": item.unitCostINR,
            "dailyUsage": round(daily_usage, 2),
            "daysRemaining": days_remaining,
            "supplierLeadTimeDays": item.supplierLeadTimeDays,
            "minSafetyStock": item.minSafetyStock,
            "isCritical": is_critical,
            "suggestedOrderQty": suggested_order_qty,
            "estimatedOrderCostINR": order_cost,
            "menuDishNames": item.menuDishNames or []
        })

    critical_count = sum(1 for r in recommendations if r["isCritical"])

    return {
        "success": True,
        "data": {
            "activeGuestsCount": active_guests_count,
            "criticalCount": critical_count,
            "totalItemsCount": len(recommendations),
            "totalReorderCostINR": total_reorder_cost,
            "items": recommendations
        }
    }

def process_inventory_restock(db: Session, item_id: str, added_quantity: float) -> Dict[str, Any]:
    item = db.get(InventoryItem, item_id)
    if not item:
        return {"success": False, "message": "Inventory item not found."}

    item.currentStock += added_quantity
    item.updatedAt = datetime.now()
    db.add(item)
    db.commit()

    return {
        "success": True,
        "message": f"Successfully restocked {added_quantity} {item.unit} of {item.name}. New stock: {item.currentStock} {item.unit}."
    }

def create_bulk_reorder_purchase_order(db: Session) -> Dict[str, Any]:
    recs = generate_inventory_recommendations(db)
    items_to_order = [i for i in recs["data"]["items"] if i["isCritical"]]

    orders_created = []
    for item_data in items_to_order:
        item = db.get(InventoryItem, item_data["id"])
        if item:
            item.currentStock += item_data["suggestedOrderQty"]
            db.add(item)
            orders_created.append({
                "itemId": item.id,
                "itemName": item.name,
                "quantity": item_data["suggestedOrderQty"],
                "unit": item.unit,
                "costINR": item_data["estimatedOrderCostINR"]
            })

    db.commit()

    return {
        "success": True,
        "data": {
            "purchaseOrderCount": len(orders_created),
            "totalCostINR": sum(o["costINR"] for o in orders_created),
            "orders": orders_created,
            "message": f"Bulk purchase order issued for {len(orders_created)} low-stock inventory items."
        }
    }
