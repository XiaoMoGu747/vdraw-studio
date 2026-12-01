/**
 * 12 种有机物总表：使用 VDRAW_EXE 指定的 VDraw 可执行文件（默认取本仓库打包产物），
 * 在真实 VDraw 渲染进程里执行 scripts/organic12.draw.js，
 * 校验拓扑/参数，保存到安装目录的 VDraw保存\有机物.vdraw，并导出预览到 artifacts/。
 *
 * 用法：
 *   node scripts/organic12.mjs            # 绘制 + 校验 + 保存
 *   node scripts/organic12.mjs --keep     # 结束后保留窗口（调试）
 */
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs/promises';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'vite';

const root = process.cwd();
const keep = process.argv.includes('--keep');
const port = 9464;
const installedExe = process.env.VDRAW_EXE || path.join(root, 'release', 'win-unpacked', 'VDraw Studio.exe');
const savePath = process.env.VDRAW_DOC || path.join(root, 'VDraw保存', '有机物.vdraw');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const log = (...args) => console.log('[organic12]', ...args);

log('starting vite...');
const server = await createServer({
  configFile: 'vite.config.ts',
  logLevel: 'warn'
});
await server.listen();
const url = server.resolvedUrls?.local?.[0];
if (!url) throw new Error('vite dev server 未启动');
log('vite', url);

await fs.access(installedExe);
await fs.mkdir(path.dirname(savePath), { recursive: true });
const profileDir = path.resolve(os.tmpdir(), `vdraw-organic12-profile-${Date.now()}`);
const env = { ...process.env, VITE_DEV_SERVER_URL: url };
delete env.ELECTRON_RUN_AS_NODE;
log('spawning installed VDraw', installedExe);
const child = spawn(
  installedExe,
  ['.', `--remote-debugging-port=${port}`, `--user-data-dir=${profileDir}`, '--no-sandbox'],
  { cwd: root, env, stdio: 'inherit', windowsHide: false }
);
child.on('error', (error) => console.error('[organic12] VDraw spawn error', error));
child.on('exit', (code) => log('VDraw exited', code));

let ws = null;
let nextId = 0;
const pending = new Map();
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    if (!ws) {
      reject(new Error('CDP 未连接'));
      return;
    }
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
    if (child.exitCode !== null) throw new Error(`electron 已退出：${child.exitCode}`);
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = await response.json();
      const page = targets.find(
        (target) => target.type === 'page' && String(target.url).includes('5173')
      );
      if (page?.webSocketDebuggerUrl) {
        log('target', page.url);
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
      if (error instanceof Error && error.message.startsWith('electron 已退出')) throw error;
      /* 等待 electron 就绪 */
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

async function waitForApp() {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    try {
      const ready = await evaluate(
        `Boolean(window.vdraw) && document.readyState === 'complete'`
      );
      if (ready) {
        log('app ready');
        return;
      }
    } catch {
      /* 页面尚未完成导航 */
    }
    await sleep(400);
  }
  throw new Error('应用未就绪');
}

try {
  await connect();
  await waitForApp();

  const result = await evaluate(`(async () => {
    const storeUrl = performance.getEntriesByType('resource')
      .map((entry) => entry.name)
      .find((name) => name.includes('/src/store/useAppStore.ts'))
      ?? '/src/store/useAppStore.ts';
    const store = (await import(/* @vite-ignore */ storeUrl)).useAppStore;
    globalThis.__organicStore = store;
    const sheet = await import('/scripts/organic12.draw.js?t=' + Date.now());
    const drawn = sheet.drawSheet();
    const report = sheet.inspectSheet();
    const svgMod = await import('/src/core/io/svg.ts');
    const rasterMod = await import('/src/core/io/raster.ts');
    const serMod = await import('/src/core/io/serialize.ts');
    const doc = store.getState().doc;
    const content = serMod.serializeDocument(doc);
    const saved = await window.vdraw.file.saveDocument({
      content,
      path: ${JSON.stringify(savePath)},
      suggestedName: '有机物',
      forceDialog: false
    });
    if (!saved || saved.canceled || !saved.path) throw new Error('VDraw 保存失败');
    store.getState().markSaved(saved.path, '有机物');
    return {
      drawn,
      report,
      saved,
      svg: svgMod.documentToSvgString(doc),
      png: await rasterMod.documentToPngBase64(doc, 1, false),
      vdraw: content,
      viewport: store.getState().viewport
    };
  })()`);
  log('drawn and saved', result.saved.path);

  const failed = result.drawn.validation.filter((item) => !item.ok);
  if (failed.length > 0) {
    throw new Error(`结构校验失败：${failed.map((item) => `${item.name} ${item.problems.join(';')}`).join(' | ')}`);
  }
  if (!result.drawn.fit.ok) {
    throw new Error(`布局校验失败：${JSON.stringify(result.drawn.fit)}`);
  }
  const expected = { bondLength: 91, bondWidth: 9, bondSpacing: 20, ringBondSpacing: 20, atomSize: 55, saltDistance: 50 };
  for (const [key, value] of Object.entries(expected)) {
    if (result.report.chemParams[key] !== value) {
      throw new Error(`参数 ${key} 期望 ${value}，实际 ${result.report.chemParams[key]}`);
    }
  }
  if (result.report.docName !== '有机物' || result.report.page.width !== 3840 || result.report.page.height !== 2160) {
    throw new Error(`画布信息不符：${JSON.stringify({ name: result.report.docName, page: result.report.page })}`);
  }

  await sleep(700);
  const screenshot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  const outDir = path.resolve(root, 'artifacts');
  await fs.mkdir(outDir, { recursive: true });
  const stem = '有机物';
  await fs.writeFile(path.join(outDir, `${stem}.svg`), result.svg, 'utf8');
  await fs.writeFile(path.join(outDir, `${stem}.png`), Buffer.from(result.png, 'base64'));
  await fs.writeFile(path.join(outDir, `${stem}.vdraw`), result.vdraw, 'utf8');
  await fs.writeFile(path.join(outDir, `${stem}-screen.png`), Buffer.from(screenshot.data, 'base64'));
  await fs.writeFile(
    path.join(outDir, `${stem}.report.json`),
    JSON.stringify(
      { drawn: result.drawn, report: result.report, saved: result.saved },
      null,
      2
    ),
    'utf8'
  );

  console.log(JSON.stringify({ report: result.report, fit: result.drawn.fit, saved: result.saved }, null, 2));
  console.log(`[organic12] 已保存 ${result.saved.path}`);
  console.log(`[organic12] 已导出 artifacts/${stem}.vdraw|svg|png|screen.png|report.json`);
  console.log(`[organic12] 窗口缩放 ${(result.viewport.zoom * 100).toFixed(1)}%`);

  if (keep) {
    console.log('[organic12] --keep：保持窗口 120s');
    await sleep(120000);
  }
} catch (error) {
  console.error('[organic12] 失败：', error);
  process.exitCode = 1;
} finally {
  try {
    await send('Browser.close');
  } catch {
    /* 忽略关闭失败 */
  }
  child.kill();
  if (process.platform === 'win32' && child.pid) {
    // Windows 下主进程退出后渲染进程可能残留，按进程树清理。
    spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  }
  await Promise.race([server.close(), sleep(5000)]);
  setTimeout(() => process.exit(process.exitCode ?? 0), 1500).unref();
}
