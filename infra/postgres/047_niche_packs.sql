-- Niche packs v1: NexOffice behind each niche product.
-- New verticals: agency (MODO), education (MindSteps), compliance (NR1Check/MindCompliance), advisory (F-Insight).
-- ADD VALUE is allowed inside the migration transaction (PostgreSQL 12+) as long as the new values are not used
-- in the same transaction; this file only references them as text inside functions.
alter type workspace_vertical add value if not exists 'agency';
alter type workspace_vertical add value if not exists 'education';
alter type workspace_vertical add value if not exists 'compliance';
alter type workspace_vertical add value if not exists 'advisory';

create or replace function nexoffice_vertical_pack_label(p_vertical text) returns text language sql immutable as $$
  select case p_vertical
    when 'legal' then 'NexOffice Legal'
    when 'health' then 'NexOffice Health'
    when 'condo' then 'NexOffice Condo'
    when 'commerce' then 'NexOffice Commerce'
    when 'creator' then 'NexOffice Creator'
    when 'agency' then 'NexOffice Agência'
    when 'education' then 'NexOffice Educação'
    when 'compliance' then 'NexOffice Compliance'
    when 'advisory' then 'NexOffice Assessoria'
    else 'NexOffice'
  end
$$;

create or replace function apply_workspace_vertical_pack() returns trigger language plpgsql as $$
declare
  pack_module text;
begin
  pack_module := case new.vertical::text
    when 'legal' then 'legal-pack'
    when 'health' then 'health-pack'
    when 'condo' then 'condo-pack'
    when 'commerce' then 'commerce-pack'
    when 'creator' then 'creator-pack'
    when 'agency' then 'agency-pack'
    when 'education' then 'education-pack'
    when 'compliance' then 'compliance-pack'
    when 'advisory' then 'advisory-pack'
    else null
  end;

  if pack_module is not null and not (pack_module = any(coalesce(new.modules,'{}'::text[]))) then
    new.modules := array_append(coalesce(new.modules,'{}'::text[]),pack_module);
  end if;
  if not ('flexible-modules' = any(coalesce(new.modules,'{}'::text[]))) then
    new.modules := array_append(coalesce(new.modules,'{}'::text[]),'flexible-modules');
  end if;

  new.settings := coalesce(new.settings,'{}'::jsonb) || jsonb_build_object(
    'verticalPack',
    coalesce(new.settings->'verticalPack','{}'::jsonb) || jsonb_build_object(
      'id',new.vertical::text,
      'label',nexoffice_vertical_pack_label(new.vertical::text)
    )
  );
  return new;
end $$;

-- Starter tasks are looked up by pack and key; keep that lookup cheap.
create index if not exists tasks_starter_kit_idx on tasks(workspace_id,(metadata->'starterKit'->>'packId')) where metadata ? 'starterKit';
