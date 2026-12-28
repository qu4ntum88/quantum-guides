-- Void Hunters per-use tier lists (Campaign, Hunting Grounds, Bosses, PvP): let official_tiers
-- hold entity_type vh_hunter_<id>, as it already does gf_hero_<id>. Only widens the check;
-- no rows change.
begin;
alter table public.official_tiers drop constraint official_tiers_entity_type_check;
alter table public.official_tiers add constraint official_tiers_entity_type_check check (
  entity_type in ('champion', 'legacy', 'gf_hero', 'vh_hunter', 'inv_invoker', 'inv_titan', 'inv_invoker_er', 'inv_titan_er')
  or entity_type ~ '^gf_hero_[a-z0-9-]+$'
  or entity_type ~ '^vh_hunter_[a-z0-9-]+$'
);
commit;

-- To undo (this removes any saved Void Hunters per-use boards; the overall vh_hunter list stays):
--   delete from public.official_tiers where entity_type like 'vh_hunter_%';
--   alter table public.official_tiers drop constraint official_tiers_entity_type_check;
--   alter table public.official_tiers add constraint official_tiers_entity_type_check check (
--     entity_type in ('champion', 'legacy', 'gf_hero', 'vh_hunter', 'inv_invoker', 'inv_titan', 'inv_invoker_er', 'inv_titan_er')
--     or entity_type ~ '^gf_hero_[a-z0-9-]+$'
--   );
