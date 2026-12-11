begin;

insert into public.products (
  slug, name, category, layer, subtitle, price, unit, availability,
  description, image, is_active, is_available, sort_order
) values (
  'magic', 'Magic', 'COFFEE', '奶咖系列', '双份精萃浓缩 · 蒸汽牛奶', 16, '杯', '可售',
  'Magic 是一款源自墨尔本的咖啡饮品，以双份精萃浓缩（Double Ristretto）为基底，加入丝滑的蒸汽牛奶。相比普通澳白，它的浓缩萃取时间更短、浓度更高，牛奶用量也更少，因此咖啡风味更浓郁、甜感更突出，同时保持顺滑、绵密的口感。',
  '/assets/magic.webp', true, true, 2
)
on conflict (slug) do nothing;

with hot_option as (
  select p.slug, array[(g.idx - 1)::text, 'options', (o.idx - 1)::text, 'image'] as path
  from public.products p
  cross join lateral jsonb_array_elements(p.option_groups) with ordinality g(data, idx)
  cross join lateral jsonb_array_elements(g.data->'options') with ordinality o(data, idx)
  where p.slug = 'long-black'
    and g.data->>'key' = 'temperature'
    and o.data->>'value' = 'hot-long-black'
)
update public.products p
set image = '/assets/long-black-hot-closeup.webp',
    subtitle = 'Long Black',
    description = '墨尔本经典黑咖啡。金棕色 crema 轻覆液面，入口香气饱满，烘烤坚果与可可风味层层展开，口感清爽而有厚度，余韵悠长。',
    option_groups = jsonb_set(p.option_groups, hot_option.path, '"/assets/long-black-hot-closeup.webp"'::jsonb)
from hot_option
where p.slug = hot_option.slug
  and p.image = '/assets/long-black-hot.webp';

commit;
