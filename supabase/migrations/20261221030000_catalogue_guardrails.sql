-- Admin ALL policy still permits managing unpublished rows.
alter policy "Public can view active varieties" on public.varieties
using (is_active is true and exists (
    select 1 from public.categories c where c.id = varieties.category_id and c.is_active is true
));

alter table public.categories add constraint categories_content_check check (
    name_en is not null and char_length(btrim(name_en)) between 1 and 120
    and char_length(name_gu) <= 120 and char_length(name_en) <= 120
    and char_length(description_en) <= 3000 and char_length(description_gu) <= 3000
    and slug is not null and char_length(slug) <= 120 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    and image_path ~ '^categories/[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}[.](jpg|png|webp|avif)$'
);
alter table public.varieties add constraint varieties_content_check check (
    name_en is not null and char_length(btrim(name_en)) between 1 and 120
    and char_length(name_gu) <= 120 and char_length(name_en) <= 120
    and char_length(description_en) <= 3000 and char_length(description_gu) <= 3000
    and char_length(colour) <= 160 and char_length(size) <= 160
    and char_length(thickness) <= 160 and char_length(finish) <= 160
    and image_path ~ '^varieties/[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}[.](jpg|png|webp|avif)$'
);

create policy "Require catalogue image names" on storage.objects as restrictive
for insert to authenticated with check (
    bucket_id <> 'product-images' or name ~ '^(categories|varieties)/[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}[.](jpg|png|webp|avif)$'
);

-- One fixed-size counter per admin. Failed transactions roll back the count.
create schema catalogue_internal;
revoke all on schema catalogue_internal from public, anon, authenticated;
create table catalogue_internal.write_windows (
    actor uuid primary key,
    starts_at timestamptz not null,
    writes integer not null
);
alter table catalogue_internal.write_windows enable row level security;
revoke all on catalogue_internal.write_windows from public, anon, authenticated;
create function catalogue_internal.limit_writes() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
    actor_id uuid := auth.uid();
    current_minute timestamptz := date_trunc('minute', statement_timestamp());
    n integer;
begin
    -- Only count direct API writes, not cascades or maintenance.
    if actor_id is null or pg_trigger_depth() > 1 then return null; end if;
    insert into catalogue_internal.write_windows as w values (actor_id, current_minute, 1)
    on conflict (actor) do update set starts_at = excluded.starts_at,
        writes = case when w.starts_at = excluded.starts_at then w.writes + 1 else 1 end
    returning writes into n;
    if n > 60 then
        raise sqlstate 'PT429' using message = 'Wait until the next minute before saving more items.';
    end if;
    return null;
end;
$$;
revoke all on function catalogue_internal.limit_writes() from public, anon, authenticated;
create trigger limit_category_writes after insert or update or delete on public.categories
for each row execute function catalogue_internal.limit_writes();
create trigger limit_variety_writes after insert or update or delete on public.varieties
for each row execute function catalogue_internal.limit_writes();
