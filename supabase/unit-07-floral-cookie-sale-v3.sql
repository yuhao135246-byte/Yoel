update public.products
set price = 3.80,
    unit = '片',
    availability = '可售 · 花型随机',
    is_available = true,
    option_groups = '[{
      "key": "flavor",
      "label": "口味",
      "required": true,
      "options": [
        {"value": "original", "label": "原味"},
        {"value": "matcha", "label": "抹茶"},
        {"value": "chocolate", "label": "巧克力"}
      ]
    }]'::jsonb
where slug = 'unit-07-floral-cookie' and category = 'FOOD'
  and is_active and not is_available and price = 0;
