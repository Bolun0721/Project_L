/**
 * 给报告用的"内容块"截图：只截 .app-main 里有内容的区域（去掉视口底部的空白），2x 采样。
 * 用法：先起 dev 服务与无头 Edge，再 node tools/capture-pages.mjs [baseUrl]
 * 产物：docs/screenshots/pages/*.png
 */
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

const BASE = process.argv[2] || 'http://127.0.0.1:5173'
const PORT = process.env.CDP_PORT || 9333
const OUT = path.resolve('docs/screenshots/pages')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const pages = [
  { name: 'dashboard', route: '/dashboard' },
  { name: 'books', route: '/book/list' },
  { name: 'lending', route: '/borrow/manage' },
  { name: 'records', route: '/borrow/records' },
  { name: 'readers', route: '/reader' },
  { name: 'categories', route: '/book/category' },
  { name: 'profile', route: '/profile' }
]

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

fs.mkdirSync(OUT, { recursive: true })
await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1400, deviceScaleFactor: 2, mobile: false })

await send('Page.navigate', { url: `${BASE}/login` })
await sleep(1400)
await evaluate(`
  localStorage.setItem('libris-theme', 'light');
  localStorage.removeItem('libris_db_v1');
  localStorage.setItem('user', JSON.stringify({
    token: 'libris-token-101-demo', role: 'admin',
    userInfo: { id: 101, username: 'admin', realName: '馆员 · 林一舟', role: 'admin', readerId: 101, maxBorrow: 10 }
  }));
  localStorage.setItem('ui', JSON.stringify({ theme: 'light', preset: 'standard', variant: { accent: 'yellow', paper: 'neutral', cut: 'standard', ground: 'contours', density: 'standard', motion: 'full' } }));
`)

for (const p of pages) {
  await send('Page.navigate', { url: `${BASE}${p.route}` })
  await sleep(1800)
  const raw = await evaluate(`(() => {
    const main = document.querySelector('.app-main');
    if (!main) return 'null';
    const m = main.getBoundingClientRect();
    const kids = [...main.children].map((el) => el.getBoundingClientRect());
    const bottom = kids.length ? Math.max(...kids.map((r) => r.bottom)) : m.bottom;
    return JSON.stringify({
      x: Math.round(m.left), y: Math.round(m.top + window.scrollY),
      w: Math.round(m.width), h: Math.round(bottom - m.top + 24)
    });
  })()`)
  if (!raw || raw === 'null') {
    console.log('MISS', p.name)
    continue
  }
  const r = JSON.parse(raw)
  const { data } = await send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: true,
    clip: { x: r.x, y: r.y, width: r.w, height: r.h, scale: 2 }
  })
  const file = path.join(OUT, `${p.name}.png`)
  fs.writeFileSync(file, Buffer.from(data, 'base64'))
  console.log('PAGE', p.name, `${r.w}x${r.h}`)
}

ws.close()

// 缩到 1600 宽，控制文档体积
execFileSync(
  'C:\\Users\\bolun\\.dsh\\dsh-runtimes\\dsh-primary-runtime\\dependencies\\python\\python.exe',
  [
    '-c',
    `from PIL import Image
import glob, os
for p in sorted(glob.glob(r'${OUT.replace(/\\/g, '\\\\')}\\*.png')):
    im = Image.open(p).convert('RGB')
    w, h = im.size
    if w > 1600:
        im = im.resize((1600, round(h * 1600 / w)), Image.LANCZOS)
    im.save(p, optimize=True)
    print(os.path.basename(p), im.size)`
  ],
  { stdio: 'inherit' }
)
