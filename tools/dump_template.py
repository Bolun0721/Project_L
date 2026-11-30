"""把模板结构导出为 UTF-8 文本，便于阅读。只读。"""
import sys
from docx import Document
from docx.shared import Emu

path = sys.argv[1] if len(sys.argv) > 1 else '24信计1班01号张三-WEB期末毕业设计.docx'
doc = Document(path)
out = []
w = out.append

w('=== SECTIONS ===')
for i, s in enumerate(doc.sections):
    hdr = ' | '.join(p.text for p in s.header.paragraphs if p.text.strip())
    ftr = ' | '.join(p.text for p in s.footer.paragraphs if p.text.strip())
    w(f'{i}: page {s.page_width.cm:.2f}x{s.page_height.cm:.2f} margins L{s.left_margin.cm:.2f} R{s.right_margin.cm:.2f} '
      f'T{s.top_margin.cm:.2f} B{s.bottom_margin.cm:.2f} | header={hdr!r} footer={ftr!r}')

w('')
w('=== BODY (in order) ===')
p_idx = 0
t_idx = 0
for child in doc.element.body.iterchildren():
    tag = child.tag.split('}')[-1]
    if tag == 'p':
        p = doc.paragraphs[p_idx]
        align = p.alignment
        indent = p.paragraph_format.first_line_indent
        w(f'[P{p_idx}] style={p.style.name} align={align} first_indent={indent.pt if indent else None}')
        w(f'   text: {p.text!r}')
        for ri, r in enumerate(p.runs):
            color = r.font.color.rgb if (r.font.color and r.font.color.type is not None and r.font.color.rgb) else None
            w(f'     run{ri}: {r.text!r} font={r.font.name!r} size={r.font.size.pt if r.font.size else None} '
              f'bold={r.font.bold} color={color}')
        p_idx += 1
    elif tag == 'tbl':
        tbl = doc.tables[t_idx]
        w(f'[T{t_idx}] {len(tbl.rows)}x{len(tbl.columns)} style={tbl.style.name if tbl.style else None}')
        for ri, row in enumerate(tbl.rows):
            w('   ' + str([c.text.replace("\n", " / ") for c in row.cells]))
        t_idx += 1
    elif tag == 'sectPr':
        w('')
        w('[SECTPR] --- section break ---')
        w('')

w('')
w('=== IMAGES ===')
for i, shp in enumerate(doc.inline_shapes):
    w(f'{i}: {shp.type} {Emu(shp.width).cm:.2f}x{Emu(shp.height).cm:.2f} cm')

w('')
w(f'counts: paragraphs={len(doc.paragraphs)} tables={len(doc.tables)} images={len(doc.inline_shapes)}')

open('docs/_template-structure.txt', 'w', encoding='utf-8').write('\n'.join(out))
print('written docs/_template-structure.txt')
