-- A short, optional description for a set of linked recipes. The existing
-- own-row policies on recipe_groups cover it.
alter table public.recipe_groups add column if not exists description text;
