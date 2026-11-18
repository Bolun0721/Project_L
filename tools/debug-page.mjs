/**
 * 调试用：连上无头 Edge，抓控制台输出与未捕获异常。
 * 用法：node tools/debug-page.mjs [url]
 */
const url = process.argv[2] || 'http://127.0.0.1:5173/login'
const PORT = process.env.CDP_PORT || 9333
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const list = await fetch(`http://127.0.0.1:${PORT}/json/list`).then((r) => r.json())
const page = list.find((t) => t.type === 'page')
if (!page) throw new Error('没有 page target')

const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((res, rej) => {
  ws.addEventListener('open', res, { once: true })
  ws.addEventListener('error', rej, { once: true })
})

let id = 0
const pending = new Map()
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data)
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg.result ?? msg.error)
    pending.delete(msg.id)
    return
  }
  if (msg.method === 'Runtime.consoleAPICalled') {
    const text = msg.params.args.map((a) => a.value ?? a.description ?? a.type).join(' ')
    console.log(`[console.${msg.params.type}]`, text)
  }
  if (msg.method === 'Runtime.exceptionThrown') {
    const d = msg.params.exceptionDetails
    console.log('[exception]', d.text, d.url || '', d.lineNumber, d.columnNumber)
    console.log('[stack]', (d.exception?.description || '').slice(0, 1200))
    for (const f of d.stackTrace?.callFrames || []) console.log('   at', f.url, f.lineNumber + 1, f.functionName)
  }
  if (msg.method === 'Log.entryAdded') {
    console.log('[log.' + msg.params.entry.level + ']', msg.params.entry.text, msg.params.entry.url || '')
  }
})

const send = (method, params = {}) =>
  new Promise((resolve) => {
    const i = ++id
    pending.set(i, resolve)
    ws.send(JSON.stringify({ id: i, method, params }))
  })

await send('Runtime.enable')
await send('Log.enable')
await send('Page.enable')
await send('Page.navigate', { url })
await sleep(2500)

const res = await send('Runtime.evaluate', {
  expression: `JSON.stringify({ title: document.title, bodyLen: document.body.innerText.length, html: document.getElementById('app')?.innerHTML.slice(0, 400) || '', ready: document.readyState })`,
  returnByValue: true
})
console.log('STATE', res.result?.value)
ws.close()
