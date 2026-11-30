'use strict';

const fs = require('node:fs');
const path = require('node:path');

const STATE_FILE = 'vdraw-export-state.json';

function stateFile(userDataDir) {
  return path.join(userDataDir, STATE_FILE);
}

/** 读取上次成功导出的目录；文件损坏或目录已不存在时返回 null。 */
function readLastExportDir(userDataDir) {
  if (typeof userDataDir !== 'string' || !userDataDir) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(stateFile(userDataDir), 'utf8'));
    const directory = parsed && parsed.lastExportDir;
    if (typeof directory !== 'string' || !directory) return null;
    return fs.existsSync(directory) ? directory : null;
  } catch {
    return null;
  }
}

/** 记住本次导出的目录，供下一次导出与打开对话框复用。 */
function rememberExportDir(userDataDir, targetPath) {
  if (typeof userDataDir !== 'string' || !userDataDir) return null;
  if (typeof targetPath !== 'string' || !targetPath) return null;
  const directory = path.dirname(targetPath);
  try {
    fs.mkdirSync(userDataDir, { recursive: true });
    fs.writeFileSync(stateFile(userDataDir), JSON.stringify({ lastExportDir: directory }));
  } catch {
    // 用户目录不可写时只保留进程内状态，不影响导出本身。
  }
  return directory;
}

/** 导出保存对话框的默认路径：优先上次导出目录，否则回退到系统文档目录。 */
function exportDefaultPath(userDataDir, fallbackDir, safeName) {
  const directory = readLastExportDir(userDataDir) || fallbackDir;
  return path.join(directory, String(safeName || '未命名'));
}

/** 打开对话框的默认位置：有上次导出目录时直接定位到该目录。 */
function openDefaultPath(userDataDir) {
  return readLastExportDir(userDataDir) || undefined;
}

module.exports = {
  readLastExportDir,
  rememberExportDir,
  exportDefaultPath,
  openDefaultPath
};
