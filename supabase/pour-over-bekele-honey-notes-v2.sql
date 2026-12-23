update public.products
set description = '来自埃塞俄比亚 Sidama 产区，由 Bekele Karchara 生产，丹麦 Coffee Collective 烘焙。选用 Kurume 74-158 品种，以蜜处理呈现干净而明亮的果香。冰手冲入口是佛手柑的清新柑橘香气，随后展开李子的柔和酸甜与成熟甜葡萄的果韵，口感清爽，甜感自然，余韵细腻。',
    tasting_notes = '佛手柑 · 李子 · 甜葡萄',
    details = '["烘焙：Coffee Collective（丹麦）","产地：Sidama，埃塞俄比亚","生产者：Bekele Karchara","品种：Kurume 74-158","处理法：Honey（蜜处理）","风味标签：佛手柑 · 李子 · 甜葡萄"]'::jsonb,
    tags = '["冰手冲","埃塞俄比亚","佛手柑","李子","甜葡萄"]'::jsonb
where slug = 'ethiopia-bekele-honey-pour-over'
  and tasting_notes = '蜂蜜 · 佛手柑 · 李子 · 甜葡萄';
