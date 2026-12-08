"""生成《每日记录》系统说明书（Word）。"""
import os

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DOCS = os.path.join(ROOT, "docs")
IMAGES = os.path.join(DOCS, "images")
OUT = os.path.join(DOCS, "每日记录-系统说明书.docx")

NAVY = RGBColor(0x1F, 0x3A, 0x5F)
ACCENT = RGBColor(0x2F, 0x6F, 0xB8)
GRAY = RGBColor(0x66, 0x6E, 0x7A)
BODY_FONT = "宋体"
HEAD_FONT = "微软雅黑"


def set_run_font(run, name, size=None, bold=None, color=None):
    run.font.name = name
    rpr = run._element.get_or_add_rPr()
    rfonts = rpr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        rpr.insert(0, rfonts)
    rfonts.set(qn("w:eastAsia"), name)
    if size is not None:
        run.font.size = Pt(size)
    if bold is not None:
        run.font.bold = bold
    if color is not None:
        run.font.color.rgb = color


def style_font(style, name, size=None, bold=None, color=None):
    style.font.name = name
    rpr = style.element.get_or_add_rPr()
    rfonts = rpr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        rpr.insert(0, rfonts)
    rfonts.set(qn("w:eastAsia"), name)
    if size is not None:
        style.font.size = Pt(size)
    if bold is not None:
        style.font.bold = bold
    if color is not None:
        style.font.color.rgb = color


def para(doc, text="", size=10.5, bold=False, color=None, align=None, space_after=6, indent=None):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.line_spacing = 1.5
    if indent is not None:
        p.paragraph_format.first_line_indent = Cm(indent)
    if align is not None:
        p.alignment = align
    if text:
        run = p.add_run(text)
        set_run_font(run, BODY_FONT, size, bold, color)
    return p


def bullet(doc, text, level=0):
    p = doc.add_paragraph()
    p.paragraph_format.left_indent = Cm(0.75 + level * 0.6)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.line_spacing = 1.4
    run = p.add_run("• ")
    set_run_font(run, BODY_FONT, 10.5, color=ACCENT)
    run = p.add_run(text)
    set_run_font(run, BODY_FONT, 10.5)
    return p


def heading(doc, text, level=1):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(14 if level == 1 else 10)
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.keep_with_next = True
    run = p.add_run(text)
    sizes = {1: 16, 2: 13, 3: 11.5}
    set_run_font(run, HEAD_FONT, sizes.get(level, 11), True, NAVY)
    # 让标题进入 Word 的大纲（可用 TOC 域生成目录）
    ppr = p._p.get_or_add_pPr()
    outline = OxmlElement("w:outlineLvl")
    outline.set(qn("w:val"), str(level - 1))
    ppr.append(outline)
    return p


def shade(cell, color):
    tcpr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), color)
    tcpr.append(shd)


def table(doc, headers, rows, widths=None, size=9.5, caption=None):
    if caption:
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before = Pt(4)
        p.paragraph_format.space_after = Pt(2)
        run = p.add_run(caption)
        set_run_font(run, HEAD_FONT, 9, True, GRAY)
    t = doc.add_table(rows=1, cols=len(headers))
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    t.style = "Table Grid"
    hdr = t.rows[0].cells
    for i, h in enumerate(headers):
        hdr[i].text = ""
        p = hdr[i].paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run(h)
        set_run_font(run, HEAD_FONT, size, True, RGBColor(0xFF, 0xFF, 0xFF))
        shade(hdr[i], "1F3A5F")
    for row in rows:
        cells = t.add_row().cells
        for i, value in enumerate(row):
            cells[i].text = ""
            p = cells[i].paragraphs[0]
            p.paragraph_format.space_after = Pt(1)
            run = p.add_run(str(value))
            set_run_font(run, BODY_FONT, size)
    if widths:
        for i, w in enumerate(widths):
            for row in t.rows:
                row.cells[i].width = Cm(w)
    # 表格行不跨页；表头跨页重复
    for index, row in enumerate(t.rows):
        trpr = row._tr.get_or_add_trPr()
        trpr.append(OxmlElement("w:cantSplit"))
        if index == 0:
            trpr.append(OxmlElement("w:tblHeader"))
    doc.add_paragraph().paragraph_format.space_after = Pt(2)
    return t


def figure(doc, filename, caption, width=15.2):
    path = os.path.join(IMAGES, filename)
    if not os.path.exists(path):
        return
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.keep_with_next = True
    p.add_run().add_picture(path, width=Cm(width))
    cap = doc.add_paragraph()
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap.paragraph_format.space_after = Pt(10)
    run = cap.add_run(caption)
    set_run_font(run, HEAD_FONT, 9, False, GRAY)


def page_break(doc):
    doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)


def add_page_number(section):
    p = section.footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("第 ")
    set_run_font(run, BODY_FONT, 9, False, GRAY)
    run = p.add_run()
    set_run_font(run, BODY_FONT, 9, False, GRAY)
    fld_begin = OxmlElement("w:fldChar")
    fld_begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = "PAGE"
    fld_end = OxmlElement("w:fldChar")
    fld_end.set(qn("w:fldCharType"), "end")
    run._r.append(fld_begin)
    run._r.append(instr)
    run._r.append(fld_end)
    run = p.add_run(" 页")
    set_run_font(run, BODY_FONT, 9, False, GRAY)


def add_toc(doc):
    p = doc.add_paragraph()
    run = p.add_run()
    begin = OxmlElement("w:fldChar")
    begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = 'TOC \\o "1-2" \\h \\z \\u'
    sep = OxmlElement("w:fldChar")
    sep.set(qn("w:fldCharType"), "separate")
    text = OxmlElement("w:t")
    text.text = "（在 Word 中右键此处 →「更新域」，即可生成带页码的目录）"
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    run._r.append(begin)
    run._r.append(instr)
    run._r.append(sep)
    run._r.append(text)
    run._r.append(end)


# ---------------- 开始生成 ----------------

doc = Document()

section = doc.sections[0]
section.page_width = Cm(21)
section.page_height = Cm(29.7)
section.top_margin = Cm(2.4)
section.bottom_margin = Cm(2.2)
section.left_margin = Cm(2.6)
section.right_margin = Cm(2.6)

style_font(doc.styles["Normal"], BODY_FONT, 10.5)
for name, size in (("Heading 1", 16), ("Heading 2", 13), ("Heading 3", 11.5)):
    try:
        style_font(doc.styles[name], HEAD_FONT, size, True, NAVY)
    except KeyError:
        pass

# 封面
for _ in range(5):
    doc.add_paragraph()
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = p.add_run("每日记录 Daily Journal")
set_run_font(run, HEAD_FONT, 30, True, NAVY)
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
p.paragraph_format.space_before = Pt(8)
run = p.add_run("系统说明书")
set_run_font(run, HEAD_FONT, 20, False, ACCENT)

p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
p.paragraph_format.space_before = Pt(30)
run = p.add_run("一款「本地优先 + 云端备份」的个人日记 Web 应用")
set_run_font(run, BODY_FONT, 12, False, GRAY)
p = doc.add_paragraph()
p.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = p.add_run("Vue 3 · Vite · Element Plus · Express · MySQL · 对象存储 · 大模型")
set_run_font(run, BODY_FONT, 10.5, False, GRAY)

for _ in range(6):
    doc.add_paragraph()
table(
    doc,
    ["项目", "内容"],
    [
        ["项目名称", "每日记录（Daily Journal）"],
        ["代码仓库", "github.com/LMXX-0/daily-journal"],
        ["版本", "v0.1.0"],
        ["文档类型", "系统说明书 / 课程设计文档"],
        ["完成日期", "2026-12-08"],
    ],
    widths=[4.0, 11.0],
    size=10,
)

page_break(doc)

# 摘要 + 目录
heading(doc, "摘要", 1)
para(
    doc,
    "「每日记录」是一款面向个人的轻量日记 Web 应用。系统以「一天一篇」为核心模型，"
    "提供日视图、全部记录、日历（月 / 周）、标签、统计、回收站与阅读页等完整使用闭环；"
    "存储上采用「MySQL 为权威、浏览器 localStorage 为缓存」的双层结构，"
    "配合墓碑（tombstone）合并与全量回写，实现多端同步与离线可用；"
    "文本还会定期备份到对象存储，图片随正文上传至 S3 兼容存储。",
    indent=0.74,
)
para(
    doc,
    "在通用功能之外，系统接入了大模型能力（评论 / 润色 / 标签 / 周报），"
    "支持在设置页自行填写模型与提示词，未配置时自动降级为规则实现；"
    "界面提供 6 套可切换主题、逐项 Markdown 标签开关与深色模式。"
    "项目采用 Vue 3 + Express + MySQL 前后端分离结构，前端构建产物由后端静态托管，"
    "支持本地运行与 Docker 部署，并配套 34 个单元测试、ESLint 与 GitHub Actions CI。",
    indent=0.74,
)
p = doc.add_paragraph()
p.paragraph_format.space_before = Pt(6)
run = p.add_run("关键词：")
set_run_font(run, HEAD_FONT, 10.5, True, NAVY)
run = p.add_run("个人日记；双层存储；数据同步；Markdown；大模型；多主题；Vue 3；MySQL")
set_run_font(run, BODY_FONT, 10.5)

heading(doc, "目录", 1)
add_toc(doc)

page_break(doc)

# 1 项目概述
heading(doc, "1  项目概述", 1)

heading(doc, "1.1  背景", 2)
para(
    doc,
    "日常记录类应用普遍存在两类问题：一是数据托管在第三方平台，隐私与长期可用性难以保证；"
    "二是功能堆砌、交互繁重，导致「想记一笔」的成本过高。"
    "本项目希望在「记录足够轻」与「数据足够稳」之间取得平衡：界面简单、一键可写、离线可用，"
    "同时把数据完整地保存在自己可控的服务端与云存储中。",
    indent=0.74,
)

heading(doc, "1.2  设计目标", 2)
bullet(doc, "轻量：打开即是今天，三步内完成一篇记录；移动端单列布局。")
bullet(doc, "可靠：MySQL 为权威数据源，本地缓存离线可读，删除有墓碑防「复活」。")
bullet(doc, "可控：数据在自己机器上，支持 JSON 导出 / 导入与云端全量备份。")
bullet(doc, "可扩展：AI 能力、主题、Markdown 标签均可配置，不配置也能用。")
bullet(doc, "可交付：完整工程化（lint / 测试 / CI / Docker）与文档。")

heading(doc, "1.3  功能范围", 2)
table(
    doc,
    ["模块", "包含功能", "说明"],
    [
        ["记录", "新建 / 编辑 / 删除 / 恢复、标签（最多 4 个）、评论", "一天一篇，按日期唯一"],
        ["浏览", "日视图、全部记录（搜索 / 多选删除）、阅读页（前后翻页）", "默认进入日视图"],
        ["日历", "月视图、周视图（ISO 周序号）、点击日期跳转", "周 / 月各带 AI 报告入口"],
        ["复盘", "统计（总数 / 字数 / 本月 / 连续天数 / 热力图 / 分布）、标签页", "标签可点击筛选"],
        ["AI", "评论、润色、标签推荐、周报 / 月报", "提示词可自定义，可降级"],
        ["个性化", "6 套主题、深浅色、Markdown 开关与 11 项标签开关、写记录模板", "偏好存本地"],
        ["数据", "双层存储同步、墓碑、JSON 导出导入、云端备份、图片上传", "权威数据在 MySQL"],
        ["系统", "设置（3 个标签页）、关于、面包屑与移动端抽屉菜单", "配置存 app_setting"],
    ],
    widths=[2.2, 8.6, 5.0],
    caption="表 1-1 功能范围",
)

heading(doc, "1.4  术语表", 2)
table(
    doc,
    ["术语", "含义"],
    [
        ["记录（Record）", "一篇日记，字段为 id / date / title / content / comment / tags 等"],
        ["日视图", "按「某一天」展示记录的主界面，可切换任意日期"],
        ["墓碑（Tombstone）", "记录删除标记，用于在同步时避免已删除数据被旧副本写回"],
        ["写穿", "本地写入后立即请求服务端持久化，失败则标记为待同步"],
        ["降级", "未配置大模型时，AI 功能退回关键词 / 规则实现"],
        ["主题", "一套配色与背景（纯色或渐变），由 CSS 变量驱动"],
    ],
    widths=[3.6, 12.0],
    caption="表 1-2 术语表",
)

# 2 需求分析
heading(doc, "2  需求分析", 1)

heading(doc, "2.1  典型使用场景", 2)
table(
    doc,
    ["编号", "场景", "用户行为", "系统响应"],
    [
        ["UC-1", "睡前记录", "打开应用 → 写今日记录 → 保存", "落到今天日期；同步到 MySQL 并更新缓存"],
        ["UC-2", "补记昨天", "日视图切换日期 → 写这天的记录", "按所选日期创建，不覆盖今天"],
        ["UC-3", "回顾", "日历点日期 / 阅读页前后翻页", "渲染 Markdown 正文与配图"],
        ["UC-4", "AI 辅助", "点「AI 评论 / 润色 / 标签」", "调用模型返回结果，可人工再改"],
        ["UC-5", "周复盘", "日历切到周视图 → AI 周报", "按当周区间生成报告，手动保存"],
        ["UC-6", "换设备", "新浏览器打开应用", "从服务端拉取全量记录，本地缓存重建"],
    ],
    widths=[1.6, 3.2, 6.4, 5.6],
    caption="表 2-1 典型使用场景",
)

heading(doc, "2.2  功能需求", 2)
table(
    doc,
    ["编号", "需求", "优先级", "验收要点"],
    [
        ["FR-01", "按日期记录，一天一篇", "高", "同一天重复保存为更新而非新增"],
        ["FR-02", "标题、正文、标签、评论", "高", "标签最多 4 个；评论独立字段"],
        ["FR-03", "日视图切换日期并预览", "高", "日期面板显示有无记录"],
        ["FR-04", "全部记录搜索与多选删除", "高", "搜索 300ms 防抖；删除进回收站"],
        ["FR-05", "阅读页前后翻页", "中", "按日期顺序移动"],
        ["FR-06", "日历月 / 周视图", "中", "周视图显示 ISO 周序号"],
        ["FR-07", "统计与标签分布", "中", "热力图、标签与星期分布"],
        ["FR-08", "AI 评论 / 润色 / 标签 / 报告", "中", "无模型时降级不报错"],
        ["FR-09", "提示词自定义", "低", "四类提示词均可改、可恢复默认"],
        ["FR-10", "Markdown 渲染与标签开关", "中", "关闭标签只影响渲染"],
        ["FR-11", "主题切换与深色模式", "低", "6 套主题，刷新后保持"],
        ["FR-12", "双层存储与同步", "高", "离线可写，恢复后合并，删除不复活"],
        ["FR-13", "导出 / 导入 JSON", "高", "合并导入同 id 取较新"],
        ["FR-14", "图片上传与云端备份", "中", "图片走 S3；备份含记录与报告"],
        ["FR-15", "设置、关于与移动端适配", "低", "窄屏抽屉菜单，弹窗不溢出"],
    ],
    widths=[1.6, 7.6, 1.8, 5.8],
    caption="表 2-2 功能需求清单",
)

heading(doc, "2.3  非功能需求", 2)
table(
    doc,
    ["类别", "要求"],
    [
        ["性能", "首屏可交互 < 2s；列表 500 条内滚动流畅；搜索 300ms 防抖"],
        ["安全", "helmet + CSP；/api 限流 300 次/分；字段长度上限；API Key 只写不读"],
        ["可靠", "MySQL 权威存储；每日本地 JSON 备份（保留 14 份）；云端全量备份"],
        ["易用", "移动端单列；键盘可达；删除二次确认；危险操作（回收站）红色标识"],
        ["可维护", "ESLint + Prettier + husky；34 个单测；按 store / utils / views 分层"],
        ["可移植", "MySQL 连接走环境变量；Docker 多阶段构建；前端构建产物由后端托管"],
    ],
    widths=[2.4, 13.2],
    caption="表 2-3 非功能需求",
)

# 3 系统设计
heading(doc, "3  系统设计", 1)

heading(doc, "3.1  总体架构", 2)
para(
    doc,
    "系统采用前后端分离的四层结构：浏览器负责界面与本地缓存，Express 提供 REST API 与静态托管，"
    "MySQL 保存权威数据，对象存储承载图片与文本备份；大模型通过 OpenAI 兼容接口访问。",
    indent=0.74,
)
table(
    doc,
    ["层次", "组成", "职责"],
    [
        ["表示层", "Vue 3 + Element Plus + vue-router", "页面渲染、交互、主题、本地缓存读写"],
        ["应用层", "Express 路由 + 业务模块", "记录 / 报告 / 设置 / AI / 上传 / 备份 API"],
        ["数据层", "MySQL 8（journal_record / journal_report / app_setting）", "持久化记录、报告与配置"],
        ["外部服务", "S3 兼容对象存储、OpenAI 兼容大模型", "图片与备份、AI 生成"],
    ],
    widths=[2.2, 7.6, 5.8],
    caption="表 3-1 系统分层",
)

heading(doc, "3.2  技术选型", 2)
table(
    doc,
    ["类别", "选型", "理由"],
    [
        ["前端框架", "Vue 3（组合式 API）+ Vite", "上手快、构建快，适合中小型项目"],
        ["UI 组件", "Element Plus（按需引入）", "组件齐全，中后台风格与日记场景契合"],
        ["路由 / 状态", "vue-router（懒加载）+ 轻量 reactive 模块", "无需引入重型状态库"],
        ["后端", "Node.js 24 + Express 4", "与前端同语言，路由与中间件简单直接"],
        ["数据库", "MySQL 8 + mysql2 连接池", "关系模型清晰，便于统计与约束"],
        ["存储", "S3 兼容（缤纷云 / MinIO / R2）", "图片与备份均可用同一套凭据"],
        ["大模型", "OpenAI 兼容接口（如 DeepSeek / Qwen）", "可替换供应商，HTTP 调用即可"],
        ["质量", "Vitest + happy-dom、ESLint 9、Prettier、husky", "单测与提交前检查"],
    ],
    widths=[2.4, 6.8, 6.4],
    caption="表 3-2 技术选型",
)

heading(doc, "3.3  前端结构", 2)
para(
    doc,
    "前端按「入口 / 布局 / 路由 / 菜单 / 页面 / 数据 / 工具」组织，组件不直接访问 localStorage，"
    "所有数据读写统一走 store 层，便于测试与替换。",
    indent=0.74,
)
table(
    doc,
    ["目录", "职责"],
    [
        ["store/journal.js", "本地缓存读写、写穿、墓碑、导入导出（唯一数据入口）"],
        ["store/sync.js", "同步状态机：在线拉取合并、离线标记、版本号"],
        ["store/server.js", "记录 / 报告 / AI / 设置 / 云备份 API 封装"],
        ["store/settings.js", "本地偏好：Markdown、模板、11 项标签开关"],
        ["store/theme.js", "6 套配色 + 深浅色，写入 html[data-theme]"],
        ["store/config.js", "AI / 存储配置与图片上传"],
        ["utils/markdown.js", "marked 渲染 + DOMPurify 消毒 + 标签开关"],
        ["views/*.vue", "日视图、列表、日历、编辑、阅读、统计、标签、设置、关于"],
    ],
    widths=[4.6, 11.0],
    caption="表 3-3 前端目录职责",
)

heading(doc, "3.4  后端结构", 2)
table(
    doc,
    ["模块", "职责"],
    [
        ["index.js", "路由注册、静态托管、SPA 回退、CSP 与限流"],
        ["db.js", "连接池、建库建表、老库字段迁移（ensureColumn / 列改名）"],
        ["repo.js", "数据访问：记录增删改查合并、报告读写、键值设置"],
        ["ai.js", "评论 / 润色 / 标签 / 周报，默认提示词与规则降级"],
        ["config.js", "AI 配置、提示词、S3 配置、备份状态"],
        ["storage.js", "S3 上传、固定 key 上传、连接测试"],
        ["backup.js", "本地 JSON 备份（保留 14 份）"],
        ["textbackup.js", "文本云备份：5 分钟去抖 + 启动 / 每日定时"],
    ],
    widths=[3.4, 12.2],
    caption="表 3-4 后端模块",
)

heading(doc, "3.5  数据同步机制", 2)
para(
    doc,
    "同步采用「本地缓存 + 服务端权威」的双层模型，核心规则如下：",
    indent=0.74,
)
bullet(doc, "读取：优先读本地缓存即时渲染；随后 GET /api/records 拉取服务端全量。")
bullet(doc, "合并：按 id + updatedAt 取较新者；本地墓碑列表用于删除记录的「封杀」。")
bullet(doc, "写入：先写本地（写穿），再 PUT /api/records 合并；失败保留待同步标记。")
bullet(doc, "回写：合并后把服务端结果写回本地缓存，保证两端一致。")
bullet(doc, "删除：本地 tombstone + DELETE 接口；同步时若服务端仍有该记录则忽略旧数据。")
figure(doc, "calendar.png", "图 3-1 日历视图（月视图，可切换周视图并生成 AI 报告）")

heading(doc, "3.6  主题系统", 2)
para(
    doc,
    "主题只定义一个主色与页面背景：主色写入 --theme-accent，背景写入 --page-bg；"
    "Element Plus 的主色及其浅色 / 深色阶由 color-mix() 从主色推导，浅色底 --page-accent-soft 同理，"
    "因此新增主题只需追加一段 CSS 变量，深浅色模式自动适配。",
    indent=0.74,
)
figure(doc, "theme.png", "图 3-2 外观主题（6 套配色，纯色或渐变）")

heading(doc, "3.7  AI 能力设计", 2)
table(
    doc,
    ["功能", "接口", "输出", "降级实现"],
    [
        ["AI 评论", "POST /api/ai/comment", "2~4 句评论", "取正文前 100 字"],
        ["AI 润色", "POST /api/ai/polish", "润色后的正文", "清理行尾空白与多余空行"],
        ["AI 标签", "POST /api/ai/tags", "2~4 个中文标签", "关键词匹配（工作 / 学习 / 生活等）"],
        ["AI 周报 / 月报", "POST /api/ai/report", "200 字内总结", "按区间汇总标题"],
    ],
    widths=[2.6, 5.4, 4.2, 3.8],
    caption="表 3-5 AI 功能与降级",
)
para(
    doc,
    "提示词保存在 app_setting.ai_prompts，可分别修改评论 / 润色 / 标签 / 报告四类指令，"
    "留空即回落到默认提示词；模型配置（地址 / Key / 模型名）同样存库，Key 只写不读。",
    indent=0.74,
)

# 4 数据库设计
heading(doc, "4  数据库设计", 1)
para(
    doc,
    "数据库 daily_journal 包含三张表：记录、报告与键值设置。字符集 utf8mb4，"
    "时间戳统一使用毫秒级 BIGINT，便于前端直接比较。",
    indent=0.74,
)

heading(doc, "4.1  记录表 journal_record", 2)
table(
    doc,
    ["字段", "类型", "说明"],
    [
        ["id", "VARCHAR(64) PK", "记录唯一标识（UUID）"],
        ["date", "CHAR(10)", "日期 YYYY-MM-DD，一天一篇"],
        ["title", "VARCHAR(200)", "标题"],
        ["content", "MEDIUMTEXT", "正文（Markdown 源码）"],
        ["comment", "MEDIUMTEXT NULL", "AI 评论，与正文分离，可为空"],
        ["tags", "VARCHAR(500)", "标签 JSON 字符串，最多 4 个"],
        ["created_at", "BIGINT", "创建时间（毫秒）"],
        ["updated_at", "BIGINT", "更新时间（毫秒），用于合并"],
    ],
    widths=[2.8, 4.6, 8.2],
    caption="表 4-1 journal_record",
)

heading(doc, "4.2  报告表 journal_report", 2)
table(
    doc,
    ["字段", "类型", "说明"],
    [
        ["id", "VARCHAR(64) PK", "type:key，如 week:2026-W50"],
        ["period_type", "VARCHAR(8)", "week / month"],
        ["period_key", "VARCHAR(16)", "2026-W50 / 2026-12"],
        ["content", "MEDIUMTEXT", "报告正文（可编辑后保存）"],
        ["updated_at", "BIGINT", "更新时间"],
    ],
    widths=[3.0, 3.6, 9.0],
    caption="表 4-2 journal_report",
)

heading(doc, "4.3  设置表 app_setting", 2)
table(
    doc,
    ["字段", "类型", "说明"],
    [
        ["k", "VARCHAR(64) PK", "键：ai / ai_prompts / s3 / text_backup"],
        ["v", "MEDIUMTEXT", "值（JSON 字符串）"],
        ["updated_at", "BIGINT", "更新时间"],
    ],
    widths=[3.0, 3.6, 9.0],
    caption="表 4-3 app_setting",
)

heading(doc, "4.4  迁移策略", 2)
para(
    doc,
    "服务启动时执行幂等迁移：ensureColumn 检查 information_schema 后补列；"
    "历史版本中的 summary 列会自动重命名为 comment，数据保留，升级无需手工执行 SQL。",
    indent=0.74,
)

# 5 核心功能实现
heading(doc, "5  核心功能实现", 1)

heading(doc, "5.1  日视图与记录编辑", 2)
para(
    doc,
    "日视图默认展示今天，日期按钮打开自绘日期面板（今天为主题色、有记录为浅色底），可切换任意日期；"
    "编辑页集中放置日期、标题、标签（最多 4 个，显示 2/4 计数）、正文工具栏（模板 / 插入图片 / AI 标签 / AI 润色 / AI 评论）"
    "与可收起的「评论」区块。",
    indent=0.74,
)
figure(doc, "day.png", "图 5-1 日视图")
figure(doc, "edit.png", "图 5-2 编辑页（工具栏与评论区块）")

heading(doc, "5.2  列表、阅读与回收站", 2)
para(
    doc,
    "全部记录支持关键词搜索（300ms 防抖）、按标签筛选、多选批量删除；删除的记录进入「最近删除」，"
    "可恢复或彻底删除。阅读页以只读方式渲染 Markdown 与配图，支持前一天 / 后一天浏览。",
    indent=0.74,
)

heading(doc, "5.3  日历与 AI 报告", 2)
para(
    doc,
    "日历支持月 / 周两种视图，周视图显示 ISO 周序号（如「2026 年第 50 周 · 12-06 ~ 12-12」）。"
    "报告不会自动生成：打开面板只读取该周期已保存的报告，点「生成」才调用模型，生成后可编辑并保存到 journal_report。",
    indent=0.74,
)

heading(doc, "5.4  统计与标签", 2)
para(
    doc,
    "统计页汇总总记录、总字数、本月记录、当前连续与最长连续，并给出 17 周打卡热力图、"
    "标签分布与按星期分布；标签页列出全部标签的条数与最近记录，点击即可筛选。",
    indent=0.74,
)
figure(doc, "stats.png", "图 5-3 统计页（热力图与分布）")
figure(doc, "tags.png", "图 5-4 标签页")

heading(doc, "5.5  AI 功能与提示词", 2)
para(
    doc,
    "四类 AI 功能统一从编辑页工具栏或日历入口触发；设置页「AI 提示词」可分别修改指令并恢复默认，"
    "未配置模型或调用失败时自动降级，不阻断写作流程。",
    indent=0.74,
)
figure(doc, "settings-ai.png", "图 5-5 AI 模型与提示词设置")

heading(doc, "5.6  设置、主题与数据备份", 2)
para(
    doc,
    "设置页按功能分为「编辑与阅读」「AI」「存储与备份」三页，避免单页过长；"
    "编辑与阅读页包含主题、Markdown 开关与语法说明、11 项 Markdown 标签开关、写记录模板。",
    indent=0.74,
)
figure(doc, "settings.png", "图 5-6 设置 · 编辑与阅读")
figure(doc, "settings-storage.png", "图 5-7 设置 · 存储与备份（图片存储 / 云备份 / 导出导入）")

# 6 接口设计
heading(doc, "6  接口设计", 1)
table(
    doc,
    ["方法", "路径", "说明"],
    [
        ["GET", "/api/health", "健康检查（记录数、存储类型、前端构建状态）"],
        ["GET", "/api/version", "版本号"],
        ["GET", "/api/records", "拉取全部记录"],
        ["PUT", "/api/records", "按 id 合并写入（新建 / 编辑）"],
        ["POST", "/api/records/replace", "全量替换"],
        ["DELETE", "/api/records/:id", "删除单条"],
        ["GET / PUT", "/api/reports/:type/:key", "读 / 存某周或某月报告"],
        ["POST", "/api/ai/comment", "生成评论"],
        ["POST", "/api/ai/polish", "润色正文"],
        ["POST", "/api/ai/tags", "推荐标签"],
        ["POST", "/api/ai/report", "生成周报 / 月报"],
        ["GET / PUT", "/api/settings/ai", "AI 模型配置（Key 掩码）"],
        ["GET / PUT", "/api/settings/ai-prompts", "提示词读取 / 保存"],
        ["GET / PUT", "/api/settings/storage", "对象存储配置"],
        ["POST", "/api/settings/ai/test 与 /storage/test", "测试连通性"],
        ["POST", "/api/upload", "上传图片到对象存储"],
        ["GET / POST", "/api/backup/text", "云备份状态 / 立即备份"],
    ],
    widths=[2.8, 7.0, 5.8],
    caption="表 6-1 主要接口",
)

# 7 测试
heading(doc, "7  测试", 1)

heading(doc, "7.1  测试策略", 2)
bullet(doc, "单元测试：Vitest + happy-dom，覆盖数据层、偏好、模板与 Markdown 渲染。")
bullet(doc, "静态检查：ESLint 9 + Prettier，提交前 husky / lint-staged。")
bullet(doc, "持续集成：GitHub Actions 执行安装 → lint → 测试 → 构建。")
bullet(doc, "手工验收：按功能清单逐项验证，重点覆盖同步、删除恢复、AI 降级与移动端。")

heading(doc, "7.2  单元测试", 2)
table(
    doc,
    ["测试文件", "用例数", "覆盖内容"],
    [
        ["store/journal.test.js", "17", "本地读写、排序、损坏回退、导入导出、合并与非法输入"],
        ["store/settings.test.js", "3", "Markdown 开关、模板、标签开关"],
        ["utils/draft.test.js", "3", "模板识别 / 插入 / 移除"],
        ["utils/markdown.test.js", "11", "渲染、XSS 消毒、按标签开关渲染"],
    ],
    widths=[5.0, 2.4, 8.2],
    caption="表 7-1 单元测试（共 34 个）",
)

heading(doc, "7.3  手工验收清单", 2)
table(
    doc,
    ["用例", "步骤", "预期结果"],
    [
        ["新建记录", "编辑页填写并保存", "日视图出现该记录，刷新后仍在"],
        ["一天一篇", "同一天再次保存", "更新原记录，不新增"],
        ["离线写入", "断网后编辑", "本地成功，恢复网络后同步"],
        ["删除恢复", "删除后进最近删除并恢复", "记录回到列表"],
        ["搜索", "输入关键词", "300ms 内过滤标题 / 正文"],
        ["AI 降级", "清空 API Key 后点 AI 评论", "返回规则评论并提示未配置"],
        ["主题切换", "设置中切换主题", "背景与主色变化，刷新保持"],
        ["Markdown 开关", "关闭「加粗」", "预览不再渲染加粗，文字保留"],
        ["云备份", "点击「立即备份」", "返回条数与链接，可下载 JSON"],
        ["移动端", "窄屏打开", "侧栏收为抽屉，弹窗不溢出"],
    ],
    widths=[2.6, 3.4, 9.6],
    caption="表 7-2 手工验收",
)

# 8 部署
heading(doc, "8  部署与运维", 1)

heading(doc, "8.1  本地运行", 2)
para(doc, "1）准备 MySQL（本机 3306 或项目自带 3307 实例），执行 sql/01_schema.sql；", indent=0.5)
para(
    doc,
    "2）在 server 下配置 .env 并 npm install && npm start（默认 3000 端口）；",
    indent=0.5,
)
para(doc, "3）在 web 下 npm install && npm run dev（默认 5173，通过 Vite 代理访问 /api）。", indent=0.5)
para(
    doc,
    "如本机 3307 免密实例可用，也可直接运行 scripts/start-local.ps1 注入配置启动，无需创建 .env。",
    indent=0.74,
)

heading(doc, "8.2  生产与 Docker", 2)
para(
    doc,
    "先 npm run build 生成 web/dist，再由后端静态托管；或使用 docker compose up -d --build 一键启动"
    "（多阶段构建，前端产物打进镜像）。生产环境建议外接 MySQL 并配置 HTTPS。",
    indent=0.74,
)

heading(doc, "8.3  备份与安全", 2)
bullet(doc, "本地：启动时及每 24 小时导出全量记录到 server/data/backups，保留 14 份。")
bullet(doc, "云端：记录 + 报告打包上传至对象存储 backups/（最新一份 + 按时间留档）。")
bullet(doc, "安全：helmet + CSP、/api 限流、字段长度上限、密钥只写不读。")
bullet(doc, "数据自检：GET /api/health 返回记录数与构建状态。")

# 9 总结
heading(doc, "9  总结与展望", 1)
heading(doc, "9.1  完成情况", 2)
para(
    doc,
    "对照需求清单，全部功能均已实现并通过验收：记录闭环、日历与统计、AI 四类能力（含降级与提示词）、"
    "双层存储与云端备份、6 套主题、Markdown 标签开关、移动端适配，以及 lint / 测试 / CI / Docker 等工程化配套。",
    indent=0.74,
)
heading(doc, "9.2  主要难点与解决", 2)
table(
    doc,
    ["难点", "解决思路"],
    [
        ["多端同步与删除「复活」", "墓碑 + updatedAt 合并 + 全量回写"],
        ["无模型时 AI 不可用", "规则降级，保证功能可用"],
        ["Markdown 标签级开关", "渲染后用 DOM 拆分禁用标签，再走 DOMPurify"],
        ["主题复用组件颜色", "主色变量 + color-mix 推导 Element 色阶"],
        ["报告编辑与持久化", "独立 journal_report 表 + 手动生成 + 可编辑保存"],
    ],
    widths=[5.0, 10.6],
    caption="表 9-1 主要难点",
)
heading(doc, "9.3  后续展望", 2)
bullet(doc, "把 MySQL 迁到云数据库，实现真正的多端实时同步。")
bullet(doc, "整站 Docker 化上云，提供 HTTPS 与账号体系。")
bullet(doc, "增加导出 PDF / 长图、周报模板库与搜索全文索引。")

# 附录
heading(doc, "附录 A  目录结构", 1)
for line in [
    "daily-journal/",
    "├── web/                前端（Vue 3 + Vite）",
    "│   └── src/{views, store, utils, components}",
    "├── server/             后端（Express 4 + MySQL）",
    "│   └── src/{index, db, repo, ai, config, storage, backup, textbackup}.js",
    "├── sql/                01_schema.sql / 02_seed.sql",
    "├── scripts/            本地 MySQL、启动、演示数据、图标生成脚本",
    "├── demo/               演示数据（100 条记录 + 24 张配图）",
    "└── docs/               文档与截图",
]:
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(1)
    run = p.add_run(line)
    set_run_font(run, "Consolas", 9.5)

add_page_number(section)

doc.save(OUT)
print("saved:", OUT)
