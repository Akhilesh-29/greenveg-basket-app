import { getSupabase, isSupabaseConfigured } from './orders';

const LOCAL_TICKETS_KEY = 'greenveg_support_tickets_v1';

export function generateTicketCode() {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `TKT-${num}`;
}

export function loadLocalTickets() {
  try {
    const raw = localStorage.getItem(LOCAL_TICKETS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalTicket(ticket) {
  try {
    const existing = loadLocalTickets();
    const next = [ticket, ...existing].slice(0, 30);
    localStorage.setItem(LOCAL_TICKETS_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

/**
 * Submits a support ticket or damage replacement request to Supabase (with local fallback).
 */
export async function createSupportTicket({
  customerId = null,
  customerName = '',
  customerPhone = '',
  orderId = '',
  category,
  message,
}) {
  const ticketCode = generateTicketCode();
  const localRecord = {
    ticket_code: ticketCode,
    customer_id: customerId,
    customer_name: customerName,
    customer_phone: customerPhone,
    order_id: orderId,
    category,
    message,
    status: 'open',
    owner_reply: '',
    created_at: new Date().toISOString(),
  };

  saveLocalTicket(localRecord);

  if (isSupabaseConfigured()) {
    const client = getSupabase();
    const { data, error } = await client
      .from('support_tickets')
      .insert({
        ticket_code: ticketCode,
        ...(customerId ? { customer_id: customerId } : {}),
        customer_name: customerName,
        customer_phone: customerPhone,
        order_id: orderId,
        category,
        message,
        status: 'open',
      })
      .select()
      .single();

    if (!error && data) {
      return data;
    }
  }

  return localRecord;
}

/**
 * Fetches support tickets for the signed-in customer from Supabase,
 * falling back to local cached tickets if offline.
 */
export async function fetchMySupportTickets(customerId) {
  const local = loadLocalTickets();
  if (!isSupabaseConfigured() || !customerId) {
    return local;
  }

  try {
    const client = getSupabase();
    const { data, error } = await client
      .from('support_tickets')
      .select('*')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false })
      .limit(20);

    if (error || !Array.isArray(data)) return local;
    return data.length > 0 ? data : local;
  } catch {
    return local;
  }
}
