-- No API role should ever read or update the private counters.
create policy "Counters are backend only" on catalogue_internal.write_windows
as restrictive for all to anon, authenticated using (false) with check (false);

-- Apply the same rule to image moves and replacements.
create policy "Require catalogue image names on move" on storage.objects as restrictive
for update to authenticated using (true) with check (
    bucket_id <> 'product-images' or name ~ '^(categories|varieties)/[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}[.](jpg|png|webp|avif)$'
);
