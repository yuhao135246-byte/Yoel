begin;

do $$
declare
  category_check text;
begin
  select pg_get_expr(conbin, conrelid) into category_check
  from pg_constraint
  where conrelid = 'public.products'::regclass and conname = 'products_category_check' and contype = 'c';

  if category_check is not null and position('''FOOD''' in category_check) = 0 then
    alter table public.products drop constraint products_category_check;
    execute format(
      'alter table public.products add constraint products_category_check check ((%s) or category = %L)',
      category_check, 'FOOD'
    );
  end if;
end
$$;

-- Zero is the catalog schema's placeholder for an unset price.
insert into public.products (
  slug, name, category, layer, subtitle, price, unit, availability,
  description, image, is_active, is_available, details
) values (
  'unit-07-floral-cookie', '花卉曲奇', 'FOOD', 'UNIT 07', '自然形态的可食用表达',
  0, '', '即将推出',
  $description$以花卉为设计原型，从自然生长中提取形态、秩序与韵律，通过参数化设计重新构建花瓣的层叠关系、曲面结构与细微脉络。

将数字设计与手工烘焙相结合，使每一块曲奇成为独立的微型雕塑。$description$,
  '/Cookie.png', true, false,
  '[
    "菊花 — 放射生长，层层舒展。",
    "月季 — 螺旋交叠，自然卷曲。",
    "牡丹 — 丰盈层次，细腻褶皱。",
    "玉兰 — 修长花瓣，清雅舒展。",
    "四种花卉，四种形态，四种关于自然的设计表达。",
    "让设计融入日常，让自然成为可以品尝的艺术。"
  ]'::jsonb
)
on conflict (slug) do nothing;

commit;
