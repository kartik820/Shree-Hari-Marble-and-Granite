-- Every catalogue/storage write policy depends on the caller's own admin row.
create function catalogue_internal.session_is_current() returns boolean
language sql stable security definer set search_path = '' as $$
    select exists (
        select 1 from auth.sessions s
        where s.id = nullif(auth.jwt()->>'session_id','')::uuid
        and s.user_id = auth.uid()
        and (s.not_after is null or s.not_after > now())
        and (
            (auth.jwt()->>'aal' = 'aal2' and s.aal::text = 'aal2')
            or not exists (
                select 1 from auth.mfa_factors f
                where f.user_id = s.user_id and f.status = 'verified'
            )
        )
    )
$$;
revoke all on function catalogue_internal.session_is_current() from public, anon;
grant execute on function catalogue_internal.session_is_current() to authenticated;
create policy "Current session and verified second factor if enrolled"
on public.admin_users as restrictive for select to authenticated
using ((select catalogue_internal.session_is_current()));
