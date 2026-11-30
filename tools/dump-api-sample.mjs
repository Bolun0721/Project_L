/**
 * 抓内置数据适配器的真实返回，供报告的"接口调用"截图使用。
 * 用 esbuild 把 src/api/mockAdapter.js 打成单文件，在 Node 里配上假 localStorage 跑。
 * 产物：docs/_assets/api-samples.txt
 */
import { build } from 'esbuild'
import fs from 'node:fs'

const OUT = 'docs/_assets/adapter.bundle.mjs'
await build({
  entryPoints: ['src/api/mockAdapter.js'],
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  outfile: OUT,
  logLevel: 'silent'
})

const store = new Map()
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k)
}

const { createMockAdapter } = await import('../' + OUT)
const adapter = createMockAdapter()

const call = async (method, url, { params, data, token = 'demo-token' } = {}) => {
  const res = await adapter({
    method,
    url,
    baseURL: '/api',
    params,
    data: data ? JSON.stringify(data) : undefined,
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  })
  return res.data
}

const parts = []

parts.push('### GET /api/books?page=1&pageSize=2')
parts.push(JSON.stringify(await call('GET', '/books', { params: { page: 1, pageSize: 2 } }), null, 2))

parts.push('')
parts.push('### POST /api/borrows  {"readerId":106,"bookId":2}   # 《活着》库存为 0')
parts.push(JSON.stringify(await call('POST', '/borrows', { data: { readerId: 106, bookId: 2 } }), null, 2))

parts.push('')
parts.push('### PUT /api/borrows/5001/renew   # 续借成功')
parts.push(JSON.stringify(await call('PUT', '/borrows/5001/renew'), null, 2))

const text = parts.join('\n')
fs.writeFileSync('docs/_assets/api-samples.txt', text, 'utf8')
console.log('WROTE docs/_assets/api-samples.txt', text.length)
console.log(text.slice(0, 600))
