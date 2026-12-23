import config from '../src/config.js';

async function check(name, fn) {
  const start = Date.now();
  try {
    const detail = await fn();
    console.log(`PASS [${Date.now() - start}ms] ${name}${detail ? ` -> ${detail}` : ''}`);
    return true;
  } catch (err) {
    console.error(`FAIL [${Date.now() - start}ms] ${name}: ${err?.message || err}`);
    return false;
  }
}

async function main() {
  const { projectId, dataset } = config.sanity;
  const { url: sbUrl, anonKey } = config.supabase;

  const results = [];

  results.push(
    await check('Sanity Catalog API', async () => {
      const q = encodeURIComponent('*[_type == "product"][0..2]{ _id, name, price }');
      const res = await fetch(
        `https://${projectId}.apicdn.sanity.io/v2024-01-01/data/query/${dataset}?query=${q}`
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (!Array.isArray(json.result) || json.result.length === 0) {
        throw new Error('No products returned');
      }
      return `${json.result.length} sample products`;
    })
  );

  results.push(
    await check('Supabase orders REST endpoint', async () => {
      const res = await fetch(
        `${sbUrl}/rest/v1/orders?select=order_id,status,payment_method,payment_status&limit=1`,
        {
          headers: {
            apikey: anonKey,
            Authorization: `Bearer ${anonKey}`,
          },
        }
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
      const rows = await res.json();
      return `reachable (${rows.length} row sampled)`;
    })
  );

  results.push(
    await check('Edge Function create-payment-order', async () => {
      const res = await fetch(`${sbUrl}/functions/v1/create-payment-order`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          orderId: `GVB-SMOKE-${Date.now()}`,
          customerName: 'Smoke Test',
          customerPhone: '9999999999',
          fulfillmentType: 'delivery',
          addressText: 'Smoke Test Address',
          items: [{ id: 'smoke-1', name: 'Tomato', price: 40, quantity: 1 }],
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.razorpayOrderId) {
        throw new Error(`HTTP ${res.status}: ${json?.error || JSON.stringify(json)}`);
      }
      return `razorpayOrderId=${json.razorpayOrderId}`;
    })
  );

  const allOk = results.every(Boolean);
  process.exit(allOk ? 0 : 1);
}

main();
