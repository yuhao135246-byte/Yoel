-- Keep the same product and base price; premium flavor adds 50 cents.
update public.products p
set option_groups = (
  select jsonb_agg(
    case when g.data->>'key' = 'flavor' then
      jsonb_set(g.data, '{options}',
        coalesce((
          select jsonb_agg(o.data order by o.idx)
          from jsonb_array_elements(g.data->'options') with ordinality o(data, idx)
          where o.data->>'value' not in ('coffee', 'cranberry-almond')
        ), '[]'::jsonb)
        || '[{"value":"coffee","label":"咖啡味"},{"value":"cranberry-almond","label":"蔓越莓杏仁","priceDeltaCents":50}]'::jsonb
      )
    else g.data end order by g.idx
  )
  from jsonb_array_elements(p.option_groups) with ordinality g(data, idx)
)
where p.slug = 'unit-07-floral-cookie' and p.category = 'FOOD'
  and p.price = 3.80
  and exists (select 1 from jsonb_array_elements(p.option_groups) g where g->>'key' = 'flavor');
