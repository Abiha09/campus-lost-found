-- =====================================================================
-- Campus Lost & Found  -  COMPLETE DATABASE SETUP
-- Supabase Dashboard -> SQL Editor -> New query -> paste ALL -> Run
-- =====================================================================

-- ---------- 1. TABLES (as per the Step 2 data model) ----------

create table public.users (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  name       varchar(100) not null,
  email      varchar(150) not null unique,
  role       varchar(10)  not null default 'student' check (role in ('student','admin')),
  created_at timestamp default now()
);

create table public.categories (
  category_id   int generated always as identity primary key,
  category_name varchar(50) not null unique
);

create table public.items (
  item_id     int generated always as identity primary key,
  user_id     uuid not null references public.users(user_id),
  category_id int  not null references public.categories(category_id),
  title       varchar(100) not null,
  description text,
  item_type   varchar(5) not null check (item_type in ('lost','found')),
  location    varchar(100) not null,
  item_date   date not null,
  status      varchar(10) default 'pending' check (status in ('pending','approved','rejected','returned')),
  reviewed_by uuid references public.users(user_id)
);

create table public.claims (
  claim_id          int generated always as identity primary key,
  item_id           int  not null references public.items(item_id),
  claimant_id       uuid not null references public.users(user_id),
  proof_description text not null,
  claim_date        date default current_date,
  status            varchar(10) default 'pending' check (status in ('pending','approved','rejected')),
  admin_remarks     text,
  reviewed_by       uuid references public.users(user_id),
  unique (item_id, claimant_id)            -- one student can claim an item only once
);

create table public.claim_images (
  image_id    int generated always as identity primary key,
  claim_id    int  not null references public.claims(claim_id) on delete cascade,
  uploaded_by uuid not null references public.users(user_id),
  image_url   text not null,               -- storage path (private bucket)
  uploaded_at timestamp default now()
);

create table public.notifications (
  notification_id int generated always as identity primary key,
  user_id    uuid not null references public.users(user_id),
  message    text not null,
  is_read    boolean default false,
  created_at timestamp default now()
);

create table public.returns (
  return_id           int generated always as identity primary key,
  claim_id            int not null unique references public.claims(claim_id),
  return_date         date not null,
  confirmation_status varchar(10) default 'pending' check (confirmation_status in ('pending','confirmed')),
  recorded_by         uuid not null references public.users(user_id)
);

-- Default categories
insert into public.categories (category_name) values
  ('ID Card'), ('Wallet'), ('Electronics'), ('Books'), ('Keys'), ('Other');

-- ---------- 2. AUTO-CREATE PROFILE ROW WHEN SOMEONE SIGNS UP ----------
-- Supabase Auth creates the user; this trigger adds the matching row to public.users.
-- The role is always 'student' (an admin can only be created through SQL).

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.users (user_id, name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.email
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------- 3. HELPER: is current user admin? ----------

create or replace function public.is_admin()
returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.users where user_id = auth.uid() and role = 'admin');
$$;

-- ---------- 4. ROW LEVEL SECURITY (role based access) ----------

alter table public.users         enable row level security;
alter table public.categories    enable row level security;
alter table public.items         enable row level security;
alter table public.claims        enable row level security;
alter table public.claim_images  enable row level security;
alter table public.notifications enable row level security;
alter table public.returns       enable row level security;

-- users: a student sees only their own row, the admin sees all rows
create policy users_select on public.users for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- categories: every logged-in user can read, only the admin can change
create policy categories_select on public.categories for select to authenticated using (true);
create policy categories_admin_all on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- items
create policy items_select on public.items for select to authenticated
  using (
    status = 'approved'
    or user_id = auth.uid()
    or public.is_admin()
    or exists (select 1 from public.claims c where c.item_id = items.item_id and c.claimant_id = auth.uid())
  );
create policy items_insert on public.items for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending' and reviewed_by is null);
create policy items_update_own on public.items for update to authenticated
  using (user_id = auth.uid() and status in ('pending','rejected','approved'))
  with check (user_id = auth.uid() and status = 'pending' and reviewed_by is null);
create policy items_delete_own on public.items for delete to authenticated
  using (user_id = auth.uid() and status in ('pending','rejected','approved'));
create policy items_admin_all on public.items for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- claims: the proof is visible only to the claimant and the admin
create policy claims_select on public.claims for select to authenticated
  using (claimant_id = auth.uid() or public.is_admin());
create policy claims_insert on public.claims for insert to authenticated
  with check (
    claimant_id = auth.uid()
    and status = 'pending' and reviewed_by is null and admin_remarks is null
    and exists (select 1 from public.items i
                where i.item_id = claims.item_id and i.status = 'approved' and i.user_id <> auth.uid())
  );
create policy claims_admin_update on public.claims for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- claim_images
create policy claim_images_select on public.claim_images for select to authenticated
  using (uploaded_by = auth.uid() or public.is_admin());
create policy claim_images_insert on public.claim_images for insert to authenticated
  with check (uploaded_by = auth.uid());

-- notifications: each user sees only their own
create policy notifications_select on public.notifications for select to authenticated
  using (user_id = auth.uid());
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- returns
create policy returns_select on public.returns for select to authenticated
  using (public.is_admin()
         or exists (select 1 from public.claims c where c.claim_id = returns.claim_id and c.claimant_id = auth.uid()));
create policy returns_admin_all on public.returns for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------- 5. PRIVATE STORAGE BUCKET FOR PROOF PICTURES ----------

insert into storage.buckets (id, name, public)
values ('claim-proofs', 'claim-proofs', false)
on conflict (id) do nothing;

create policy "students upload own proofs" on storage.objects for insert to authenticated
  with check (bucket_id = 'claim-proofs' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "owner or admin reads proofs" on storage.objects for select to authenticated
  using (bucket_id = 'claim-proofs'
         and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- ---------- 6. ADMIN FUNCTIONS (every decision stores the admin's ID) ----------

-- Approve / reject a report + notify the student
create or replace function public.review_item(p_item_id int, p_status text)
returns void language plpgsql security definer set search_path = public as $$
declare v_owner uuid; v_title text;
begin
  if not public.is_admin() then raise exception 'Only admin can do this'; end if;
  if p_status not in ('approved','rejected') then raise exception 'Invalid status'; end if;

  select user_id, title into v_owner, v_title from public.items where item_id = p_item_id;
  if v_owner is null then raise exception 'Item not found'; end if;

  update public.items set status = p_status, reviewed_by = auth.uid() where item_id = p_item_id;

  insert into public.notifications (user_id, message)
  values (v_owner, format('Your report "%s" was %s by the admin.', v_title, p_status));
end;
$$;

-- Approve / reject a claim (with remarks) + notify the student
create or replace function public.decide_claim(p_claim_id int, p_status text, p_remarks text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_claimant uuid; v_title text;
begin
  if not public.is_admin() then raise exception 'Only admin can do this'; end if;
  if p_status not in ('approved','rejected') then raise exception 'Invalid status'; end if;

  select c.claimant_id, i.title into v_claimant, v_title
  from public.claims c join public.items i on i.item_id = c.item_id
  where c.claim_id = p_claim_id;
  if v_claimant is null then raise exception 'Claim not found'; end if;

  update public.claims
  set status = p_status, admin_remarks = nullif(p_remarks, ''), reviewed_by = auth.uid()
  where claim_id = p_claim_id;

  insert into public.notifications (user_id, message)
  values (v_claimant, format('Your claim for "%s" was %s.%s', v_title, p_status,
          case when nullif(p_remarks,'') is not null then ' Remarks: ' || p_remarks else '' end));
end;
$$;

-- Record the hand-over of an item (approved claims only)
create or replace function public.record_return(p_claim_id int)
returns void language plpgsql security definer set search_path = public as $$
declare v_item int; v_claimant uuid; v_status text; v_title text;
begin
  if not public.is_admin() then raise exception 'Only admin can do this'; end if;

  select c.item_id, c.claimant_id, c.status, i.title into v_item, v_claimant, v_status, v_title
  from public.claims c join public.items i on i.item_id = c.item_id
  where c.claim_id = p_claim_id;

  if v_item is null then raise exception 'Claim not found'; end if;
  if v_status <> 'approved' then raise exception 'Only an approved claim can be returned'; end if;

  insert into public.returns (claim_id, return_date, confirmation_status, recorded_by)
  values (p_claim_id, current_date, 'confirmed', auth.uid());

  update public.items set status = 'returned' where item_id = v_item;

  -- automatically reject the other pending claims for this item
  update public.claims
  set status = 'rejected', admin_remarks = 'Item was returned to another claimant', reviewed_by = auth.uid()
  where item_id = v_item and claim_id <> p_claim_id and status = 'pending';

  insert into public.notifications (user_id, message)
  values (v_claimant, format('Your item "%s" has been marked as returned to you.', v_title));
end;
$$;

-- Admin dashboard totals
create or replace function public.admin_summary()
returns table (total_lost bigint, total_found bigint, total_pending bigint, total_returned bigint)
language sql security definer stable set search_path = public as $$
  select
    count(*) filter (where item_type = 'lost'),
    count(*) filter (where item_type = 'found'),
    count(*) filter (where status = 'pending'),
    count(*) filter (where status = 'returned')
  from public.items
  where public.is_admin();
$$;

grant execute on function public.review_item(int, text)         to authenticated;
grant execute on function public.decide_claim(int, text, text)  to authenticated;
grant execute on function public.record_return(int)             to authenticated;
grant execute on function public.admin_summary()                to authenticated;

-- =====================================================================
-- TO CREATE AN ADMIN (first register normally on the website, then run this):
--   update public.users set role = 'admin' where email = 'your-admin@email.com';
-- =====================================================================
