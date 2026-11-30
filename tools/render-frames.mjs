/**
 * 把源码片段 / 终端输出 / 接口返回渲染成 2x 截图，给报告用。
 * 用法：先起无头 Edge（见 tools/screenshot.mjs 头部注释），再 node tools/render-frames.mjs
 * 产物：docs/screenshots/code/*.png
 */
import fs from 'node:fs'
import path from 'node:path'

const PORT = process.env.CDP_PORT || 9333
const OUT = path.resolve('docs/screenshots/code')
const HTML = path.resolve('.tmp-build/frames.html')

const esc = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const readLines = (file, { start, lines, whole } = {}) => {
  const all = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').split('\n')
  if (whole) return all.filter((_, i, a) => !(i === a.length - 1 && a[i] === ''))
  const from = start ? all.findIndex((l) => l.includes(start)) : 0
  if (from < 0) throw new Error(`marker not found in ${file}: ${start}`)
  return all.slice(from, from + lines)
}

const snippets = [
  {
    name: 'code-vite-config',
    title: '构建配置：Vite + Element Plus 按需导入',
    path: 'vite.config.js',
    lines: readLines('vite.config.js', { whole: true })
  },
  {
    name: 'code-request',
    title: 'Axios 统一封装：token 注入与错误分流',
    path: 'src/api/request.js',
    lines: readLines('src/api/request.js', { whole: true })
  },
  {
    name: 'code-adapter-borrow',
    title: '数据层核心：借书 / 归还 / 续借的业务规则',
    path: 'src/api/mockAdapter.js',
    lines: readLines('src/api/mockAdapter.js', { start: "if (path === '/borrows' && method === 'post')", lines: 52 })
  },
  {
    name: 'code-router-guard',
    title: '路由守卫：登录态与角色权限',
    path: 'src/router/index.js',
    lines: readLines('src/router/index.js', { start: 'router.beforeEach', lines: 24 })
  },
  {
    name: 'code-store-user',
    title: 'Pinia 状态：登录态与持久化',
    path: 'src/stores/user.js',
    lines: readLines('src/stores/user.js', { whole: true })
  },
  {
    name: 'code-view-list',
    title: '图书列表页：el-table + el-pagination + 弹窗',
    path: 'src/views/book/List.vue',
    lines: readLines('src/views/book/List.vue', { start: '<el-table', lines: 46 })
  },
  {
    name: 'code-theme-table',
    title: 'Element Plus 主题映射：表格与分页',
    path: 'src/styles/element-theme.css',
    lines: readLines('src/styles/element-theme.css', { start: '.el-table {', lines: 52 })
  },
  {
    name: 'code-seed',
    title: '自拟模拟数据：借阅记录与可借册数派生',
    path: 'src/api/seed.js',
    lines: readLines('src/api/seed.js', { start: '// 热门书全部借出', lines: 18 })
  },
  {
    name: 'code-package',
    title: '依赖与脚本',
    path: 'package.json',
    lines: readLines('package.json', { whole: true })
  }
]

const textFrames = [
  {
    name: 'term-dev',
    title: '启动开发服务器',
    path: 'npm run dev',
    kind: 'terminal',
    text: fs.readFileSync('docs/_assets/terminal-dev.txt', 'utf8').trimEnd()
  },
  {
    name: 'term-build',
    title: '生产构建（部分输出）',
    path: 'npm run build',
    kind: 'terminal',
    text: fs
      .readFileSync('docs/_assets/terminal-build.txt', 'utf8')
      .trimEnd()
      .split('\n')
      .slice(-20)
      .join('\n')
  },
  {
    name: 'term-test',
    title: '数据层验收脚本（节选）',
    path: 'node tools/acceptance.mjs',
    kind: 'terminal',
    text: fs.readFileSync('docs/_assets/terminal-test.txt', 'utf8').trimEnd()
  },
  {
    name: 'api-samples',
    title: '内置数据适配器的真实返回（Axios 拿到的 data）',
    path: 'docs/_assets/api-samples.txt',
    kind: 'paper',
    text: fs.readFileSync('docs/_assets/api-samples.txt', 'utf8').trimEnd().split('\n').slice(0, 42).join('\n')
  }
]

const codeFrame = (f, i) => {
  const rows = f.lines
    .map((l, n) => {
      const isComment = /^\s*(\/\/|\/\*|\*|#|<!--)/.test(l)
      return `<div class="row${isComment ? ' cmt' : ''}"><span class="ln">${n + 1}</span><span class="tx">${esc(l) || ' '}</span></div>`
    })
    .join('')
  return `<section class="frame" id="f${i}">
    <header><b>${esc(f.title)}</b><span>${esc(f.path)}</span></header>
    <div class="code">${rows}</div>
  </section>`
}

const textFrame = (f, i) => {
  const isTerm = f.kind === 'terminal'
  const rows = f.text
    .split('\n')
    .map((l) => `<div class="row"><span class="tx">${esc(l) || ' '}</span></div>`)
    .join('')
  return `<section class="frame${isTerm ? ' term' : ''}" id="f${i}">
    <header><b>${esc(f.title)}</b><span>${esc(f.path)}</span></header>
    <div class="code">${rows}</div>
  </section>`
}

const all = [
  ...snippets.map((f, i) => codeFrame(f, i)),
  ...textFrames.map((f, i) => textFrame(f, snippets.length + i))
]

const html = `<!doctype html>
<html><head><meta charset="utf-8"><style>
  :root { --paper:#f4f4f2; --panel:#fff; --ink:#161616; --ink2:#5c5c5c; --rule:#d9d9d6; --chip:#e4e4e0; --signal:#fffa00; }
  * { box-sizing: border-box; }
  body { margin:0; padding:24px; background:var(--paper); width:1120px;
         font-family: Consolas, "Cascadia Mono", "Microsoft YaHei", monospace; }
  .frame { background:var(--panel); border:1px solid var(--rule); margin-bottom:20px; }
  .frame header { display:flex; justify-content:space-between; align-items:baseline; gap:16px;
                  padding:9px 14px; border-bottom:1px solid var(--rule); }
  .frame header b { font-family:"Microsoft YaHei", sans-serif; font-size:13px; font-weight:700; color:var(--ink); }
  .frame header span { font-size:11.5px; color:var(--ink2); }
  .code { padding:10px 0; font-size:13px; line-height:1.62; color:var(--ink); }
  .row { display:flex; white-space:pre; }
  .ln { flex:0 0 3.1em; text-align:right; padding-right:12px; margin-right:12px;
        color:#a9a9a4; border-right:1px solid var(--rule); user-select:none; }
  .tx { padding-right:14px; }
  .row.cmt .tx { color:#6f6f6a; }
  .frame.term { background:#161616; border-color:#161616; }
  .frame.term header { border-bottom-color:#333; }
  .frame.term header b { color:#fffa00; }
  .frame.term header span { color:#8d8d88; }
  .frame.term .code { color:#ededed; padding:12px 16px; }
  .frame.term .row { white-space:pre; }
  .frame.term .tx { padding-right:0; }
</style></head><body>${all.join('\n')}</body></html>`

fs.mkdirSync(path.dirname(HTML), { recursive: true })
fs.writeFileSync(HTML, html, 'utf8')
fs.mkdirSync(OUT, { recursive: true })

const list = await fetch(`http://127.0.0.1:${PORT}/json/list`).then((r) => r.json())
const page = list.find((t) => t.type === 'page')
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((res, rej) => {
  ws.addEventListener('open', res, { once: true })
  ws.addEventListener('error', rej, { once: true })
})
let id = 0
const pending = new Map()
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data)
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m.result ?? m.error)
    pending.delete(m.id)
  }
})
const send = (method, params = {}) =>
  new Promise((res) => {
    const i = ++id
    pending.set(i, res)
    ws.send(JSON.stringify({ id: i, method, params }))
  })
const evaluate = async (e) =>
  (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }))?.result?.value

await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1120, height: 1400, deviceScaleFactor: 2, mobile: false })
await send('Page.navigate', { url: 'file:///' + HTML.replace(/\\/g, '/') })
await new Promise((r) => setTimeout(r, 900))

const names = [...snippets.map((s) => s.name), ...textFrames.map((t) => t.name)]
for (let i = 0; i < names.length; i++) {
  const rect = JSON.parse(
    await evaluate(`(() => { const el = document.getElementById('f${i}'); const r = el.getBoundingClientRect();
      return JSON.stringify({ x: Math.round(r.left), y: Math.round(r.top + window.scrollY), w: Math.round(r.width), h: Math.round(r.height) }); })()`)
  )
  const { data } = await send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: true,
    clip: { x: rect.x, y: rect.y, width: rect.w, height: rect.h, scale: 2 }
  })
  fs.writeFileSync(path.join(OUT, `${names[i]}.png`), Buffer.from(data, 'base64'))
  console.log('FRAME', names[i], `${rect.w}x${rect.h}`)
}
ws.close()
