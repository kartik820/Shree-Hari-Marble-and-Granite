begin;
create index if not exists varieties_category_id_idx on public.varieties(category_id);
alter policy "Admins can view own admin record" on public.admin_users using (user_id = (select auth.uid()));
-- Same access as before. Authenticated readers see active rows OR rows they
-- can manage through their own MFA/session-guarded admin record.
drop policy "Admins can manage categories" on public.categories;
alter policy "Public can view active categories" on public.categories to anon;
create policy "Authenticated can view permitted categories" on public.categories for select to authenticated using (is_active = true or (select exists (select 1 from public.admin_users where user_id = (select auth.uid()))));
create policy "Admins can insert categories" on public.categories for insert to authenticated with check ((select exists (select 1 from public.admin_users where user_id = (select auth.uid()))));
create policy "Admins can update categories" on public.categories for update to authenticated using ((select exists (select 1 from public.admin_users where user_id = (select auth.uid())))) with check ((select exists (select 1 from public.admin_users where user_id = (select auth.uid()))));
create policy "Admins can delete categories" on public.categories for delete to authenticated using ((select exists (select 1 from public.admin_users where user_id = (select auth.uid()))));
drop policy "Admins can manage varieties" on public.varieties;
alter policy "Public can view active varieties" on public.varieties to anon;
create policy "Authenticated can view permitted varieties" on public.varieties for select to authenticated using ((is_active is true and exists (select 1 from public.categories c where c.id = varieties.category_id and c.is_active is true)) or (select exists (select 1 from public.admin_users where user_id = (select auth.uid()))));
create policy "Admins can insert varieties" on public.varieties for insert to authenticated with check ((select exists (select 1 from public.admin_users where user_id = (select auth.uid()))));
create policy "Admins can update varieties" on public.varieties for update to authenticated using ((select exists (select 1 from public.admin_users where user_id = (select auth.uid())))) with check ((select exists (select 1 from public.admin_users where user_id = (select auth.uid()))));
create policy "Admins can delete varieties" on public.varieties for delete to authenticated using ((select exists (select 1 from public.admin_users where user_id = (select auth.uid()))));
commit;
