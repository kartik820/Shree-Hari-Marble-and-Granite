-- Only the server can submit an enquiry after browser verification.
-- Keep existing dashboard read, status, and delete policies intact.
revoke insert (customer_name,phone,material,area_sqft,notes,quantity,length_ft,width_ft)
    on public.customer_enquiries from anon;
revoke insert on public.customer_enquiries from anon;
drop policy enquiry_public_submit on public.customer_enquiries;
