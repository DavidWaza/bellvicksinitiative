-- =================================================================================================
-- Starting data. Safe to run more than once (upserts). Real values only: the gift items are BGAI's
-- own Back to School school-items list and costs (from the Sponsor's Application Form); prices are
-- the ones Bellvicks set. Shop products are NOT seeded: staff add the real donated items.
-- Amounts are in kobo (₦1 = 100 kobo).
-- =================================================================================================

insert into public.settings (key, value) values
  ('storybook.price_kobo',            '1000000'),
  ('storybook.colouring_price_kobo',  '1000000'),
  ('storybook.delivery_nigeria_kobo', '250000'),
  ('storybook.delivery_abroad_kobo',  '1000000'),
  ('storybook.delivery_days',         '10'),
  ('storybook.covers_per_visitor',    '3'),
  ('storybook.covers_per_day',        '60'),
  ('shop.delivery_kobo',              '-1'),
  ('donate.min_online_kobo',          '10000'),
  ('donate.max_online_kobo',          '1000000000')
on conflict (key) do nothing;

insert into public.gift_items (slug, name, quantity_text, price_kobo, blurb, icon, tone, sort) values
  ('school-uniform',   'School uniform',   '2 pairs', 500000,  'So a child can walk into class looking like everyone else.', 'tshirt',   'sky',      1),
  ('school-shoes',     'School shoes',     '1 pair',  500000,  'Sturdy shoes for the walk to school and back.',             'sneaker',  'coral',    2),
  ('school-socks',     'School socks',     '5 pairs', 200000,  'A fresh pair for every day of the school week.',            'sock',     'lavender', 3),
  ('school-bag',       'School bag',       '1',       500000,  'Somewhere safe to carry books, lunch and dreams.',          'backpack', 'sun',      4),
  ('school-notebooks', 'School notebooks', '',        500000,  'Pages for lessons, homework and practice.',                 'notebook', 'mint',     5),
  ('school-textbooks', 'School textbooks', '',        2500000, 'The books a child needs to follow every lesson.',          'books',    'accent',   6)
on conflict (slug) do update set
  name = excluded.name, quantity_text = excluded.quantity_text, price_kobo = excluded.price_kobo,
  blurb = excluded.blurb, icon = excluded.icon, tone = excluded.tone, sort = excluded.sort;
