"""
生成 PWA 图标（一次性工具脚本）。
用法：python scripts/gen-icons.py
输出：web/public/icons/icon-192.png、icon-512.png
"""
from PIL import Image, ImageDraw
import os

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(BASE, 'web', 'public', 'icons')
os.makedirs(OUT_DIR, exist_ok=True)

ACCENT = (64, 158, 255, 255)
WHITE = (255, 255, 255, 255)
LINE = (150, 195, 255, 255)


def make(size):
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    radius = int(size * 0.22)
    d.rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=ACCENT)

    bw = int(size * 0.52)
    bh = int(bw * 1.18)
    bx = (size - bw) // 2
    by = (size - bh) // 2
    d.rounded_rectangle([bx, by, bx + bw, by + bh], radius=int(size * 0.04), fill=WHITE)

    # 书脊
    d.rectangle([bx, by, bx + int(bw * 0.14), by + bh], fill=LINE)

    # 文字横线
    for i in range(3):
        ly = by + int(bh * 0.28) + i * int(bh * 0.18)
        d.rounded_rectangle(
            [bx + int(bw * 0.32), ly, bx + int(bw * 0.84), ly + max(2, int(size * 0.022))],
            radius=2,
            fill=LINE,
        )

    path = os.path.join(OUT_DIR, f'icon-{size}.png')
    img.save(path)
    print('saved', path)


make(192)
make(512)
