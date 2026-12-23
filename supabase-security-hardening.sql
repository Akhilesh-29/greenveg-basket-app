-- GreenVeg Basket: Production Security & RLS Hardening
-- Run this in Supabase Dashboard -> SQL Editor -> New Query
-- BEFORE running, make sure you have created your Owner user in Authentication -> Users
-- and replace 'YOUR_OWNER_EMAIL@example.com' below with your Owner App login email!

-- 1. Service role grants for Edge Functions (verify-payment, create-payment-order, razorpay-webhook)
grant all on table public.orders to service_role;
grant all on table public.payment_transactions to service_role;

-- 2. Owner allowlist table + helper function
create table if not exists public.owner_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);

alter table public.owner_users enable row level security;
revoke all on table public.owner_users from anon, authenticated;

-- Auto-register owner by email (change to your real Owner App login email!)
insert into public.owner_users (user_id, email)
select id, email
from auth.users
where lower(email) = lower('YOUR_OWNER_EMAIL@example.com')
on conflict (user_id) do nothing;

create or replace function public.is_owner()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.owner_users where user_id = auth.uid()
  );
$$;

-- 3. Lock down public.orders RLS
alter table public.orders enable row level security;

drop policy if exists "Allow public insert orders" on public.orders;
drop policy if exists "Allow public select orders" on public.orders;
drop policy if exists "Allow public update order status" on public.orders;
drop policy if exists "Customers insert own COD orders only" on public.orders;
drop policy if exists "Customers read own orders or owner reads all" on public.orders;
drop policy if exists "Only owner can update order status" on public.orders;

-- Customers can only insert COD orders for themselves (never 'online' or 'paid' from client!)
create policy "Customers insert own COD orders only"
  on public.orders
  for insert
  to authenticated
  with check (
    customer_id = auth.uid()
    and payment_method = 'cod'
    and payment_status = 'pending'
    and status = 'pending'
  );

-- Customers can only read their own orders; verified owners can read all orders
create policy "Customers read own orders or owner reads all"
  on public.orders
  for select
  to authenticated
  using (
    customer_id = auth.uid()
    or public.is_owner()
  );

-- Only verified store owners can update order status
create policy "Only owner can update order status"
  on public.orders
  for update
  to authenticated
  using (public.is_owner())
  with check (public.is_owner());

-- 4. Lock down payment_transactions (Edge Functions via service_role only write)
alter table public.payment_transactions enable row level security;

drop policy if exists "Allow public insert payment_transactions" on public.payment_transactions;
drop policy if exists "Allow public select payment_transactions" on public.payment_transactions;
drop policy if exists "Customers read own tx or owner reads all" on public.payment_transactions;

create policy "Customers read own tx or owner reads all"
  on public.payment_transactions
  for select
  to authenticated
  using (
    customer_id = auth.uid()
    or public.is_owner()
  );
