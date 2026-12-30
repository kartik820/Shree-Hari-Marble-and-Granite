-- Database data only. The owner supplies a PUBLIC OpenPGP encryption key
-- separately. The private recovery key never enters Postgres or the repo.
create extension if not exists pg_cron;
create table catalogue_internal.snapshot_recipient (
    singleton boolean primary key default true check(singleton),
    public_key bytea not null
);
create table catalogue_internal.business_snapshots (
    snapshot_day date primary key,
    captured_at timestamptz not null,
    ciphertext bytea not null,
    sha256 text not null
);
alter table catalogue_internal.snapshot_recipient enable row level security;
alter table catalogue_internal.business_snapshots enable row level security;
revoke all on catalogue_internal.snapshot_recipient,catalogue_internal.business_snapshots
    from public,anon,authenticated,service_role;
create policy internal_recipients_only on catalogue_internal.snapshot_recipient
    as restrictive for all to anon,authenticated using(false) with check(false);
create policy internal_snapshots_only on catalogue_internal.business_snapshots
    as restrictive for all to anon,authenticated using(false) with check(false);

create function catalogue_internal.capture_business_snapshot() returns void
language plpgsql security invoker set search_path='' as $$
declare
    k bytea;
    payload bytea;
    stamp timestamptz := statement_timestamp();
    d date := (stamp at time zone 'Asia/Kolkata')::date;
begin
    select public_key into strict k from catalogue_internal.snapshot_recipient;
    -- All data is read against the same statement snapshot. Exclude login,
    -- MFA, session, traffic and budget metadata. Never return plaintext.
    select extensions.pgp_pub_encrypt(
      jsonb_build_object(
        'format',1,'captured_at',stamp,
        'tables',jsonb_build_object(
          'categories',coalesce((select jsonb_agg(c order by c.id) from public.categories c),'[]'::jsonb),
          'varieties',coalesce((select jsonb_agg(v order by v.id) from public.varieties v),'[]'::jsonb),
          'admin_users',coalesce((select jsonb_agg(a order by a.user_id) from public.admin_users a),'[]'::jsonb),
          'customer_enquiries',coalesce((select jsonb_agg(e order by e.id) from public.customer_enquiries e),'[]'::jsonb)),
        'image_inventory',coalesce((select jsonb_agg(jsonb_build_object('path',o.name,
            'size',o.metadata->>'size','etag',o.metadata->>'eTag') order by o.name)
            from storage.objects o where o.bucket_id='product-images'),'[]'::jsonb)
      )::text,k,'cipher-algo=aes256,compress-algo=1,unicode-mode=1') into strict payload;
    insert into catalogue_internal.business_snapshots(snapshot_day,captured_at,ciphertext,sha256)
    values(d,stamp,payload,encode(extensions.digest(payload,'sha256'),'hex'))
    on conflict(snapshot_day) do nothing;
    -- Only rotate copies created by this job, after today's backup exists.
    delete from catalogue_internal.business_snapshots where snapshot_day < d-29;
    delete from catalogue_internal.admin_activity where last_seen < stamp-interval '24 hours';
end
$$;
revoke all on function catalogue_internal.capture_business_snapshot() from public,anon,authenticated,service_role;
-- UTC 21:00 = next day 02:30 India time.
select cron.schedule('shree-hari-business-snapshot','0 21 * * *',
                     'select catalogue_internal.capture_business_snapshot()');
