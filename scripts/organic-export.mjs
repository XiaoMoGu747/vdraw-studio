/**
 * 逐个导出 12 个有机物结构式到 Godot 资源目录。
 *
 * 使用 VDRAW_EXE 指定的 VDraw 可执行文件打开“有机物.vdraw”（默认取本仓库打包产物），
 * 在导出面板中设置 PNG / 选中对象 / 无背景；每次只选中一个结构式，
 * 调用与导出面板同一套渲染管线写出透明 PNG，并以中文名称命名。
 */
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs/promises';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'vite';

const root = process.cwd();
const installedExe = process.env.VDRAW_EXE || path.join(root, 'release', 'win-unpacked', 'VDraw Studio.exe');
const sourceDoc = process.env.VDRAW_DOC || path.join(root, 'VDraw保存', '有机物.vdraw');
const targetDir = process.env.ORGANIC_EXPORT_DIR || path.join(root, 'artifacts', 'organic-export', '有机结构式');
const reportPath = path.resolve(root, 'artifacts', '有机物.report.json');
const port = 9465;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const log = (...args) => console.log('[organic-export]', ...args);

await fs.access(installedExe);
await fs.access(sourceDoc);
await fs.access(reportPath);
await fs.mkdir(targetDir, { recursive: true });

log('starting vite...');
const server = await createServer({ configFile: 'vite.config.ts', logLevel: 'warn' });
await server.listen();
const url = server.resolvedUrls?.local?.[0];
if (!url) throw new Error('vite dev server 未启动');

const profileDir = path.resolve(os.tmpdir(), `vdraw-organic-export-${Date.now()}`);
const env = { ...process.env, VITE_DEV_SERVER_URL: url };
delete env.ELECTRON_RUN_AS_NODE;
log('spawning installed VDraw', installedExe);
const child = spawn(
  installedExe,
  ['.', `--remote-debugging-port=${port}`, `--user-data-dir=${profileDir}`, '--no-sandbox'],
  { cwd: root, env, stdio: 'inherit', windowsHide: false }
);
child.on('error', (error) => console.error('[organic-export] VDraw spawn error', error));
child.on('exit', (code) => log('VDraw exited', code));

let ws = null;
let nextId = 0;
const pending = new Map();
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    if (!ws) return reject(new Error('CDP 未连接'));
    const id = ++nextId;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`CDP ${method} 超时`));
    }, 60000);
    pending.set(id, {
      resolve: (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      reject: (error) => {
        clearTimeout(timer);
        reject(error);
      }
    });
    ws.send(JSON.stringify({ id, method, params }));
  });

async function connect() {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`VDraw 已退出：${child.exitCode}`);
    try {
      const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = targets.find(
        (target) => target.type === 'page' && String(target.url).includes('5173')
      );
      if (page?.webSocketDebuggerUrl) {
        ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise((resolve, reject) => {
          ws.addEventListener('open', resolve, { once: true });
          ws.addEventListener('error', reject, { once: true });
        });
        ws.addEventListener('message', (event) => {
          const message = JSON.parse(event.data);
          if (!message.id || !pending.has(message.id)) return;
          const { resolve, reject } = pending.get(message.id);
          pending.delete(message.id);
          if (message.error) reject(new Error(message.error.message));
          else resolve(message.result);
        });
        ws.addEventListener('close', () => {
          for (const { reject } of pending.values()) reject(new Error('CDP 已关闭'));
          pending.clear();
        });
        await send('Runtime.enable');
        await send('Page.enable');
        return;
      }
    } catch (error) {
      if (error instanceof Error && error.message.startsWith('VDraw 已退出')) throw error;
    }
    await sleep(400);
  }
  throw new Error('CDP 连接超时');
}

async function evaluate(expression) {
  const result = await send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true
  });
  if (result.exceptionDetails) {
    throw new Error(
      result.exceptionDetails.exception?.description || result.exceptionDetails.text
    );
  }
  return result.result?.value;
}

async function waitFor(expression, description, timeout = 30000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (await evaluate(`Boolean(${expression})`)) return;
    await sleep(250);
  }
  throw new Error(`等待超时：${description}`);
}

/** 从已保存文档与绘制报告重建每个结构式的对象 ID（排除中文名称）。 */
function selectionItems() {
  const saved = JSON.parse(requireJson(sourceDoc)).document;
  const report = JSON.parse(requireJson(reportPath));
  const layer = saved.layers.find((item) => item.name === '有机物结构');
  if (!layer) throw new Error('保存文件中找不到“有机物结构”图层');
  const cellWidth = (saved.page.width - 160) / 4;
  const cellHeight = (saved.page.height - 160) / 3;
  const centerOf = (object) =>
    object.type === 'bond'
      ? { x: (object.start.x + object.end.x) / 2, y: (object.start.y + object.end.y) / 2 }
      : { x: object.position.x, y: object.position.y };
  return report.drawn.layout.map((item) => {
    const cellY = 80 + cellHeight * item.row;
    const ids = layer.objects
      .filter((object) => {
        const point = centerOf(object);
        return (
          point.x >= item.centerX - cellWidth / 2 &&
          point.x <= item.centerX + cellWidth / 2 &&
          point.y >= cellY &&
          point.y <= item.labelTop - 15
        );
      })
      .map((object) => object.id);
    if (ids.length !== item.objects) {
      throw new Error(`${item.name} 选中对象数 ${ids.length} ≠ 绘制记录 ${item.objects}`);
    }
    return { name: item.name, ids };
  });
}

function requireJson(file) {
  // 顶层的 JSON 文件读取；保持函数同步以便 selectionItems 简洁。
  return fsSync.readFileSync(file, 'utf8');
}

import fsSync from 'node:fs';

try {
  await connect();
  await waitFor(`window.vdraw && document.readyState === 'complete'`, '应用就绪');

  log('加载应用模块');
  await evaluate(`(async () => {
    const storeUrl = performance.getEntriesByType('resource')
      .map((entry) => entry.name)
      .find((name) => name.includes('/src/store/useAppStore.ts'))
      ?? '/src/store/useAppStore.ts';
    window.__exportStore = (await import(/* @vite-ignore */ storeUrl)).useAppStore;
    window.__exportSerialize = await import('/src/core/io/serialize.ts');
    return true;
  })()`);

  log('打开已保存画布');
  const opened = await evaluate(`(async () => {
    window.__exportOpenResult = await window.vdraw.file.openPath(${JSON.stringify(sourceDoc)});
    return !window.__exportOpenResult.canceled && Boolean(window.__exportOpenResult.content);
  })()`);
  if (!opened) throw new Error('打开文档失败');
  await evaluate(`(() => {
    const result = window.__exportOpenResult;
    const parsed = window.__exportSerialize.parseDocumentFile(result.content);
    window.__exportStore.getState().loadDocument({ ...parsed.doc, name: '有机物' }, result.path);
    if (parsed.editor) window.__exportStore.getState().applyEditorSnapshot(parsed.editor);
    window.__exportStore.getState().fitToCanvas();
    return true;
  })()`);
  await waitFor(
    `window.__exportStore && window.__exportStore.getState().doc.name === '有机物' && Boolean(document.querySelector('[data-testid="canvas-page"]'))`,
    '画布加载'
  );

  log('打开导出面板并设置 PNG / 选中对象 / 无背景');
  await evaluate(`(() => {
    const menu = document.querySelector('[data-testid="export-menu-button"]');
    if (!menu) throw new Error('找不到导出按钮');
    menu.click();
    return true;
  })()`);
  await waitFor(
    `Boolean(document.querySelector('[data-testid="export-region-entry"]'))`,
    '导出菜单',
    5000
  );
  await evaluate(`(() => {
    const entry = document.querySelector('[data-testid="export-region-entry"]');
    if (!entry) throw new Error('找不到“导出面板…”入口');
    entry.click();
    return true;
  })()`);
  await waitFor(`Boolean(document.querySelector('[data-testid="export-panel"]'))`, '导出面板');

  await evaluate(`(() => {
    const click = (selector) => {
      const element = document.querySelector(selector);
      if (!element) throw new Error('找不到 ' + selector);
      element.click();
    };
    click('[data-testid="export-format-png"]');
    click('[data-testid="export-scope-selection"]');
    const transparent = document.querySelector('.export-panel__toggle');
    if (!transparent) throw new Error('找不到无背景开关');
    if (transparent.getAttribute('aria-pressed') !== 'true') transparent.click();
    return true;
  })()`);
  await sleep(400);
  const panel = await evaluate(`(() => ({
    png: document.querySelector('[data-testid="export-format-png"]').classList.contains('is-active'),
    selection: document.querySelector('[data-testid="export-scope-selection"]').classList.contains('is-active'),
    transparent: document.querySelector('.export-panel__toggle').getAttribute('aria-pressed')
  }))()`);
  if (!panel.png || !panel.selection || panel.transparent !== 'true') {
    throw new Error(`导出面板设置失败：${JSON.stringify(panel)}`);
  }

  const items = selectionItems();
  const summary = [];
  for (const item of items) {
    await evaluate(`(() => {
      window.__exportStore.getState().setSelection(${JSON.stringify(item.ids)});
      return true;
    })()`);
    await sleep(180);
    const hint = await evaluate(
      `document.querySelector('[data-testid="export-scope-hint"]')?.textContent ?? ''`
    );
    if (!hint.includes(`选中 ${item.ids.length} 个对象`)) {
      throw new Error(`${item.name} 选中提示异常：${hint}`);
    }
    const base64 = await evaluate(`(async () => {
      const regionMod = await import('/src/core/io/region.ts');
      const rasterMod = await import('/src/core/io/raster.ts');
      const state = window.__exportStore.getState();
      const ids = ${JSON.stringify(item.ids)};
      const region = regionMod.selectionExportRegion(state.doc, ids);
      if (!region) throw new Error('选区为空');
      return await rasterMod.documentToRasterBase64(state.doc, 'png', {
        scale: 2,
        transparent: true,
        region,
        includeIds: ids,
        hideCharges: state.chemHideCharges
      });
    })()`);
    const buffer = Buffer.from(base64, 'base64');
    const target = path.join(targetDir, `${item.name}.png`);
    await fs.writeFile(target, buffer);
    const info = {
      name: item.name,
      objects: item.ids.length,
      file: target,
      bytes: buffer.length,
      width: buffer.readUInt32BE(16),
      height: buffer.readUInt32BE(20)
    };
    summary.push(info);
    log(`${item.name}: ${info.width}×${info.height}, ${info.bytes} bytes, ${info.objects} objects`);
  }

  await fs.writeFile(
    path.resolve(root, 'artifacts', '有机物-export-report.json'),
    JSON.stringify({ targetDir, panel, summary }, null, 2),
    'utf8'
  );
  console.log(JSON.stringify({ targetDir, panel, summary }, null, 2));
  log(`完成：${summary.length} 个 PNG`);
} catch (error) {
  console.error('[organic-export] 失败：', error);
  process.exitCode = 1;
} finally {
  try {
    await send('Browser.close');
  } catch {
    /* 忽略关闭失败 */
  }
  child.kill();
  if (process.platform === 'win32' && child.pid) {
    spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  }
  await Promise.race([server.close(), sleep(5000)]);
  setTimeout(() => process.exit(process.exitCode ?? 0), 1500).unref();
}
