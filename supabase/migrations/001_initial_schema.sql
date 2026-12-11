-- 001_initial_schema.sql
-- Production schema & strict Row Level Security (RLS) for Ankit Sahu's 3D Portfolio
-- Admin privileges are strictly locked to: (auth.jwt() ->> 'email') = 'ankitsahuupco@gmail.com'

create extension if not exists pgcrypto;

-- ============================================================================
-- 1. PROJECTS TABLE
-- ============================================================================
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  summary text not null check (char_length(trim(summary)) between 1 and 300),
  description text not null check (char_length(trim(description)) between 1 and 4000),
  tech_stack text[] not null default '{}',
  github_url text not null check (github_url ~ '^https?://'),
  live_url text null check (live_url is null or live_url ~ '^https?://'),
  image_url text null check (image_url is null or image_url ~ '^https?://'),
  featured boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_projects_display_order on public.projects (display_order asc, created_at desc);

alter table public.projects enable row level security;

drop policy if exists "Public can read projects" on public.projects;
create policy "Public can read projects"
  on public.projects
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admin can insert projects" on public.projects;
create policy "Admin can insert projects"
  on public.projects
  for insert
  to authenticated
  with check ((auth.jwt() ->> 'email') = 'ankitsahuupco@gmail.com');

drop policy if exists "Admin can update projects" on public.projects;
create policy "Admin can update projects"
  on public.projects
  for update
  to authenticated
  using ((auth.jwt() ->> 'email') = 'ankitsahuupco@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'ankitsahuupco@gmail.com');

drop policy if exists "Admin can delete projects" on public.projects;
create policy "Admin can delete projects"
  on public.projects
  for delete
  to authenticated
  using ((auth.jwt() ->> 'email') = 'ankitsahuupco@gmail.com');

-- ============================================================================
-- 2. REVIEWS TABLE (Visitor 5-Star Ratings & Comments)
-- ============================================================================
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  project_id uuid null references public.projects(id) on delete cascade,
  visitor_name text not null check (char_length(trim(visitor_name)) >= 1 and char_length(visitor_name) <= 60),
  rating integer not null check (rating >= 1 and rating <= 5),
  comment text not null check (char_length(trim(comment)) >= 1 and char_length(comment) <= 500),
  created_at timestamptz not null default now()
);

create index if not exists idx_reviews_created_at on public.reviews (created_at desc);
create index if not exists idx_reviews_project_id on public.reviews (project_id);

alter table public.reviews enable row level security;

drop policy if exists "Public can read reviews" on public.reviews;
create policy "Public can read reviews"
  on public.reviews
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can submit reviews" on public.reviews;
create policy "Public can submit reviews"
  on public.reviews
  for insert
  to anon, authenticated
  with check (
    rating >= 1
    and rating <= 5
    and char_length(trim(visitor_name)) between 1 and 60
    and char_length(trim(comment)) between 1 and 500
  );

-- Note: No UPDATE policy is defined, so public & non-admin UPDATE is strictly denied.

drop policy if exists "Admin can delete reviews" on public.reviews;
create policy "Admin can delete reviews"
  on public.reviews
  for delete
  to authenticated
  using ((auth.jwt() ->> 'email') = 'ankitsahuupco@gmail.com');

-- ============================================================================
-- 3. CONTACT MESSAGES TABLE
-- ============================================================================
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) >= 1 and char_length(name) <= 100),
  email text not null check (char_length(trim(email)) >= 3 and char_length(email) <= 160 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  subject text not null check (char_length(trim(subject)) >= 1 and char_length(subject) <= 160),
  message text not null check (char_length(trim(message)) >= 1 and char_length(message) <= 2000),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_contact_messages_created_at on public.contact_messages (created_at desc);

alter table public.contact_messages enable row level security;

drop policy if exists "Public can submit contact messages" on public.contact_messages;
create policy "Public can submit contact messages"
  on public.contact_messages
  for insert
  to anon, authenticated
  with check (is_read = false);

drop policy if exists "Admin can read contact messages" on public.contact_messages;
create policy "Admin can read contact messages"
  on public.contact_messages
  for select
  to authenticated
  using ((auth.jwt() ->> 'email') = 'ankitsahuupco@gmail.com');

drop policy if exists "Admin can update contact messages" on public.contact_messages;
create policy "Admin can update contact messages"
  on public.contact_messages
  for update
  to authenticated
  using ((auth.jwt() ->> 'email') = 'ankitsahuupco@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'ankitsahuupco@gmail.com');

drop policy if exists "Admin can delete contact messages" on public.contact_messages;
create policy "Admin can delete contact messages"
  on public.contact_messages
  for delete
  to authenticated
  using ((auth.jwt() ->> 'email') = 'ankitsahuupco@gmail.com');

-- ============================================================================
-- 4. SITE SETTINGS TABLE (Admin-configurable links such as YouTube URL)
-- ============================================================================
create table if not exists public.site_settings (
  key text primary key,
  value text not null check (char_length(value) <= 500),
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

drop policy if exists "Public can read site settings" on public.site_settings;
create policy "Public can read site settings"
  on public.site_settings
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admin can insert site settings" on public.site_settings;
create policy "Admin can insert site settings"
  on public.site_settings
  for insert
  to authenticated
  with check ((auth.jwt() ->> 'email') = 'ankitsahuupco@gmail.com');

drop policy if exists "Admin can update site settings" on public.site_settings;
create policy "Admin can update site settings"
  on public.site_settings
  for update
  to authenticated
  using ((auth.jwt() ->> 'email') = 'ankitsahuupco@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'ankitsahuupco@gmail.com');

drop policy if exists "Admin can delete site settings" on public.site_settings;
create policy "Admin can delete site settings"
  on public.site_settings
  for delete
  to authenticated
  using ((auth.jwt() ->> 'email') = 'ankitsahuupco@gmail.com');
