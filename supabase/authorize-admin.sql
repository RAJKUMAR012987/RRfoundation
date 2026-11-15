-- Create this user in Supabase Authentication before running this script.
-- This allowlists the account; its password must be managed in Supabase Auth.
insert into public.admin_emails (email)
values ('rk.prince87@gmail.com')
on conflict (email) do nothing;
