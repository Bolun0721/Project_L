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

h2(cur, '1.1 项目背景')
para(cur, '图书馆的日常业务由三件事串起来：新书入库、读者借出、到期收回。传统做法是在纸质台账或若干张 Excel 表之间来回切换，'
          '入库时要手抄 ISBN，借出时要人工核对“这本书还剩几册”“这位读者还能借几本”，到期后靠翻记录找逾期。'
          '业务量不大时还能应付，一旦图书种类和读者数量上来，核对成本与出错率就同步上升。')
para(cur, 'Web 前端发展到今天，这类“表单 + 台账 + 统计”的管理系统已经完全可以用纯前端技术实现：'
          '用组件库解决表格、表单、弹窗、分页这些重复劳动，用路由和状态管理组织页面与数据，用浏览器本地存储承载演示数据。'
          '课程《WEB 前端高级应用》要求完成的正是这样一套东西，因此本次毕业设计选择教材 P283 的“图书管理系统”方向，'
          '把借还业务做成一个可以实际操作的管理台。')
para(cur, '与常见的后台模板不同，本项目在视觉上也做了一次有意识的尝试：参考开源项目的工业风格设计规范，'
          '把 Element Plus 的默认外观整体改写为“纸面 + 墨色 + 单一强调色”的界面，'
          '在满足功能要求的同时，让界面具备可辨识的整体气质。')

h2(cur, '1.2 项目目标')
para(cur, '本项目的目标可以拆成四条，既是功能范围，也是验收标准：')
bullets(cur, [
    '业务闭环：登录、图书维护、分类维护、借出、归还、续借、读者管理、统计看板全部打通，'
    '能完整演示“登录 → 借书 → 归还 → 刷新数据仍在”这条主链路。',
    '技术达标：真实使用 Vue 3 的 Composition API、Vite 构建、Element Plus 组件库、Vue Router、Pinia、Axios 六项技术，'
    '而不是只把它们写进依赖列表。',
    '规则可靠：库存、借阅额度、续借次数、逾期判定、删除与停用限制等业务规则集中在一处实现，'
    '页面只负责展示结果与提示，规则可以单独测试。',
    '可交付：`npm run build` 产出可直接静态托管的 dist 目录，线上环境不依赖任何后端进程。',
])

h2(cur, '1.3 用户角色与业务流程')
para(cur, '系统区分两种角色，权限差异体现在路由守卫与页面内的操作入口上：')
table(cur,
      ['角色', '账号', '可用范围'],
      [['馆员（admin）', 'admin / admin123', '全部功能：图书与分类维护、办理借还、读者建档与停用、统计看板、重置演示数据'],
       ['读者（reader）', 'reader / reader123', '自助借书（借阅人固定本人）、本人借阅记录与归还 / 续借、个人中心']],
      widths=[3.2, 4.2, 7.2],
      caption='表 1-1 用户角色与权限范围',
      align_center={0, 1})
para(cur, '一次完整的业务流转如下：读者到馆或线上提出借阅请求 → 馆员在“借阅办理”页选择读者与图书 → '
          '数据层校验读者状态、在借数量、图书库存与重复借阅 → 校验通过后生成借阅记录、库存减一、应还日期为借出日起 30 天 → '
          '读者在“借阅记录”或“个人中心”查看自己的在借与到期情况 → 到期前归还，库存加一；未到期可续借一次，顺延 30 天 → '
          '超过应还日期仍未归还的记录自动标记为逾期，在首页看板与借阅列表中高亮显示。')

# ---------------------------------------------------------------- 二、技术选型
cur = Cursor(h1b._p)

h2(cur, '2.1 开发与运行环境')
para(cur, '开发与调试在 Windows 11 上完成，构建产物为纯静态文件，可部署在任意静态托管服务上。具体环境如下：')
table(cur,
      ['项目', '版本 / 说明'],
      [['操作系统', 'Windows 11（64 位），构建产物兼容任意静态托管环境'],
       ['运行时', 'Node.js 24.21.0（Vite 6 要求 18.18+）'],
       ['包管理', 'npm 11.19.0，依赖版本由 package-lock.json 锁定'],
       ['构建工具', 'Vite 6.4.6'],
       ['编辑器', 'Visual Studio Code + Vue - Official 扩展'],
       ['调试浏览器', 'Microsoft Edge 157（Chromium 内核），使用无头模式配合 CDP 生成报告截图'],
       ['版本控制', 'Git 2.45.1，按功能分阶段提交，便于回溯']],
      widths=[3.6, 11.0],
      caption='表 2-1 开发与运行环境',
      align_center={0})

h2(cur, '2.2 核心技术栈')
para(cur, '技术栈严格对齐课程要求：Vue 3（Composition API）+ Vite + Element Plus + Vue Router + Pinia + Axios，'
          '数据部分采用课程允许的“自拟模拟数据”。各技术的实际用途如下：')
table(cur,
      ['技术', '版本', '在本项目中的用途'],
      [['Vue 3', '3.5.x', '全部页面与组件使用 <script setup> 语法糖，逻辑用 ref / computed / watch 组织'],
       ['Vite', '6.4.6', '开发服务器与生产构建；路由级懒加载分包；Element Plus 按需导入插件'],
       ['Element Plus', '2.9.x', '表格、分页、弹窗、表单、输入框、数字框、下拉、日期、开关、消息条、确认框'],
       ['Vue Router', '4.5.x', 'history 模式路由、全局守卫、角色权限、页面标题'],
       ['Pinia', '2.3.x', '登录态、图书列表、借阅记录、外观设置四个 store，登录态与外观持久化'],
       ['Axios', '1.x', '统一请求实例、token 注入、响应拆包、401/403 错误分流'],
       ['自拟模拟数据', '—', '28 种图书 / 93 册 / 8 位读者 / 23 条借阅记录，写入 localStorage'],
       ['字体', 'SIL OFL', 'Saira Variable（拉丁与数字）与 Noto Sans SC（中文黑体），自托管']],
      widths=[3.2, 2.4, 9.0],
      caption='表 2-2 核心技术栈',
      align_center={0, 1})

h2(cur, '2.3 工程结构')
para(cur, '工程按“数据层 / 状态层 / 视图层 / 样式层”分层，页面不直接调用 Axios，业务规则不散落在组件里：')
mono_block(cur, [
    'Project_Library/',
    '├─ index.html            # 变体属性与主题脚本',
    '├─ vite.config.js        # 插件、别名与构建配置',
    '├─ src/',
    '│  ├─ api/               # 请求封装、数据层、模拟数据',
    '│  ├─ components/        # 页头、状态标签、柱图、弹窗',
    '│  ├─ composables/       # useMediaQuery 响应式断点',
    '│  ├─ layouts/           # BasicLayout：命令栏 + 内容区',
    '│  ├─ router/            # 路由表与全局守卫',
    '│  ├─ stores/            # user / book / borrow / ui 四个 store',
    '│  ├─ styles/            # 字体、套件、主题映射、版式',
    '│  └─ views/             # 八个页面',
    '├─ tools/                # 验收与截图脚本',
    '└─ docs/screenshots/     # 报告用截图',
])
para(cur, '这样的结构带来两个直接好处：换数据源时只需要改 src/api 一层；改样式时只需要动 styles 一层，'
          '页面代码不必跟着改。')

h2(cur, '2.4 构建配置与按需导入')
para(cur, 'Vite 配置里做了三件关键的事：注册 Vue 插件、用两个 unplugin 插件把 Element Plus 改成按需导入、'
          '把 vendor 目录与工具目录排除在文件监听之外（避免参考文档与截图脚本触发无谓的重载）。')
figure(cur, SHOT + 'code/code-vite-config.png', '图 2-1 vite.config.js 构建配置', width_cm=13.0)
para(cur, '按需导入的效果很直观：完整引入时主包为 1,158 KB（gzip 385 KB），切换后主包降到 269 KB（gzip 102 KB），'
          'el-table、el-select、el-dialog 等组件各自成为独立分包，只在访问对应页面时加载。')
para(cur, '这里有一处必须记录下来的坑：组件与函数按需导入后，如果把样式也交给插件自动注入，'
          '组件的 CSS 会跟着路由分包加载，顺序晚于本项目的主题覆盖，分页器会当场变回 Element 默认的蓝色。'
          '因此本项目关闭了自动样式注入（importStyle: false），改为在 main.js 里按“Element 基础样式 → 字体 → 设计套件 → '
          '主题映射 → 版式”的固定顺序各引入一次，用可控的样式顺序换掉几百 KB 的 CSS 拆分收益。')

h2(cur, '2.5 数据层设计')
para(cur, '课程允许“后端接口、Mock.js、自拟模拟数据”三选一，本项目选择自拟模拟数据，并把它做成一个可替换的数据层：'
          '页面只调用 src/api 下的函数，函数通过统一的 Axios 实例发出 /api/* 请求，再由自定义 adapter 在浏览器内应答。')
figure(cur, SHOT + 'code/code-request.png', '图 2-2 Axios 统一封装与错误分流', width_cm=13.0)
para(cur, 'adapter 承担了“后端”的全部职责：路由分发、分页与检索、业务规则校验、逾期派生、以及把数据写回 localStorage。'
          '这样做的最大好处是开发、预览、线上构建三套环境的行为完全一致——不存在“开发能借书、部署后列表空白”的问题。')
figure(cur, SHOT + 'code/code-adapter-borrow.png', '图 2-3 借书 / 归还 / 续借的业务规则实现', width_cm=13.0)
para(cur, '数据层对外暴露 18 个接口，页面按模块调用，返回值统一为 { code, message, data } 结构：')
table(cur,
      ['接口', '方法', '说明'],
      [['/api/health', 'GET', '部署自检，返回服务状态与当前日期'],
       ['/api/stats/public', 'GET', '登录页四组数字（公开接口）'],
       ['/api/auth/login', 'POST', '登录，返回 token 与用户信息，校验账号停用状态'],
       ['/api/books', 'GET', '分页 + 书名/ISBN/作者/分类/库存联合检索'],
       ['/api/books', 'POST', '新增图书（ISBN 查重、自动带分类名）'],
       ['/api/books/{id}', 'PUT / DELETE', '编辑（馆藏不得小于在借数）/ 删除（有未归还记录则拒绝）'],
       ['/api/categories', 'GET / POST', '分类列表（带种数与册数）/ 新增分类'],
       ['/api/categories/{id}', 'PUT / DELETE', '改名（图书自动跟随）/ 删除（分类下有图书则拒绝）'],
       ['/api/borrows', 'GET / POST', '借阅台账（状态、关键词、读者范围）/ 办理借书'],
       ['/api/borrows/{id}/return', 'PUT', '归还，库存加一'],
       ['/api/borrows/{id}/renew', 'PUT', '续借一次，顺延 30 天'],
       ['/api/readers', 'GET / POST', '读者列表（带在借、逾期、累计）/ 建档'],
       ['/api/readers/{id}', 'PUT', '编辑、额度调整、启用停用'],
       ['/api/stats/overview', 'GET', '看板：四组数字、分类分布、7 天趋势、排行、到期清单'],
       ['/api/admin/reset', 'POST', '重置演示数据']],
      widths=[5.4, 3.0, 6.2],
      caption='表 2-3 数据层接口清单',
      align_center={1})
para(cur, '下图是适配器对 GET /api/books 与两笔借阅操作的真实返回（由脚本直接调用 adapter 打印），'
          '可以看到分页结构、规则拒绝的提示文案与续借后的字段变化：')
figure(cur, SHOT + 'code/api-samples.png', '图 2-4 接口返回示例', width_cm=12.6)

# ---------------------------------------------------------------- 三、功能设计
cur = Cursor(h1c._p)

h2(cur, '3.1 整体架构与路由')
para(cur, '页面共 8 个，其中 7 个挂在 BasicLayout 下共享顶部命令栏，登录页独立。路由守卫在跳转前完成三件事：'
          '未登录拦截到登录页并记住原地址、已登录访问登录页直接回看板、角色不足访问管理页时提示并退回。')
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
      caption='表 3-1 页面与权限对照',
      align_center={0, 1, 2})
figure(cur, SHOT + 'code/code-router-guard.png', '图 3-1 路由守卫与角色校验', width_cm=13.0)

h2(cur, '3.2 登录与登录态')
para(cur, '登录页左侧是产品说明与四组真实数字（图书种数、馆藏册数、可借册数、在用读者），右侧是登录表单，'
          '提供“填入馆员账号 / 填入读者账号”两个快捷按钮，方便演示与验收。登录成功后 token 与用户信息写入 Pinia，'
          '并由持久化插件保存到 localStorage，刷新页面不会掉登录态。')
figure(cur, SHOT + '01-login.png', '图 3-2 登录页', width_cm=14.2)
para(cur, '登录态的写法很轻：store 只保存 token、角色与用户信息，是否管理员的判断用 computed 派生，'
          '路由守卫与页面里的操作入口都读同一个来源。')
figure(cur, SHOT + 'code/code-store-user.png', '图 3-3 登录态 store 与持久化', width_cm=12.0)

h2(cur, '3.3 首页看板')
para(cur, '看板要回答三个问题：馆藏够不够、现在借出去多少、有没有该催还的。因此四组数字采用“可借 / 在借 / 逾期”的排布，'
          '逾期一项在数字上压了黄色底块，进入页面第一眼就能看到；下方用 24 格分段进度条表示可借比例，'
          '再用柱图展示近 7 天每天的借出量，柱高与数值都来自借阅记录本身。')
figure(cur, SHOT + 'pages/dashboard.png', '图 3-4 首页看板（控制台风格）', width_cm=14.2)
para(cur, '右侧“到期与逾期”按应还日期升序排列，逾期记录排在最前并带黄色状态框，每条都可以直接点“归还”，'
          '归还后看板数字、借阅列表与顶部导航的逾期角标同步刷新——这是本页最实用的一个交互，把“发现逾期”和“处理逾期”放在了一起。')

h2(cur, '3.4 图书管理')
para(cur, '图书页是本项目使用 Element Plus 最密集的一页：检索条里是原生输入框与 el-select，主体是 el-table，'
          '底部分页用 el-pagination，新增与编辑走 el-dialog + el-form。表格列依次是编号、书名与作者（小字带 ISBN）、'
          '分类、可借 / 馆藏、定价、状态与操作，数字列右对齐并使用等宽数字。')
figure(cur, SHOT + 'pages/books.png', '图 3-5 图书列表页', width_cm=14.2)
para(cur, '检索条件支持书名或 ISBN 模糊匹配、作者模糊匹配、分类下拉以及“全部 / 可借 / 已借完”三个库存快捷筛选，'
          '查询与翻页都会重新请求数据层，分页总数由数据层返回，避免出现“前端自己过滤、总数对不上”的常见问题。')
figure(cur, SHOT + '03b-book-dialog.png', '图 3-6 新增图书弹窗', width_cm=12.4)
para(cur, '表格的渲染逻辑集中在页面组件里，数据获取交给 store，保存与删除失败时的提示由 Axios 拦截器统一处理：')
figure(cur, SHOT + 'code/code-view-list.png', '图 3-7 图书表格与分页的渲染代码', width_cm=13.0)

h2(cur, '3.5 分类管理')
para(cur, '分类页用“工作行”的形式展示，每行是名称与代号、种数与册数、排序号，右侧是编号标签与编辑、删除按钮。'
          '分类改名后，数据层会把该分类下所有图书的 categoryName 一并更新；分类下还有图书时删除会被拒绝并给出原因。')
figure(cur, SHOT + 'pages/categories.png', '图 3-8 分类管理', width_cm=13.6)

h2(cur, '3.6 借阅办理')
para(cur, '借阅办理页把“借书”与“还书”放在同一张表里：顶部是按状态筛选的快捷块（全部 / 在借 / 逾期 / 已归还，各自带数量），'
          '中间是关键词检索，表格每行右侧是“归还”和“续借”两个按钮，按钮的可用状态由记录状态与续借次数决定，'
          '不可用的操作直接置灰，而不是点了才报错。')
figure(cur, SHOT + 'pages/lending.png', '图 3-9 借阅办理', width_cm=14.2)
para(cur, '借书有两种入口：馆员点“办理借书”，在弹窗里先选读者（下拉里带出该读者已借 / 额度）再选图书；'
          '读者点“自助借书”，弹窗里没有读者选择，借阅人固定为本人，只需要挑一本书——'
          '这一步不是靠前端藏控件糊弄过去的，数据层会按 token 解析身份，读者提交别人的 readerId 会被拒绝。')
para(cur, '无论走哪个入口，提交后都由数据层按顺序校验读者状态、额度、是否重复借阅、图书库存，'
          '任何一条不满足都会返回明确的提示，例如“该书已借完”“已达最大可借数量（3 册）”。')
rich(cur, [('六条与借还相关的规则集中实现在 adapter 中：', False)])
bullets(cur, [
    '可借册数大于 0 才能借出；借出减一、归还加一，可借册数始终由“馆藏 − 在借”派生，不会与借阅记录脱节。',
    '借期为 30 天；记录未归还且应还日期早于今天即判定为逾期，每次请求前重新派生一次。',
    '续借只能一次、顺延 30 天；已逾期或已归还的记录不允许续借。',
    '读者停用、或在借数量已达额度时拒绝借出；同一位读者不能重复借同一本书且未归还。',
    '读者身份只能操作本人的借阅：借书时借阅人必须是本人，归还与续借只能针对本人的记录，越权返回 403。',
    '日期统一按 YYYY-MM-DD 本地字符串比较，避免 UTC 时区导致“差 8 小时、逾期判定错一天”。',
])

h2(cur, '3.7 借阅记录')
para(cur, '借阅记录是只读台账，按借出日期倒序，每行给出记录编号、借出日期、书名与读者、状态与应还 / 归还日期，'
          '续借过的记录会额外标注续借次数。这一页刻意不使用表格，而是用“记录行”的形式，'
          '在一屏里能放下更多条目，也更接近纸质台账的阅读习惯。')
figure(cur, SHOT + 'pages/records.png', '图 3-10 借阅记录', width_cm=14.2)

h2(cur, '3.8 读者管理')
para(cur, '读者页展示姓名与账号、角色、在借 / 额度、累计借阅次数、逾期数与启用状态。停用操作在数据层有前置条件：'
          '该读者还有未归还图书时不允许停用，避免出现“书在读者手上、账号却已失效”的状态。'
          '馆员自身不可被停用，按钮直接以“—”代替。')
figure(cur, SHOT + 'pages/readers.png', '图 3-11 读者管理', width_cm=14.2)

h2(cur, '3.9 个人中心')
para(cur, '个人中心把“账号信息、我的借阅、外观设置、演示数据”放在一页。账号信息用键值表展示；'
          '我的借阅只取当前读者自己的记录，没有记录时给出空状态说明；外观设置提供深浅主题切换与四组配色方案；'
          '重置按钮可以把演示数据恢复到初始的 28 种图书、8 位读者与 23 条借阅记录，方便反复演示。')
figure(cur, SHOT + 'pages/profile.png', '图 3-12 个人中心', width_cm=14.2)
para(cur, '深色主题不是把浅色反过来，而是另一套完整配色：纸面为 #191919、板面为 #222222、文字为 #EDEDED，'
          '“当前位置”的线在深色下用黄色，浅色下用墨色——这一条通过一个语义变量统一控制，组件里不写颜色判断。')
figure(cur, SHOT + '09-dashboard-dark.png', '图 3-13 深色主题下的看板', width_cm=14.2)

# ---------------------------------------------------------------- 四、Element Plus
cur = Cursor(doc.paragraphs[-1]._p)
# 找到刚插入的最后一个元素作为游标
last = None
for child in body.iterchildren():
    if child.tag == qn('w:p'):
        last = child
cur = Cursor(last)

h1(cur, '四、Element Plus 组件使用与样式改造', page_break=True)
para(cur, '本项目对 Element Plus 的使用原则是：只把“有交互状态、需要校验、需要分页”的部分交给组件库，'
          '视觉上则统一改写成一套工业风格的界面。因此阅读本报告时会看到两种控件并存——'
          '表格、弹窗、表单来自 Element Plus，而按钮、状态框、筛选块、看板、标题来自项目自研的样式层。')

h2(cur, '4.1 使用清单')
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
       ['ElMessage', '11 个文件', '保存、删除、借还结果的即时提示'],
       ['ElMessageBox', '删除图书、删除分类、重置数据', '二次确认'],
       ['v-loading', '三个表格与借书弹窗', '加载遮罩'],
       ['el-config-provider / 指令', '—', '与 unplugin 配合按需注册']],
      widths=[4.0, 5.6, 5.0],
      caption='表 4-1 Element Plus 组件使用清单',
      align_center={0})

h2(cur, '4.2 表格与分页')
para(cur, '表格的改造目标是把“后台模板感”去掉：表头不再是灰底加粗，而是一条墨色细线加小号灰字；'
          '行与行之间只留 1px 细线，没有斑马纹；数字列使用等宽数字并右对齐；鼠标悬停时行左侧落下一条墨色指示条。'
          '量到的实际样式为：表头字重 700、颜色 #5C5C5C、表头下边线 rgb(22,22,22)、行线 #D9D9D6、圆角 0。')
figure(cur, SHOT + 'components/table.png', '图 4-1 el-table 数据表格', width_cm=14.2)
para(cur, '分页器同样被方角化：页码块为直角小块，当前页是墨底反白，每页条数选择器与输入框保持一致的白底细边。')
figure(cur, SHOT + 'components/pager.png', '图 4-2 el-pagination 分页器', width_cm=7.6)

h2(cur, '4.3 弹窗与表单')
para(cur, '弹窗被改写成一块“看板”：白底、1px 墨色描边、顶边一段粗墨色页签（打开时从 14% 宽展开到整条边），'
          '进入 280ms、退出 180ms，使用机械曲线，没有缩放弹跳。表单标签是 13px 的灰字，必填星号也改成灰色——'
          '红色在本项目里只留给“删除”。')
figure(cur, SHOT + 'components/dialog-form.png', '图 4-3 el-dialog 与 el-form / el-input / el-input-number', width_cm=10.8)
para(cur, '输入框统一为方角白底、1px 细边，聚焦时底边压一条 2px 的当前色线；数字框的加减按钮是浅灰方块，没有圆角。'
          '下拉面板与日期面板同样是墨描边、直角、无投影，日期面板跟随语言包显示“2026 年 11 月”。')
figure(cur, SHOT + 'components/select-dropdown.png', '图 4-4 el-select 下拉面板', width_cm=7.2)
figure(cur, SHOT + 'components/date-picker.png', '图 4-5 el-date-picker 日期面板', width_cm=8.2)

h2(cur, '4.4 消息条与确认框')
para(cur, '提示条从圆角气泡改成深色横条：墨色底、白字、左边 6px 黄色竖条，其中图标与文字含义不变。'
          '删除确认框则是一块看板：标题、一句后果说明、右下两个按钮，删除按钮是红字红描边，取消是浅灰切角块。')
figure(cur, SHOT + 'components/message.png', '图 4-6 ElMessage 操作提示', width_cm=9.0)
figure(cur, SHOT + 'components/message-box.png', '图 4-7 ElMessageBox 删除确认', width_cm=10.6)

h2(cur, '4.5 开关与加载态')
para(cur, '开关改成方形：关闭时是浅灰轨道 + 白色方块，打开时是黄色轨道 + 墨色方块，与整体的直角语言一致。'
          '表格的加载遮罩则去掉了旋转的圆圈，改为铺一层斜线纹并显示“读取中 / LOADING”字样，'
          '既符合“不要循环动画”的规则，也避免了转圈图标在深色背景下看不清的问题。')
figure(cur, SHOT + 'components/switch-row.png', '图 4-8 el-switch 主题开关', width_cm=12.0)

h2(cur, '4.6 主题覆盖的实现方式')
para(cur, '所有改造集中在一个文件里，页面组件不写任何内部样式。写法分三层：先把 Element 的 CSS 变量映射到本项目的色板'
          '（主色改为墨色、圆角全部归零、阴影全部置空、字体换成自托管字体），再用少量结构性规则改形状'
          '（切角、悬停擦入、表头墨线、行悬停色条、弹窗页签），最后处理必须提高权重的个别规则。')
figure(cur, SHOT + 'code/code-theme-table.png', '图 4-9 表格与分页的主题映射代码', width_cm=13.0)
para(cur, '提高权重这件事踩过三次：必填星号（Element 用了 :not() 组合）、表头下边线（用了 .is-leaf 组合）、'
          '分页器（用了 .is-background 组合）。这三次都是先看到“样式没生效”，再用浏览器逐条比对计算样式'
          '（例如表头线量到的是 rgb(217,217,214) 而不是墨色），最后按同款选择器补了一条规则。'
          '这也说明：改造组件库不能只看“我写了没有”，必须看“浏览器最终用哪一条”。')

# ---------------------------------------------------------------- 五、系统测试
h1(cur, '五、系统测试与部署验证', page_break=True)

h2(cur, '5.1 测试方法')
para(cur, '测试分两部分：数据层用脚本自动化验证，页面层在浏览器里逐项手工验证。'
          '自动化脚本把 src/api/mockAdapter.js 打成单文件，在 Node 里配上假的 localStorage 直接调用 adapter，'
          '因此不需要启动浏览器就能覆盖全部业务规则；页面层则用无头浏览器配合 CDP 协议截图核对。')

h2(cur, '5.2 功能测试用例')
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
para(cur, '自动化脚本共 48 条断言，覆盖认证、分页检索、库存与额度、重复借阅、续借次数、逾期不可续、'
          '删除与停用保护、分类改名联动、数据持久化与重置，最近一次运行结果为 48 项全部通过：')
figure(cur, SHOT + 'code/term-test.png', '图 5-1 数据层验收脚本输出', width_cm=13.2)

h2(cur, '5.3 构建与运行验证')
para(cur, '开发阶段使用 Vite 开发服务器，启动后即可访问；发布前必须再跑一次生产构建与预览，'
          '确认构建产物里的数据层同样可用（很多纯前端项目就是在这里出问题：开发正常、部署后列表空白）。')
figure(cur, SHOT + 'code/term-dev.png', '图 5-2 开发服务器启动输出', width_cm=13.2)
para(cur, '构建产物为 dist 目录，包含 index.html、按路由拆分的 JS/CSS 与自托管字体。'
          '主包 269 KB（gzip 102 KB），样式单文件 532 KB（gzip 106 KB），字体 4.5 MB 按 unicode-range 切片，'
          '页面实际只下载用到的字形片段。')
figure(cur, SHOT + 'code/term-build.png', '图 5-3 生产构建输出', width_cm=13.2)

h2(cur, '5.4 部署方式')
para(cur, '由于没有后端进程，部署只需要一个静态服务器：把 dist 目录上传后，将站点根目录指向它即可。'
          '使用 Nginx 时需要为单页应用补一条回退规则（try_files $uri $uri/ /index.html），'
          '否则刷新子路由会出现 404；同时建议对 index.html 关闭强缓存，对带哈希的 assets 开启长缓存。'
          '本项目的路由使用 history 模式，这条回退规则是必须的。')

# ---------------------------------------------------------------- 六、总结
h1(cur, '六、总结与展望', page_break=True)

h2(cur, '6.1 完成情况')
para(cur, '项目完成了课程要求的全部技术点与业务功能：8 个页面、18 个接口、6 条业务规则、56 项自动化断言、'
          '深浅两套主题与四组配色方案。从演示角度看，“登录 → 借书 → 归还 → 刷新数据仍在”这条主链路可以完整走通，'
          '构建产物也能脱离开发服务器独立运行。')

h2(cur, '6.2 遇到的问题与解决')
table(cur,
      ['问题', '原因', '解决方式'],
      [['部署后列表空白（纯前端项目通病）', '仅用开发期 Mock，构建产物里没有接口', '改为自拟数据 + Axios 自定义 adapter，dev / preview / 线上同一套实现'],
       ['主题覆盖在按需导入后失效', '自动注入的组件 CSS 属于路由分包，加载顺序晚于项目样式', '关闭自动样式注入，在入口文件里按固定顺序引入样式'],
       ['部分规则“写了没生效”', 'Element 的选择器用了 :not()、.is-leaf、.is-background 组合，权重更高', '用浏览器逐条比对计算样式，再用同款选择器补规则'],
       ['日期比较差一天', '用 UTC 字符串比较日期', '统一使用 YYYY-MM-DD 本地日期字符串比较'],
       ['刷新后掉登录态', '状态只存在内存里', 'Pinia 持久化插件，登录态与外观设置写入 localStorage']],
      widths=[4.4, 5.4, 4.8],
      caption='表 6-1 主要问题与解决方式',
      align_center={0})

h2(cur, '6.3 不足与改进方向')
bullets(cur, [
    '鉴权是演示级的：token 由本地生成，没有签名与过期校验，接真实后端时需要替换为服务端签发的凭证。',
    '数据只存在当前浏览器，换设备或清缓存即回到初始状态；多人协作场景必须换成服务端存储。',
    '样式目前一次性引入 532 KB 的组件 CSS，若要进一步压缩，可以改为逐组件引入并维护一份样式清单。',
    '功能上还可以继续扩展：到期提醒、批量导入导出、操作日志、分类维度的趋势图表。',
])
para(cur, '总体而言，这次毕业设计把课程里的六项技术真正用了一遍：Vue 3 的响应式与组件化、Vite 的构建与按需导入、'
          'Element Plus 的组件定制、Vue Router 的守卫、Pinia 的状态组织、Axios 的请求封装。'
          '比起把功能“堆出来”，更有收获的是两个认识：一是业务规则集中在一处，页面才敢随便改；'
          '二是改组件库要先看浏览器的计算样式，而不是看自己写了什么。')

doc.save(SRC)
print('SAVED', SRC)
print('paragraphs', len(doc.paragraphs), 'tables', len(doc.tables), 'images', len(doc.inline_shapes))