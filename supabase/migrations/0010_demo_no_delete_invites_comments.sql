-- Demo accounts must not be able to delete invitations or comments directly.
create policy demo_no_delete_invites on public.invites
  as restrictive for delete to authenticated
  using (not public.is_demo());

create policy demo_no_delete_comments on public.comments
  as restrictive for delete to authenticated
  using (not public.is_demo());