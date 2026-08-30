import { NextRequest, NextResponse } from 'next/server';
import { validateStaffSession } from '@/lib/auth/staff';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore, persistStore } from '@/lib/db/store';
import { queryNeon } from '@/lib/db/neon';

export async function GET() {
  const staff = await validateStaffSession();
  if (!staff) {
    return NextResponse.json(
      errorResponse('UNAUTHORIZED', 'Staff session required', undefined, 401),
      { status: 401 }
    );
  }

  return NextResponse.json(
    successResponse({
      orders: memoryStore.purchaseOrders || [],
    })
  );
}

export async function POST(request: NextRequest) {
  const staff = await validateStaffSession();
  if (!staff) {
    return NextResponse.json(
      errorResponse('UNAUTHORIZED', 'Staff session required', undefined, 401),
      { status: 401 }
    );
  }

  // Executive Head Chef Authorization Check:
  // Non-Head-Chef staff from Restaurant/Kitchen cannot submit procurement orders
  const isHeadChefOrAdmin = 
    staff.role === 'SUPER_ADMIN' || 
    staff.role === 'ADMIN' || 
    (staff.role === 'RESTAURANT' && (staff.name.includes('Sofia') || staff.email.includes('restaurant')));

  if (staff.department === 'Restaurant' && !isHeadChefOrAdmin) {
    return NextResponse.json(
      errorResponse('FORBIDDEN', 'Procurement requests must be authorized by Executive Head Chef Sofia Garcia.', undefined, 403),
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const { itemId, quantity, items, requestedBy, vendorName, notes } = body;

  const requester = requestedBy || `${staff.name} (Executive Head Chef)`;

  // Multi-item purchase order support
  if (items && Array.isArray(items) && items.length > 0) {
    const lineItems: Array<{ itemId: string; itemName: string; quantity: number; unit: string; costINR: number }> = [];
    let totalCostINR = 0;
    let mainCategory = 'PRODUCE';

    for (const line of items) {
      const invItem = (memoryStore.inventoryItems || []).find(i => i.id === line.itemId);
      if (invItem && line.quantity > 0) {
        const lineCost = Math.round(Number(line.quantity) * invItem.unitCostINR);
        totalCostINR += lineCost;
        mainCategory = invItem.category;
        lineItems.push({
          itemId: invItem.id,
          itemName: invItem.name,
          quantity: Number(line.quantity),
          unit: invItem.unit,
          costINR: lineCost,
        });
      }
    }

    if (lineItems.length === 0) {
      return NextResponse.json(
        errorResponse('VALIDATION_ERROR', 'At least one valid item with positive quantity is required', undefined, 400),
        { status: 400 }
      );
    }

    const itemNamesSummary = lineItems.map(l => `${l.itemName} (${l.quantity} ${l.unit})`).join(' + ');
    const vendor = vendorName || (
      mainCategory === 'PROTEINS' ? 'Goa Coastal Fishery Co.' :
      mainCategory === 'DAIRY' ? 'Coastal Dairy Farms' :
      mainCategory === 'BEVERAGES' ? 'Imperial Spirits & Wines' : 'Goa Wholesale Produce'
    );

    const newOrder = {
      id: `po_${Date.now()}`,
      itemId: lineItems[0].itemId,
      itemName: lineItems.length === 1 ? lineItems[0].itemName : `Batch Order (${lineItems.length} items): ${itemNamesSummary}`,
      category: mainCategory,
      requestedBy: requester,
      vendorName: vendor,
      quantity: lineItems.reduce((sum, l) => sum + l.quantity, 0),
      unit: lineItems.length === 1 ? lineItems[0].unit : 'units',
      estimatedCostINR: totalCostINR,
      status: 'PENDING_APPROVAL' as const,
      createdAt: new Date().toISOString(),
      items: lineItems,
    };

    if (!memoryStore.purchaseOrders) {
      memoryStore.purchaseOrders = [];
    }

    memoryStore.purchaseOrders.unshift(newOrder);
    persistStore();

    return NextResponse.json(
      successResponse({
        message: `Batch Purchase Order for ${lineItems.length} items (Total: ₹${totalCostINR.toLocaleString('en-IN')}) submitted for approval.`,
        order: newOrder,
      })
    );
  }

  // Single item fallback
  if (!itemId || !quantity || quantity <= 0) {
    return NextResponse.json(
      errorResponse('VALIDATION_ERROR', 'Item and valid quantity are required', undefined, 400),
      { status: 400 }
    );
  }

  const item = (memoryStore.inventoryItems || []).find(i => i.id === itemId);
  if (!item) {
    return NextResponse.json(
      errorResponse('NOT_FOUND', 'Inventory item not found', undefined, 404),
      { status: 404 }
    );
  }

  const vendor = vendorName || (
    item.category === 'PROTEINS' ? 'Goa Coastal Fishery Co.' :
    item.category === 'DAIRY' ? 'Coastal Dairy Farms' :
    item.category === 'BEVERAGES' ? 'Imperial Spirits & Wines' : 'Goa Wholesale Produce'
  );

  const cost = Math.round(Number(quantity) * item.unitCostINR);
  const newOrder = {
    id: `po_${Date.now()}`,
    itemId: item.id,
    itemName: item.name,
    category: item.category,
    requestedBy: requester,
    vendorName: vendor,
    quantity: Number(quantity),
    unit: item.unit,
    estimatedCostINR: cost,
    status: 'PENDING_APPROVAL' as const,
    createdAt: new Date().toISOString(),
    items: [
      { itemId: item.id, itemName: item.name, quantity: Number(quantity), unit: item.unit, costINR: cost }
    ]
  };

  if (!memoryStore.purchaseOrders) {
    memoryStore.purchaseOrders = [];
  }

  memoryStore.purchaseOrders.unshift(newOrder);
  persistStore();

  return NextResponse.json(
    successResponse({
      message: `Purchase order for ${newOrder.quantity} ${newOrder.unit} of ${newOrder.itemName} submitted for approval.`,
      order: newOrder,
    })
  );
}

export async function PATCH(request: NextRequest) {
  const staff = await validateStaffSession();
  if (!staff) {
    return NextResponse.json(
      errorResponse('UNAUTHORIZED', 'Staff session required', undefined, 401),
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const { orderId, action } = body;

  if (!orderId) {
    return NextResponse.json(
      errorResponse('VALIDATION_ERROR', 'orderId is required', undefined, 400),
      { status: 400 }
    );
  }

  const order = (memoryStore.purchaseOrders || []).find(o => o.id === orderId);
  if (!order) {
    return NextResponse.json(
      errorResponse('NOT_FOUND', 'Purchase order not found', undefined, 404),
      { status: 404 }
    );
  }

  // Action: APPROVE
  if (action === 'APPROVE') {
    order.status = 'APPROVED';
    order.approvedAt = new Date().toISOString();

    // If multi-item order, restock each line item!
    if (order.items && order.items.length > 0) {
      for (const line of order.items) {
        const item = (memoryStore.inventoryItems || []).find(i => i.id === line.itemId);
        if (item) {
          item.currentStock = Math.round((item.currentStock + line.quantity) * 100) / 100;
          item.updatedAt = new Date().toISOString();
          queryNeon(`
            UPDATE "InventoryItem"
            SET "currentStock" = $1, "updatedAt" = NOW()
            WHERE "id" = $2
          `, [item.currentStock, item.id]).catch(() => {});
        }
      }
    } else if (order.itemId) {
      const item = (memoryStore.inventoryItems || []).find(i => i.id === order.itemId);
      if (item) {
        item.currentStock = Math.round((item.currentStock + order.quantity) * 100) / 100;
        item.updatedAt = new Date().toISOString();
        queryNeon(`
          UPDATE "InventoryItem"
          SET "currentStock" = $1, "updatedAt" = NOW()
          WHERE "id" = $2
        `, [item.currentStock, item.id]).catch(() => {});
      }
    }

    persistStore();

    return NextResponse.json(
      successResponse({
        message: `Approved PO ${order.id}. Added ${order.quantity} ${order.unit} across inventory stock!`,
        order,
      })
    );
  }

  return NextResponse.json(
    errorResponse('BAD_REQUEST', 'Unsupported action', undefined, 400),
    { status: 400 }
  );
}
