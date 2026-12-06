create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role text not null default 'staff' check (role in ('admin', 'staff')),
  created_at timestamptz not null default now()
);
alter table public.profiles add column if not exists full_name text not null default '';

create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  supplier_code text not null unique,
  name text not null,
  contact_person text not null default '',
  phone text not null default '',
  email text not null default '',
  address text not null default '',
  products_supplied text not null default '',
  registered_at date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references public.suppliers (id) on delete restrict,
  sku text,
  name text not null,
  description text not null default '',
  unit_price numeric(12, 2) not null default 0 check (unit_price >= 0),
  created_at timestamptz not null default now(),
  unique (supplier_id, sku)
);

create table if not exists public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  supplier_id uuid not null references public.suppliers (id) on delete restrict,
  assigned_to uuid references public.profiles (id) on delete set null,
  status text not null default 'Pending' check (status in ('Pending', 'Approved', 'Processing', 'Shipped', 'Delivered', 'Cancelled')),
  order_date date not null default current_date,
  expected_delivery_date date,
  notes text not null default '',
  total_amount numeric(12, 2) not null default 0 check (total_amount >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.purchase_orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  product_name text not null,
  description text not null default '',
  quantity numeric(12, 2) not null check (quantity > 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.deliveries (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.purchase_orders (id) on delete cascade,
  status text not null default 'Pending' check (status in ('Pending', 'Approved', 'Processing', 'Shipped', 'Delivered', 'Cancelled')),
  actual_delivery_date date,
  remarks text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.purchase_orders (id) on delete cascade,
  payment_date date not null default current_date,
  method text not null check (method in ('Cash', 'Bank Transfer', 'Cheque', 'Other')),
  amount numeric(12, 2) not null check (amount > 0),
  created_at timestamptz not null default now()
);

create index if not exists purchase_orders_supplier_id_idx on public.purchase_orders (supplier_id);
create index if not exists purchase_orders_assigned_to_idx on public.purchase_orders (assigned_to);
create index if not exists purchase_orders_order_date_idx on public.purchase_orders (order_date);
create index if not exists order_items_order_id_idx on public.order_items (order_id);
create index if not exists payments_order_id_idx on public.payments (order_id);

create or replace function public.current_user_role()
returns text
language sql
stable
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data->>'full_name', ''));
set search_path = public
as $$
  select role from public.profiles where id = (select auth.uid())
$$;

create or replace function public.can_access_order(target_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.purchase_orders
    where id = target_order_id
      and (public.current_user_role() = 'admin' or assigned_to = (select auth.uid()))
  )
$$;

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.create_profile_for_new_user();

create or replace function public.refresh_order_total()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_order_id uuid;
begin
  target_order_id := coalesce(new.order_id, old.order_id);
  update public.purchase_orders
  set total_amount = coalesce((
    select sum(quantity * unit_price)
    from public.order_items
    where order_id = target_order_id
  ), 0), updated_at = now()
  where id = target_order_id;
  return coalesce(new, old);
end;
$$;

drop trigger if exists order_items_refresh_total on public.order_items;
create trigger order_items_refresh_total
  after insert or update or delete on public.order_items
  for each row execute procedure public.refresh_order_total();

alter table public.profiles enable row level security;
alter table public.suppliers enable row level security;
alter table public.products enable row level security;
alter table public.purchase_orders enable row level security;
alter table public.order_items enable row level security;
alter table public.deliveries enable row level security;
alter table public.payments enable row level security;

drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile" on public.profiles for select to authenticated using (id = (select auth.uid()));
drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
drop policy if exists "Admins manage profiles" on public.profiles;
create policy "Admins manage profiles" on public.profiles for all to authenticated using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');

drop policy if exists "Members read suppliers" on public.suppliers;
create policy "Members read suppliers" on public.suppliers for select to authenticated using (public.current_user_role() in ('admin', 'staff'));
drop policy if exists "Admins manage suppliers" on public.suppliers;
create policy "Admins manage suppliers" on public.suppliers for all to authenticated using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');

drop policy if exists "Members read products" on public.products;
create policy "Members read products" on public.products for select to authenticated using (public.current_user_role() in ('admin', 'staff'));
drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products" on public.products for all to authenticated using (public.current_user_role() = 'admin') with check (public.current_user_role() = 'admin');

drop policy if exists "Assigned staff read orders" on public.purchase_orders;
create policy "Assigned staff read orders" on public.purchase_orders for select to authenticated using (public.current_user_role() = 'admin' or assigned_to = (select auth.uid()));
drop policy if exists "Assigned staff create orders" on public.purchase_orders;
create policy "Assigned staff create orders" on public.purchase_orders for insert to authenticated with check (public.current_user_role() = 'admin' or assigned_to = (select auth.uid()));
drop policy if exists "Assigned staff update orders" on public.purchase_orders;
create policy "Assigned staff update orders" on public.purchase_orders for update to authenticated using (public.current_user_role() = 'admin' or assigned_to = (select auth.uid())) with check (public.current_user_role() = 'admin' or assigned_to = (select auth.uid()));
drop policy if exists "Admins delete orders" on public.purchase_orders;
create policy "Admins delete orders" on public.purchase_orders for delete to authenticated using (public.current_user_role() = 'admin');

drop policy if exists "Assigned staff manage order items" on public.order_items;
create policy "Assigned staff manage order items" on public.order_items for all to authenticated using (public.can_access_order(order_id)) with check (public.can_access_order(order_id));
drop policy if exists "Assigned staff manage deliveries" on public.deliveries;
create policy "Assigned staff manage deliveries" on public.deliveries for all to authenticated using (public.can_access_order(order_id)) with check (public.can_access_order(order_id));
drop policy if exists "Assigned staff manage payments" on public.payments;
create policy "Assigned staff manage payments" on public.payments for all to authenticated using (public.can_access_order(order_id)) with check (public.can_access_order(order_id));

-- Promote the first user after signing up, using that user's Auth ID:
-- update public.profiles set role = 'admin' where id = 'YOUR-AUTH-USER-UUID';