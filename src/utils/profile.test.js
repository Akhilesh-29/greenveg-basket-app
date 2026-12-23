import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  formatAddressText,
  loadOrderHistory,
  mergeCloudOrdersIntoHistory,
  pruneMissingOrdersFromHistory,
  saveOrderToHistory,
} from './profile';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

describe('Customer profile & orderHistory storage', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage());
  });

  it('formats structured address cleanly', () => {
    const text = formatAddressText({
      house: '42',
      street: 'MG Road',
      area: 'Indiranagar',
    });
    expect(text).toBe('42, MG Road, Indiranagar');
  });

  it('saves, merges cloud orders newest-first, and prunes missing ghost orders', () => {
    saveOrderToHistory({
      orderId: 'GVB-1223-0001',
      createdAt: '2026-12-23T10:00:00Z',
      estimatedTotal: 120,
      status: 'pending',
    });
    saveOrderToHistory({
      orderId: 'GVB-1223-GHOST',
      createdAt: '2026-12-23T09:00:00Z',
      estimatedTotal: 50,
      status: 'pending',
    });

    const merged = mergeCloudOrdersIntoHistory([
      {
        orderId: 'GVB-1221-OLD1',
        createdAt: '2026-12-21T12:00:00Z',
        estimatedTotal: 250,
        status: 'delivered',
        paymentStatus: 'paid',
      },
      {
        orderId: 'GVB-1223-0001',
        createdAt: '2026-12-23T10:00:00Z',
        estimatedTotal: 120,
        status: 'packing',
        paymentStatus: 'paid',
      },
    ]);

    expect(merged.map((o) => o.orderId)).toEqual([
      'GVB-1223-0001',
      'GVB-1223-GHOST',
      'GVB-1221-OLD1',
    ]);
    expect(merged[0].status).toBe('packing');
    expect(merged[0].paymentStatus).toBe('paid');

    const afterPrune = pruneMissingOrdersFromHistory(['GVB-1223-GHOST']);
    expect(afterPrune.map((o) => o.orderId)).toEqual([
      'GVB-1223-0001',
      'GVB-1221-OLD1',
    ]);
    expect(loadOrderHistory()).toHaveLength(2);
  });
});
