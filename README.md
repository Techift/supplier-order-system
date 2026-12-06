# Supplier Order Record System

A responsive procurement dashboard for maintaining suppliers, purchase orders, deliveries, and supplier payments. The frontend is built with React and Vite; Supabase provides authentication and the relational production data store.

## Run locally

```sh
npm install
npm run dev
```

Without Supabase credentials the app opens in a browser-persisted demo workspace. Demo changes are stored in local storage and remain on that browser. They are not uploaded to a database.

## Connect Supabase

1. Create a Supabase project.
2. In the Supabase SQL editor, run [`supabase/schema.sql`](supabase/schema.sql).
3. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from the project's API settings.
4. Restart the Vite server, create a user through Supabase Auth, and promote the first user to admin using the SQL comment at the end of the schema.

When both environment values are set, the app requires Supabase Auth and reads/writes the relational tables protected by row-level security. New users default to the `staff` role. Staff can access orders assigned to their Auth user ID; administrators can manage all records. Supplier and product catalog changes are administrator-only in the database policies.

## Included modules

- Dashboard metrics, order value chart, recent orders, and activity feed.
- Supplier CRUD, search, CSV export, and confirmation before deletion.
- Purchase orders with multiple line items and calculated totals.
- Delivery status updates, actual delivery dates, and remarks.
- Payment records, payment methods, and outstanding balance calculations.
- Filterable reports, CSV export, and browser printing.
- Responsive navigation, loading/empty states, and success/error notifications.

## Checks

```sh
npm run build
npm run lint
```