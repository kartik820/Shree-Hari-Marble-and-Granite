-- Last genuine dashboard activity, never refresh-token or password data.
create table catalogue_internal.admin_activity (
    session_id uuid primary key,
    last_seen timestamptz not null
);
alter table catalogue_internal.admin_activity enable row level security;
revoke all on catalogue_internal.admin_activity from public, anon, authenticated, service_role;
create policy internal_activity_only on catalogue_internal.admin_activity
    as restrictive for all to anon,authenticated using(false) with check(false);

-- Keep the existing session ownership, expiration and second-factor rules.
-- A new session may register during its first 15 minutes only. Refreshing an
-- access token or removing stale rows must never bring expired access back.
create or replace function catalogue_internal.session_is_current()
returns boolean language sql stable security definer set search_path='' as $$
    select exists (
        select 1 from auth.sessions s
        left join catalogue_internal.admin_activity a on a.session_id=s.id
        where s.id=nullif(auth.jwt()->>'session_id','')::uuid
          and s.user_id=auth.uid()
          and (s.not_after is null or s.not_after>now())
          and coalesce(a.last_seen,s.created_at)>now()-interval '15 minutes'
          and ((auth.jwt()->>'aal'='aal2' and s.aal::text='aal2')
            or not exists(select 1 from auth.mfa_factors f
                          where f.user_id=s.user_id and f.status='verified'))
    )
$$;
revoke all on function catalogue_internal.session_is_current() from public,anon;
grant execute on function catalogue_internal.session_is_current() to authenticated;

-- No parameters. Only the server-verified caller's own current session can
-- advance. Returns false for expired sessions and null for non-admin users.
create function catalogue_internal.record_admin_activity()
returns boolean language plpgsql security definer set search_path='' as $$
declare
    sid uuid := nullif(auth.jwt()->>'session_id','')::uuid;
begin
    if auth.uid() is null or sid is null or not exists (
        select 1 from public.admin_users where user_id=auth.uid()
    ) then return null; end if;
    if not catalogue_internal.session_is_current() then return false; end if;
    insert into catalogue_internal.admin_activity as a(session_id,last_seen)
        values(sid,statement_timestamp())
        on conflict(session_id) do update set last_seen=greatest(a.last_seen,excluded.last_seen)
        where a.last_seen > statement_timestamp()-interval '15 minutes';
    return found;
end;
$$;
revoke all on function catalogue_internal.record_admin_activity() from public,anon,service_role;
grant usage on schema catalogue_internal to authenticated;
grant execute on function catalogue_internal.record_admin_activity() to authenticated;
create function public.record_admin_activity() returns boolean
    language sql volatile security invoker set search_path='' as $$
    select catalogue_internal.record_admin_activity()
$$;
revoke all on function public.record_admin_activity() from public,anon,service_role;
grant execute on function public.record_admin_activity() to authenticated;
notify pgrst, 'reload schema';
