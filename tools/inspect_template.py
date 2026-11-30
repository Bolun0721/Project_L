"""体检模板：段落 / 样式 / run 颜色 / 表格 / 内嵌图片。只读，不改文件。"""
import sys
from docx import Document
from docx.shared import Emu

path = sys.argv[1] if len(sys.argv) > 1 else '24信计1班01号张三-WEB期末毕业设计.docx'
doc = Document(path)

print('=== SECTIONS ===')
for i, s in enumerate(doc.sections):
    print(i, 'page', round(s.page_width.cm, 2), 'x', round(s.page_height.cm, 2),
          'margins', round(s.left_margin.cm, 2), round(s.right_margin.cm, 2),
          round(s.top_margin.cm, 2), round(s.bottom_margin.cm, 2))

print('\n=== STYLES IN USE ===')
print(sorted({p.style.name for p in doc.paragraphs}))

print('\n=== BODY ORDER (paragraph / table) ===')
body = doc.element.body
p_idx = 0
t_idx = 0
for child in body.iterchildren():
    tag = child.tag.split('}')[-1]
    if tag == 'p':
        p = doc.paragraphs[p_idx]
        text = p.text
        runs = [(r.text, r.font.color.rgb if (r.font.color and r.font.color.rgb) else None,
                 r.font.name, r.font.size.pt if r.font.size else None) for r in p.runs]
        colored = [r for r in runs if r[1] is not None]
        marker = ''
        if colored:
            marker = ' COLORED:' + ','.join(str(c[1]) for c in colored[:3])
        print(f'[P{p_idx}][{p.style.name}]{marker} {text[:120]!r}')
        if p_idx < 400 and (colored or (runs and any(r[2] for r in runs))):
            print('     runs:', runs[:6])
        p_idx += 1
    elif tag == 'tbl':
        tbl = doc.tables[t_idx]
        print(f'[T{t_idx}] table {len(tbl.rows)}x{len(tbl.columns)} style={tbl.style.name if tbl.style else None}')
        for ri, row in enumerate(tbl.rows[:12]):
            cells = [c.text.replace('\n', ' / ')[:40] for c in row.cells]
            print('     ', ri, cells)
        t_idx += 1
    elif tag == 'sectPr':
        print('[SECTION-BREAK]')

print('\n=== INLINE SHAPES ===')
for i, shp in enumerate(doc.inline_shapes):
    print(i, shp.type, round(Emu(shp.width).cm, 2), 'x', round(Emu(shp.height).cm, 2))

print('\ncounts: paragraphs=', len(doc.paragraphs), 'tables=', len(doc.tables), 'images=', len(doc.inline_shapes))
