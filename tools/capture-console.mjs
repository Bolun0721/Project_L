/**
 * 抓真实的控制台输出（UTF-8，不带 PowerShell 的编码损耗），供报告里的终端截图使用。
 * 用法：node tools/capture-console.mjs
 * 产物：docs/_assets/terminal-*.txt
 */
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const OUT = 'docs/_assets'
fs.mkdirSync(OUT, { recursive: true })

const env = {
  ...process.env,
  TEMP: path.resolve('.tmp-build'),
  TMP: path.resolve('.tmp-build'),
  NO_COLOR: '1',
  FORCE_COLOR: '0'
}

function run(cmd, args, { cwd = process.cwd(), killAfter = 0, timeout = 240000 } = {}) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { cwd, env, shell: false })
    let buf = ''
    const onData = (d) => {
      buf += d.toString('utf8')
    }
    child.stdout.on('data', onData)
    child.stderr.on('data', onData)

    let killer = null
    let to = null
    if (killAfter) {
      killer = setTimeout(() => {
        child.kill('SIGTERM')
        setTimeout(() => child.kill('SIGKILL'), 1500)
      }, killAfter)
    }
    to = setTimeout(() => {
      child.kill('SIGKILL')
    }, timeout)

    child.on('close', () => {
      clearTimeout(killer)
      clearTimeout(to)
      resolve(buf)
    })
    child.on('error', (e) => {
      clearTimeout(killer)
      clearTimeout(to)
      resolve(`spawn error: ${e.message}`)
    })
  })
}

const node = process.execPath

// 1) 开发服务器启动（截前 6 秒的输出后结束进程）
const dev = await run(node, ['node_modules/vite/bin/vite.js', '--port', '5173', '--host', '127.0.0.1'], {
  killAfter: 6000
})
fs.writeFileSync(path.join(OUT, 'terminal-dev.txt'), dev.trim() + '\n', 'utf8')
console.log('WROTE terminal-dev.txt', dev.length)

// 2) 生产构建
const build = await run(node, ['node_modules/vite/bin/vite.js', 'build'], { timeout: 300000 })
fs.writeFileSync(path.join(OUT, 'terminal-build.txt'), build.trim() + '\n', 'utf8')
console.log('WROTE terminal-build.txt', build.length)

// 3) 验收脚本输出（保留最后 26 行）
const test = await run(node, ['tools/acceptance.mjs'], { timeout: 180000 })
const testLines = test.trim().split('\n')
fs.writeFileSync(path.join(OUT, 'terminal-test.txt'), testLines.slice(-24).join('\n') + '\n', 'utf8')
console.log('WROTE terminal-test.txt', test.length)
