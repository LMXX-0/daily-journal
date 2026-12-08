"""生成演示用测试数据：demo/images/*.png + demo/records.json（约 35 条记录）。"""

import json
import os
from datetime import date, datetime, timedelta

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "demo")
IMG_DIR = os.path.join(OUT, "images")
os.makedirs(IMG_DIR, exist_ok=True)

FONT_CANDIDATES = [
    "C:/Windows/Fonts/msyh.ttc",
    "C:/Windows/Fonts/msyhbd.ttc",
    "C:/Windows/Fonts/simhei.ttf",
]


def pick_font(size):
    for path in FONT_CANDIDATES:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except OSError:
                continue
    return ImageFont.load_default()


def gradient(width, height, color_a, color_b):
    t = np.linspace(0.0, 1.0, height).reshape(height, 1)
    arr = np.zeros((height, width, 3), dtype=np.float64)
    for k in range(3):
        arr[:, :, k] = color_a[k] + (color_b[k] - color_a[k]) * t
    return Image.fromarray(arr.astype(np.uint8), "RGB")


PALETTES = [
    ((74, 144, 226), (63, 81, 181)),
    ((255, 138, 101), (216, 27, 96)),
    ((102, 187, 106), (0, 137, 123)),
    ((255, 202, 40), (245, 124, 0)),
    ((171, 71, 188), (63, 81, 181)),
    ((0, 172, 193), (2, 119, 189)),
    ((141, 110, 99), (93, 64, 55)),
    ((255, 112, 67), (183, 28, 28)),
    ((124, 179, 66), (27, 94, 32)),
    ((92, 107, 192), (26, 35, 126)),
]

IMAGE_COUNT = 10
for index in range(1, IMAGE_COUNT + 1):
    width, height = 800, 450
    img = gradient(width, height, *PALETTES[(index - 1) % len(PALETTES)])
    draw = ImageDraw.Draw(img, "RGBA")

    draw.ellipse([width - 260, -120, width + 120, 260], fill=(255, 255, 255, 40))
    draw.rounded_rectangle([48, 48, width - 48, height - 48], radius=18, outline=(255, 255, 255, 90), width=3)

    big = pick_font(110)
    title = pick_font(30)
    small = pick_font(22)
    draw.text((78, 130), f"{index:02d}", font=big, fill=(255, 255, 255))
    draw.text((78, 268), "示例图片 · Demo Image", font=title, fill=(255, 255, 255))
    draw.text((80, 312), f"用于「每日记录」测试数据 #{index:02d}", font=small, fill=(235, 240, 255))
    img.save(os.path.join(IMG_DIR, f"{index:02d}.png"), "PNG")

ENTRIES = [
    ("整理房间", "把书桌和书架都收拾了一遍，扔掉不少过期传单。桌面空出来以后，写东西的心情都好了。", ["生活"]),
    ("跑步五公里", "傍晚沿江边跑了五公里，配速比上周快了十几秒。跑完拉伸的时候看到晚霞，很值。", ["运动"]),
    ("读完《人类简史》", "终于把最后几十页读完了。作者讲「想象的共同体」那一段印象最深，合上书还有点不舍。", ["阅读"]),
    ("需求评审会", "上午开需求评审，把登录流程的两个边界情况补进了文档。下午和设计对了一版原型。", ["工作"]),
    ("修一个线上问题", "排查了一下午，最后发现是缓存没清。虽然有点气，但总算定位到了根因，顺手补了单测。", ["工作"]),
    ("学 Vue Router", "把动态路由和懒加载又过了一遍，试着给项目做了分包，首屏小了不少。", ["学习"]),
    ("做了一顿番茄牛腩", "小火炖了一个半小时，汤浓肉烂。吃完把厨房彻底擦了一遍，算是把周末的仪式感拉满。", ["生活"]),
    ("复盘这个月", "列了三件做得好的事和两件拖延的事。下个月把「每天写一页」加进计划。", ["思考"]),
    ("去公园散步", "桂花开了，整条路都是甜的。走了两圈，顺手拍了几张照片。", ["生活"]),
    ("和朋友聚餐", "约了大学同学吃火锅，聊了很多工作以外的事，挺放松。", ["生活"]),
    ("重构列表组件", "把列表拆成了容器和卡片两层，顺手删了三百多行重复代码。测试全部通过。", ["工作"]),
    ("写周报", "本周完成了三个需求，两个在联调。下周重点是把发布流程自动化。", ["工作"]),
    ("看了一部电影", "重看《海上钢琴师》，这次注意到很多第一次没看懂的细节。", ["生活"]),
    ("整理读书笔记", "把最近三个月的划线整理成了几个主题，发现「习惯」和「注意力」被反复提到。", ["阅读", "学习"]),
    ("部署上线", "晚上八点发布，灰度十分钟没异常再全量。回滚脚本提前演练过，心里踏实。", ["工作"]),
    ("早起失败", "闹钟响了三次还是赖床。明天准备把手机放到客厅充电。", ["生活"]),
    ("代码评审", "给同事的 PR 提了四条建议，其中一条是边界判断，被他采纳了。", ["工作"]),
    ("练习打字", "换了个新的键位布局，前二十分钟很难受，一小时以后顺畅多了。", ["学习"]),
    ("整理衣柜", "按季节分了一下，捐了两袋不穿的衣服。", ["生活"]),
    ("写了一份方案", "把下季度的技术方案写成了两页纸，重点讲清楚为什么先做 A 再做 B。", ["工作"]),
    ("夜跑", "加完班还是出去跑了三公里，出完汗反而清醒了。", ["运动"]),
    ("学 SQL 索引", "把 B+ 树的原理又看了一遍，试着给慢查询加了个联合索引，耗时从 800ms 降到 40ms。", ["学习", "工作"]),
    ("给绿植换盆", "绿萝长爆了，换了个大盆，顺便扦插了两枝。", ["生活"]),
    ("读完一篇长文", "关于「深度工作」的文章，记了一句：注意力是稀缺资源，要主动分配。", ["阅读", "思考"]),
    ("周五总结", "这周节奏不错：三个需求交付，一次复盘，两天运动。", ["工作"]),
    ("去图书馆", "借了两本书，在自习区坐了一下午，效率比在家高很多。", ["阅读", "学习"]),
    ("调了一个样式", "行距和间距调了半天，最后发现是 pre-wrap 把空行也渲染了，去掉就紧凑了。", ["工作"]),
    ("做饭翻车", "火太大把菜炒糊了，最后点了个外卖。下次先把火调小。", ["生活"]),
    ("整理照片", "把手机里三个月的照片按月份整理，删了两百多张重复的。", ["生活"]),
    ("定了一个小目标", "接下来一个月每天记录一件事，不追求字数，先把习惯养起来。", ["思考"]),
    ("跑步 + 拉伸", "今天刻意放慢配速，跑完认真拉伸了十五分钟，膝盖舒服很多。", ["运动"]),
    ("学了一点 CSS", "搞明白了 grid 的 auto-fit 和 minmax，卡片自适应终于不用写媒体查询了。", ["学习"]),
    ("周末大扫除", "擦窗户、拖地、洗床单，忙了一上午，家里亮堂堂的。", ["生活"]),
    ("复盘一次失误", "上线时漏改了配置，好在监控报得快。已经加进发布检查清单。", ["工作", "思考"]),
    ("睡前读书", "读了二十页小说，比刷手机放松多了，决定以后睡前不看短视频。", ["阅读"]),
]

IMAGE_AT = {2: 1, 5: 2, 7: 3, 9: 4, 12: 5, 16: 6, 21: 7, 25: 8, 29: 9, 33: 10}

MARKDOWN_AT = {4, 8, 12, 15, 18, 22, 26, 30, 34}

start = date(2026, 8, 15)
records = []
for index, (title, body, tags) in enumerate(ENTRIES):
    day = start + timedelta(days=index * 2)
    day_text = day.isoformat()
    content = body

    if index in MARKDOWN_AT:
        content = f"## {title}\n\n{body}\n\n- 记录时间：{day_text}\n- 状态：{tags[0]}"

    if index in IMAGE_AT:
        image_no = IMAGE_AT[index]
        content += f"\n\n![示例图片 {image_no:02d}](/demo/images/{image_no:02d}.png)"

    stamp = int(datetime(day.year, day.month, day.day, 20, 0, 0).timestamp() * 1000)
    records.append(
        {
            "id": f"demo-{day_text}",
            "date": day_text,
            "title": title,
            "content": content,
            "tags": tags + ["示例"],
            "createdAt": stamp,
            "updatedAt": stamp + 3600 * 1000,
        }
    )

payload = {
    "app": "daily-journal",
    "version": 1,
    "exportedAt": "2026-12-08T00:00:00.000Z",
    "records": records,
}

with open(os.path.join(OUT, "records.json"), "w", encoding="utf-8") as handle:
    json.dump(payload, handle, ensure_ascii=False, indent=2)

print("images:", IMAGE_COUNT)
print("records:", len(records))
print("first date:", records[0]["date"], "last date:", records[-1]["date"])
