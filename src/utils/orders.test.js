import { describe, expect, it } from 'vitest';
import {
  mapSupabaseOrderToHistory,
  ORDER_STATUS_BADGE,
  ORDER_STATUS_STEPS,
  PAYMENT_STATUS_BADGE,
} from './orders';

describe('Customer orders utilities', () => {
  it('defines all 5 order tracking steps', () => {
    expect(ORDER_STATUS_STEPS.map((s) => s.key)).toEqual([
      'pending',
      'confirmed',
      'packing',
      'out_for_delivery',
      'delivered',
    ]);
  });

  it('maps a Supabase orders row into local orderHistory shape', () => {
    const row = {
      order_id: 'GVB-1223-4567',
      created_at: '2026-12-23T15:00:00Z',
      items: [{ id: '1', name: 'Tomato', price: 40, quantity: 2 }],
      subtotal: '80',
      delivery_fee: '0',
      estimated_total: '80',
      fulfillment_type: 'delivery',
      preferred_slot: 'Express (15–30 mins)',
      status: 'packing',
      payment_method: 'online',
      payment_status: 'paid',
      address_text: '123 Main St',
    };

    const mapped = mapSupabaseOrderToHistory(row);
    expect(mapped).toEqual({
      orderId: 'GVB-1223-4567',
      createdAt: '2026-12-23T15:00:00Z',
      items: [{ id: '1', name: 'Tomato', price: 40, quantity: 2 }],
      subtotal: 80,
      deliveryFee: 0,
      estimatedTotal: 80,
      fulfillmentType: 'delivery',
      preferredSlot: 'Express (15–30 mins)',
      status: 'packing',
      paymentMethod: 'online',
      paymentStatus: 'paid',
      addressText: '123 Main St',
      mapPin: '',
    });
  });

  it('provides badge metadata for paid and pending payment states', () => {
    expect(PAYMENT_STATUS_BADGE.paid.label).toContain('Paid');
    expect(PAYMENT_STATUS_BADGE.pending.label).toContain('Pay on Delivery');
    expect(ORDER_STATUS_BADGE.delivered.label).toBe('Delivered');
  });
});
