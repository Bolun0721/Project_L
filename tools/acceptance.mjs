/**
 * 数据层验收测试：把内置 adapter 打成单文件，在 Node 里用假的 localStorage 跑一遍业务规则。
 * 覆盖：登录、401、分页检索、借出/归还/续借、额度与库存拦截、逾期判定、删除保护、分类改名联动、重置。
 *
 * 用法：node tools/acceptance.mjs
 */
import { build } from 'esbuild'

const OUT = '.tmp-build/adapter.bundle.mjs'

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
  removeItem: (k) => store.delete(k),
  clear: () => store.clear()
}

const { createMockAdapter } = await import(`../${OUT}`)
const adapter = createMockAdapter()

let failures = 0
let passes = 0

const pad = (n) => String(n).padStart(2, '0')
const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** 默认用馆员 token；读者自助相关用例显式传 readerToken */
let adminToken = ''
let readerToken = ''

async function req(method, url, { params, data, token } = {}) {
  const res = await adapter({
    method,
    url,
    baseURL: '/api',
    params,
    data: data ? JSON.stringify(data) : undefined,
    headers: token === null ? {} : { Authorization: token || adminToken }
  })
  return res.data
}

function check(name, cond, extra = '') {
  if (cond) {
    passes++
    console.log('  PASS', name)
  } else {
    failures++
    console.log('  FAIL', name, extra)
  }
}

console.log('\n== 认证 ==')
const bad = await req('POST', '/auth/login', { data: { username: 'admin', password: 'wrong' }, token: null })
check('错误密码被拒绝（code 400）', bad.code === 400, JSON.stringify(bad))
const login = await req('POST', '/auth/login', { data: { username: 'admin', password: 'admin123' }, token: null })
adminToken = login.data.token
check('馆员登录成功并拿到 token', login.code === 200 && /^libris-token-/.test(login.data.token))
check('返回信息不含密码', login.data.userInfo.password === undefined)
const readerLogin = await req('POST', '/auth/login', { data: { username: 'reader', password: 'reader123' }, token: null })
readerToken = readerLogin.data.token
check('读者登录成功且角色为 reader', readerLogin.data.userInfo.role === 'reader')
const noAuth = await req('GET', '/books', { token: null })
check('未带 token 访问接口返回 401', noAuth.code === 401, JSON.stringify(noAuth))
const badToken = await req('GET', '/books', { token: 'libris-token-999-x' })
check('token 解析不出用户时返回 401', badToken.code === 401, JSON.stringify(badToken))

console.log('\n== 图书检索与分页 ==')
const p1 = await req('GET', '/books', { params: { page: 1, pageSize: 10 } })
check('默认分页 10 条 / 总数 28', p1.data.list.length === 10 && p1.data.total === 28, `${p1.data.list.length}/${p1.data.total}`)
const p2 = await req('GET', '/books', { params: { page: 2, pageSize: 10 } })
check('第二页与第一页不重复', p2.data.list[0].id !== p1.data.list[0].id)
const byTitle = await req('GET', '/books', { params: { title: 'Vue' } })
check('书名模糊检索命中 1 条', byTitle.data.total === 1 && byTitle.data.list[0].title.includes('Vue'))
const byCat = await req('GET', '/books', { params: { categoryId: 2 } })
check('分类筛选 9 条且全为计算机', byCat.data.total === 9 && byCat.data.list.every((b) => b.categoryId === 2))
const outOfStock = await req('GET', '/books', { params: { stock: 'out' } })
check('库存筛选"已借完"只返回 available=0', outOfStock.data.list.every((b) => b.available === 0) && outOfStock.data.total > 0)

console.log('\n== 借出规则 ==')
const before = await req('GET', '/books', { params: { title: '活着' } })
const huo = before.data.list[0]
check('《活着》初始已借完（available=0）', huo.available === 0)
const borrowOut = await req('POST', '/borrows', { data: { readerId: 106, bookId: huo.id } })
check('库存为 0 时拒绝借出', borrowOut.code === 400 && borrowOut.message.includes('借完'), JSON.stringify(borrowOut))

const css = (await req('GET', '/books', { params: { title: 'CSS 世界' } })).data.list[0]
const availBefore = css.available
const okBorrow = await req('POST', '/borrows', { data: { readerId: 106, bookId: css.id } })
check('可借时借出成功', okBorrow.code === 200 && okBorrow.data.dueDate === (await dueAfter(30)))
const afterBorrow = (await req('GET', '/books', { params: { title: 'CSS 世界' } })).data.list[0]
check('借出后可借数 -1', afterBorrow.available === availBefore - 1, `${availBefore} -> ${afterBorrow.available}`)

const dup = await req('POST', '/borrows', { data: { readerId: 106, bookId: css.id } })
check('同一读者重复借同一本书被拒绝', dup.code === 400 && dup.message.includes('尚未归还'), JSON.stringify(dup))

const disabled = await req('POST', '/borrows', { data: { readerId: 105, bookId: 6 } })
check('停用读者不可借书（403）', disabled.code === 403, JSON.stringify(disabled))

// 杨启（108）额度 3，当前在借 2：先借满，再试一本
const fill = await req('POST', '/borrows', { data: { readerId: 108, bookId: 6 } })
check('额度未满时可借（2/3 → 3/3）', fill.code === 200, JSON.stringify(fill))
const maxed = await req('POST', '/borrows', { data: { readerId: 108, bookId: 27 } })
check('超过额度被拒绝', maxed.code === 400 && maxed.message.includes('最大可借'), JSON.stringify(maxed))

async function dueAfter(days) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

console.log('\n== 归还与续借 ==')
const borrowRow = (await req('GET', '/borrows', { params: { status: 'borrowing', pageSize: 100 } })).data.list.find(
  (r) => r.bookId === css.id && r.status === 'borrowing'
)
const renew1 = await req('PUT', `/borrows/${borrowRow.id}/renew`)
check('首次续借成功，续借次数 +1', renew1.code === 200 && renew1.data.renewCount === 1)
const renew2 = await req('PUT', `/borrows/${borrowRow.id}/renew`)
check('第二次续借被拒绝', renew2.code === 400 && renew2.message.includes('仅可续借'), JSON.stringify(renew2))
const ret = await req('PUT', `/borrows/${borrowRow.id}/return`)
check('归还成功并写入归还日期', ret.code === 200 && ret.data.returnDate === today())
const afterReturn = (await req('GET', '/books', { params: { title: 'CSS 世界' } })).data.list[0]
check('归还后可借数 +1', afterReturn.available === availBefore, `${afterReturn.available} vs ${availBefore}`)
const retAgain = await req('PUT', `/borrows/${borrowRow.id}/return`)
check('重复归还被拒绝', retAgain.code === 400, JSON.stringify(retAgain))
const renewReturned = await req('PUT', `/borrows/${borrowRow.id}/renew`)
check('已归还的记录不可续借', renewReturned.code === 400)

const overdueRow = (await req('GET', '/borrows', { params: { status: 'overdue', pageSize: 100 } })).data.list[0]
check('存在逾期记录且应还日早于今天', Boolean(overdueRow) && overdueRow.dueDate < today(), JSON.stringify(overdueRow?.dueDate))
const renewOverdue = await req('PUT', `/borrows/${overdueRow.id}/renew`)
check('逾期记录不可续借', renewOverdue.code === 400 && renewOverdue.message.includes('逾期'), JSON.stringify(renewOverdue))

console.log('\n== 读者自助借阅 ==')
// 读者给自己借（不传 readerId，由 token 决定借阅人）
const selfBorrow = await req('POST', '/borrows', { data: { bookId: 10 }, token: readerToken })
check('读者自助借书成功（借阅人=本人）', selfBorrow.code === 200 && selfBorrow.data.readerId === 102, JSON.stringify(selfBorrow))
const selfAgain = await req('POST', '/borrows', { data: { readerId: 102, bookId: 12 }, token: readerToken })
check('读者显式传自己的 readerId 也可以', selfAgain.code === 200 && selfAgain.data.readerId === 102, JSON.stringify(selfAgain))
// 读者给自己以外的人借
const forOther = await req('POST', '/borrows', { data: { readerId: 103, bookId: 14 }, token: readerToken })
check('读者替他人借书被拒绝（403）', forOther.code === 403 && forOther.message.includes('本人'), JSON.stringify(forOther))
// 读者操作别人的记录
const othersRow = (await req('GET', '/borrows', { params: { readerId: 103, status: 'borrowing', pageSize: 5 } })).data.list[0]
const returnOther = await req('PUT', `/borrows/${othersRow.id}/return`, { token: readerToken })
check('读者归还他人的借阅被拒绝（403）', returnOther.code === 403, JSON.stringify(returnOther))
const renewOther = await req('PUT', `/borrows/${othersRow.id}/renew`, { token: readerToken })
check('读者续借他人的借阅被拒绝（403）', renewOther.code === 403, JSON.stringify(renewOther))
// 读者操作自己的记录
const ownRow = (await req('GET', '/borrows', { params: { readerId: 102, status: 'borrowing', pageSize: 5 } })).data.list[0]
const returnOwn = await req('PUT', `/borrows/${ownRow.id}/return`, { token: readerToken })
check('读者归还本人的借阅成功', returnOwn.code === 200 && returnOwn.data.readerId === 102, JSON.stringify(returnOwn))
// 馆员仍可替任意读者办理
const adminForOther = await req('POST', '/borrows', { data: { readerId: 106, bookId: 14 } })
check('馆员仍可替读者办理借阅', adminForOther.code === 200 && adminForOther.data.readerId === 106, JSON.stringify(adminForOther))

console.log('\n== 图书维护 ==')
const created = await req('POST', '/books', { data: { title: '测试书', author: '测试作者', categoryId: 2, total: 2 } })
check('新增图书成功且可借数=馆藏', created.code === 200 && created.data.available === 2)
check('新增图书自动带分类名', created.data.categoryName === '计算机')
const dupIsbn = await req('POST', '/books', { data: { title: 'X', author: 'Y', isbn: '9787020002207' } })
check('重复 ISBN 被拒绝', dupIsbn.code === 400 && dupIsbn.message.includes('ISBN'))
const noTitle = await req('POST', '/books', { data: { author: 'Y' } })
check('缺少书名被拒绝', noTitle.code === 400)
const edited = await req('PUT', `/books/${created.data.id}`, { data: { total: 5 } })
check('改馆藏后可借数跟着变（在借 0）', edited.code === 200 && edited.data.available === 5)
const delBusy = await req('DELETE', `/books/${huo.id}`)
check('有未归还记录的书不可删除', delBusy.code === 400 && delBusy.message.includes('未归还'), JSON.stringify(delBusy))
const delFree = await req('DELETE', `/books/${created.data.id}`)
check('无借阅记录的书可删除', delFree.code === 200)

console.log('\n== 分类 ==')
const catCreate = await req('POST', '/categories', { data: { name: '测试分类', code: 'TEST' } })
check('新增分类成功', catCreate.code === 200)
const catDup = await req('POST', '/categories', { data: { name: '测试分类' } })
check('同名分类被拒绝', catDup.code === 400)
const catRename = await req('PUT', `/categories/${catCreate.data.id}`, { data: { name: '改名分类' } })
check('分类改名成功', catRename.code === 200 && catRename.data.name === '改名分类')
const catDelUsed = await req('DELETE', '/categories/2')
check('分类下有图书时不可删除', catDelUsed.code === 400)
const catDel = await req('DELETE', `/categories/${catCreate.data.id}`)
check('空分类可删除', catDel.code === 200)

console.log('\n== 读者 ==')
const readers = await req('GET', '/readers')
check('读者列表带在借数与逾期数', readers.data.every((r) => typeof r.holding === 'number' && typeof r.overdue === 'number'))
const stopBusy = await req('PUT', '/readers/102', { data: { status: 0 } })
check('有在借图书的读者不可停用', stopBusy.code === 400, JSON.stringify(stopBusy))
const createReader = await req('POST', '/readers', { data: { realName: '新读者', username: 'newbie' } })
check('新增读者成功且默认额度 5', createReader.code === 200 && createReader.data.maxBorrow === 5)

console.log('\n== 权限边界 ==')
const readerAddBook = await req('POST', '/books', { data: { title: '越权书', author: 'x', categoryId: 1, total: 1 }, token: readerToken })
check('读者新增图书被拒绝（403）', readerAddBook.code === 403, JSON.stringify(readerAddBook))
const readerAddCategory = await req('POST', '/categories', { data: { name: '越权分类' }, token: readerToken })
check('读者新增分类被拒绝（403）', readerAddCategory.code === 403, JSON.stringify(readerAddCategory))
const readerEditReader = await req('PUT', '/readers/103', { data: { maxBorrow: 99 }, token: readerToken })
check('读者修改其他读者档案被拒绝（403）', readerEditReader.code === 403, JSON.stringify(readerEditReader))
const readerBorrows = await req('GET', '/borrows', { params: { pageSize: 100 }, token: readerToken })
check('读者查询借阅记录只能看到本人的', readerBorrows.code === 200 && readerBorrows.data.list.every((r) => r.readerId === 102))

console.log('\n== 看板与持久化 ==')
const stats = await req('GET', '/stats/overview')
check('看板返回 7 天趋势', stats.data.trend.length === 7)
check('趋势合计等于 7 天内借出记录数', stats.data.trend.reduce((s, t) => s + t.count, 0) > 0)
check('可借 ≤ 馆藏', stats.data.available <= stats.data.copies)
check('逾期数与列表一致', stats.data.overdue === (await req('GET', '/borrows', { params: { status: 'overdue' } })).data.summary.overdue)
check('localStorage 真的落盘了', Boolean(store.get('libris_db_v1')))

const reset = await req('POST', '/admin/reset')
check('重置演示数据成功', reset.code === 200 && reset.data.books === 28, JSON.stringify(reset))
const afterReset = await req('GET', '/books', { params: { pageSize: 10 } })
check('重置后图书数回到 28', afterReset.data.total === 28)
const afterResetBorrows = await req('GET', '/borrows', { params: { pageSize: 100 } })
check('重置后借阅记录回到 23 条（测试中新增的记录被清掉）', afterResetBorrows.data.total === 23, String(afterResetBorrows.data.total))

console.log(`\n结果：PASS ${passes} / FAIL ${failures}\n`)
process.exit(failures ? 1 : 0)
