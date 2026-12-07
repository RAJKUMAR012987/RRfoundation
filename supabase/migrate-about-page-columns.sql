begin;

alter table public.about_page
  add column if not exists registration_number text,
  add column if not exists pan_number text,
  add column if not exists contact_email text,
  add column if not exists contact_phone text,
  add column if not exists photo_paths text[];

update public.about_page
set registration_number = coalesce(nullif(trim(registration_number), ''), '748'),
    pan_number = coalesce(nullif(trim(pan_number), ''), 'AACTR7687Q'),
    contact_email = case
      when nullif(trim(contact_email), '') is null
        or trim(contact_email) = 'rk.prince87@gmail.com'
      then 'rk.16@rrtfound.com'
      else contact_email
    end,
    contact_phone = coalesce(nullif(trim(contact_phone), ''), '8765824343'),
    photo_paths = coalesce(
      photo_paths,
      array['/rr-trust-overview.jpg', '/darpan-registration-certificate-redacted.jpg']
    );

alter table public.about_page
  alter column registration_number set default '748',
  alter column registration_number set not null,
  alter column pan_number set default 'AACTR7687Q',
  alter column pan_number set not null,
  alter column contact_email set default 'rk.16@rrtfound.com',
  alter column contact_email set not null,
  alter column contact_phone set default '8765824343',
  alter column contact_phone set not null,
  alter column photo_paths set default array[
    '/rr-trust-overview.jpg',
    '/darpan-registration-certificate-redacted.jpg'
  ],
  alter column photo_paths set not null;

commit;
