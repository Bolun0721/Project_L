/**
 * 用无头 Edge 打开本地预览页并截图（走 CDP，不依赖 puppeteer）。
 *
 * 用法：
 *   1) 先起开发服务器：npm run dev
 *   2) 另开一个 Edge（无头、带调试端口）：
 *      msedge.exe --headless=new --remote-debugging-port=9333 --user-data-dir=%TEMP%\libris-shot about:blank
 *   3) node tools/screenshot.mjs [baseUrl]
 *
 * 截图输出到 screenshots/，不参与构建，已在 .gitignore 中忽略。
 */
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.argv[2] || 'http://127.0.0.1:5173'
const PORT = process.env.CDP_PORT || 9333
const OUT = path.resolve('docs/screenshots')

const demoUser = {
  token: 'libris-token-101-demo',
  role: 'admin',
  userInfo: {
    id: 101,
    username: 'admin',
    realName: '馆员 · 林一舟',
    role: 'admin',
    readerId: 101,
    maxBorrow: 10
  }
}

const shots = [
  { name: '01-login', path: '/login', auth: false, w: 1440, h: 940 },
  { name: '02-dashboard', path: '/dashboard', auth: true, w: 1440, h: 1180 },
  { name: '03-books', path: '/book/list', auth: true, w: 1440, h: 1180 },
  { name: '03b-book-dialog', path: '/book/list', auth: true, w: 1440, h: 1000, click: '.page-head-actions .ef-btn' },
  { name: '04-lending', path: '/borrow/manage', auth: true, w: 1440, h: 1180 },
  { name: '05-records', path: '/borrow/records', auth: true, w: 1440, h: 1180 },
  { name: '06-readers', path: '/reader', auth: true, w: 1440, h: 1000 },
  { name: '07-categories', path: '/book/category', auth: true, w: 1440, h: 900 },
  { name: '08-profile', path: '/profile', auth: true, w: 1440, h: 1080 },
  { name: '09-dashboard-dark', path: '/dashboard', auth: true, w: 1440, h: 1180, theme: 'dark' },
  { name: '10-dashboard-mobile', path: '/dashboard', auth: true, w: 420, h: 1100 }
]

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function pickTarget() {
  for (let i = 0; i < 40; i++) {
    try {
      const list = await fetch(`http://127.0.0.1:${PORT}/json/list`).then((r) => r.json())
      const page = list.find((t) => t.type === 'page')
      if (page?.webSocketDebuggerUrl) return page
    } catch {
      /* 浏览器还没起来 */
    }
    await sleep(250)
  }
  throw new Error('连不上调试端口，确认 Edge 已用 --remote-debugging-port 启动')
}

class Cdp {
  constructor(ws) {
    this.ws = ws
    this.id = 0
    this.pending = new Map()
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data)
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id)
        this.pending.delete(msg.id)
        msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result)
      }
    })
  }

  send(method, params = {}) {
    const id = ++this.id
    this.ws.send(JSON.stringify({ id, method, params }))
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id)
          reject(new Error(`${method} 超时`))
        }
      }, 20000)
    })
  }
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true })
  const target = await pickTarget()
  const ws = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true })
    ws.addEventListener('error', reject, { once: true })
  })
  const cdp = new Cdp(ws)

  await cdp.send('Page.enable')
  await cdp.send('Runtime.enable')

  // 先落在站点上，才能写 localStorage（同源）
  await cdp.send('Page.navigate', { url: `${BASE}/login` })
  await sleep(1200)

  for (const shot of shots) {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: shot.w,
      height: shot.h,
      deviceScaleFactor: 1,
      mobile: shot.w < 600
    })
    const user = shot.auth ? demoUser : null
    await cdp.send('Runtime.evaluate', {
      expression: `
        (() => {
          localStorage.setItem('libris-theme', '${shot.theme === 'dark' ? 'dark' : 'light'}');
          localStorage.removeItem('libris_db_v1');
          ${user ? `localStorage.setItem('user', JSON.stringify(${JSON.stringify(user)}));` : `localStorage.removeItem('user');`}
          localStorage.setItem('ui', JSON.stringify({ theme: '${shot.theme === 'dark' ? 'dark' : 'light'}', preset: 'standard', variant: { accent: 'yellow', paper: 'neutral', cut: 'standard', ground: 'contours', density: 'standard', motion: 'full' } }));
          return 'ok';
        })()
      `
    })
    await cdp.send('Page.navigate', { url: `${BASE}${shot.path}` })
    await sleep(1500)
    if (shot.click) {
      await cdp.send('Runtime.evaluate', {
        expression: `document.querySelector(${JSON.stringify(shot.click)})?.click()`
      })
      await sleep(700)
    }
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
    fs.writeFileSync(path.join(OUT, `${shot.name}.png`), Buffer.from(data, 'base64'))
    console.log('SHOT', shot.name, `${shot.w}x${shot.h}`)
  }

  ws.close()
  console.log('DONE', OUT)
}

main().catch((e) => {
  console.error('FAILED', e.message)
  process.exit(1)
})
