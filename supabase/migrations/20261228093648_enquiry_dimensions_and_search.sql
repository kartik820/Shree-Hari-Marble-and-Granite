-- Older forms supplied only an area. Leave those records unchanged.
alter table public.customer_enquiries
  add column quantity integer check (quantity between 1 and 100000),
  add column length_ft numeric(10,4) check (length_ft between 0.01 and 100000),
  add column width_ft numeric(10,4) check (width_ft between 0.01 and 100000),
  add constraint enquiry_measurements_match check (
    (length_ft is null and width_ft is null and (quantity is null or area_sqft is null))
    or (length_ft is not null and width_ft is not null and quantity is not null
        and area_sqft is not null and area_sqft = round(length_ft * width_ft * quantity, 4))
  );
grant insert(quantity, length_ft, width_ft) on public.customer_enquiries to anon;

-- RLS still governs every read. Pass search terms in the request body, not URLs.
create function public.search_customer_enquiries(search_term text, status_filter text, page_index integer)
returns setof public.customer_enquiries language sql stable security invoker set search_path=''
as $$
  select e.* from public.customer_enquiries e
  where (status_filter = '' or e.status = status_filter)
    and (search_term = ''
      or strpos(lower(e.customer_name), lower(left(search_term,100))) > 0
      or strpos(lower(e.material), lower(left(search_term,100))) > 0
      or (left(search_term,100) ~ '^[+0-9 ()-]*[0-9][+0-9 ()-]*$' and
          strpos(e.phone, regexp_replace(left(search_term,100), '[^0-9]', '', 'g')) > 0))
  order by e.created_at desc, e.id desc
  limit 21 offset (least(greatest(page_index,0),1000000)*20)
$$;
revoke all on function public.search_customer_enquiries(text,text,integer) from public, anon;
grant execute on function public.search_customer_enquiries(text,text,integer) to authenticated;
