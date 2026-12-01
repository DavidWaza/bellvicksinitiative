-- =================================================================================================
-- Causes live in the database (admin → Causes): staff add, edit and delete them, including their
-- LOCATION (the site's location filter is built from it), focus area, tag and order.
--   location    the town shown on the card and used by the filter on /causes
--   focus_area  which /what-we-do/<slug> page lists the cause (and its "About our … work" link)
--   tag         an optional label, e.g. "SDG 2 · Zero Hunger"
--   position    order on the site (lowest first)
--   published   only published causes appear on the site; a new cause starts hidden
-- The four causes that were in the code are written in (their real wording from the old site);
-- anything staff already changed is kept. No figures are added: they stay empty until entered.
-- =================================================================================================

alter table public.cause_content
  add column location   text not null default '' check (length(location) <= 60),
  add column focus_area text not null default 'education'
    check (focus_area in ('education', 'health', 'skill-development', 'sustainability', 'community', 'mentorship')),
  add column tag        text not null default '' check (length(tag) <= 40),
  add column position   integer not null default 0 check (position between 0 and 9999),
  add column published  boolean not null default false,
  add column created_at timestamptz not null default now();

create index cause_content_order_idx on public.cause_content (position, created_at);

insert into public.cause_content (slug, title, location, focus_area, tag, position, published, summary, description, supports)
values
  ('keffi-books', 'Books for children in Keffi', 'Keffi', 'education', '', 10, true,
   'New educational supplies for out-of-school children.',
   E'Many children in and around Keffi are out of school. This cause provides new books and educational supplies so that they can learn, read and keep up their schooling.\n\nSupplies are distributed with the help of local communities and partners, so they reach the children who need them most.',
   array['New books for children to keep', 'Exercise books, pencils and learning supplies', 'Getting supplies to children through local partners']),
  ('gwagwalada-books', 'Books for children in Gwagwalada', 'Gwagwalada', 'education', '', 20, true,
   'New educational supplies for out-of-school children.',
   E'This cause brings new books and educational supplies to out-of-school children in Gwagwalada, giving them the tools to learn.\n\nIt is part of our wider book drive work: every child deserves a story of their own.',
   array['New books for children to keep', 'Learning supplies', 'Reading support through our book drives']),
  ('gwagwalada-food', 'Healthy food for families in Gwagwalada', 'Gwagwalada', 'health', 'SDG 2 · Zero Hunger', 30, true,
   'A healthy food supply for the community.',
   E'Hungry children can''t learn. This cause supports vulnerable families in Gwagwalada with a healthy food supply.\n\nIt contributes to the UN''s Sustainable Development Goal 2: Zero Hunger.',
   array['Healthy food for vulnerable families', 'Better nutrition for growing children']),
  ('lokoja-water', 'Clean water for Lokoja', 'Lokoja', 'sustainability', '', 40, true,
   'Portable, clean water supply for the community.',
   E'Clean water is the foundation of good health. This cause provides a portable, clean water supply for communities in Lokoja.\n\nSafe water means fewer illnesses, more time in school and healthier families.',
   array['A portable, clean water supply', 'Healthier families and fewer water-borne illnesses'])
on conflict (slug) do update set
  location   = excluded.location,
  focus_area = excluded.focus_area,
  tag        = excluded.tag,
  position   = excluded.position,
  published  = true,
  title       = case when cause_content.title = '' then excluded.title else cause_content.title end,
  summary     = case when cause_content.summary = '' then excluded.summary else cause_content.summary end,
  description = case when cause_content.description = '' then excluded.description else cause_content.description end,
  supports    = case when cardinality(cause_content.supports) = 0 then excluded.supports else cause_content.supports end;

-- Every cause has a title from now on.
alter table public.cause_content add constraint cause_content_title_present check (length(btrim(title)) > 0);
