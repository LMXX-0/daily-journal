"""生成《每日记录》演示 PPT。"""
import os

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.oxml.ns import qn
from pptx.util import Emu, Inches, Pt

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
IMAGES = os.path.join(ROOT, "docs", "images")
OUT = os.path.join(ROOT, "docs", "每日记录-演示.pptx")

NAVY = RGBColor(0x1F, 0x3A, 0x5F)
ACCENT = RGBColor(0x2F, 0x6F, 0xB8)
ACCENT2 = RGBColor(0x4C, 0x8E, 0xF0)
TEXT = RGBColor(0x1F, 0x2A, 0x37)
MUTED = RGBColor(0x6B, 0x74, 0x82)
BG = RGBColor(0xF6, 0xF8, 0xFB)
CARD = RGBColor(0xEE, 0xF4, 0xFB)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
FONT = "微软雅黑"

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
BLANK = prs.slide_layouts[6]
W, H = prs.slide_width, prs.slide_height


def font(run, size=16, bold=False, color=TEXT, name=FONT):
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.color.rgb = color
    run.font.name = name
    rpr = run._r.get_or_add_rPr()
    ea = rpr.find(qn("a:ea"))
    if ea is None:
        ea = rpr.makeelement(qn("a:ea"), {})
        rpr.append(ea)
    ea.set("typeface", name)


def box(slide, x, y, w, h, fill=None, line=None, radius=None, shadow=False):
    shape_type = MSO_SHAPE.ROUNDED_RECTANGLE if radius is not None else MSO_SHAPE.RECTANGLE
    shp = slide.shapes.add_shape(shape_type, x, y, w, h)
    if radius is not None:
        try:
            shp.adjustments[0] = radius
        except Exception:
            pass
    if fill is None:
        shp.fill.background()
    else:
        shp.fill.solid()
        shp.fill.fore_color.rgb = fill
    if line is None:
        shp.line.fill.background()
    else:
        shp.line.color.rgb = line
        shp.line.width = Pt(1)
    if not shadow:
        shp.shadow.inherit = False
    shp.text_frame.text = ""
    return shp


def text(slide, x, y, w, h, value, size=16, bold=False, color=TEXT, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, line_spacing=1.15):
    tb = slide.shapes.add_textbox(x, y, w, h)
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left = 0
    tf.margin_right = 0
    tf.margin_top = 0
    tf.margin_bottom = 0
    lines = value.split("\n")
    for i, ln in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = line_spacing
        run = p.add_run()
        run.text = ln
        font(run, size, bold, color)
    return tb


def bg(slide):
    box(slide, 0, 0, W, H, fill=WHITE)


def header(slide, title, sub=None):
    bg(slide)
    box(slide, 0, 0, Inches(0.22), H, fill=ACCENT)
    text(slide, Inches(0.8), Inches(0.55), Inches(11.6), Inches(0.7), title, 30, True, NAVY)
    box(slide, Inches(0.82), Inches(1.28), Inches(0.9), Inches(0.07), fill=ACCENT2, radius=0.5)
    if sub:
        text(slide, Inches(0.82), Inches(1.45), Inches(11.4), Inches(0.4), sub, 14, False, MUTED)


def footer(slide, idx, total=16):
    text(slide, Inches(0.82), Inches(7.02), Inches(7), Inches(0.3), "每日记录 Daily Journal · 系统演示", 10, False, MUTED)
    text(slide, Inches(11.6), Inches(7.02), Inches(1.1), Inches(0.3), f"{idx} / {total}", 10, False, MUTED, PP_ALIGN.RIGHT)


def add_image(slide, path, x, y, w, h):
    if not os.path.exists(path):
        return
    pic = slide.shapes.add_picture(path, x, y)
    scale = min(w / pic.width, h / pic.height)
    pic.width = int(pic.width * scale)
    pic.height = int(pic.height * scale)
    pic.left = int(x + (w - pic.width) / 2)
    pic.top = int(y + (h - pic.height) / 2)
    return pic


def card(slide, x, y, w, h, title, lines, title_color=NAVY, fill=CARD):
    box(slide, x, y, w, h, fill=fill, radius=0.12)
    box(slide, x, y, Inches(0.06), h, fill=ACCENT2)
    text(slide, x + Inches(0.28), y + Inches(0.2), w - Inches(0.5), Inches(0.4), title, 15, True, title_color)
    text(slide, x + Inches(0.28), y + Inches(0.68), w - Inches(0.5), h - Inches(0.8), lines, 12, False, MUTED, line_spacing=1.3)


# ---------- 1 封面 ----------
s = prs.slides.add_slide(BLANK)
bg(s)
box(s, 0, 0, W, Inches(0.18), fill=ACCENT)
box(s, Inches(0.9), Inches(1.85), Inches(0.12), Inches(2.5), fill=ACCENT2, radius=0.5)
text(s, Inches(1.25), Inches(1.75), Inches(10.5), Inches(1.0), "每日记录 Daily Journal", 44, True, NAVY)
text(s, Inches(1.28), Inches(2.85), Inches(10.5), Inches(0.5), "轻量个人日记系统 · 系统演示", 22, False, ACCENT)
text(
    s,
    Inches(1.28),
    Inches(3.55),
    Inches(10.6),
    Inches(0.5),
    "Vue 3 · Vite · Element Plus · Express · MySQL · 对象存储 · 大模型",
    13,
    False,
    MUTED,
)
text(s, Inches(1.28), Inches(4.5), Inches(11), Inches(1.6),
     "本地优先的双层存储\nAI 辅助的写作与复盘\n六套主题与可配置 Markdown", 15, False, TEXT, line_spacing=1.5)
text(s, Inches(1.28), Inches(6.5), Inches(8), Inches(0.4), "2026-12-08  ·  v0.1.0  ·  github.com/LMXX-0/daily-journal", 12, False, MUTED)

# ---------- 2 目录 ----------
s = prs.slides.add_slide(BLANK)
header(s, "内容概览", "从「为什么做」到「怎么验证」")
items = [
    ("01", "背景与目标", "轻量记录 · 数据自主"),
    ("02", "功能与演示", "8 个核心界面"),
    ("03", "技术与架构", "4 层结构 · 双层存储"),
    ("04", "数据与质量", "34 个单测 · 云备份"),
]
for i, (num, title, sub) in enumerate(items):
    x = Inches(0.85 + i * 3.1)
    box(s, x, Inches(2.35), Inches(2.85), Inches(2.6), fill=CARD, radius=0.12)
    text(s, x + Inches(0.25), Inches(2.55), Inches(1.2), Inches(0.6), num, 28, True, ACCENT2)
    text(s, x + Inches(0.25), Inches(3.2), Inches(2.4), Inches(0.4), title, 16, True, NAVY)
    text(s, x + Inches(0.25), Inches(3.7), Inches(2.4), Inches(0.8), sub, 12, False, MUTED)
footer(s, 2)

# ---------- 3 背景与痛点 ----------
s = prs.slides.add_slide(BLANK)
header(s, "背景与目标", "把「想记一笔」的成本降到最低，同时把数据留在自己手里")
text(s, Inches(0.85), Inches(2.1), Inches(5.6), Inches(0.4), "常见痛点", 16, True, NAVY)
for i, line in enumerate([
    "第三方平台：隐私与长期可用性不可控",
    "功能堆砌：写一篇要点好几步",
    "换设备 / 清缓存：数据容易丢",
]):
    text(s, Inches(0.9), Inches(2.65 + i * 0.72), Inches(5.4), Inches(0.5), "•  " + line, 14, False, TEXT)
text(s, Inches(6.9), Inches(2.1), Inches(5.6), Inches(0.4), "我们的做法", 16, True, NAVY)
for i, line in enumerate([
    "本地优先：打开即写，断网可读",
    "权威存储：MySQL + 墓碑同步",
    "云端兜底：图片与文本定期备份",
    "可配置：AI / 主题 / Markdown 开关",
]):
    text(s, Inches(6.95), Inches(2.65 + i * 0.72), Inches(5.5), Inches(0.5), "•  " + line, 14, False, TEXT)
box(s, Inches(0.85), Inches(5.6), Inches(11.6), Inches(0.9), fill=CARD, radius=0.15)
text(s, Inches(1.1), Inches(5.78), Inches(11.2), Inches(0.6),
     "目标：一天一篇、三步完成；数据在自己在意的位置，功能不配置也能用。", 14, True, NAVY)
footer(s, 3)

# ---------- 4 功能总览 ----------
s = prs.slides.add_slide(BLANK)
header(s, "功能总览", "八个模块覆盖记录 → 浏览 → 复盘 → 配置 → 备份")
feats = [
    ("记录", "一天一篇\n标签最多 4 个"),
    ("日视图", "任意日期\n日期面板着色"),
    ("日历", "月 / 周视图\nISO 周序号"),
    ("统计", "热力图 / 连续\n标签与星期分布"),
    ("标签", "条数与最近记录\n点击筛选"),
    ("回收站", "删除可恢复\n选中红色标识"),
    ("AI", "评论 / 润色 / 标签\n周报月报"),
    ("设置", "主题 / Markdown\n存储与备份"),
]
for i, (t, d) in enumerate(feats):
    col = i % 4
    row = i // 4
    x = Inches(0.85 + col * 3.05)
    y = Inches(2.0 + row * 2.15)
    box(s, x, y, Inches(2.8), Inches(1.9), fill=CARD, radius=0.12)
    text(s, x + Inches(0.25), y + Inches(0.25), Inches(2.3), Inches(0.4), t, 17, True, NAVY)
    text(s, x + Inches(0.25), y + Inches(0.85), Inches(2.3), Inches(0.9), d, 12, False, MUTED, line_spacing=1.35)
footer(s, 4)

# ---------- 5 技术架构 ----------
s = prs.slides.add_slide(BLANK)
header(s, "技术架构", "前后端分离 + 四层结构，构建产物由后端静态托管")
layers = [
    ("表示层", "Vue 3 + Element Plus + vue-router", "页面渲染 · 主题 · 本地缓存读写"),
    ("应用层", "Express 4（Node 24）", "记录 / 报告 / 设置 / AI / 上传 / 备份 API"),
    ("数据层", "MySQL 8（mysql2 连接池）", "journal_record · journal_report · app_setting"),
    ("外部服务", "S3 兼容存储 · OpenAI 兼容模型", "图片与备份 · AI 生成"),
]
for i, (name, tech, desc) in enumerate(layers):
    y = Inches(1.75 + i * 1.28)
    box(s, Inches(0.9), y, Inches(2.1), Inches(1.02), fill=ACCENT, radius=0.1)
    text(s, Inches(1.05), y + Inches(0.28), Inches(1.8), Inches(0.4), name, 16, True, WHITE)
    box(s, Inches(3.15), y, Inches(9.3), Inches(1.02), fill=CARD, radius=0.1)
    text(s, Inches(3.45), y + Inches(0.13), Inches(8.8), Inches(0.35), tech, 15, True, NAVY)
    text(s, Inches(3.45), y + Inches(0.55), Inches(8.8), Inches(0.35), desc, 12, False, MUTED)
footer(s, 5)

# ---------- 6 数据流 ----------
s = prs.slides.add_slide(BLANK)
header(s, "双层存储与同步", "本地优先、服务端权威、墓碑防「复活」")
nodes = [
    ("浏览器 localStorage", "缓存 · 离线可用", Inches(0.9), Inches(2.2)),
    ("Express API", "记录 / 报告 / 备份", Inches(5.05), Inches(2.2)),
    ("MySQL", "权威数据源", Inches(9.2), Inches(2.2)),
]
for title, sub, x, y in nodes:
    box(s, x, y, Inches(2.9), Inches(1.35), fill=CARD, radius=0.12)
    text(s, x + Inches(0.2), y + Inches(0.22), Inches(2.5), Inches(0.4), title, 15, True, NAVY)
    text(s, x + Inches(0.2), y + Inches(0.72), Inches(2.5), Inches(0.4), sub, 12, False, MUTED)
box(s, Inches(0.9), Inches(4.05), Inches(11.2), Inches(1.55), fill=WHITE, line=ACCENT2, radius=0.1)
text(s, Inches(1.15), Inches(4.25), Inches(10.8), Inches(1.2),
     "读取：本地缓存即时渲染 → GET 拉取全量 → 按 updatedAt 合并\n"
     "写入：先写本地（写穿）→ PUT 合并 → 结果回写缓存\n"
     "删除：墓碑记录 → 同步时封杀旧副本，避免已删数据被写回", 13, False, TEXT, line_spacing=1.45)
text(s, Inches(0.9), Inches(6.15), Inches(11.4), Inches(0.5),
     "备份：变更后 5 分钟去抖 + 每日一次 → 对象存储 backups/（记录 + 报告 JSON）", 13, True, ACCENT)
footer(s, 6)

# ---------- 7 演示 1 ----------
s = prs.slides.add_slide(BLANK)
header(s, "界面演示 · 日视图与编辑", "打开即是今天；正文工具栏集中 AI 动作")
add_image(s, os.path.join(IMAGES, "day.png"), Inches(0.7), Inches(1.75), Inches(5.9), Inches(4.7))
text(s, Inches(0.7), Inches(6.55), Inches(5.9), Inches(0.3), "日视图：日期可切换，今天=主题色", 11, False, MUTED, PP_ALIGN.CENTER)
add_image(s, os.path.join(IMAGES, "edit.png"), Inches(6.8), Inches(1.75), Inches(5.9), Inches(4.7))
text(s, Inches(6.8), Inches(6.55), Inches(5.9), Inches(0.3), "编辑页：模板 / 图片 / AI 标签 / 润色 / 评论", 11, False, MUTED, PP_ALIGN.CENTER)
footer(s, 7)

# ---------- 8 演示 2 ----------
s = prs.slides.add_slide(BLANK)
header(s, "界面演示 · 日历与统计", "月 / 周视图与 17 周打卡热力图")
add_image(s, os.path.join(IMAGES, "calendar.png"), Inches(0.7), Inches(1.75), Inches(5.9), Inches(4.7))
text(s, Inches(0.7), Inches(6.55), Inches(5.9), Inches(0.3), "日历：月 / 周切换，周视图带 AI 周报", 11, False, MUTED, PP_ALIGN.CENTER)
add_image(s, os.path.join(IMAGES, "stats.png"), Inches(6.8), Inches(1.75), Inches(5.9), Inches(4.7))
text(s, Inches(6.8), Inches(6.55), Inches(5.9), Inches(0.3), "统计：连续天数 / 热力图 / 分布", 11, False, MUTED, PP_ALIGN.CENTER)
footer(s, 8)

# ---------- 9 演示 3 ----------
s = prs.slides.add_slide(BLANK)
header(s, "界面演示 · 标签与设置", "设置按功能分三页，避免单页过长")
add_image(s, os.path.join(IMAGES, "tags.png"), Inches(0.7), Inches(1.75), Inches(5.9), Inches(4.7))
text(s, Inches(0.7), Inches(6.55), Inches(5.9), Inches(0.3), "标签页：全部标签与最近记录", 11, False, MUTED, PP_ALIGN.CENTER)
add_image(s, os.path.join(IMAGES, "settings.png"), Inches(6.8), Inches(1.75), Inches(5.9), Inches(4.7))
text(s, Inches(6.8), Inches(6.55), Inches(5.9), Inches(0.3), "设置：编辑与阅读 / AI / 存储与备份", 11, False, MUTED, PP_ALIGN.CENTER)
footer(s, 9)

# ---------- 10 AI 能力 ----------
s = prs.slides.add_slide(BLANK)
header(s, "AI 能力", "四类写作辅助，可配置提示词，无模型时自动降级")
cards = [
    ("AI 评论", "2~4 句：先点具体细节，再给一句建议"),
    ("AI 润色", "保留原意与段落，弹窗确认后替换"),
    ("AI 标签", "2~4 个中文标签，最多补到 4 个"),
    ("AI 周报 / 月报", "手动生成、可编辑，保存到数据库"),
]
for i, (t, d) in enumerate(cards):
    col = i % 2
    row = i // 2
    x = Inches(0.85 + col * 5.9)
    y = Inches(1.95 + row * 1.85)
    box(s, x, y, Inches(5.55), Inches(1.55), fill=CARD, radius=0.12)
    text(s, x + Inches(0.28), y + Inches(0.2), Inches(4.9), Inches(0.4), t, 16, True, NAVY)
    text(s, x + Inches(0.28), y + Inches(0.72), Inches(4.9), Inches(0.6), d, 12, False, MUTED)
box(s, Inches(0.85), Inches(5.75), Inches(11.6), Inches(0.95), fill=WHITE, line=ACCENT2, radius=0.12)
text(s, Inches(1.1), Inches(5.95), Inches(11.1), Inches(0.6),
     "降级：无 API Key 或调用失败 → 规则实现（关键词标签 / 前 100 字评论），不阻断写作", 13, False, TEXT)
footer(s, 10)

# ---------- 11 主题 ----------
s = prs.slides.add_slide(BLANK)
header(s, "主题与个性化", "6 套配色（纯色 / 渐变），全站颜色跟随主色")
themes = [
    ("靛蓝", RGBColor(0x40, 0x9E, 0xFF)),
    ("晨雾", RGBColor(0x3B, 0x82, 0xF6)),
    ("暖阳", RGBColor(0xF5, 0x9E, 0x0B)),
    ("薄荷", RGBColor(0x10, 0xB9, 0x81)),
    ("暮紫", RGBColor(0x8B, 0x5C, 0xF6)),
    ("石墨", RGBColor(0x64, 0x74, 0x8B)),
]
for i, (name, color) in enumerate(themes):
    x = Inches(0.85 + i * 1.12)
    box(s, x, Inches(2.0), Inches(1.0), Inches(1.05), fill=color, radius=0.1)
    text(s, x, Inches(3.15), Inches(1.0), Inches(0.35), name, 12, False, MUTED, PP_ALIGN.CENTER)
for i, line in enumerate([
    "主色写入 --theme-accent，背景写入 --page-bg",
    "Element Plus 色阶用 color-mix() 从主色推导，深浅色各自适配",
    "日历、日期面板、统计热力图等全部跟随，不再写死蓝色",
    "Markdown 11 项标签开关 + 深色模式 + 写记录模板",
]):
    text(s, Inches(0.9), Inches(3.95 + i * 0.62), Inches(7.4), Inches(0.5), "•  " + line, 13, False, TEXT)
add_image(s, os.path.join(IMAGES, "settings-ai.png"), Inches(8.5), Inches(1.95), Inches(4.3), Inches(4.4))
footer(s, 11)

# ---------- 12 数据可靠性 ----------
s = prs.slides.add_slide(BLANK)
header(s, "数据可靠性", "本地不丢、云端有副本、删除不复活")
cols = [
    ("双层存储", "localStorage 缓存\nMySQL 权威\n清缓存 / 换设备可恢复"),
    ("同步与墓碑", "updatedAt 合并\n删除写墓碑\n离线可写、恢复后合并"),
    ("备份两道", "本地 JSON 保留 14 份\n云端 backups/ 全量\n保存后 5 分钟去抖"),
]
for i, (t, d) in enumerate(cols):
    x = Inches(0.85 + i * 3.95)
    box(s, x, Inches(1.95), Inches(3.65), Inches(3.2), fill=CARD, radius=0.12)
    text(s, x + Inches(0.28), Inches(2.15), Inches(3.1), Inches(0.4), t, 17, True, NAVY)
    text(s, x + Inches(0.28), Inches(2.75), Inches(3.1), Inches(2.1), d, 12.5, False, MUTED, line_spacing=1.5)
text(s, Inches(0.9), Inches(5.55), Inches(11.4), Inches(0.9),
     "演示数据 134 条记录 · 备份 JSON 约 57KB · 公开地址可直接下载校验", 14, True, ACCENT)
footer(s, 12)

# ---------- 13 测试 ----------
s = prs.slides.add_slide(BLANK)
header(s, "测试与质量", "单测 + 静态检查 + CI + 手工验收")
metrics = [("34", "单元测试"), ("4", "测试文件"), ("0", "ESLint 问题"), ("10", "手工验收项")]
for i, (num, label) in enumerate(metrics):
    x = Inches(0.85 + i * 3.0)
    box(s, x, Inches(1.95), Inches(2.7), Inches(1.6), fill=CARD, radius=0.12)
    text(s, x, Inches(2.1), Inches(2.7), Inches(0.7), num, 34, True, ACCENT2, PP_ALIGN.CENTER)
    text(s, x, Inches(2.9), Inches(2.7), Inches(0.35), label, 12, False, MUTED, PP_ALIGN.CENTER)
for i, line in enumerate([
    "journal 17 / markdown 11 / settings 3 / draft 3",
    "Vitest + happy-dom；覆盖同步合并、导入导出、标签开关与 XSS 消毒",
    "GitHub Actions：安装 → lint → 测试 → 构建",
    "husky + lint-staged 提交前检查",
]):
    text(s, Inches(0.9), Inches(4.0 + i * 0.62), Inches(11.2), Inches(0.5), "•  " + line, 13.5, False, TEXT)
footer(s, 13)

# ---------- 14 部署 ----------
s = prs.slides.add_slide(BLANK)
header(s, "部署方式", "本地开发、静态托管、容器化三条路径")
plans = [
    ("本地开发", "node 起后端（3000）\nVite 起前端（5173）\nscripts/start-local.ps1 免 .env"),
    ("生产运行", "npm run build → web/dist\n后端静态托管 + SPA 回退\n同域访问，无需额外服务器"),
    ("Docker", "docker compose up -d --build\n多阶段构建\n记录主体在 MySQL"),
]
for i, (t, d) in enumerate(plans):
    x = Inches(0.85 + i * 3.95)
    box(s, x, Inches(1.95), Inches(3.65), Inches(2.9), fill=CARD, radius=0.12)
    text(s, x + Inches(0.28), Inches(2.15), Inches(3.1), Inches(0.4), t, 17, True, NAVY)
    text(s, x + Inches(0.28), Inches(2.7), Inches(3.1), Inches(1.9), d, 12, False, MUTED, line_spacing=1.45)
box(s, Inches(0.85), Inches(5.15), Inches(11.6), Inches(0.95), fill=WHITE, line=ACCENT2, radius=0.12)
text(s, Inches(1.1), Inches(5.35), Inches(11.1), Inches(0.6),
     "自检：GET /api/health 返回记录数与构建状态；生产建议外接 MySQL + HTTPS + 定期备份", 13, False, TEXT)
footer(s, 14)

# ---------- 15 总结 ----------
s = prs.slides.add_slide(BLANK)
header(s, "总结与展望", "从能用到好用，再到可交付")
text(s, Inches(0.85), Inches(1.9), Inches(5.6), Inches(0.4), "已完成", 16, True, NAVY)
for i, line in enumerate([
    "记录闭环：新建 / 编辑 / 删除 / 恢复",
    "浏览与复盘：日视图 / 日历 / 统计 / 标签",
    "AI 四项能力 + 提示词自定义 + 降级",
    "6 套主题、Markdown 标签开关、移动端",
    "双层存储、云备份、导出导入、CI",
]):
    text(s, Inches(0.9), Inches(2.4 + i * 0.62), Inches(5.4), Inches(0.5), "•  " + line, 13, False, TEXT)
text(s, Inches(6.9), Inches(1.9), Inches(5.6), Inches(0.4), "下一步", 16, True, NAVY)
for i, line in enumerate([
    "MySQL 上云，实现真正多端实时同步",
    "账号体系与多用户",
    "导出 PDF / 长图，周报模板库",
    "全文索引与更细的统计维度",
]):
    text(s, Inches(6.95), Inches(2.4 + i * 0.62), Inches(5.5), Inches(0.5), "•  " + line, 13, False, TEXT)
footer(s, 15)

# ---------- 16 谢谢 ----------
s = prs.slides.add_slide(BLANK)
bg(s)
box(s, 0, Inches(4.6), W, Inches(0.12), fill=ACCENT2)
text(s, Inches(0.9), Inches(2.0), Inches(11.5), Inches(1.0), "谢谢观看", 44, True, NAVY)
text(s, Inches(0.95), Inches(3.2), Inches(11.5), Inches(0.5), "欢迎提问 · Q & A", 20, False, ACCENT)
text(s, Inches(0.95), Inches(5.1), Inches(11.5), Inches(0.6),
     "演示地址：http://localhost:3000     代码：github.com/LMXX-0/daily-journal", 13, False, MUTED)

prs.save(OUT)
print("saved:", OUT)
