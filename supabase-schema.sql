-- Run this in your Supabase project's SQL Editor
-- (https://supabase.com/dashboard -> SQL Editor -> New Query)

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_id text unique not null,
  customer_id uuid references auth.users(id) on delete set null,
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

-- If orders table already existed, ensure customer_id column exists
alter table public.orders
  add column if not exists customer_id uuid references auth.users(id) on delete set null;

alter table public.orders enable row level security;

-- Grant table privileges to anon and authenticated roles
grant usage on schema public to anon, authenticated;
grant select, insert, update on public.orders to anon, authenticated;

-- Orders RLS policies (supports both logged-in customers and guest checkout)
drop policy if exists "Allow public insert orders" on public.orders;
create policy "Allow public insert orders"
  on public.orders
  for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Allow public select orders" on public.orders;
create policy "Allow public select orders"
  on public.orders
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Allow public update order status" on public.orders;
create policy "Allow public update order status"
  on public.orders
  for update
  to anon, authenticated
  using (true)
  with check (true);

-- Customer profiles (synced when logged in with Phone OTP)
create table if not exists public.customers (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  phone text not null default '',
  fcm_token text not null default '',
  wishlist jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.customers
  add column if not exists wishlist jsonb not null default '[]'::jsonb;

alter table public.customers enable row level security;
grant select, insert, update on public.customers to authenticated;

drop policy if exists "Users manage own customer profile" on public.customers;
create policy "Users manage own customer profile"
  on public.customers
  for all
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Saved delivery addresses synced to cloud for logged-in users
create table if not exists public.customer_addresses (
  id text primary key,
  customer_id uuid not null references auth.users(id) on delete cascade,
  label text not null default 'Home',
  house text not null default '',
  street text not null default '',
  area text not null default '',
  map_pin text not null default '',
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.customer_addresses enable row level security;
grant select, insert, update, delete on public.customer_addresses to authenticated;

drop policy if exists "Users manage own addresses" on public.customer_addresses;
create policy "Users manage own addresses"
  on public.customer_addresses
  for all
  to authenticated
  using (auth.uid() = customer_id)
  with check (auth.uid() = customer_id);

-- Enable Realtime updates for orders (safe to run even if already added)
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;
end $$;

-- Safe RPC to check if a mobile number is already registered (returns true/false only)
create or replace function public.phone_exists(phone_input text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.customers
    where phone = phone_input
       or phone = regexp_replace(phone_input, '^\+91', '')
  );
$$;

grant execute on function public.phone_exists(text) to anon, authenticated;

-- 5. Support Tickets & Damage Replacement Requests
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_code text not null,
  customer_id uuid references auth.users(id) on delete set null,
  customer_name text default '',
  customer_phone text default '',
  order_id text default '',
  category text not null,
  message text not null,
  status text not null default 'open',
  owner_reply text default '',
  created_at timestamptz not null default now()
);

alter table public.support_tickets enable row level security;

drop policy if exists "Customers can create support tickets" on public.support_tickets;
create policy "Customers can create support tickets"
  on public.support_tickets for insert
  with check (true);

drop policy if exists "Customers can read own support tickets" on public.support_tickets;
create policy "Customers can read own support tickets"
  on public.support_tickets for select
  using (auth.uid() = customer_id or customer_id is null);

-- 6. Flagship Payment Tracking (Razorpay Test & Live Mode)
alter table public.orders
  add column if not exists payment_method text not null default 'cod',
  add column if not exists payment_status text not null default 'pending',
  add column if not exists gateway_order_id text default '',
  add column if not exists gateway_payment_id text default '',
  add column if not exists paid_at timestamptz;

create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  order_id text not null,
  customer_id uuid references auth.users(id) on delete set null,
  gateway text not null default 'razorpay',
  gateway_order_id text not null default '',
  gateway_payment_id text default '',
  amount numeric not null,
  currency text not null default 'INR',
  status text not null default 'created',
  method text default '',
  raw_event jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.payment_transactions enable row level security;

drop policy if exists "Customers can read own payment transactions" on public.payment_transactions;
create policy "Customers can read own payment transactions"
  on public.payment_transactions for select
  using (auth.uid() = customer_id);
