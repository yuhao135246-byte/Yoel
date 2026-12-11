insert into public.products (
  slug, name, category, layer, price, unit, availability,
  description, image, is_active, is_available, sort_order, option_groups
) values (
  'long-black', '澳黑', 'COFFEE', '黑咖啡', 16, '杯', '可售',
  '浓缩咖啡搭配清水，可选澳黑或冰澳黑。',
  '/assets/long-black-hot.webp', true, true, 2,
  '[{
    "key": "temperature",
    "label": "温度",
    "required": true,
    "options": [
      {"value": "hot-long-black", "label": "澳黑", "image": "/assets/long-black-hot.webp"},
      {"value": "ice-long-black", "label": "冰澳黑", "image": "/assets/long-black-iced.webp"}
    ]
  }]'::jsonb
)
on conflict (slug) do nothing;
