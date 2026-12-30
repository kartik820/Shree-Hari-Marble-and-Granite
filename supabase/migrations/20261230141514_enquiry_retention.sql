-- Closed enquiries enter a review queue after 90 days. A reopened enquiry
-- leaves it immediately. Never purge a customer's details on a timer.
alter table public.customer_enquiries add column closed_at timestamptz;
update public.customer_enquiries set closed_at=statement_timestamp() where status='closed';
create function catalogue_internal.track_enquiry_closure() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
    if new.status <> 'closed' then new.closed_at := null;
    elsif tg_op='INSERT' then new.closed_at := coalesce(new.closed_at,statement_timestamp());
    elsif old.status is distinct from new.status then
        new.closed_at := statement_timestamp();
    else new.closed_at := old.closed_at;
    end if;
    return new;
end
$$;
revoke all on function catalogue_internal.track_enquiry_closure() from public,anon,authenticated;
create trigger mark_enquiry_closed before insert or update of status on public.customer_enquiries
    for each row execute function catalogue_internal.track_enquiry_closure();
grant select(closed_at) on public.customer_enquiries to authenticated;
create function public.enquiries_due_for_review(page_index integer, search_term text)
returns setof public.customer_enquiries language sql stable security invoker set search_path='' as $$
    select e.* from public.customer_enquiries e
    where status='closed' and closed_at<=now()-interval '90 days'
      and (search_term='' or strpos(lower(customer_name),lower(left(search_term,100)))>0
           or strpos(lower(material),lower(left(search_term,100)))>0
           or (search_term ~ '^[+0-9 ()-]*[0-9][+0-9 ()-]*$' and
               strpos(phone,regexp_replace(left(search_term,100),'[^0-9]','','g'))>0))
    order by closed_at, id limit 21 offset least(greatest(page_index,0),1000000)*20
$$;
revoke all on function public.enquiries_due_for_review(integer,text) from public,anon;
grant execute on function public.enquiries_due_for_review(integer,text) to authenticated;
notify pgrst, 'reload schema';
