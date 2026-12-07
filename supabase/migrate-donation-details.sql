begin;

create table if not exists public.donation_details (
  id text primary key check (id = 'donate'),
  bank_name text not null check (length(trim(bank_name)) between 1 and 120),
  account_name text not null check (length(trim(account_name)) between 1 and 120),
  account_number text not null check (account_number ~ '^[0-9]{6,24}$'),
  ifsc text not null check (ifsc ~ '^[A-Z]{4}0[A-Z0-9]{6}$'),
  upi_id text not null check (length(trim(upi_id)) between 3 and 254),
  qr_path text not null check (
    length(qr_path) between 2 and 300
    and left(qr_path, 1) = '/'
    and left(qr_path, 2) <> '//'
    and position(chr(92) in qr_path) = 0
  ),
  updated_at timestamptz not null default now()
);

alter table public.donation_details enable row level security;
revoke all on public.donation_details from anon, authenticated;
grant select on public.donation_details to anon, authenticated;

drop policy if exists "Anyone can read donation details" on public.donation_details;
create policy "Anyone can read donation details"
  on public.donation_details
  for select
  to anon, authenticated
  using (id = 'donate');

insert into public.donation_details (
  id,
  bank_name,
  account_name,
  account_number,
  ifsc,
  upi_id,
  qr_path
)
values (
  'donate',
  'IndusInd Bank',
  'R R Trust Foundation',
  '201039181810',
  'INDB0001621',
  'pos.5394882@indus',
  '/rr-trust-donation-qr.jpeg'
)
on conflict (id) do update
set bank_name = excluded.bank_name,
    account_name = excluded.account_name,
    account_number = excluded.account_number,
    ifsc = excluded.ifsc,
    upi_id = excluded.upi_id,
    qr_path = excluded.qr_path,
    updated_at = now();

commit;
