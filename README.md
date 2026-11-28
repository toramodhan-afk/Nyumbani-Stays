# Nyumbani Stays

A responsive accommodation-booking website with a guest-facing experience and a separate administrator portal. The front end is static HTML, CSS and JavaScript; Supabase provides authentication, database storage, role checks and row-level security.

## Run the site

Open the folder in VS Code and use Live Server, or deploy it to a static web host. Use an HTTP(S) URL rather than opening the files directly, especially for Supabase authentication redirects. No build step or package installation is required.

Without Supabase credentials, the public site runs in preview mode with sample stays. Guest accounts, online booking requests and administrator sign-in are disabled.

## Connect Supabase

1. Create a Supabase project.
2. In `supabase-config.js`, replace the placeholder URL and key with your project's URL and public anon/publishable key.
3. In the Supabase SQL Editor, run `supabase/schema.sql`.
4. In Supabase Authentication settings, configure the site URL and allowed redirect URLs for your local Live Server address and deployed website. Enable email confirmation if you want guests to verify their email before signing in.
5. Create or register the administrator's account. Then grant that account the admin role from the SQL Editor, replacing the email below:

   ```sql
   insert into public.user_roles (user_id, role)
   select id, 'admin'
   from auth.users
   where lower(email) = lower('admin@example.com')
   on conflict (user_id, role) do nothing;
   ```

6. Open `admin.html` directly to access the private staff portal. The page is intentionally not linked in the public navigation. Supabase Auth and database row-level security enforce administrator access; hiding the URL is not the security boundary.
7. Sign in, add a listing in **Properties**, review it, and publish it when ready. Published listings appear on the public site.

Only the project URL and public anon/publishable key belong in `supabase-config.js`. Never put a Supabase `service_role` key in browser code or commit private credentials.

## Booking workflow

Guests can create accounts, search published listings and submit booking requests. Requests begin as pending; administrators can place a 24-hour hold, confirm host availability, and record a verified payment reference before confirming a stay. Guests can report a property mismatch at check-in, which pauses host payout pending review.

The portal records payment and payout references but does not process payments or transfer funds. Arrange payment and host transfers through an approved provider or your existing process. Review tax, commission, cancellation, refund, privacy and payout policies before accepting real bookings.

## Database and security

`supabase/schema.sql` creates the initial tables, triggers, availability/check-in functions and row-level security policies. Do not expose private guest or booking data through public policies. Review and test schema changes in a non-production Supabase project before applying them to a live project.

Property photos in the sample preview and web fonts load from third-party services. Use approved property photography and confirm listing details with each host before publishing.
