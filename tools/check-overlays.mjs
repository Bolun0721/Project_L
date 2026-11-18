/**
 * 交互态截图：确认框、下拉、日期面板、加载遮罩这类"点开才有"的组件，
 * 在按需导入改造后必须单独看一眼，避免样式没被打包进来。
 *
 * 用法（先起 dev 服务和无头 Edge）：
 *   node tools/check-overlays.mjs [baseUrl]
 * 输出到 docs/screenshots/_check-*.png，看完即可删。
 */
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.argv[2] || 'http://127.0.0.1:5173'
const PORT = process.env.CDP_PORT || 9333
const OUT = path.resolve('docs/screenshots')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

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

const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  return r?.result?.value
}

const shot = async (name) => {
  const { data } = await send('Page.captureScreenshot', { format: 'png' })
  fs.writeFileSync(path.join(OUT, `${name}.png`), Buffer.from(data, 'base64'))
  console.log('SHOT', name)
}

const clickAt = async (selector, index = 0) => {
  const box = await evaluate(`(() => {
    const el = document.querySelectorAll(${JSON.stringify(selector)})[${index}];
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return JSON.stringify({ x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) });
  })()`)
  if (!box) {
    console.log('MISS', selector, index)
    return false
  }
  const { x, y } = JSON.parse(box)
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 })
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 })
  return true
}

await send('Page.enable')
await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false })
await send('Page.navigate', { url: `${BASE}/login` })
await sleep(1200)
await evaluate(`
  localStorage.setItem('libris-theme', 'light');
  localStorage.removeItem('libris_db_v1');
  localStorage.setItem('user', JSON.stringify({
    token: 'libris-token-101-demo', role: 'admin',
    userInfo: { id: 101, username: 'admin', realName: '馆员 · 林一舟', role: 'admin', readerId: 101, maxBorrow: 10 }
  }));
  localStorage.setItem('ui', JSON.stringify({ theme: 'light', preset: 'standard', variant: { accent: 'yellow', paper: 'neutral', cut: 'standard', ground: 'contours', density: 'standard', motion: 'full' } }));
`)

await send('Page.navigate', { url: `${BASE}/book/list` })
await sleep(1600)

// 1. 删除确认框（ElMessageBox）
await clickAt('.row-acts .danger')
await sleep(800)
await shot('_check-confirm')

// 关掉确认框后量一下它的圆角
const msgBoxRadius = await evaluate(
  `(() => { const el = document.querySelector('.el-message-box'); return el ? getComputedStyle(el).borderRadius : null; })()`
)
await clickAt('.el-message-box__headerbtn')
await sleep(500)

// 2. 新增弹窗 + 分类下拉
await clickAt('.page-head-actions .ef-btn')
await sleep(800)
await clickAt('.el-dialog .el-select__wrapper')
await sleep(800)
await shot('_check-select')

// 3. 日期面板
await clickAt('.el-dialog .el-date-editor')
await sleep(800)
await shot('_check-datepicker')

// 4. 加载遮罩：直接注入一段与 Element 结构一致的标记，验证"不出现转圈"
await evaluate(`(() => {
  const host = document.querySelector('.el-dialog__body') || document.body;
  const mask = document.createElement('div');
  mask.className = 'el-loading-mask';
  mask.style.position = 'absolute';
  mask.style.inset = '0';
  mask.innerHTML = '<div class="el-loading-spinner"><svg class="circular" viewBox="25 25 50 50"></svg></div>';
  (document.querySelector('.el-dialog') || document.body).appendChild(mask);
  return 'ok';
})()`)
await sleep(400)
await shot('_check-loading')
await evaluate(`document.querySelector('.el-loading-mask')?.remove()`)

// 5. 量一遍关键数值，确认覆盖规则没有被 Element 默认样式盖回去
const report = await evaluate(`(() => {
  const q = (s) => document.querySelector(s);
  const radius = (s) => { const el = q(s); return el ? getComputedStyle(el).borderRadius : null; };
  const bg = (s) => { const el = q(s); return el ? getComputedStyle(el).backgroundColor : null; };
  return JSON.stringify({
    pagerRadius: radius('.el-pager li'),
    pagerActiveBg: bg('.el-pager li.is-active'),
    pagerActiveColor: (() => { const el = q('.el-pager li.is-active'); return el ? getComputedStyle(el).color : null; })(),
    dialogRadius: radius('.el-dialog'),
    dialogBorder: (() => { const el = q('.el-dialog'); return el ? getComputedStyle(el).borderTopWidth + ' ' + getComputedStyle(el).borderTopColor : null; })(),
    asterisk: (() => { const el = q('.el-form-item__label'); return el ? getComputedStyle(el, '::before').color : null; })(),
    messageBoxRadius: ${JSON.stringify(msgBoxRadius)},
    dropdownRadius: radius('.el-select-dropdown')
  });
})()`)
console.log('COMPUTED', report)
ws.close()
