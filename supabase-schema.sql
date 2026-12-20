-- Run this once in your Supabase project's SQL Editor
-- (https://supabase.com/dashboard -> SQL Editor -> New Query)

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_id text unique not null,
  customer_name text not null,
  customer_phone text not null,
  fulfillment_type text not null check (fulfillment_type in ('delivery', 'pickup')),
  address_text text not null default '',
  map_pin text not null default '',
  preferred_slot text not null default '',
  notes text not null default '',
  items jsonb not null default '[]'::jsonb,
  subtotal numeric not null default 0,
  delivery_fee numeric not null default 0,
  estimated_total numeric not null default 0,
  status text not null default 'pending' check (
    status in ('pending', 'confirmed', 'packing', 'out_for_delivery', 'delivered', 'cancelled')
  ),
  created_at timestamptz not null default now()
);

alter table public.orders enable row level security;

-- Grant table privileges to anon role (required for publishable/anon API keys)
grant usage on schema public to anon;
grant select, insert, update on public.orders to anon;

-- Allow customers to place new orders
create policy "Allow public insert orders"
  on public.orders
  for insert
  to anon
  with check (true);

-- Allow reading orders for live status tracking & owner dashboard
create policy "Allow public select orders"
  on public.orders
  for select
  to anon
  using (true);

-- Allow status updates from the PIN-protected owner dashboard
create policy "Allow public update order status"
  on public.orders
  for update
  to anon
  using (true)
  with check (true);

-- Enable Realtime updates so customer & owner screens update live
alter publication supabase_realtime add table public.orders;
