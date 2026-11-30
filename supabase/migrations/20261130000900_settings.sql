-- =================================================================================================
-- Phase 4: settings in the admin (app/shared/site-settings.ts). Owners and admins change prices,
-- fees and limits; ONLY THE OWNER may change where emails go (email.inbox.*), because redirecting
-- order and form emails would expose customers' and children's details. Enforced here too, not
-- only by the admin screens.
-- =================================================================================================

drop policy settings_write on public.settings;
drop policy settings_update on public.settings;

create policy settings_write on public.settings for insert to authenticated
  with check (
    private.has_role('{owner,admin}')
    and (key not like 'email.inbox.%' or private.has_role('{owner}'))
  );
create policy settings_update on public.settings for update to authenticated
  using (
    private.has_role('{owner,admin}')
    and (key not like 'email.inbox.%' or private.has_role('{owner}'))
  )
  with check (
    private.has_role('{owner,admin}')
    and (key not like 'email.inbox.%' or private.has_role('{owner}'))
  );
