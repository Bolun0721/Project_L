"""
用项目内容填写毕业设计文档：保留封面/评分表/作业说明与个人信息，替换红色模板正文，
插入模块截图、Element Plus 组件效果图与核心代码截图。

用法：
  python tools/build_report.py 24信计1班01号张三-WEB期末毕业设计.docx
"""
import sys
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.section import WD_SECTION
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

SRC = sys.argv[1] if len(sys.argv) > 1 else '24信计1班01号张三-WEB期末毕业设计.docx'
SHOT = 'docs/screenshots/'

doc = Document(SRC)
body = doc.element.body
SECT = body.find(qn('w:sectPr'))

INK = RGBColor(0x16, 0x16, 0x16)
INK2 = RGBColor(0x5C, 0x5C, 0x5C)
HEI = '黑体'
SONG = '宋体'
LATIN = 'Times New Roman'


# ---------------------------------------------------------------- 基础工具
def style_run(run, size=12, bold=False, cn=SONG, latin=LATIN, color=INK):
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.color.rgb = color
    rPr = run._element.get_or_add_rPr()
    rFonts = rPr.find(qn('w:rFonts'))
    if rFonts is None:
        rFonts = OxmlElement('w:rFonts')
        rPr.append(rFonts)
    rFonts.set(qn('w:eastAsia'), cn)
    rFonts.set(qn('w:ascii'), latin)
    rFonts.set(qn('w:hAnsi'), latin)


def detached_par():
    p = doc.add_paragraph()
    p._p.getparent().remove(p._p)
    return p


class Cursor:
    """按顺序往正文里插内容：每次都插在最后一个元素之后。"""

    def __init__(self, element):
        self.el = element

    def add(self, element):
        self.el.addnext(element)
        self.el = element
        return element


def para(cur, text='', size=12, bold=False, cn=SONG, indent=True, align=None,
         space_before=0, space_after=0, line=22):
    p = detached_par()
    pf = p.paragraph_format
    pf.first_line_indent = Pt(24) if indent else Pt(0)
    pf.line_spacing = Pt(line)
    pf.space_before = Pt(space_before)
    pf.space_after = Pt(space_after)
    if align is not None:
        p.alignment = align
    if text:
        style_run(p.add_run(text), size=size, bold=bold, cn=cn)
    cur.add(p._p)
    return p


def rich(cur, parts, size=12, indent=True, align=None, space_before=0, space_after=0, line=22):
    """parts: [(文本, 是否加粗), ...]，用于段内少量加粗。"""
    p = detached_par()
    pf = p.paragraph_format
    pf.first_line_indent = Pt(24) if indent else Pt(0)
    pf.line_spacing = Pt(line)
    pf.space_before = Pt(space_before)
    pf.space_after = Pt(space_after)
    if align is not None:
        p.alignment = align
    for text, bold in parts:
        style_run(p.add_run(text), size=size, bold=bold, cn=SONG)
    cur.add(p._p)
    return p


def h1(cur, text, page_break=False):
    p = detached_par()
    pf = p.paragraph_format
    pf.first_line_indent = Pt(0)
    pf.space_before = Pt(16)
    pf.space_after = Pt(8)
    pf.line_spacing = Pt(26)
    pf.keep_with_next = True
    if page_break:
        p.paragraph_format.page_break_before = True
    style_run(p.add_run(text), size=14, bold=True, cn=HEI)
    cur.add(p._p)
    return p


def h2(cur, text):
    p = detached_par()
    pf = p.paragraph_format
    pf.first_line_indent = Pt(0)
    pf.space_before = Pt(10)
    pf.space_after = Pt(4)
    pf.line_spacing = Pt(24)
    pf.keep_with_next = True
    style_run(p.add_run(text), size=12, bold=True, cn=HEI)
    cur.add(p._p)
    return p


def bullets(cur, items, size=12):
    for i, text in enumerate(items, 1):
        p = detached_par()
        pf = p.paragraph_format
        pf.left_indent = Pt(24)
        pf.first_line_indent = Pt(0)
        pf.line_spacing = Pt(22)
        pf.space_after = Pt(2)
        style_run(p.add_run(f'（{i}）{text}'), size=size, cn=SONG)
        cur.add(p._p)


def figure(cur, path, caption, width_cm=14.2, space_before=6, space_after=3):
    p = detached_par()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    pf = p.paragraph_format
    pf.first_line_indent = Pt(0)
    pf.space_before = Pt(space_before)
    pf.space_after = Pt(0)
    pf.line_spacing = None
    pf.keep_with_next = True
    p.add_run().add_picture(path, width=Cm(width_cm))
    cur.add(p._p)

    cap = detached_par()
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cpf = cap.paragraph_format
    cpf.first_line_indent = Pt(0)
    cpf.space_before = Pt(2)
    cpf.space_after = Pt(space_after + 4)
    cpf.line_spacing = Pt(16)
    style_run(cap.add_run(caption), size=10.5, cn=SONG, color=INK)
    cur.add(cap._p)


def caption_only(cur, text):
    p = detached_par()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    pf = p.paragraph_format
    pf.first_line_indent = Pt(0)
    pf.space_before = Pt(8)
    pf.space_after = Pt(3)
    pf.line_spacing = Pt(16)
    pf.keep_with_next = True
    style_run(p.add_run(text), size=10.5, cn=SONG)
    cur.add(p._p)


def table(cur, header, rows, widths, caption=None, font=10.5, align_center=None):
    if caption:
        caption_only(cur, caption)

    t = doc.add_table(rows=1 + len(rows), cols=len(header))
    t.style = 'Table Grid'
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    t.autofit = False
    t._tbl.getparent().remove(t._tbl)

    # 固定列宽：Word / LibreOffice 都按我们给的宽度排版，不让内容把列撑开
    tblPr = t._tbl.tblPr
    layout = OxmlElement('w:tblLayout')
    layout.set(qn('w:type'), 'fixed')
    tblLook = tblPr.find(qn('w:tblLook'))
    if tblLook is not None:
        tblLook.addprevious(layout)
    else:
        tblPr.append(layout)

    tblW = OxmlElement('w:tblW')
    tblW.set(qn('w:w'), str(int(round(sum(widths) * 567))))
    tblW.set(qn('w:type'), 'dxa')
    tblPr.append(tblW)

    for ci, w in enumerate(widths):
        t.columns[ci].width = Cm(w)
        for cell in t.columns[ci].cells:
            cell.width = Cm(w)

    # 行不跨页断开；表头在跨页时重复
    for ri, row in enumerate(t.rows):
        trPr = row._tr.get_or_add_trPr()
        cantSplit = OxmlElement('w:cantSplit')
        trPr.append(cantSplit)
        if ri == 0:
            trPr.append(OxmlElement('w:tblHeader'))

    for ci, text in enumerate(header):
        cell = t.rows[0].cells[ci]
        cell.text = ''
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.line_spacing = Pt(15)
        p.paragraph_format.space_before = Pt(2)
        p.paragraph_format.space_after = Pt(2)
        style_run(p.add_run(text), size=font, bold=True, cn=HEI)

    for ri, row in enumerate(rows, start=1):
        for ci, text in enumerate(row):
            cell = t.rows[ri].cells[ci]
            cell.text = ''
            p = cell.paragraphs[0]
            center = align_center is not None and ci in align_center
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER if center else WD_ALIGN_PARAGRAPH.LEFT
            p.paragraph_format.line_spacing = Pt(15)
            p.paragraph_format.space_before = Pt(2)
            p.paragraph_format.space_after = Pt(2)
            style_run(p.add_run(str(text)), size=font, cn=SONG)

    cur.add(t._tbl)
    gap = detached_par()
    gap.paragraph_format.space_before = Pt(0)
    gap.paragraph_format.space_after = Pt(0)
    gap.paragraph_format.line_spacing = 1.0
    style_run(gap.add_run(''), size=6)
    cur.add(gap._p)


def mono_block(cur, lines, size=8.5):
    """目录树这类等宽文本块。"""
    for i, line in enumerate(lines):
        p = detached_par()
        pf = p.paragraph_format
        pf.first_line_indent = Pt(0)
        pf.left_indent = Pt(12)
        pf.line_spacing = Pt(13)
        pf.space_before = Pt(0)
        pf.space_after = Pt(0)
        # 目录树不允许被分页切开
        pf.keep_with_next = i < len(lines) - 1
        style_run(p.add_run(line if line else ' '), size=size, cn='宋体', latin='Consolas')
        cur.add(p._p)


# ---------------------------------------------------------------- 1. 封面与说明
paras = doc.paragraphs

# 题目（封面）：只改标题，姓名/学号/学院/班级保持原样
cover = paras[8]
for r in list(cover.runs)[3:]:
    r._element.getparent().remove(r._element)
style_run(cover.add_run('基于 Vite + Element Plus 的图书管理系统'), size=14, bold=True, cn=SONG, latin='Times New Roman')

# 部署链接（可选）：补一句现状
deploy = paras[16]
if '（本项目' not in deploy.text:
    style_run(deploy.add_run('本项目为纯静态 SPA，构建产物 dist/ 可直接静态托管；本地验证使用 http://127.0.0.1:4173 。'),
              size=12, cn=SONG)

# 报告正文标签：删掉红色说明
label = paras[26]
for r in list(label.runs):
    if r.font.color and r.font.color.rgb and str(r.font.color.rgb) == 'FF0000':
        r._element.getparent().remove(r._element)

# 正文标题
title = paras[27]
for r in list(title.runs):
    r._element.getparent().remove(r._element)
title.alignment = WD_ALIGN_PARAGRAPH.CENTER
title.paragraph_format.space_before = Pt(6)
title.paragraph_format.space_after = Pt(6)
style_run(title.add_run('基于 Vite + Element Plus 的图书管理系统'), size=16, bold=True, cn=HEI)

# 三个一级标题（去掉红色提示）
h1a, h1b, h1c = paras[28], paras[29], paras[50]
for p, text in ((h1a, '一、项目概述'), (h1b, '二、技术选型'), (h1c, '三、功能设计')):
    for r in list(p.runs):
        r._element.getparent().remove(r._element)
    p.paragraph_format.first_line_indent = Pt(0)
    p.paragraph_format.space_before = Pt(16)
    p.paragraph_format.space_after = Pt(8)
    p.paragraph_format.keep_with_next = True
    style_run(p.add_run(text), size=14, bold=True, cn=HEI)

# 删除模板里的红色正文与说明（P30–P49、P51–P53）
for idx in list(range(30, 50)) + [51, 52, 53]:
    el = paras[idx]._element
    el.getparent().remove(el)

# ---------------------------------------------------------------- 一、项目概述
cur = Cursor(h1a._p)

para(cur, '本项目是一个基于 Vite + Element Plus 的图书管理系统，采用纯前端 SPA 形式，'
          '覆盖图书入库、图书检索、借出、归还、续借、读者管理与统计看板等日常业务。')
para(cur, '系统区分馆员与读者两种角色：馆员可维护图书与分类、替任意读者办理借书、管理读者档案；'
          '读者可自助借书、查看本人借阅记录并办理归还与续借。')
para(cur, '数据采用课程允许的自拟模拟数据，通过 Axios 统一请求 /api/* 接口，'
          '由内置 adapter 在浏览器内应答并持久化到 localStorage，无需后端即可完整演示；'
          '界面参考开源项目的工业风格规范重写了 Element Plus 的外观。')

# ---------------------------------------------------------------- 二、技术选型
cur = Cursor(h1b._p)

para(cur, '开发环境为 Windows 11，工具为 VS Code + Vue - Official、Edge 与 Git；'
          '运行时 Node.js 24.21.0，包管理 npm 11.19.0。项目使用的技术栈如下：')
table(cur,
      ['技术', '版本', '用途'],
      [['Vue 3', '3.5.x', 'Composition API + <script setup>'],
       ['Vite', '6.4.6', '开发服务器、构建、路由懒加载与按需导入'],
       ['Element Plus', '2.9.x', '表格、分页、弹窗、表单、消息等组件'],
       ['Vue Router', '4.5.x', '路由与全局守卫'],
       ['Pinia', '2.3.x', '登录态、图书、借阅、外观状态'],
       ['Axios', '1.x', '统一请求封装与拦截器'],
       ['自拟模拟数据', '—', 'seed + 自定义 adapter + localStorage'],
       ['字体', 'SIL OFL', 'Saira Variable 与 Noto Sans SC，自托管']],
      widths=[3.0, 2.2, 9.4],
      caption='表 2-1 技术栈',
      align_center={0, 1})

h2(cur, '2.1 工程结构')
mono_block(cur, [
    'Project_Library/',
    '├─ index.html            # 页面入口',
    '├─ vite.config.js        # 插件、别名与构建配置',
    '├─ src/',
    '│  ├─ api/               # 请求封装、数据层、模拟数据',
    '│  ├─ components/        # 弹窗、页头、状态标签等公共组件',
    '│  ├─ layouts/           # 布局',
    '│  ├─ router/            # 路由表与全局守卫',
    '│  ├─ stores/            # Pinia 状态',
    '│  ├─ styles/            # 主题与版式',
    '│  └─ views/             # 八个页面',
    '├─ tools/                # 验收与截图脚本',
    '└─ docs/screenshots/     # 报告用截图',
])

h2(cur, '2.2 配置文件与核心业务代码')

para(cur, 'vite.config.js 负责 Vue 插件、Element Plus 按需导入（unplugin-auto-import / unplugin-vue-components）'
          '以及路径别名和构建配置。')
figure(cur, SHOT + 'code/code-vite-config.png', '图 2-1 vite.config.js 配置文件', width_cm=13.0)

para(cur, 'request.js 是统一的 Axios 实例：注入 token、拆包响应，并统一处理 401 与 403。')
figure(cur, SHOT + 'code/code-request.png', '图 2-2 src/api/request.js 请求封装', width_cm=13.0)

para(cur, 'mockAdapter.js 是“后端”本体：路由分发、借还规则校验与持久化都集中在这里，'
          '下图是借书 / 归还 / 续借的实现。')
figure(cur, SHOT + 'code/code-adapter-borrow.png', '图 2-3 src/api/mockAdapter.js 借还业务规则', width_cm=13.0)

para(cur, 'router/index.js 中的全局守卫负责登录拦截与角色权限。')
figure(cur, SHOT + 'code/code-router-guard.png', '图 2-4 src/router/index.js 路由守卫', width_cm=13.0)

para(cur, 'stores/user.js 保存登录态，并通过持久化插件在刷新后保留。')
figure(cur, SHOT + 'code/code-store-user.png', '图 2-5 src/stores/user.js 登录态', width_cm=12.0)

para(cur, 'seed.js 提供模拟数据（28 种图书、8 位读者与 23 条借阅记录）。')
figure(cur, SHOT + 'code/code-seed.png', '图 2-6 src/api/seed.js 模拟数据', width_cm=13.0)

# ---------------------------------------------------------------- 三、功能设计
cur = Cursor(h1c._p)

para(cur, '系统共 8 个页面，挂在同一路由表下，由全局守卫控制访问权限：')
table(cur,
      ['路由', '页面', '访问权限', '主要能力'],
      [['/login', '登录', '公开', '账号密码校验、演示账号一键填入、登录后跳回原页面'],
       ['/dashboard', '看板', '登录用户', '馆藏/可借/在借/逾期四组数字、7 天趋势、到期清单、借阅排行'],
       ['/book/list', '图书管理', '登录用户（编辑删除限馆员）', '检索、分页、弹窗增改、删除二次确认'],
       ['/book/category', '分类管理', '仅馆员', '新增、改名、排序、删除（有图书时拒绝）'],
       ['/borrow/manage', '借阅办理', '登录用户（读者只能为自己借书）', '馆员代借、读者自助借书、归还、续借、状态筛选'],
       ['/borrow/records', '借阅记录', '登录用户（读者仅本人）', '借阅台账、关键词检索'],
       ['/reader', '读者管理', '仅馆员', '建档、编辑、额度、启用停用'],
       ['/profile', '个人中心', '登录用户', '账号信息、我的借阅、主题与配色、重置演示数据']],
      widths=[3.4, 2.8, 4.0, 4.4],
      caption='表 3-1 路由表',
      align_center={0, 1, 2})

h2(cur, '3.1 登录页')
para(cur, '支持账号密码登录与一键填入演示账号，登录成功后进入看板并记住登录态。')
figure(cur, SHOT + '01-login.png', '图 3-1 登录页', width_cm=13.4)

h2(cur, '3.2 首页看板')
para(cur, '展示馆藏、可借、在借、逾期四组数字与近 7 天借出趋势，到期与逾期记录可直接归还。')
figure(cur, SHOT + 'pages/dashboard.png', '图 3-2 首页看板', width_cm=13.4)

h2(cur, '3.3 图书管理')
para(cur, '支持书名 / ISBN / 作者 / 分类 / 库存联合检索、分页、弹窗新增与编辑，以及带二次确认的删除。')
figure(cur, SHOT + 'pages/books.png', '图 3-3 图书管理', width_cm=13.4)

h2(cur, '3.4 分类管理')
para(cur, '维护分类的名称、代号与排序，分类下还有图书时不允许删除。')
figure(cur, SHOT + 'pages/categories.png', '图 3-4 分类管理', width_cm=13.6)

h2(cur, '3.5 借阅办理')
para(cur, '集中办理借书、归还与续借；馆员可代任意读者借书，读者可自助借书且借阅人固定为本人。')
figure(cur, SHOT + 'pages/lending.png', '图 3-5 借阅办理', width_cm=13.4)
para(cur, '读者点击「自助借书」后只需选择图书，弹窗显示本人当前在借数量。')
figure(cur, SHOT + 'components/self-borrow-dialog.png', '图 3-6 读者自助借书', width_cm=10.0)

h2(cur, '3.6 借阅记录')
para(cur, '以只读台账形式按借出日期倒序列出借阅记录，读者只能看到本人的记录。')
figure(cur, SHOT + 'pages/records.png', '图 3-7 借阅记录', width_cm=13.4)

h2(cur, '3.7 读者管理')
para(cur, '维护读者档案、可借额度与启用状态，有未归还图书的读者不允许停用。')
figure(cur, SHOT + 'pages/readers.png', '图 3-8 读者管理', width_cm=13.4)

h2(cur, '3.8 个人中心')
para(cur, '展示账号信息与本人借阅，可切换深浅主题与配色方案，并一键重置演示数据。')
figure(cur, SHOT + 'pages/profile.png', '图 3-9 个人中心', width_cm=13.4)

# ---------------------------------------------------------------- 四、Element Plus
cur = Cursor(doc.paragraphs[-1]._p)
last = None
for child in body.iterchildren():
    if child.tag == qn('w:p'):
        last = child
cur = Cursor(last)

h1(cur, '四、Element Plus 组件使用与样式改造')

para(cur, '组件只负责交互与校验，外观统一改写为项目的工业风格：')
table(cur,
      ['组件', '使用位置', '承担的功能'],
      [['el-config-provider', 'App.vue', '注入中文语言包，分页、日期面板、确认框显示中文'],
       ['el-table / el-table-column', '图书、借阅办理、读者', '数据表格，数字列右对齐，空状态可定制'],
       ['el-pagination', '图书、借阅办理、借阅记录', '每页条数切换与翻页'],
       ['el-dialog', '新增编辑图书、办理借书、分类、读者', '弹窗容器，控制关闭行为与遮罩'],
       ['el-form / el-form-item', '四个弹窗与登录页', '表单校验、必填标记、错误提示'],
       ['el-input', '图书、分类、读者弹窗与登录页', '文本输入'],
       ['el-input-number', '馆藏册数、定价、分类排序、可借额度', '数字步进'],
       ['el-select / el-option', '分类选择、读者选择、图书选择、角色', '下拉选择（借书弹窗支持搜索）'],
       ['el-date-picker', '出版日期', '日期面板，值格式化为 YYYY-MM-DD'],
       ['el-switch', '个人中心', '深浅主题开关'],
       ['ElMessage', '多处业务页面', '保存、删除、借还结果的即时提示'],
       ['ElMessageBox', '删除图书、删除分类、重置数据', '二次确认'],
       ['v-loading', '三个表格与借书弹窗', '加载遮罩']],
      widths=[4.0, 5.6, 5.0],
      caption='表 4-1 Element Plus 组件使用清单',
      align_center={0})

h2(cur, '4.1 组件效果截图')
para(cur, '表格：墨线表头、行间细线、数字右对齐，悬停行左侧出现指示条。')
figure(cur, SHOT + 'components/table.png', '图 4-1 el-table 数据表格', width_cm=13.4)
para(cur, '分页：方角页码块，当前页墨底反白。')
figure(cur, SHOT + 'components/pager.png', '图 4-2 el-pagination 分页器', width_cm=7.6)
para(cur, '弹窗与表单：白底墨描边、顶边墨色页签，输入框方角细边，聚焦时底边出现当前色线。')
figure(cur, SHOT + 'components/dialog-form.png', '图 4-3 el-dialog 与表单输入', width_cm=10.8)
para(cur, '下拉与日期面板：墨描边、直角、无投影，日期面板跟随语言包显示中文。')
figure(cur, SHOT + 'components/select-dropdown.png', '图 4-4 el-select 下拉面板', width_cm=7.2)
figure(cur, SHOT + 'components/date-picker.png', '图 4-5 el-date-picker 日期面板', width_cm=8.2)
para(cur, '提示与确认框：消息条为墨底白字加左侧黄条，删除确认的按钮为红字红描边。')
figure(cur, SHOT + 'components/message.png', '图 4-6 ElMessage 操作提示', width_cm=9.0)
figure(cur, SHOT + 'components/message-box.png', '图 4-7 ElMessageBox 删除确认', width_cm=10.6)
para(cur, '开关：方形轨道，关闭为浅灰、打开为黄色。')
figure(cur, SHOT + 'components/switch-row.png', '图 4-8 el-switch 主题开关', width_cm=12.0)

h2(cur, '4.2 样式改造')
para(cur, '所有改造集中在 src/styles/element-theme.css：先把 Element 的 CSS 变量映射到项目色板，'
          '再把圆角归零、去投影、改写表格与分页等规则。')
figure(cur, SHOT + 'code/code-theme-table.png', '图 4-9 表格与分页的主题映射代码', width_cm=13.0)

# ---------------------------------------------------------------- 五、系统测试
h1(cur, '五、系统测试与部署验证')

para(cur, '下表为功能测试用例，自动化脚本（56 项断言）与浏览器手工测试均全部通过。')
table(cur,
      ['编号', '测试点', '预期结果', '结果'],
      [['T01', '未登录直接访问 /book/list', '重定向到登录页，登录后回到原地址', '通过'],
       ['T02', '错误密码登录', '提示“账号或密码错误”，不返回 token', '通过'],
       ['T03', '读者访问分类 / 读者管理', '提示仅馆员可访问，退回看板', '通过'],
       ['T04', '书名 + 分类 + 分页组合检索', '总数与条数一致，翻页数据不重复', '通过'],
       ['T05', '新增 / 编辑 / 删除图书', '列表即时刷新，删除有二次确认', '通过'],
       ['T06', '借出最后 1 册', '状态变“已借完”，再次借出提示“该书已借完”', '通过'],
       ['T07', '超额借阅 / 停用读者借书', '分别提示“已达最大可借数量”“该读者已停用”', '通过'],
       ['T08', '归还与续借', '可借数 +1、应还日顺延 30 天，第二次续借被拒绝', '通过'],
       ['T09', '逾期记录', '状态显示为逾期，看板逾期数与列表一致', '通过'],
       ['T10', '删除有未归还记录的图书', '拒绝删除并说明原因', '通过'],
       ['T11', '停用还有在借图书的读者', '拒绝停用并说明原因', '通过'],
       ['T12', '刷新页面', '登录态与业务数据都不丢失', '通过'],
       ['T13', '重置演示数据', '恢复到 28 种图书、8 位读者、23 条借阅', '通过'],
       ['T14', 'npm run build + preview', '构建无报错，预览下数据与借还正常', '通过'],
       ['T15', '读者自助借书 / 替他人借书', '本人可自助借出；替他人借被拒绝（403）', '通过'],
       ['T16', '读者归还或续借他人记录', '被拒绝（403），只能操作本人记录', '通过']],
      widths=[1.4, 5.0, 6.6, 1.6],
      caption='表 5-1 功能测试用例',
      align_center={0, 3})

para(cur, 'build 与 preview 均通过，dist/ 为纯静态产物；部署到任意静态服务器并配置 history 回退'
          '（Nginx 使用 try_files $uri $uri/ /index.html）即可运行。')

# ---------------------------------------------------------------- 六、总结
h1(cur, '六、总结与展望')

para(cur, '本项目完成了课程要求的全部技术点与业务功能，实现了“登录 → 借书 → 归还 → 刷新数据仍在”的完整链路，'
          '构建产物可脱离开发服务器独立运行。')
bullets(cur, [
    '鉴权是演示级的：token 由本地生成，接真实后端时需要替换为服务端签发的凭证。',
    '数据只存在当前浏览器，换设备或清缓存即回到初始状态；多人协作场景需换成服务端存储。',
    '后续可继续扩展：到期提醒、批量导入导出、操作日志与分类趋势图表。',
])

doc.save(SRC)
print('SAVED', SRC)
print('paragraphs', len(doc.paragraphs), 'tables', len(doc.tables), 'images', len(doc.inline_shapes))
