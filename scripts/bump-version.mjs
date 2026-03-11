import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
// 修复路径：从项目根目录查找 src-tauri
const projectRoot = path.join(__dirname, '..')
const tauriConfPath = path.join(projectRoot, 'src-tauri', 'tauri.conf.json')

// 读取 tauri.conf.json
const tauriConf = JSON.parse(fs.readFileSync(tauriConfPath, 'utf-8'))

// 获取当前版本号
const currentVersion = tauriConf.version || '1.0.0'
const [major, minor, patch] = currentVersion.split('.').map(Number)

// 递增 patch 版本号
const newVersion = `${major}.${minor}.${patch + 1}`

// 更新版本号
tauriConf.version = newVersion

// 写回文件
fs.writeFileSync(tauriConfPath, JSON.stringify(tauriConf, null, 2) + '\n')

console.log(`版本号: ${currentVersion} -> ${newVersion}`)
