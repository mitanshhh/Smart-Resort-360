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

  const body = await request.json().catch(() => ({}));
  const { itemId, quantity, requestedBy, vendorName, notes } = body;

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

  const requester = requestedBy || `${staff.name} (${staff.department || 'Kitchen'})`;
  const vendor = vendorName || (
    item.category === 'PROTEINS' ? 'Goa Coastal Fishery Co.' :
    item.category === 'DAIRY' ? 'Coastal Dairy Farms' :
    item.category === 'BEVERAGES' ? 'Imperial Spirits & Wines' : 'Goa Wholesale Produce'
  );

  const newOrder = {
    id: `po_${Date.now()}`,
    itemId: item.id,
    itemName: item.name,
    category: item.category,
    requestedBy: requester,
    vendorName: vendor,
    quantity: Number(quantity),
    unit: item.unit,
    estimatedCostINR: Math.round(Number(quantity) * item.unitCostINR),
    status: 'PENDING_APPROVAL' as const,
    createdAt: new Date().toISOString(),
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

    // Restock the inventory item directly
    const item = (memoryStore.inventoryItems || []).find(i => i.id === order.itemId);
    if (item) {
      item.currentStock = Math.round((item.currentStock + order.quantity) * 100) / 100;
      item.updatedAt = new Date().toISOString();

      // Async sync to Neon DB
      queryNeon(`
        UPDATE "InventoryItem"
        SET "currentStock" = $1, "updatedAt" = NOW()
        WHERE "id" = $2
      `, [item.currentStock, item.id]).catch(() => {});
    }

    persistStore();

    return NextResponse.json(
      successResponse({
        message: `Approved PO ${order.id}. Added ${order.quantity} ${order.unit} to ${order.itemName} stock!`,
        order,
      })
    );
  }

  return NextResponse.json(
    errorResponse('BAD_REQUEST', 'Unsupported action', undefined, 400),
    { status: 400 }
  );
}
