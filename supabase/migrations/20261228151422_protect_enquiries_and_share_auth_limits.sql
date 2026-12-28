-- Private, short-lived counters shared across function instances. The gateway
-- receives only a scoped digest. Emails, phone numbers and IPs are not stored.
create table catalogue_internal.request_budgets (
    bucket text primary key check (bucket ~ '^[0-9a-f]{64}$'),
    expires_at timestamptz not null,
    hits integer not null check (hits>0)
);
alter table catalogue_internal.request_budgets enable row level security;
create index request_budget_expiry on catalogue_internal.request_budgets(expires_at);
revoke all on catalogue_internal.request_budgets from public,anon,authenticated;
create policy "Only backend budgets" on catalogue_internal.request_budgets
    as restrictive for all to anon,authenticated using (false) with check (false);
grant usage on schema catalogue_internal to service_role;
grant select,insert,update,delete on catalogue_internal.request_budgets to service_role;

create function public.consume_request_budget(bucket_key text,window_limit integer)
returns boolean language plpgsql security invoker set search_path='' as $$
declare
    stamp timestamptz := statement_timestamp();
    n integer;
begin
    if bucket_key is null or bucket_key !~ '^[0-9a-f]{64}$'
        or window_limit is null or window_limit not between 1 and 60 then
        raise exception 'Invalid budget' using errcode='22023';
    end if;
    -- Remove expired entries in small batches, skipping concurrent requests.
    delete from catalogue_internal.request_budgets as d
     where d.bucket in (select e.bucket from catalogue_internal.request_budgets as e
              where e.expires_at <= stamp and e.bucket <> bucket_key
              order by e.expires_at limit 32 for update skip locked);
    insert into catalogue_internal.request_budgets as t (bucket,expires_at,hits)
     values (bucket_key,stamp+interval '60 seconds',1)
     on conflict(bucket) do update set
         expires_at = case when t.expires_at<=stamp then excluded.expires_at else t.expires_at end,
         hits = case when t.expires_at<=stamp then 1 else least(t.hits+1,61) end
     returning hits into n;
    return n<=window_limit;
end $$;
revoke all on function public.consume_request_budget(text,integer) from public,anon,authenticated;
grant execute on function public.consume_request_budget(text,integer) to service_role;
