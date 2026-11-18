/**
 * 种子数据：模拟图书馆的全部初始状态。
 * 日期按"今天"动态生成，保证任何时候打开演示都有近 7 天趋势与逾期记录。
 * 无任何后端；数据写入 localStorage（见 mockAdapter.js）。
 */

const pad = (n) => String(n).padStart(2, '0')

export const day = (offset = 0) => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export const today = () => day(0)

export const categories = [
  { id: 1, name: '文学', code: 'WX', sort: 1 },
  { id: 2, name: '计算机', code: 'JSJ', sort: 2 },
  { id: 3, name: '经济管理', code: 'JJGL', sort: 3 },
  { id: 4, name: '艺术设计', code: 'YSSJ', sort: 4 },
  { id: 5, name: '历史人文', code: 'LSRW', sort: 5 }
]

/** 28 种图书；total = 馆藏册数，available = 可借册数 */
export const books = [
  { id: 1, isbn: '9787020002207', title: '红楼梦', author: '曹雪芹', publisher: '人民文学出版社', publishDate: '1996-12-01', categoryId: 1, categoryName: '文学', price: 59.7, total: 4, available: 2, status: 1, description: '中国古典长篇小说四大名著之一。' },
  { id: 2, isbn: '9787506365437', title: '活着', author: '余华', publisher: '作家出版社', publishDate: '2012-08-01', categoryId: 1, categoryName: '文学', price: 28.0, total: 3, available: 0, status: 1, description: '一个人和他的命运之间的友情。' },
  { id: 3, isbn: '9787536093423', title: '百年孤独', author: '加西亚·马尔克斯', publisher: '南海出版公司', publishDate: '2011-06-01', categoryId: 1, categoryName: '文学', price: 55.0, total: 3, available: 1, status: 1, description: '布恩迪亚家族七代人的传奇。' },
  { id: 4, isbn: '9787020024759', title: '围城', author: '钱锺书', publisher: '人民文学出版社', publishDate: '1991-02-01', categoryId: 1, categoryName: '文学', price: 36.0, total: 3, available: 3, status: 1, description: '围在城里的人想逃出来。' },
  { id: 5, isbn: '9787544270878', title: '追风筝的人', author: '卡勒德·胡赛尼', publisher: '上海人民出版社', publishDate: '2006-05-01', categoryId: 1, categoryName: '文学', price: 36.0, total: 4, available: 2, status: 1, description: '为你，千千万万遍。' },
  { id: 6, isbn: '9787115428028', title: 'JavaScript 高级程序设计（第 4 版）', author: '马特·弗里斯比', publisher: '人民邮电出版社', publishDate: '2020-09-01', categoryId: 2, categoryName: '计算机', price: 129.0, total: 6, available: 3, status: 1, description: '前端开发者常备的红宝书。' },
  { id: 7, isbn: '9787115545381', title: 'Vue.js 设计与实现', author: '霍春阳', publisher: '人民邮电出版社', publishDate: '2022-01-01', categoryId: 2, categoryName: '计算机', price: 119.0, total: 5, available: 1, status: 1, description: '从响应式到渲染器的实现细节。' },
  { id: 8, isbn: '9787121358838', title: '深入理解计算机系统（原书第 3 版）', author: '兰德尔·布莱恩特', publisher: '机械工业出版社', publishDate: '2016-11-01', categoryId: 2, categoryName: '计算机', price: 139.0, total: 4, available: 4, status: 1, description: '从程序员视角看计算机系统。' },
  { id: 9, isbn: '9787111636663', title: '重构：改善既有代码的设计（第 2 版）', author: '马丁·福勒', publisher: '人民邮电出版社', publishDate: '2019-05-01', categoryId: 2, categoryName: '计算机', price: 118.0, total: 2, available: 0, status: 1, description: '重构手法的系统梳理。' },
  { id: 10, isbn: '9787121362217', title: '算法图解', author: '阿迪蒂亚·巴尔加瓦', publisher: '电子工业出版社', publishDate: '2017-04-01', categoryId: 2, categoryName: '计算机', price: 49.0, total: 5, available: 2, status: 1, description: '把算法画成图来讲。' },
  { id: 11, isbn: '9787111128069', title: '代码整洁之道', author: '罗伯特·C·马丁', publisher: '人民邮电出版社', publishDate: '2010-01-01', categoryId: 2, categoryName: '计算机', price: 59.0, total: 4, available: 1, status: 1, description: '写出让人读得懂的代码。' },
  { id: 12, isbn: '9787115478801', title: 'CSS 世界', author: '张鑫旭', publisher: '人民邮电出版社', publishDate: '2017-11-01', categoryId: 2, categoryName: '计算机', price: 99.0, total: 3, available: 2, status: 1, description: 'CSS 的流、盒、尺寸与层叠。' },
  { id: 13, isbn: '9787508660752', title: '经济学原理（第 7 版）', author: '曼昆', publisher: '北京大学出版社', publishDate: '2015-01-01', categoryId: 3, categoryName: '经济管理', price: 128.0, total: 4, available: 3, status: 1, description: '微观与宏观经济学的入门教材。' },
  { id: 14, isbn: '9787508647357', title: '国富论', author: '亚当·斯密', publisher: '中信出版社', publishDate: '2013-09-01', categoryId: 3, categoryName: '经济管理', price: 68.0, total: 2, available: 2, status: 1, description: '古典经济学的奠基之作。' },
  { id: 15, isbn: '9787111558422', title: '卓有成效的管理者', author: '彼得·德鲁克', publisher: '机械工业出版社', publishDate: '2009-09-01', categoryId: 3, categoryName: '经济管理', price: 45.0, total: 3, available: 1, status: 1, description: '管理者的五项习惯。' },
  { id: 16, isbn: '9787508627205', title: '穷查理宝典', author: '彼得·考夫曼', publisher: '中信出版社', publishDate: '2010-10-01', categoryId: 3, categoryName: '经济管理', price: 88.0, total: 2, available: 0, status: 1, description: '查理·芒格的智慧箴言录。' },
  { id: 17, isbn: '9787115346469', title: '写给大家看的设计书（第 3 版）', author: '罗宾·威廉姆斯', publisher: '人民邮电出版社', publishDate: '2014-04-01', categoryId: 4, categoryName: '艺术设计', price: 59.0, total: 4, available: 3, status: 1, description: '亲密性、对齐、重复、对比。' },
  { id: 18, isbn: '9787115431967', title: '设计中的设计', author: '原研哉', publisher: '山东人民出版社', publishDate: '2006-11-01', categoryId: 4, categoryName: '艺术设计', price: 49.0, total: 3, available: 2, status: 1, description: '重新审视"设计"这件事。' },
  { id: 19, isbn: '9787568061544', title: '版式设计原理', author: '佐佐木刚士', publisher: '华中科技大学出版社', publishDate: '2020-06-01', categoryId: 4, categoryName: '艺术设计', price: 78.0, total: 2, available: 1, status: 1, description: '网格、层级与留白的实践。' },
  { id: 20, isbn: '9787115379375', title: '色彩设计的原理', author: '城一夫', publisher: '人民邮电出版社', publishDate: '2015-01-01', categoryId: 4, categoryName: '艺术设计', price: 65.0, total: 2, available: 2, status: 1, description: '配色的历史与规律。' },
  { id: 21, isbn: '9787508663067', title: '艺术的故事', author: '贡布里希', publisher: '广西美术出版社', publishDate: '2008-04-01', categoryId: 4, categoryName: '艺术设计', price: 280.0, total: 2, available: 1, status: 1, description: '西方艺术史的通识读本。' },
  { id: 22, isbn: '9787101003048', title: '史记（点校本）', author: '司马迁', publisher: '中华书局', publishDate: '1982-11-01', categoryId: 5, categoryName: '历史人文', price: 128.0, total: 3, available: 2, status: 1, description: '史家之绝唱，无韵之离骚。' },
  { id: 23, isbn: '9787508644103', title: '人类简史', author: '尤瓦尔·赫拉利', publisher: '中信出版社', publishDate: '2014-11-01', categoryId: 5, categoryName: '历史人文', price: 68.0, total: 5, available: 2, status: 1, description: '从认知革命到科学革命。' },
  { id: 24, isbn: '9787108009821', title: '万历十五年', author: '黄仁宇', publisher: '生活·读书·新知三联书店', publishDate: '1997-05-01', categoryId: 5, categoryName: '历史人文', price: 28.0, total: 3, available: 1, status: 1, description: '大历史观下的一年。' },
  { id: 25, isbn: '9787549525544', title: '中国建筑史', author: '梁思成', publisher: '生活·读书·新知三联书店', publishDate: '2011-01-01', categoryId: 5, categoryName: '历史人文', price: 98.0, total: 2, available: 2, status: 1, description: '中国古代建筑的系统梳理。' },
  { id: 26, isbn: '9787020022410', title: '平凡的世界', author: '路遥', publisher: '人民文学出版社', publishDate: '2005-01-01', categoryId: 1, categoryName: '文学', price: 108.0, total: 4, available: 3, status: 1, description: '黄土地上的奋斗与生活。' },
  { id: 27, isbn: '9787115409638', title: '图解 HTTP', author: '上野宣', publisher: '人民邮电出版社', publishDate: '2014-05-01', categoryId: 2, categoryName: '计算机', price: 49.0, total: 3, available: 3, status: 1, description: 'HTTP 协议的图文入门。' },
  { id: 28, isbn: '9787115428029', title: '图解 TCP/IP（第 5 版）', author: '竹下隆史', publisher: '人民邮电出版社', publishDate: '2013-07-01', categoryId: 2, categoryName: '计算机', price: 59.0, total: 3, available: 1, status: 1, description: '网络协议栈的入门读物。' }
]

export const readers = [
  { id: 101, username: 'admin', realName: '馆员 · 林一舟', role: 'admin', phone: '13800000001', maxBorrow: 10, status: 1 },
  { id: 102, username: 'reader', realName: '读者 · 沈知微', role: 'reader', phone: '13800000002', maxBorrow: 5, status: 1 },
  { id: 103, username: 'zhouyu', realName: '周予安', role: 'reader', phone: '13800000003', maxBorrow: 5, status: 1 },
  { id: 104, username: 'linxia', realName: '林夏', role: 'reader', phone: '13800000004', maxBorrow: 5, status: 1 },
  { id: 105, username: 'xuwen', realName: '徐文', role: 'reader', phone: '13800000005', maxBorrow: 3, status: 0 },
  { id: 106, username: 'heyue', realName: '何月', role: 'reader', phone: '13800000006', maxBorrow: 5, status: 1 },
  { id: 107, username: 'chenmo', realName: '陈默', role: 'reader', phone: '13800000007', maxBorrow: 5, status: 1 },
  { id: 108, username: 'yangqi', realName: '杨启', role: 'reader', phone: '13800000008', maxBorrow: 3, status: 1 }
]

export const users = [
  { id: 101, username: 'admin', password: 'admin123', realName: '馆员 · 林一舟', role: 'admin' },
  { id: 102, username: 'reader', password: 'reader123', realName: '读者 · 沈知微', role: 'reader' }
]

/**
 * 18 条借阅记录。
 * - 6 条已归还（returnDate 有值）
 * - 3 条逾期（dueDate 已过期，未归还）
 * - 其余在借，借出日期分布在最近 7 天，供看板柱图使用
 */
const b = (id, bookId, title, readerId, readerName, borrowOffset, dueOffset, extra = {}) => ({
  id,
  bookId,
  bookTitle: title,
  readerId,
  readerName,
  borrowDate: day(borrowOffset),
  dueDate: day(dueOffset),
  returnDate: null,
  renewCount: 0,
  status: 'borrowing',
  ...extra
})

export const borrows = [
  b(5001, 2, '活着', 102, '读者 · 沈知微', -2, 28),
  b(5002, 7, 'Vue.js 设计与实现', 102, '读者 · 沈知微', -5, 25),
  b(5003, 6, 'JavaScript 高级程序设计（第 4 版）', 103, '周予安', -1, 29),
  b(5004, 9, '重构：改善既有代码的设计（第 2 版）', 103, '周予安', -6, 24),
  b(5005, 10, '算法图解', 104, '林夏', -3, 27),
  b(5006, 1, '红楼梦', 104, '林夏', -4, 26),
  b(5007, 3, '百年孤独', 106, '何月', -2, 28),
  b(5008, 15, '卓有成效的管理者', 106, '何月', -7, 23),
  b(5009, 11, '代码整洁之道', 107, '陈默', -1, 29),
  b(5010, 16, '穷查理宝典', 107, '陈默', -4, 26),
  b(5011, 19, '版式设计原理', 108, '杨启', -2, 28),
  b(5012, 21, '艺术的故事', 108, '杨启', -6, 24),
  // 逾期：借出早、应还日已过
  b(5013, 5, '追风筝的人', 103, '周予安', -42, -12, { status: 'overdue' }),
  b(5014, 18, '设计中的设计', 104, '林夏', -48, -18, { status: 'overdue' }),
  b(5015, 24, '万历十五年', 106, '何月', -40, -10, { status: 'overdue' }),
  // 已归还
  b(5016, 4, '围城', 102, '读者 · 沈知微', -30, 0, { returnDate: day(-3), status: 'returned' }),
  b(5017, 13, '经济学原理（第 7 版）', 107, '陈默', -35, -5, { returnDate: day(-6), status: 'returned' }),
  b(5018, 23, '人类简史', 108, '杨启', -26, 4, { returnDate: day(-1), status: 'returned' }),
  // 热门书全部借出，用于演示"已借完"
  b(5019, 2, '活着', 103, '周予安', -3, 27),
  b(5020, 2, '活着', 104, '林夏', -5, 25),
  b(5021, 9, '重构：改善既有代码的设计（第 2 版）', 107, '陈默', -2, 28),
  // 馆员本人的借阅，个人中心「我的借阅」不空着
  b(5022, 12, 'CSS 世界', 101, '馆员 · 林一舟', -3, 27),
  b(5023, 26, '平凡的世界', 101, '馆员 · 林一舟', -6, 24, { renewCount: 1, dueDate: day(54) })
]

// 可借册数由「馆藏 − 在借」派生，保证与借阅记录永远一致
books.forEach((bk) => {
  const holding = borrows.filter((r) => r.bookId === bk.id && r.status !== 'returned').length
  bk.available = Math.max(0, bk.total - holding)
})

export const seed = {
  users: [...users],
  categories: [...categories],
  books: [...books],
  readers: [...readers],
  borrows: [...borrows]
}

export default seed
