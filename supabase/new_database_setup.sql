-- Run this once in the SQL Editor of a new Supabase project.
-- This creates the RRNGO schema and policies; it does not copy existing rows
-- or files from another Supabase project.

create table if not exists public.admin_emails (
  email text primary key,
  created_at timestamptz not null default now(),
  constraint admin_emails_lowercase check (email = lower(email))
);

alter table public.admin_emails enable row level security;
revoke all on public.admin_emails from anon, authenticated;

create or replace function public.is_site_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_emails
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function public.is_site_admin() from public;
grant execute on function public.is_site_admin() to anon, authenticated;

create table if not exists public.donation_payments (
  payment_id text primary key,
  order_id text,
  amount bigint not null check (amount >= 0),
  currency text not null,
  status text not null,
  method text,
  donor_email text,
  category text,
  paid_at timestamptz not null,
  updated_at timestamptz not null default now()
);

alter table public.donation_payments enable row level security;
revoke all on public.donation_payments from anon, authenticated;
grant select on public.donation_payments to authenticated;
grant insert, update on public.donation_payments to service_role;

create policy "Site admins can read donation payments"
  on public.donation_payments
  for select
  to authenticated
  using (public.is_site_admin());

create table if not exists public.donation_details (
  id text primary key check (id = 'donate'),
  bank_name text not null check (length(trim(bank_name)) between 1 and 120),
  account_name text not null check (length(trim(account_name)) between 1 and 120),
  account_number text not null check (account_number ~ '^[0-9]{6,24}$'),
  ifsc text not null check (ifsc ~ '^[A-Z]{4}0[A-Z0-9]{6}$'),
  upi_id text not null check (length(trim(upi_id)) between 3 and 254),
  qr_path text not null check (
    length(qr_path) between 2 and 300
    and left(qr_path, 1) = '/'
    and left(qr_path, 2) <> '//'
    and position(chr(92) in qr_path) = 0
  ),
  updated_at timestamptz not null default now()
);

alter table public.donation_details enable row level security;
revoke all on public.donation_details from anon, authenticated;
grant select on public.donation_details to anon, authenticated;

create policy "Anyone can read donation details"
  on public.donation_details
  for select
  to anon, authenticated
  using (id = 'donate');

insert into public.donation_details (
  id,
  bank_name,
  account_name,
  account_number,
  ifsc,
  upi_id,
  qr_path
)
values (
  'donate',
  'IndusInd Bank',
  'R R Trust Foundation',
  '201039181810',
  'INDB0001621',
  'pos.5394882@indus',
  '/rr-trust-donation-qr.jpeg'
)
on conflict (id) do update
set bank_name = excluded.bank_name,
    account_name = excluded.account_name,
    account_number = excluded.account_number,
    ifsc = excluded.ifsc,
    upi_id = excluded.upi_id,
    qr_path = excluded.qr_path,
    updated_at = now();

create table if not exists public.site_content (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('photo', 'video', 'quote')),
  title text not null check (length(trim(title)) between 1 and 160),
  description text check (description is null or length(description) <= 2000),
  quote text check (quote is null or length(quote) <= 2000),
  media_path text,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  constraint quote_content_required check (kind <> 'quote' or quote is not null),
  constraint media_content_required check (
    (kind = 'quote' and media_path is null)
    or (kind in ('photo', 'video') and media_path is not null)
  )
);

alter table public.site_content enable row level security;
revoke all on public.site_content from anon, authenticated;
grant select on public.site_content to anon, authenticated;
grant insert, update, delete on public.site_content to authenticated;

create policy "Anyone can read published site content"
  on public.site_content
  for select
  to anon, authenticated
  using (published or public.is_site_admin());

create policy "Site admins can add site content"
  on public.site_content
  for insert
  to authenticated
  with check (public.is_site_admin());

create policy "Site admins can update site content"
  on public.site_content
  for update
  to authenticated
  using (public.is_site_admin())
  with check (public.is_site_admin());

create policy "Site admins can delete site content"
  on public.site_content
  for delete
  to authenticated
  using (public.is_site_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'public-media',
  'public-media',
  false,
  52428800,
  array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Anyone can view published media"
  on storage.objects
  for select
  to anon, authenticated
  using (
    bucket_id = 'public-media'
    and (
      public.is_site_admin()
      or exists (
        select 1
        from public.site_content
        where site_content.media_path = storage.objects.name
          and site_content.published
      )
    )
  );

create policy "Site admins can upload media"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'public-media' and public.is_site_admin());

create policy "Site admins can update media"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'public-media' and public.is_site_admin())
  with check (bucket_id = 'public-media' and public.is_site_admin());

create policy "Site admins can delete media"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'public-media' and public.is_site_admin());

create table if not exists public.home_belief (
  id text primary key check (id = 'home'),
  eyebrow text not null check (length(trim(eyebrow)) between 1 and 80),
  heading text not null check (length(trim(heading)) between 1 and 240),
  body text not null check (length(trim(body)) between 1 and 1200),
  link_label text not null check (length(trim(link_label)) between 1 and 100),
  link_url text not null check (
    length(link_url) between 2 and 300
    and left(link_url, 1) = '/'
    and left(link_url, 2) <> '//'
    and position(chr(92) in link_url) = 0
  ),
  updated_at timestamptz not null default now()
);

alter table public.home_belief enable row level security;
revoke all on public.home_belief from anon, authenticated;
grant select on public.home_belief to anon, authenticated;
grant update on public.home_belief to authenticated;

create policy "Anyone can read the Home belief section"
  on public.home_belief
  for select
  to anon, authenticated
  using (id = 'home');

create policy "Site admins can update the Home belief section"
  on public.home_belief
  for update
  to authenticated
  using (id = 'home' and public.is_site_admin())
  with check (id = 'home' and public.is_site_admin());

insert into public.home_belief (id, eyebrow, heading, body, link_label, link_url)
values (
  'home',
  'Our belief',
  'People closest to the challenge belong at the heart of the solution.',
  'We listen first, then work side by side — because lasting progress is strongest when communities shape the decisions, priorities, and actions that affect their lives.',
  'Learn about our approach',
  '/about'
)
on conflict (id) do nothing;

alter table public.site_content
  add column if not exists home_featured boolean not null default false;

create unique index if not exists site_content_single_home_featured_video
  on public.site_content (home_featured)
  where home_featured;

create or replace function public.clear_unpublished_home_featured_video()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not new.published then
    new.home_featured := false;
  end if;
  return new;
end;
$$;

drop trigger if exists clear_unpublished_home_featured_video on public.site_content;
create trigger clear_unpublished_home_featured_video
  before insert or update of published on public.site_content
  for each row
  execute function public.clear_unpublished_home_featured_video();

create or replace function public.set_home_featured_video(p_content_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_site_admin() then
    raise exception 'Only site administrators can select the Home video.'
      using errcode = '42501';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtext('public.site_content.home_featured')::bigint
  );

  if p_content_id is not null and not exists (
    select 1
    from public.site_content
    where id = p_content_id
      and kind = 'video'
      and published
  ) then
    raise exception 'Select a published video to feature on Home.'
      using errcode = '22023';
  end if;

  update public.site_content
  set home_featured = false
  where home_featured;

  if p_content_id is not null then
    update public.site_content
    set home_featured = true
    where id = p_content_id;
  end if;
end;
$$;

revoke all on function public.set_home_featured_video(uuid) from public;
grant execute on function public.set_home_featured_video(uuid) to authenticated;

revoke all on function public.clear_unpublished_home_featured_video() from public;

drop policy if exists "Site admins can list bucket media" on storage.objects;
create policy "Site admins can list bucket media"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'public-media' and public.is_site_admin());

create table if not exists public.home_founders (
  id text primary key check (id = 'home'),
  message text not null default '' check (length(message) <= 1200),
  founder_name text not null default '' check (length(founder_name) <= 120),
  photo_paths text[] not null default '{}' check (cardinality(photo_paths) <= 4),
  updated_at timestamptz not null default now()
);

alter table public.home_founders enable row level security;
revoke all on public.home_founders from anon, authenticated;
grant select on public.home_founders to anon, authenticated;
grant update on public.home_founders to authenticated;

create policy "Anyone can read the Home founder section"
  on public.home_founders
  for select
  to anon, authenticated
  using (id = 'home');

create policy "Site admins can update the Home founder section"
  on public.home_founders
  for update
  to authenticated
  using (id = 'home' and public.is_site_admin())
  with check (id = 'home' and public.is_site_admin());

insert into public.home_founders (id)
values ('home')
on conflict (id) do nothing;

create policy "Anyone can view published Home founder photos"
  on storage.objects
  for select
  to anon, authenticated
  using (
    bucket_id = 'public-media'
    and exists (
      select 1
      from public.home_founders
      where home_founders.id = 'home'
        and storage.objects.name = any(home_founders.photo_paths)
    )
  );

-- After creating an administrator account in Supabase Auth, authorize it with:
-- insert into public.admin_emails (email)
-- values (lower('admin@example.com'));

create table if not exists public.about_page (
  id text primary key check (id = 'about'),
  story_paragraphs text[] not null check (cardinality(story_paragraphs) between 1 and 6),
  founder_name text not null check (length(trim(founder_name)) between 1 and 120),
  founded_year smallint not null check (founded_year between 1800 and 2100),
  location text not null check (length(trim(location)) between 1 and 120),
  registration_number text not null check (length(trim(registration_number)) between 1 and 40),
  pan_number text not null check (pan_number ~ '^[A-Z]{5}[0-9]{4}[A-Z]$'),
  contact_email text not null check (length(trim(contact_email)) between 3 and 254),
  contact_phone text not null check (contact_phone ~ '^[0-9]{10}$'),
  photo_paths text[] not null check (cardinality(photo_paths) = 2),
  updated_at timestamptz not null default now()
);

alter table public.about_page enable row level security;
revoke all on public.about_page from anon, authenticated;
grant select on public.about_page to anon, authenticated;
grant update on public.about_page to authenticated;

create policy "Anyone can read the About page"
  on public.about_page
  for select
  to anon, authenticated
  using (id = 'about');

create policy "Site admins can update the About page"
  on public.about_page
  for update
  to authenticated
  using (id = 'about' and public.is_site_admin())
  with check (id = 'about' and public.is_site_admin());

insert into public.about_page (
  id,
  story_paragraphs,
  founder_name,
  founded_year,
  location,
  registration_number,
  pan_number,
  contact_email,
  contact_phone,
  photo_paths
)
values (
  'about',
  array[
    'RRNGO was born from a simple, powerful belief: people closest to a challenge should have a meaningful voice in shaping its solutions.',
    'We began in New Delhi in 2026, working with a small group of volunteers determined to make a difference in their own backyard. What started as informal community meetings grew into structured programmes touching thousands of lives.',
    'Today, our four programmes — Education, Healthcare, Women Empowerment and Child Hunger — are guided by the communities they serve. Our role is to show up with respect, bring resources, and support the work already happening.'
  ],
  'Raj Kumar Gupta',
  2026,
  'New Delhi, India',
  '748',
  'AACTR7687Q',
  'rk.16@rrtfound.com',
  '8765824343',
  array['/rr-trust-overview.jpg', '/darpan-registration-certificate-redacted.jpg']
)
on conflict (id) do update
set story_paragraphs = excluded.story_paragraphs,
    founder_name = excluded.founder_name,
    founded_year = excluded.founded_year,
    location = excluded.location,
    registration_number = excluded.registration_number,
    pan_number = excluded.pan_number,
    contact_email = excluded.contact_email,
    contact_phone = excluded.contact_phone,
    photo_paths = excluded.photo_paths,
    updated_at = now();
