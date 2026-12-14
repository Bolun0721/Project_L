/**
 * 内置数据适配器：把 Axios 的请求直接路由到 localStorage 里的"数据库"。
 * - 开发 / 预览 / 构建产物行为完全一致，无后端进程
 * - 业务规则（库存、额度、逾期、续借次数）集中在这里，页面只显示提示
 * - 接真实后端时：删掉 request.js 里的 adapter 挂载即可
 */
import { seed } from './seed'

const KEY = 'libris_db_v1'

const pad = (n) => String(n).padStart(2, '0')
const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const today = () => fmt(new Date())
export const addDays = (dateStr, n) => {
  const [y, m, d] = dateStr.split('-').map(Number)
  const t = new Date(y, m - 1, d + n)
  return fmt(t)
}
export const diffDays = (dateStr, base = today()) => {
  const toUTC = (s) => {
    const [y, m, d] = s.split('-').map(Number)
    return Date.UTC(y, m - 1, d)
  }
  return Math.round((toUTC(dateStr) - toUTC(base)) / 86400000)
}

export function loadDB() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    /* 数据损坏则重建 */
  }
  const db = JSON.parse(JSON.stringify(seed))
  localStorage.setItem(KEY, JSON.stringify(db))
  return db
}

export const saveDB = (db) => localStorage.setItem(KEY, JSON.stringify(db))
export const resetDB = () => {
  localStorage.removeItem(KEY)
  return loadDB()
}

/** 每次请求前派生逾期状态，保证翻页、刷新后看到的是同一套判断 */
function refreshOverdue(db) {
  const now = today()
  db.borrows.forEach((r) => {
    r.status = r.returnDate ? 'returned' : r.dueDate < now ? 'overdue' : 'borrowing'
  })
}

const ok = (data) => ({ code: 200, message: 'success', data })
const fail = (code, message) => ({ code, message, data: null })

const nextId = (rows) => (rows.length ? Math.max(...rows.map((r) => r.id)) + 1 : 1)

/**
 * 从 token 解析当前身份。token 形如 libris-token-101-xxxx，
 * 解析不出来就当未登录（401），这样"读者只能给自己借书"才拦得住。
 */
function actorOf(db, auth) {
  const raw = String(auth || '').replace(/^Bearer\s+/i, '')
  const m = /^libris-token-(\d+)-/.exec(raw)
  if (!m) return null
  const user = db.users.find((u) => u.id === Number(m[1]))
  if (!user) return null
  const reader = db.readers.find((r) => r.username === user.username) || null
  return { user, reader }
}

function paginate(rows, params) {
  const page = Math.max(1, Number(params.page) || 1)
  const pageSize = Math.max(1, Number(params.pageSize) || 10)
  const start = (page - 1) * pageSize
  return { list: rows.slice(start, start + pageSize), total: rows.length, page, pageSize }
}

function statsOf(db) {
  const active = db.borrows.filter((r) => r.status !== 'returned')
  const overdue = active.filter((r) => r.status === 'overdue')
  const dueSoon = active.filter((r) => r.status === 'borrowing' && diffDays(r.dueDate) <= 3)

  const categoryStats = db.categories
    .map((c) => {
      const rows = db.books.filter((b) => b.categoryId === c.id && b.status === 1)
      return {
        id: c.id,
        name: c.name,
        code: c.code,
        kinds: rows.length,
        total: rows.reduce((s, b) => s + b.total, 0),
        available: rows.reduce((s, b) => s + b.available, 0)
      }
    })
    .sort((a, b) => b.total - a.total)

  // 近 7 天借出量：按 borrowDate 分组，全部是真实记录
  const trend = []
  for (let i = 6; i >= 0; i--) {
    const d = addDays(today(), -i)
    trend.push({
      date: d,
      label: d.slice(5).replace('-', '.'),
      count: db.borrows.filter((r) => r.borrowDate === d).length
    })
  }

  const rank = new Map()
  db.borrows.forEach((r) => rank.set(r.bookId, (rank.get(r.bookId) || 0) + 1))
  const topBooks = [...rank.entries()]
    .map(([bookId, times]) => {
      const book = db.books.find((b) => b.id === bookId)
      return book ? { id: bookId, title: book.title, author: book.author, times } : null
    })
    .filter(Boolean)
    .sort((a, b) => b.times - a.times)
    .slice(0, 5)

  const copies = db.books.filter((b) => b.status === 1).reduce((s, b) => s + b.total, 0)
  const available = db.books.filter((b) => b.status === 1).reduce((s, b) => s + b.available, 0)

  return {
    kinds: db.books.filter((b) => b.status === 1).length,
    copies,
    available,
    borrowing: active.length,
    overdue: overdue.length,
    dueSoon: dueSoon.length,
    readerTotal: db.readers.filter((r) => r.status === 1).length,
    categoryStats,
    trend,
    trendMax: Math.max(1, ...trend.map((t) => t.count)),
    topBooks,
    dueList: active
      .slice()
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 6)
      .map((r) => ({
        id: r.id,
        bookTitle: r.bookTitle,
        readerName: r.readerName,
        dueDate: r.dueDate,
        status: r.status,
        left: diffDays(r.dueDate)
      }))
  }
}

/**
 * 唯一的路由分发点。
 * @returns {{code:number,message:string,data:any}}
 */
function route(path, method, params, body, db, actor = null) {
  refreshOverdue(db)
  const idMatch = path.match(/^\/([a-z-]+)\/(\d+)(\/[a-z-]+)?$/)
  const resource = idMatch ? idMatch[1] : null
  const id = idMatch ? Number(idMatch[2]) : null
  const action = idMatch && idMatch[3] ? idMatch[3].slice(1) : null

  // 读者身份只允许操作自己的借阅：馆员不受限
  const selfReader = actor && actor.user.role !== 'admin' ? actor.reader : null
  const requireAdmin = () => {
    if (actor && actor.user.role !== 'admin') throw { code: 403, message: '仅馆员可执行该操作' }
  }

  // ---- 公开接口 ----
  if (path === '/health') return ok({ status: 'UP', mode: 'builtin-adapter', date: today() })

  if (path === '/auth/login' && method === 'post') {
    const u = db.users.find(
      (x) => x.username === String(body.username || '').trim() && x.password === body.password
    )
    if (!u) throw { code: 400, message: '账号或密码错误' }
    const reader = db.readers.find((r) => r.username === u.username)
    if (reader && reader.status === 0) throw { code: 403, message: '该账号已停用，请联系馆员' }
    // 不返回密码：复制一份再删掉 password 字段
    const userInfo = { ...u }
    delete userInfo.password
    return ok({
      token: `libris-token-${u.id}-${Date.now().toString(36)}`,
      userInfo: { ...userInfo, readerId: reader ? reader.id : null, maxBorrow: reader?.maxBorrow ?? 5 }
    })
  }

  if (path === '/stats/public') {
    const s = statsOf(db)
    return ok({
      kinds: s.kinds,
      copies: s.copies,
      available: s.available,
      readerTotal: s.readerTotal,
      borrowing: s.borrowing
    })
  }

  // ---- 图书 ----
  if (path === '/books' && method === 'get') {
    const { title = '', author = '', categoryId = '', status = '', stock = '' } = params
    let rows = db.books.filter((b) => {
      if (status !== '' && String(b.status) !== String(status)) return false
      if (stock === 'available' && b.available <= 0) return false
      if (stock === 'out' && b.available > 0) return false
      if (title && !b.title.includes(title) && !b.isbn.includes(title)) return false
      if (author && !b.author.includes(author)) return false
      if (categoryId && b.categoryId !== Number(categoryId)) return false
      return true
    })
    rows = rows.slice().sort((a, b) => a.id - b.id)
    return ok(paginate(rows, params))
  }

  if (path === '/books' && method === 'post') {
    requireAdmin()
    if (!body.title || !body.author) throw { code: 400, message: '书名和作者不能为空' }
    if (body.isbn && db.books.some((b) => b.isbn === body.isbn)) throw { code: 400, message: '该 ISBN 已存在' }
    const cat = db.categories.find((c) => c.id === Number(body.categoryId))
    const item = {
      id: nextId(db.books),
      isbn: body.isbn || '',
      title: body.title,
      author: body.author,
      publisher: body.publisher || '',
      publishDate: body.publishDate || '',
      categoryId: cat ? cat.id : null,
      categoryName: cat ? cat.name : '未分类',
      price: Number(body.price) || 0,
      total: Math.max(1, Number(body.total) || 1),
      available: Math.max(1, Number(body.total) || 1),
      status: body.status ?? 1,
      description: body.description || '',
      createdAt: today()
    }
    db.books.push(item)
    return ok(item)
  }

  if (resource === 'books' && id !== null && method === 'get') {
    const row = db.books.find((b) => b.id === id)
    if (!row) throw { code: 404, message: '图书不存在' }
    return ok(row)
  }

  if (resource === 'books' && id !== null && method === 'put') {
    requireAdmin()
    const row = db.books.find((b) => b.id === id)
    if (!row) throw { code: 404, message: '图书不存在' }
    const holding = db.borrows.filter((r) => r.bookId === id && r.status !== 'returned').length
    const nextTotal = body.total === undefined ? row.total : Number(body.total)
    if (nextTotal < holding) throw { code: 400, message: `有 ${holding} 册在借，馆藏不能少于 ${holding}` }
    const cat = body.categoryId ? db.categories.find((c) => c.id === Number(body.categoryId)) : null
    Object.assign(row, body)
    row.total = nextTotal
    row.available = nextTotal - holding
    if (cat) {
      row.categoryId = cat.id
      row.categoryName = cat.name
    }
    return ok(row)
  }

  if (resource === 'books' && id !== null && method === 'delete') {
    requireAdmin()
    const row = db.books.find((b) => b.id === id)
    if (!row) throw { code: 404, message: '图书不存在' }
    if (db.borrows.some((r) => r.bookId === id && r.status !== 'returned')) {
      throw { code: 400, message: '该书存在未归还记录，不可删除' }
    }
    db.books = db.books.filter((b) => b.id !== id)
    return ok(null)
  }

  // ---- 分类 ----
  if (path === '/categories' && method === 'get') {
    const rows = db.categories
      .map((c) => ({
        ...c,
        kinds: db.books.filter((b) => b.categoryId === c.id).length,
        total: db.books.filter((b) => b.categoryId === c.id).reduce((s, b) => s + b.total, 0)
      }))
      .sort((a, b) => a.sort - b.sort)
    return ok(rows)
  }

  if (path === '/categories' && method === 'post') {
    requireAdmin()
    if (!body.name) throw { code: 400, message: '分类名称不能为空' }
    if (db.categories.some((c) => c.name === body.name)) throw { code: 400, message: '分类已存在' }
    const item = {
      id: nextId(db.categories),
      name: body.name,
      code: body.code || `C${pad(db.categories.length + 1)}`,
      sort: Number(body.sort) || db.categories.length + 1
    }
    db.categories.push(item)
    return ok(item)
  }

  if (resource === 'categories' && id !== null && method === 'put') {
    requireAdmin()
    const row = db.categories.find((c) => c.id === id)
    if (!row) throw { code: 404, message: '分类不存在' }
    Object.assign(row, { name: body.name ?? row.name, code: body.code ?? row.code, sort: Number(body.sort ?? row.sort) })
    db.books.forEach((b) => {
      if (b.categoryId === row.id) b.categoryName = row.name
    })
    return ok(row)
  }

  if (resource === 'categories' && id !== null && method === 'delete') {
    requireAdmin()
    if (db.books.some((b) => b.categoryId === id)) throw { code: 400, message: '该分类下还有图书，不可删除' }
    db.categories = db.categories.filter((c) => c.id !== id)
    return ok(null)
  }

  // ---- 借阅 ----
  if (path === '/borrows' && method === 'get') {
    const { status = '', keyword = '' } = params
    // 读者只能看自己的借阅，忽略前端传来的 readerId
    const readerId = selfReader ? selfReader.id : params.readerId || ''
    let rows = db.borrows.filter((r) => {
      if (status && r.status !== status) return false
      if (readerId && r.readerId !== Number(readerId)) return false
      if (keyword && !r.bookTitle.includes(keyword) && !r.readerName.includes(keyword)) return false
      return true
    })
    rows = rows.slice().sort((a, b) => (a.borrowDate === b.borrowDate ? b.id - a.id : b.borrowDate.localeCompare(a.borrowDate)))
    // 汇总按"读者范围"统计，不受状态筛选影响：读者看到的是自己的数，馆员看到的是全馆
    const scoped = db.borrows.filter((r) => !readerId || r.readerId === Number(readerId))
    const summary = {
      borrowing: scoped.filter((r) => r.status === 'borrowing').length,
      overdue: scoped.filter((r) => r.status === 'overdue').length,
      returned: scoped.filter((r) => r.status === 'returned').length,
      all: scoped.length
    }
    return ok({ ...paginate(rows, params), summary })
  }

  if (path === '/borrows' && method === 'post') {
    // 自助借书：读者只能给自己办；馆员可以替任意读者办
    let targetId = body.readerId
    if (selfReader) {
      if (body.readerId && Number(body.readerId) !== selfReader.id) {
        throw { code: 403, message: '读者只能为本人办理借阅' }
      }
      targetId = selfReader.id
    }
    const reader = db.readers.find((r) => r.id === Number(targetId))
    if (!reader) throw { code: 400, message: '请选择读者' }
    if (reader.status === 0) throw { code: 403, message: '该读者已停用，不可借阅' }
    const holding = db.borrows.filter((r) => r.readerId === reader.id && r.status !== 'returned').length
    if (holding >= reader.maxBorrow) throw { code: 400, message: `已达最大可借数量（${reader.maxBorrow} 册）` }
    const book = db.books.find((b) => b.id === Number(body.bookId))
    if (!book) throw { code: 400, message: '请选择图书' }
    if (book.status === 0) throw { code: 400, message: '该书已下架' }
    if (db.borrows.some((r) => r.readerId === reader.id && r.bookId === book.id && r.status !== 'returned')) {
      throw { code: 400, message: '该读者已借阅此书且尚未归还' }
    }
    if (book.available <= 0) throw { code: 400, message: '该书已借完' }
    book.available -= 1
    const rec = {
      id: nextId(db.borrows),
      bookId: book.id,
      bookTitle: book.title,
      readerId: reader.id,
      readerName: reader.realName,
      borrowDate: today(),
      dueDate: addDays(today(), 30),
      returnDate: null,
      renewCount: 0,
      status: 'borrowing'
    }
    db.borrows.push(rec)
    return ok(rec)
  }

  if (resource === 'borrows' && id !== null && action === 'return' && method === 'put') {
    const rec = db.borrows.find((r) => r.id === id)
    if (!rec) throw { code: 404, message: '记录不存在' }
    if (selfReader && rec.readerId !== selfReader.id) throw { code: 403, message: '只能归还本人的借阅' }
    if (rec.returnDate) throw { code: 400, message: '该记录已归还' }
    const book = db.books.find((b) => b.id === rec.bookId)
    if (book) book.available = Math.min(book.total, book.available + 1)
    rec.returnDate = today()
    rec.status = 'returned'
    return ok(rec)
  }

  if (resource === 'borrows' && id !== null && action === 'renew' && method === 'put') {
    const rec = db.borrows.find((r) => r.id === id)
    if (!rec) throw { code: 404, message: '记录不存在' }
    if (selfReader && rec.readerId !== selfReader.id) throw { code: 403, message: '只能续借本人的借阅' }
    if (rec.returnDate) throw { code: 400, message: '已归还的记录不可续借' }
    if (rec.status === 'overdue') throw { code: 400, message: '已逾期，请先归还' }
    if (rec.renewCount >= 1) throw { code: 400, message: '每册仅可续借一次' }
    rec.dueDate = addDays(rec.dueDate, 30)
    rec.renewCount += 1
    return ok(rec)
  }

  // ---- 读者 ----
  if (path === '/readers' && method === 'get') {
    const { keyword = '', status = '' } = params
    let rows = db.readers
      .filter((r) => {
        if (selfReader && r.id !== selfReader.id) return false
        if (status !== '' && String(r.status) !== String(status)) return false
        if (keyword && !r.realName.includes(keyword) && !r.username.includes(keyword)) return false
        return true
      })
      .map((r) => ({
        ...r,
        holding: db.borrows.filter((x) => x.readerId === r.id && x.status !== 'returned').length,
        overdue: db.borrows.filter((x) => x.readerId === r.id && x.status === 'overdue').length,
        total: db.borrows.filter((x) => x.readerId === r.id).length
      }))
    return ok(rows)
  }

  if (path === '/readers' && method === 'post') {
    requireAdmin()
    if (!body.realName || !body.username) throw { code: 400, message: '姓名和账号不能为空' }
    if (db.readers.some((r) => r.username === body.username)) throw { code: 400, message: '账号已存在' }
    const item = {
      id: nextId(db.readers),
      username: body.username,
      realName: body.realName,
      role: body.role || 'reader',
      phone: body.phone || '',
      maxBorrow: Number(body.maxBorrow) || 5,
      status: body.status ?? 1
    }
    db.readers.push(item)
    return ok(item)
  }

  if (resource === 'readers' && id !== null && method === 'put') {
    requireAdmin()
    const row = db.readers.find((r) => r.id === id)
    if (!row) throw { code: 404, message: '读者不存在' }
    if (body.status === 0 && db.borrows.some((r) => r.readerId === id && r.status !== 'returned')) {
      throw { code: 400, message: '该读者还有未归还图书，暂不可停用' }
    }
    Object.assign(row, body)
    row.maxBorrow = Number(row.maxBorrow) || 5
    return ok(row)
  }

  // ---- 看板 ----
  if (path === '/stats/overview') {
    return ok(statsOf(db))
  }

  // ---- 演示数据重置 ----
  if (path === '/admin/reset' && method === 'post') {
    // resetDB 会重建 localStorage，但 adapter 随后会 saveDB(db)；
    // 这里把新数据回填进 db，否则旧数据会被原样写回去，重置形同虚设
    const fresh = resetDB()
    Object.assign(db, fresh)
    return ok({ borrows: fresh.borrows.length, books: fresh.books.length })
  }

  throw { code: 404, message: `接口不存在：${method.toUpperCase()} ${path}` }
}

/** Axios 自定义 adapter：不发出真实网络请求，直接返回业务 payload */
export function createMockAdapter() {
  return async (config) => {
    // 模拟网络延迟，让加载态、骨架屏有东西可显示
    await new Promise((r) => setTimeout(r, 90 + Math.random() * 160))

    const raw = config.url || ''
    const withBase = /^https?:/.test(raw) ? raw : `${config.baseURL || ''}${raw}`
    const pathname = /^https?:/.test(withBase) ? new URL(withBase).pathname : withBase.split('?')[0]
    const path = pathname.replace(/^\/api/, '') || '/'
    const method = (config.method || 'get').toLowerCase()
    const params = config.params || {}
    const body =
      typeof config.data === 'string' ? JSON.parse(config.data || '{}') : config.data || {}

    const isPublic = path === '/auth/login' || path === '/health' || path === '/stats/public'
    const auth = config.headers?.Authorization || config.headers?.authorization

    let payload
    if (!isPublic && !auth) {
      payload = fail(401, '登录已过期，请重新登录')
    } else {
      const db = loadDB()
      const actor = actorOf(db, auth)
      if (!isPublic && !actor) {
        payload = fail(401, '登录状态无效，请重新登录')
      } else {
        try {
          payload = route(path, method, params, body, db, actor)
          saveDB(db)
        } catch (e) {
          payload = fail(e.code || 400, e.message || '请求失败')
        }
      }
    }

    return {
      data: payload,
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
      request: {}
    }
  }
}
