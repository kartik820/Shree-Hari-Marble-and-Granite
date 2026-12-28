-- Additive catalogue and private enquiry workflow. No existing rows deleted.
begin;
alter table public.categories add column additional_images text[] not null default '{}',
  add constraint categories_additional_images_valid check (
    cardinality(additional_images)<=4 and array_position(additional_images,null) is null
    and coalesce(array_to_string(additional_images,','),'') ~ '^($|categories/[a-f0-9-]{36}\.(webp|jpg|png|avif)(,categories/[a-f0-9-]{36}\.(webp|jpg|png|avif))*$)');
alter table public.varieties add column additional_images text[] not null default '{}',
  add constraint varieties_additional_images_valid check (
    cardinality(additional_images)<=4 and array_position(additional_images,null) is null
    and coalesce(array_to_string(additional_images,','),'') ~ '^($|varieties/[a-f0-9-]{36}\.(webp|jpg|png|avif)(,varieties/[a-f0-9-]{36}\.(webp|jpg|png|avif))*$)');
create table public.customer_enquiries (
 id uuid primary key default gen_random_uuid(),
 created_at timestamptz not null default now(),
 customer_name text not null check (char_length(trim(customer_name)) between 1 and 120),
 phone text not null check (phone ~ '^\+?[0-9]{10,15}$'),
 material text not null check (char_length(trim(material)) between 1 and 250),
 area_sqft numeric(15,4) check (area_sqft is null or area_sqft between 0.0001 and 10000000000),
 notes text not null default '' check (char_length(notes)<=600),
 status text not null default 'new' check (status in ('new','contacted','closed'))
);
create index customer_enquiries_recent_idx on public.customer_enquiries (created_at desc);
create index customer_enquiries_phone_recent_idx on public.customer_enquiries (phone,created_at desc);
alter table public.customer_enquiries enable row level security;
revoke all on public.customer_enquiries from public, anon, authenticated;
grant insert(customer_name,phone,material,area_sqft,notes) on public.customer_enquiries to anon;
grant select,delete on public.customer_enquiries to authenticated;
grant update(status) on public.customer_enquiries to authenticated;
create policy enquiry_public_submit on public.customer_enquiries for insert to anon
 with check (status='new' and created_at >= now()-interval '1 minute' and created_at<=now()+interval '1 minute');
create policy enquiry_admin_read on public.customer_enquiries for select to authenticated
 using ((select exists(select 1 from public.admin_users where user_id=(select auth.uid()))));
create policy enquiry_admin_status on public.customer_enquiries for update to authenticated
 using ((select exists(select 1 from public.admin_users where user_id=(select auth.uid()))))
 with check ((select exists(select 1 from public.admin_users where user_id=(select auth.uid()))));
create policy enquiry_admin_delete on public.customer_enquiries for delete to authenticated
 using ((select exists(select 1 from public.admin_users where user_id=(select auth.uid()))));
-- Limit even direct anonymous Data API submits, avoiding bypass of the Vercel limit.
create function catalogue_internal.enquiry_submit_limit() returns trigger
 language plpgsql security definer set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(49261228);
 if (select count(*) from public.customer_enquiries where created_at>=now()-interval '1 minute') >= 30
  or (select count(*) from public.customer_enquiries where phone=new.phone and created_at>=now()-interval '10 minutes') >= 3 then
  raise sqlstate 'PT429' using message='Please try again later';
 end if;
 return new;
end $$;
revoke all on function catalogue_internal.enquiry_submit_limit() from public, anon, authenticated;
create trigger enquiry_submit_limit before insert on public.customer_enquiries
 for each row execute function catalogue_internal.enquiry_submit_limit();
commit;
