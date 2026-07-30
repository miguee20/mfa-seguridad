create table roles (
  id serial primary key,
  nombre text unique not null
);

create table usuarios (
  id uuid primary key default gen_random_uuid(),
  carnet text unique not null,
  email text not null,
  password_hash text not null,
  rol_id int references roles(id)
);

create table otp_tokens (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid references usuarios(id),
  codigo text not null,
  fecha_expira timestamptz not null,
  usado boolean default false
);

create table webauthn_credenciales (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid references usuarios(id),
  credential_id text unique not null,
  public_key bytea not null,
  counter int default 0
);
