create table if not exists accounts (
  viewer_sub text primary key,
  email text not null default '',
  display_name text not null default '',
  state_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists rate_limits (
  bucket_key text primary key,
  window_start timestamptz not null,
  hit_count int not null default 0
);

create index if not exists rate_limits_window_idx on rate_limits (window_start);
