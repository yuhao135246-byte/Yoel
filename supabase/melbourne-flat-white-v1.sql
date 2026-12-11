insert into public.products (
  slug, name, category, layer, subtitle, price, unit, availability,
  description, image, is_active, is_available, sort_order, origin, tasting_notes, details
) values (
  'melbourne-flat-white', '墨尔本热澳白', 'COFFEE', '奶咖系列', '传统墨尔本风格 · 热饮',
  18, '杯', '可售',
  '选用坦桑尼亚综合豆，以浓缩咖啡搭配细腻热奶，呈现传统墨尔本热澳白。咖啡与牛奶的比例突出醇厚口感，香气浓郁。',
  '/assets/melbourne-flat-white.webp', true, true, 1, '坦桑尼亚',
  'Ratio 醇厚 / Body 浓香', '["Ratio 醇厚 / Body 浓香"]'::jsonb
)
on conflict (slug) do nothing;
