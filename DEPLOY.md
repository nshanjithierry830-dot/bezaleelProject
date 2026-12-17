# Putting Bezaleel online (Supabase + Netlify)

The website is the folder `bz/` (it contains index.html). The database file is `supabase/schema.sql`.

## 1. Create the database tables (Supabase)
1. Supabase dashboard > your project > **SQL Editor** > **New query**.
2. Open `supabase/schema.sql`, copy everything, paste it, click **Run**. It should say "Success".
3. Check **Table Editor**: you should see profiles, services, gallery, settings, requests, counters.

## 2. Login settings (Supabase)
**Authentication > Providers**: make sure **Email** is on.
After you know your Netlify address (step 3), go to **Authentication > URL Configuration**:
- **Site URL**: your Netlify address, for example https://bezaleel.netlify.app
- **Redirect URLs**: add the same address (and your own domain later).
Note: Supabase's built-in email sender is limited to a few emails per hour. Before real customers sign up, set up your own email sender (Authentication > Emails > SMTP).

## 2. Check the connection keys
`bz/assets/supabase.js` already contains your project URL and **publishable** key. These two are safe to be public.
Never paste the secret key, the service_role key or the database password anywhere in the site.

## 3. Put the site on Netlify
Fastest way: https://app.netlify.com/drop and drag the **bz** folder onto the page. You get an address like https://something.netlify.app.
Better for updates: put the bz folder in a GitHub repository, then Netlify > Add new site > Import from Git > choose the repository, build command empty, publish directory `.`.

## 4. Make yourself the administrator
1. On the live site, click Sign up and create your account (use the real email you will keep).
2. Supabase > SQL Editor > run (with your email):
   update public.profiles set role = 'admin' where email = 'you@example.com';
3. Sign out and sign in again. You now see the admin pages.
To create electricians: they sign up as normal customers, then you change their role in Admin > Users (or with the same SQL line using role = 'electrician').

## 5. Test list
- Home page shows the services.
- Sign up, receive/confirm email (if confirmation is on), sign in.
- Send a request as a customer; sign in as admin on another browser and see it in Requests.
- Admin > Pricing: save, then reload on another browser: the new prices show.
