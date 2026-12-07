# Arudhra admin dashboard

This is a separately deployable Next.js app. In Vercel, create a separate project and set its Root Directory to `admin`.

## Setup

1. Run [`supabase/admin-dashboard-migration.sql`](../supabase/admin-dashboard-migration.sql) in the Supabase SQL Editor before deploying admin features. It creates the hero banner table and public storage bucket, and prevents authenticated customers from changing their profile role.
2. Sign in once with the Google account that should manage the store, then assign its existing profile as an admin from the trusted SQL Editor:

   ```sql
   update public.profiles
   set role = 'admin'
   where email = 'admin@example.com';
   ```

   Replace the example address with the exact account email. Do not grant admin access through a client-side form.
3. Configure these environment variables for the admin deployment (and in `.env.local` in this folder for local development):

   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY`
   - `SUPABASE_SECRET_KEY` (server-only; never use a `NEXT_PUBLIC_` prefix)
4. Enable Google sign-in in Supabase Auth and allow the admin deployment’s `/auth/callback` URL in the provider and redirect URL settings.
5. From this folder, run `npm install`, then `npm run dev`. Use `npm run build` to validate a production build.

The admin app root redirects to `/login`, which shows the customer-style email/phone form and Google sign-in options. Successful Google authentication opens `/dashboard`, where the admin role is verified.

The standalone admin home renders a storefront-style header, banner carousel, mega offers, and mobile cards directly from the shared Supabase database. Search filters products locally, and selecting a product opens a dedicated customer-style details page in the admin app. That page includes searchable similar products with edit links. The product editor retains brand selection because each product requires a `brand_id`; there is no separate Brands, Settings, or Assets management screen. Banner and product changes are uploaded to Supabase Storage and saved in the database, so they appear on the customer site as well.
