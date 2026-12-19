import config from '../config';

/**
 * Builds a properly URL-encoded WhatsApp click-to-chat URL.
 * Format: https://wa.me/<number>?text=<url-encoded message>
 */
export function buildWhatsAppUrl(message) {
  const cleanNumber = String(config.whatsappNumber).replace(/[\s+\-()]/g, '');
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${cleanNumber}?text=${encoded}`;
}

/**
 * Default quick-start WhatsApp greeting message.
 */
export function getQuickOrderMessage() {
  return `Hello ${config.businessName}! I would like to place an order.\n\nPlease share today's fresh availability.`;
}

/**
 * Sample template shown in the "How to Order" section.
 */
export function getSampleTemplateMessage() {
  return `Hi ${config.businessName}, I'd like to order:\n- Tomatoes: 1 kg\n- Onions: 2 kg\n- Palak (Spinach): 2 bunches\n- Farm Fresh Bananas: 1 dozen\n\nDelivery / Pickup: Home Delivery\nName: [Your Name]\nAddress: [Your Flat / Street, Area]`;
}

/**
 * Generates a unique, date-stamped Order Reference ID (e.g. GVB-1210-4829).
 */
export function generateOrderId() {
  const now = new Date();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `GVB-${mm}${dd}-${rand}`;
}

/**
 * Formats the current basket items, estimated total, and customer fields
 * into a clean, readable WhatsApp order message.
 */
export function formatBasketWhatsAppMessage({
  orderId,
  items,
  subtotal,
  deliveryFee,
  estimatedTotal,
  fulfillmentType,
  customerName,
  customerPhone,
  customerAddress,
  mapPin,
  preferredSlot,
  notes,
}) {
  const lines = [
    `*New Order — ${config.businessName}*`,
    ...(orderId ? [`*Order ID:* ${orderId}`] : []),
    `--------------------------------`,
  ];

  items.forEach((item, idx) => {
    const lineTotal = item.price * item.quantity;
    lines.push(
      `${idx + 1}. ${item.name} — ${item.quantity} × ${item.unit} (${config.currencySymbol}${lineTotal})`
    );
  });

  lines.push(`--------------------------------`);
  lines.push(`Items Subtotal: ${config.currencySymbol}${subtotal}`);

  if (fulfillmentType === 'delivery') {
    lines.push(
      `Delivery Fee: ${
        deliveryFee === 0 ? 'FREE' : `${config.currencySymbol}${deliveryFee}`
      }`
    );
  } else {
    lines.push(`Delivery Fee: ₹0 (Store Pickup)`);
  }

  lines.push(`*Estimated Total: ${config.currencySymbol}${estimatedTotal}*`);
  lines.push(``);
  lines.push(
    `*Order Type:* ${
      fulfillmentType === 'delivery' ? 'Home Delivery' : 'Store Pickup'
    }`
  );
  lines.push(`*Name:* ${customerName.trim() || '[Please enter your name]'}`);
  lines.push(`*Contact:* ${customerPhone.trim() || '[Please enter your phone number]'}`);

  if (fulfillmentType === 'delivery') {
    lines.push(
      `*Address:* ${customerAddress.trim() || '[Please enter your delivery address]'}`
    );
    if (mapPin && mapPin.trim()) {
      lines.push(`*Google Maps Pin:* ${mapPin.trim()}`);
    }
  } else {
    lines.push(`*Pickup Location:* ${config.address.full}`);
  }

  if (preferredSlot) {
    lines.push(`*Preferred Slot:* ${preferredSlot}`);
  }

  if (notes && notes.trim()) {
    lines.push(`*Notes:* ${notes.trim()}`);
  }

  lines.push(``);
  lines.push(`Please confirm availability & final total. Thank you!`);

  return lines.join('\n');
}
