alter table public.sales
  add column if not exists payment_method text not null default 'cash',
  add column if not exists card_fee numeric(12, 2) not null default 0,
  add column if not exists installments integer not null default 1;
