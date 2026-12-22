-- Objects are shared across revisions within a project. Assets stay out of JSONB snapshots.
create table if not exists studio_project (
  id text primary key,
  title text not null,
  format text not null,
  revision integer not null check (revision >= 0),
  scene_count integer not null,
  frame_count integer not null,
  archived boolean not null default false,
  changed_at timestamptz not null default current_timestamp
);
create index if not exists studio_recent on studio_project (archived, changed_at desc);
create table if not exists studio_scene (
  project_id text not null references studio_project(id) on delete cascade,
  hash text not null,
  data jsonb not null,
  primary key(project_id,hash)
);
create table if not exists studio_asset (
  project_id text not null references studio_project(id) on delete cascade,
  hash text not null,
  data jsonb not null,
  primary key(project_id,hash)
);
create table if not exists studio_revision (
  project_id text not null references studio_project(id) on delete cascade,
  revision integer not null check (revision > 0),
  created_at timestamptz not null default current_timestamp,
  title text not null,
  format text not null,
  frame_count integer not null,
  snapshot jsonb not null,
  primary key(project_id,revision)
);
