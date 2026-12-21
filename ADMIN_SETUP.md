ELYBOND ADMIN PORTAL — SETUP NOTES
=================================

WHAT IS INCLUDED
- admin.html / admin.css / admin.js: private admin interface and product CRUD.
- supabase-config.js: public project URL and publishable/anon key placeholders.
- The public catalogue now attempts to load published products from Supabase and falls back to the existing bundled products-data.js catalogue if cloud configuration is absent.
- Existing public design, images, and catalogue files are retained.

IMPORTANT LIMITATION
This is the first integration-ready milestone, not a deployed/live admin service.
It will not authenticate or save online until you create a Supabase project, configure the keys, run the SQL below, and host the files. Do not upload private company documents to the public product-images bucket. Do not put a Supabase service_role key in browser files.

1. CREATE A SUPABASE PROJECT
Create a project at https://supabase.com/dashboard
Copy the Project URL and publishable (or anon) key into supabase-config.js.
Use the same file on the public site and admin site.

2. RUN THIS SQL IN SUPABASE SQL EDITOR

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  size text,
  catalogue_number text,
  image_url text,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Explicit allowlist: only user IDs added here can administer the catalogue.
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'master_admin'
    check (role in ('master_admin','website_manager','inventory_manager','document_officer','sales_manager')),
  created_at timestamptz not null default now()
);

alter table public.products enable row level security;
alter table public.admin_users enable row level security;

create policy "Public can read published products"
on public.products for select to anon, authenticated
using (published = true);

create policy "Allowlisted admins manage products"
on public.products for all to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

create policy "Users can read their own admin role"
on public.admin_users for select to authenticated
using (user_id = auth.uid());

insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "Public can view product images"
on storage.objects for select to anon, authenticated
using (bucket_id = 'product-images');

create policy "Allowlisted admins upload product images"
on storage.objects for insert to authenticated
with check (bucket_id = 'product-images' and exists (
  select 1 from public.admin_users a where a.user_id = auth.uid()
));

create policy "Allowlisted admins update product images"
on storage.objects for update to authenticated
using (bucket_id = 'product-images' and exists (
  select 1 from public.admin_users a where a.user_id = auth.uid()
))
with check (bucket_id = 'product-images' and exists (
  select 1 from public.admin_users a where a.user_id = auth.uid()
));

create policy "Allowlisted admins delete product images"
on storage.objects for delete to authenticated
using (bucket_id = 'product-images' and exists (
  select 1 from public.admin_users a where a.user_id = auth.uid()
));

SECURITY:
Only user IDs explicitly inserted into admin_users can change products or upload images.
Do not put the Supabase service_role key in browser code. Keep public sign-ups disabled.

3. CREATE YOUR FIRST ADMIN LOGIN
In Supabase Dashboard > Authentication > Users, create your own user.
Disable public sign-ups. Do not share this login. MFA is strongly recommended.
The initial SQL is a development starter; restrict database write policies to your own admin identity before production use.

4. HOSTING / LINKING
Upload the site folder to your hosting provider. The admin portal is at /admin.html for the first test. Use “Explore dashboard preview” to browse the interface without connecting Supabase; preview mode is read-only. For a real account, create/invite the administrator in Supabase Auth (do not enable public sign-up), then follow the invitation link to set a password. “Forgot password?” sends a secure Supabase recovery email once configured.
When the domain is configured, map admin.elybondinternational.com to the same deployment or a protected admin deployment.
The public website uses the shared Supabase project and automatically loads rows where published=true.
Keep the fallback products-data.js intact until cloud data is checked.

5. CURRENT SCOPE
Working after configuration: administrator email/password sign-in, product list, add/edit/delete, image upload, publish/draft state.
Planned next: secure staff roles/allowlist, private document centre, homepage slideshow/content editor, analytics event collection, customer inquiries, inventory, orders, email notifications, audit log, backups and MFA enforcement.
Analytics cards currently show placeholders; no real visitor tracking is active yet.

CATALOGUE IMAGE CHECK
The supplied ZIP contains 275 catalogue records (234 Nigerian Tiles, 32 Foreign Tiles, 5 Marble, 4 Granite) and all 275 referenced product image files are present in the extracted website assets. The public website keeps this bundled catalogue as its baseline; cloud products are merged into it so an empty or partial database does not hide the supplied tile collection.
