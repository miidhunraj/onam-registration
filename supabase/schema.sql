create table if not exists public.onam_rows (
  storage_table text not null,
  row_key text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  primary key (storage_table, row_key)
);

create index if not exists onam_rows_storage_table_idx on public.onam_rows(storage_table);

alter table public.onam_rows enable row level security;
-- The application uses the server-only Supabase secret key. No browser policy is created.
-- Do NOT put the secret key in frontend code.
