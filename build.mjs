#!/usr/bin/env node
/*
 * 星河玫瑰 V3 · 构建脚本
 *
 * 源码（index.html / *.js / style.css）→ dist/（压缩、合并、带内容哈希的产物）
 * dist/ 是真正对外发布的目录；源码不需要直接上线。
 *
 *   node build.mjs        # 生成 dist/
 *   node build.mjs --serve  # 生成后起一个本地 8000 端口预览
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';

const root = dirname(fileURLToPath(import.meta.url));
const dist = join(root, 'dist');

const read = (p) => readFileSync(join(root, p), 'utf8');
const hash = (s) => createHash('sha256').update(s).digest('hex').slice(0, 8);
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;

async function minifyJs(contents) {
  const result = await build({
    stdin: { contents, resolveDir: root, loader: 'js', sourcefile: 'bundle.js' },
    bundle: false,
    minify: true,
    target: 'es2020',
    legalComments: 'inline',
    write: false,
    logLevel: 'silent',
  });
  return result.outputFiles[0].text;
}

async function minifyCss(contents) {
  const result = await build({
    stdin: { contents, resolveDir: root, loader: 'css', sourcefile: 'style.css' },
    minify: true,
    target: 'chrome100',
    legalComments: 'inline',
    write: false,
    logLevel: 'silent',
  });
  return result.outputFiles[0].text;
}

const html = read('index.html');
const scriptTags = [...html.matchAll(/[ \t]*<script[^>]*\bsrc="\.\/([^"]+)"[^>]*><\/script>\n?/g)];
const scriptOrder = scriptTags.map((m) => m[1]);
if (scriptOrder.length === 0) throw new Error('index.html 里没找到 <script src="./...">');

// three.js 内容稳定，单独一格，改业务代码时它不变、可继续用旧缓存。
const THREE = 'engine/three.js';
const rest = scriptOrder.filter((f) => f !== THREE);
const appSource = rest
  .map((f) => `/* ---- ${f} ---- */\n${read(f)}`)
  .join('\n;\n');

const threeMin = await minifyJs(read(THREE));
const appMin = await minifyJs(appSource);
// 样式产物放在 dist/assets/ 下，CSS 内的相对资源路径要往上走一层。
const cssMin = (await minifyCss(read('style.css'))).replace(/url\((["']?)art\//g, 'url($1../art/');

const named = [
  { file: `assets/three.${hash(threeMin)}.js`, body: threeMin, raw: read(THREE), type: 'js' },
  { file: `assets/app.${hash(appMin)}.js`, body: appMin, raw: appSource, type: 'js' },
  { file: `assets/style.${hash(cssMin)}.css`, body: cssMin, raw: read('style.css'), type: 'css' },
];

rmSync(dist, { recursive: true, force: true });
mkdirSync(join(dist, 'assets'), { recursive: true });

let outHtml = html.replace(
  /[ \t]*<link rel="stylesheet" href="\.\/style\.css">\n?/,
  `  <link rel="stylesheet" href="./${named[2].file}">\n`,
);
outHtml = outHtml.replace(
  /(?:[ \t]*<script[^>]*\bsrc="\.\/[^"]+"[^>]*><\/script>\n?)+/,
  `  <script defer src="./${named[0].file}"></script>\n  <script defer src="./${named[1].file}"></script>\n`,
);
if (outHtml.includes('src="./app.js"') || outHtml.includes('href="./style.css"')) {
  throw new Error('HTML 引用没有被替换掉，检查 index.html 的标签写法');
}

writeFileSync(join(dist, 'index.html'), outHtml);
for (const item of named) {
  writeFileSync(join(dist, item.file), item.body);
}

// 静态资源 / 字体许可原样带走
cpSync(join(root, 'art'), join(dist, 'art'), { recursive: true });
writeFileSync(join(dist, '.nojekyll'), '');

const rows = [];
const line = (label, raw, body) => {
  rows.push({
    label,
    raw: raw.length,
    min: body.length,
    gz: gzipSync(Buffer.from(body), { level: 9 }).length,
  });
};
line('index.html', html, outHtml);
line(`three.<hash>.js`, read(THREE), threeMin);
line(`app.<hash>.js`, appSource, appMin);
line(`style.<hash>.css`, read('style.css'), cssMin);

const pad = (s, n) => s + ' '.repeat(Math.max(0, n - s.length));
console.log('\n星河玫瑰 V3 · 构建完成 → dist/\n');
console.log(pad('产物', 22) + pad('源码', 12) + pad('压缩后', 12) + 'gzip 传输');
console.log('-'.repeat(58));
for (const r of rows) {
  console.log(pad(r.label, 22) + pad(kb(r.raw), 12) + pad(kb(r.min), 12) + kb(r.gz));
}
const totalGz = rows.reduce((a, r) => a + r.gz, 0) + 161932 + 45048; // 湖面贴图 + 标题字体（原样）
console.log('-'.repeat(58));
console.log(pad('首屏总计（含贴图/字体）', 22) + pad('', 24) + kb(totalGz));
console.log('\n发布：把 dist/ 的内容推到 gh-pages 分支即可（Pages 源设 gh-pages /）。\n');

// 产物里不应该再出现源码文件名，确认没有漏网
for (const f of scriptOrder.concat('style.css')) {
  if (outHtml.includes(`"./${f}"`)) throw new Error(`产物仍在引用源码文件：${f}`);
}

if (process.argv.includes('--serve')) {
  const { createServer } = await import('node:http');
  const { extname } = await import('node:path');
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff': 'font/woff', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
  createServer((req, res) => {
    const path = join(dist, decodeURIComponent(req.url.split('?')[0]));
    const file = existsSync(path) && !path.endsWith('/') ? path : join(dist, 'index.html');
    res.setHeader('content-type', types[extname(file)] || 'application/octet-stream');
    res.end(readFileSync(file));
  }).listen(8000, () => console.log('预览：http://127.0.0.1:8000/\n'));
}
