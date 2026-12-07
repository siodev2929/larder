// larder 빌드: Nunjucks 렌더 + CSS·JS 합치기 + 자산 복사 → dist/
// 사용: node build.mjs          한 번 빌드
//       node build.mjs --watch  빌드 후 서버(serve.mjs)를 띄우고, 파일이 바뀌면 다시 빌드
//
// 규칙 요약 (자세한 것은 README.md)
// - src/pages/*.njk          → dist/<같은 이름>.html  (이름이 _ 로 시작하는 파일은 건너뜀)
//     한 장짜리도 front-matter 에 output: index.html 처럼 적으면 그 이름으로 나옴 (상품 목록 products.njk → index.html)
// - 틀 하나로 여러 장 만들기  → .njk 맨 위 front-matter (--- 사이)
//     each: products            데이터 경로(전역 변수 이름, 점 표기 가능)
//     as: product               틀 안에서 한 건을 부를 이름
//     output: product-{id}.html 파일 이름. {필드} 자리에 그 건의 값이 들어감
//   또는 쪽 나누기
//     paginate: notices         데이터 경로
//     perPage: 10
//     output: notices.html      1쪽 파일 이름
//     outputPaged: notices-{n}.html  2쪽부터의 파일 이름
//   틀 안에서는 pagination = { items, page, pageCount, pages:[{n, href, current}], prev, next, total }
// - src/data/*.json          → 파일 이름이 그대로 전역 변수 (products.json → products)
// - ../photos/credits.json   → 전역 변수 credits (없으면 빈 배열)
// - src/css                  → tokens → base → layout → components/* → pages/* 순서로 dist/css/style.css
// - src/js/*.js              → 이름순으로 합쳐 dist/js/shop.js (파일마다 즉시 실행 함수로 감쌈)
// - src/assets/**            → dist/assets/**
// - ../photos/p*.jpg         → dist/assets/photos/ + 600×750 판(-600.jpg, sips)

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import nunjucks from 'nunjucks';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');
const PHOTOS_SRC = process.env.PHOTOS_DIR ? path.resolve(process.env.PHOTOS_DIR) : path.resolve(ROOT, '..', 'photos'); // 시험용으로 PHOTOS_DIR 로 바꿀 수 있음
const FONT_PKG = path.join(ROOT, 'node_modules', '@fontsource', 'ibm-plex-sans-kr');
const FONT_WEIGHTS = [400, 500, 600];

const read = (p) => fs.readFileSync(p, 'utf8');
const exists = (p) => fs.existsSync(p);
const mkdir = (p) => fs.mkdirSync(p, { recursive: true });
const list = (dir, re) => (exists(dir) ? fs.readdirSync(dir).filter((f) => re.test(f)).sort() : []);

// ---------- 데이터 ----------
function readJson(file, fallback) {
  if (!exists(file)) return fallback;
  const text = read(file).trim();
  if (!text) return fallback;
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new Error(`${path.relative(ROOT, file)}: JSON 형식 오류 (${err.message})`);
  }
}

function normalizeCredits(raw) {
  const arr = Array.isArray(raw) ? raw : Array.isArray(raw?.photos) ? raw.photos : [];
  return arr
    .filter((c) => c && typeof c === 'object')
    .map((c) => ({
      file: c.file || c.filename || c.name || '',
      title: c.title || c.originalTitle || c.file || '',
      url: c.url || c.sourceUrl || c.source || c.pageUrl || c.commons || '',
      author: c.author || c.artist || c.creator || '',
      license: c.license || c.licenseName || '',
      licenseUrl: c.licenseUrl || c.license_url || c.licenseURL || '',
    }));
}

function loadData() {
  const data = {};
  for (const f of list(path.join(SRC, 'data'), /\.json$/)) {
    data[path.basename(f, '.json')] = readJson(path.join(SRC, 'data', f), null);
  }
  data.credits = normalizeCredits(readJson(path.join(PHOTOS_SRC, 'credits.json'), []));
  data.tokens = parseTokens();
  data.build = { date: formatDate(new Date()) };
  return data;
}

// tokens.css 의 첫 :root 를 읽어 가이드 화면에 넘김 → 가이드의 토큰 표가 CSS와 늘 같다.
// 결과: { color: [{ name, value, comment }], text: [...], leading: {...}, space: [...], motion: [...](이징·시간), move: [...](움직임 크기) }
function parseTokens() {
  const file = path.join(SRC, 'css', 'tokens.css');
  const out = { color: [], text: [], leading: {}, space: [], motion: [], move: [] };
  if (!exists(file)) return out;
  const block = read(file).match(/:root\s*\{([\s\S]*?)\n\}/);
  if (!block) return out;
  for (const m of block[1].matchAll(/--([\w-]+)\s*:\s*([^;]+);\s*(?:\/\*\s*(.*?)\s*\*\/)?/g)) {
    const [, name, value, comment = ''] = m;
    const item = { name: `--${name}`, value: value.trim(), comment };
    if (name.startsWith('color-')) out.color.push(item);
    else if (/^text-(xs|sm|md|lg|xl|2xl)$/.test(name)) out.text.push(item);
    else if (name.startsWith('leading-')) out.leading[name.replace('leading-', '')] = value.trim();
    else if (/^space-\d+$/.test(name)) out.space.push(item);
    else if (/^(ease-|dur$|dur-)/.test(name)) out.motion.push(item);
    else if (/^press-scale|-from$/.test(name)) out.move.push(item);
  }
  return out;
}

// ---------- 필터 ----------
function formatDate(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`;
}

function makeEnv() {
  const env = new nunjucks.Environment(new nunjucks.FileSystemLoader(SRC, { noCache: true }), {
    autoescape: true,
    trimBlocks: true,
    lstripBlocks: true,
    throwOnUndefined: false,
  });
  // 12000 → "12,000"
  env.addFilter('num', (n) => Number(n || 0).toLocaleString('ko-KR'));
  // 12000 → "12,000원"
  env.addFilter('won', (n) => `${Number(n || 0).toLocaleString('ko-KR')}원`);
  // "2026-11-20" → "2026.11.20" (이미 점 표기면 그대로)
  env.addFilter('dotdate', (s) => String(s || '').replace(/-/g, '.'));
  // "p01-rice-bowl.jpg" → "p01-rice-bowl-600.jpg"
  env.addFilter('photo600', (s) => String(s || '').replace(/\.jpg$/i, '-600.jpg'));
  // 사진 경로 (dist 기준 상대 경로)
  env.addFilter('photo', (s) => `assets/photos/${s}`);
  // 배열에서 키 값이 같은 첫 건
  env.addFilter('findBy', (arr, key, val) => (arr || []).find((x) => x && x[key] === val));
  // 배열에서 키 값이 같은 건 모두 / 다른 건 모두
  env.addFilter('whereEq', (arr, key, val) => (arr || []).filter((x) => x && x[key] === val));
  env.addFilter('whereNot', (arr, key, val) => (arr || []).filter((x) => x && x[key] !== val));
  // 객체를 HTML 속성 문자열로 ({ "data-x": 1, hidden: true } → ' data-x="1" hidden')
  env.addFilter('attrs', (obj) => {
    if (!obj) return '';
    const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    const out = Object.entries(obj)
      .filter(([, v]) => v !== false && v !== null && v !== undefined)
      .map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${esc(v)}"`))
      .join('');
    return new nunjucks.runtime.SafeString(out);
  });
  // 템플릿 전역 도우미
  env.addGlobal('range1', (n) => Array.from({ length: n }, (_, i) => i + 1));
  return env;
}

// ---------- front-matter ----------
function splitFrontMatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { meta: null, body: text };
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const mm = line.match(/^\s*([A-Za-z][\w-]*)\s*:\s*(.*?)\s*$/);
    if (mm) meta[mm[1]] = /^\d+$/.test(mm[2]) ? Number(mm[2]) : mm[2];
  }
  return { meta, body: text.slice(m[0].length) };
}

const getPath = (obj, dotted) => String(dotted).split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
const fillName = (pattern, item) =>
  pattern.replace(/\{(\w+)\}/g, (_, k) => {
    const v = item?.[k];
    if (v === undefined || v === null || v === '') throw new Error(`파일 이름 "${pattern}"의 {${k}} 값이 없습니다.`);
    return String(v);
  });

// ---------- HTML 정돈 ----------
// 블록 요소는 한 줄에 하나씩 들여쓰고, 안에 블록이 없는 요소는 한 줄로 둔다.
// pre·script·style·textarea 안은 손대지 않는다.
const BLOCK = new Set(
  ('html head body header footer main nav section article aside div p ul ol li dl dt dd table thead tbody tfoot tr th td ' +
    'caption colgroup col form fieldset legend h1 h2 h3 h4 h5 h6 dialog figure figcaption title meta link script style ' +
    'pre blockquote hr noscript details summary template select option optgroup address')
    .split(' ')
);
const VOID = new Set('area base br col embed hr img input link meta source track wbr'.split(' '));
const RAW = new Set(['pre', 'script', 'style', 'textarea']);

function tokenize(html) {
  const tokens = [];
  const re = /<!--[\s\S]*?-->|<!DOCTYPE[^>]*>|<\/?([a-zA-Z][\w-]*)(?:"[^"]*"|'[^']*'|[^'">])*>/g;
  let last = 0;
  let m;
  while ((m = re.exec(html))) {
    if (m.index > last) tokens.push({ type: 'text', value: html.slice(last, m.index) });
    const raw = m[0];
    if (raw.startsWith('<!--')) tokens.push({ type: 'comment', value: raw });
    else if (/^<!DOCTYPE/i.test(raw)) tokens.push({ type: 'doctype', value: raw });
    else {
      const name = m[1].toLowerCase();
      const close = raw.startsWith('</');
      tokens.push({ type: close ? 'close' : 'open', name, value: raw });
      if (!close && RAW.has(name)) {
        const end = html.toLowerCase().indexOf(`</${name}`, re.lastIndex);
        const stop = end === -1 ? html.length : end;
        if (stop > re.lastIndex) tokens.push({ type: 'raw', value: html.slice(re.lastIndex, stop) });
        re.lastIndex = stop;
      }
    }
    last = re.lastIndex;
  }
  if (last < html.length) tokens.push({ type: 'text', value: html.slice(last) });
  return tokens;
}

function prettyHtml(html) {
  const t = tokenize(html);
  const isBlock = (tok) => (tok.type === 'open' || tok.type === 'close') && BLOCK.has(tok.name);
  const out = [];
  let level = 0;
  let line = '';
  const pad = () => '  '.repeat(level);
  const flush = () => {
    const s = line.replace(/\s+/g, ' ').trim();
    if (s) out.push(pad() + s);
    line = '';
  };
  // i 번째 블록 여는 태그가 안에 블록 없이 닫히는지 찾고, 닫는 위치를 돌려준다.
  const inlineEnd = (i) => {
    const name = t[i].name;
    let depth = 0;
    for (let j = i + 1; j < t.length; j++) {
      const tok = t[j];
      if (tok.type === 'raw') continue;
      if (tok.type === 'comment') return -1;
      if (isBlock(tok)) {
        if (tok.type === 'close' && tok.name === name && depth === 0) return j;
        if (tok.type === 'open' && tok.name === name) depth++;
        else if (tok.type === 'close' && tok.name === name) depth--;
        else return -1;
      }
    }
    return -1;
  };
  for (let i = 0; i < t.length; i++) {
    const tok = t[i];
    if (tok.type === 'doctype' || tok.type === 'comment') {
      flush();
      out.push(pad() + tok.value);
      continue;
    }
    if (tok.type === 'raw') {
      // script/style 내용: 앞뒤 빈 줄만 정리하고 그대로 둔다
      if (t[i - 1]?.name === 'pre' || t[i - 1]?.name === 'textarea') {
        line += tok.value;
      } else {
        const body = tok.value.replace(/^\s*\n/, '').replace(/\s+$/, '');
        if (body) {
          flush();
          out.push(body);
        }
      }
      continue;
    }
    if (isBlock(tok)) {
      if (tok.type === 'open') {
        flush();
        if (VOID.has(tok.name)) {
          out.push(pad() + tok.value);
          continue;
        }
        if (tok.name === 'pre' || tok.name === 'textarea') {
          // 닫는 태그까지 한 덩어리로 그대로
          let s = tok.value;
          let j = i + 1;
          for (; j < t.length && !(t[j].type === 'close' && t[j].name === tok.name); j++) s += t[j].value;
          s += t[j] ? t[j].value : '';
          out.push(pad() + s);
          i = j;
          continue;
        }
        const end = inlineEnd(i);
        if (end !== -1) {
          let inner = '';
          for (let j = i + 1; j < end; j++) inner += t[j].value;
          const isScript = tok.name === 'script' || tok.name === 'style';
          if (!isScript) inner = inner.replace(/\s+/g, ' ').trim();
          out.push(pad() + tok.value.replace(/\s+/g, ' ') + inner + t[end].value);
          i = end;
          continue;
        }
        out.push(pad() + tok.value);
        level++;
      } else {
        flush();
        level = Math.max(0, level - 1);
        out.push(pad() + tok.value);
      }
      continue;
    }
    line += tok.value;
  }
  flush();
  return out.join('\n').replace(/\n{3,}/g, '\n\n') + '\n';
}

// ---------- 화면 렌더 ----------
function renderPages(env, data) {
  const pagesDir = path.join(SRC, 'pages');
  const written = [];
  for (const f of list(pagesDir, /^[^_].*\.njk$/)) {
    const file = path.join(pagesDir, f);
    const { meta, body } = splitFrontMatter(read(file));
    const tmpl = nunjucks.compile(body, env, path.join('pages', f));
    const emit = (outName, ctx) => {
      const html = tmpl.render({ ...data, ...ctx, page: { ...(ctx.page || {}), file: outName, source: f } });
      fs.writeFileSync(path.join(DIST, outName), prettyHtml(html));
      written.push(outName);
    };
    if (meta?.each) {
      const items = getPath(data, meta.each);
      if (!Array.isArray(items)) {
        console.warn(`  [건너뜀] ${f}: each 데이터 "${meta.each}"가 배열이 아닙니다.`);
        continue;
      }
      const as = meta.as || 'item';
      items.forEach((item, index) =>
        emit(fillName(meta.output, item), { [as]: item, loopInfo: { index, first: index === 0, last: index === items.length - 1, prev: items[index - 1], next: items[index + 1], total: items.length } })
      );
    } else if (meta?.paginate) {
      const items = getPath(data, meta.paginate);
      const all = Array.isArray(items) ? items : [];
      const per = Number(meta.perPage) || 10;
      const pageCount = Math.max(1, Math.ceil(all.length / per));
      const href = (n) => (n === 1 ? meta.output : fillName(meta.outputPaged, { n }));
      for (let n = 1; n <= pageCount; n++) {
        const pages = Array.from({ length: pageCount }, (_, i) => ({ n: i + 1, href: href(i + 1), current: i + 1 === n }));
        emit(href(n), {
          pagination: {
            items: all.slice((n - 1) * per, n * per),
            all,
            page: n,
            pageCount,
            perPage: per,
            total: all.length,
            pages,
            prev: n > 1 ? pages[n - 2] : null,
            next: n < pageCount ? pages[n] : null,
          },
        });
      }
    } else {
      emit(meta?.output || f.replace(/\.njk$/, '.html'), {});
    }
  }
  return written;
}

// ---------- 글꼴 ----------
// @fontsource 의 글자 범위별 woff2 만 가져오고, @font-face 의 경로를 dist 기준으로 고친다.
// 돌려주는 값: { css, faces: [{ weight, file, ranges: [[from, to], ...] }] }
function buildFonts() {
  if (!exists(FONT_PKG)) {
    console.warn('  [경고] @fontsource/ibm-plex-sans-kr 가 없습니다. npm install 을 먼저 하세요.');
    return { css: '', faces: [] };
  }
  const outDir = path.join(DIST, 'assets', 'fonts');
  mkdir(outDir);
  let css = '';
  const faces = [];
  for (const w of FONT_WEIGHTS) {
    let text = read(path.join(FONT_PKG, `${w}.css`));
    text = text.replace(/src:\s*url\(\.\/files\/([^)]+\.woff2)\)\s*format\('woff2'\)(?:,\s*url\([^)]+\)\s*format\('woff'\))?;\s*unicode-range:\s*([^;]+);/g, (m, file, range) => {
      const from = path.join(FONT_PKG, 'files', file);
      const to = path.join(outDir, file);
      if (!exists(to)) fs.copyFileSync(from, to);
      faces.push({
        weight: w,
        file,
        ranges: range.split(',').map((r) => {
          const [a, b] = r.trim().replace(/^U\+/i, '').split('-');
          return [parseInt(a, 16), parseInt(b || a, 16)];
        }),
      });
      return `src: url(../assets/fonts/${file}) format('woff2');\n  unicode-range: ${range.trim()};`;
    });
    css += text.trim() + '\n';
  }
  return { css: css + fallbackFontCss(), faces };
}

// 대체 글꼴 치수 맞춤: IBM Plex 가 오기 전 첫 그림(대체 글꼴)과 바뀐 뒤의 글자 폭·줄 높이가 거의 같도록
// macOS 의 Apple SD Gothic Neo 를 늘려 쓴다. tokens.css 의 --font-sans 에서 IBM Plex 바로 뒤에 둔다.
// 값은 헤드리스 Chrome 에서 같은 글자를 두 글꼴로 재서 정함(2026-12):
//   한글 폭 IBM/SD = 103.12% (400·500·600 같음), 라틴 폭 = 400 106.49%(본문 섞인 글) / 500 111.98%(NOTICE 같은 대문자 이름표) / 600 108.29%(워드마크 LARDER),
//   IBM 의 위·아래 높이 = 1.09em / 0.41em (줄 간격 0). *-override 는 size-adjust 가 곱해지므로 나눠서 적는다.
// Windows(맑은 고딕)는 재 보지 못해 맞추지 않음: local() 이 없으면 이 글꼴은 건너뛰고 다음 대체 글꼴로 간다.
const FALLBACK_FAMILY = 'IBM Plex Sans KR Fallback';
const FALLBACK_LOCAL = { 400: 'AppleSDGothicNeo-Regular', 500: 'AppleSDGothicNeo-Medium', 600: 'AppleSDGothicNeo-SemiBold' };
const FALLBACK_LATIN = { 400: 106.49, 500: 111.98, 600: 108.29 };
const FALLBACK_HANGUL = 103.12;
const HANGUL_RANGE = 'U+1100-11FF, U+3130-318F, U+A960-A97F, U+AC00-D7A3, U+D7B0-D7FF';
function fallbackFontCss() {
  const face = (w, size, range) => {
    const pct = (v) => `${Math.round((v / size) * 10000) / 100}%`;
    return (
      `@font-face {\n  font-family: '${FALLBACK_FAMILY}';\n  font-style: normal;\n  font-weight: ${w};\n` +
      `  src: local('${FALLBACK_LOCAL[w]}');\n  size-adjust: ${size}%;\n` +
      `  ascent-override: ${pct(109)};\n  descent-override: ${pct(41)};\n  line-gap-override: 0%;\n` +
      (range ? `  unicode-range: ${range};\n` : '') +
      '}\n'
    );
  };
  let css = '\n/* 대체 글꼴 치수 맞춤 (build.mjs 의 fallbackFontCss) — 라틴(전체 범위) 뒤에 한글 범위를 두어 한글은 한글 값이 쓰인다 */\n';
  for (const w of FONT_WEIGHTS) css += face(w, FALLBACK_LATIN[w]) + face(w, FALLBACK_HANGUL, HANGUL_RANGE);
  return css;
}

// 헤더 글자가 들어 있는 글자 범위 woff2 를 골라 <link rel="preload"> 로 먼저 받는다(head.njk 의 fontPreload).
// 헤더 글자: 워드마크(site.name, 600) / 분류 메뉴(전체 + site.categories) · NOTICE (500). header.njk 와 맞춘다.
// 글자를 많이 덮는 파일부터 최대 FONT_PRELOAD_MAX 개. 나머지 글자는 대체 글꼴 치수 맞춤이 받친다.
const FONT_PRELOAD_MAX = 6;
function pickPreloadFonts(faces, site) {
  if (!faces.length || !site) return [];
  const wants = [
    [600, String(site.name || '')],
    [500, ['전체', ...(site.categories || []), 'NOTICE'].join('')],
  ];
  const hits = new Map();
  for (const [w, text] of wants) {
    for (const ch of new Set(text.replace(/\s/g, ''))) {
      const cp = ch.codePointAt(0);
      const f = faces.find((x) => x.weight === w && x.ranges.some(([a, b]) => cp >= a && cp <= b));
      if (f) hits.set(f.file, (hits.get(f.file) || 0) + 1);
    }
  }
  return [...hits.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, FONT_PRELOAD_MAX)
    .map(([file]) => file);
}

// ---------- CSS ----------
function buildCss(fontCss) {
  const dir = path.join(SRC, 'css');
  const order = [
    ...['tokens.css', 'base.css', 'layout.css'].filter((f) => exists(path.join(dir, f))),
    ...list(path.join(dir, 'components'), /\.css$/).map((f) => `components/${f}`),
    ...list(path.join(dir, 'pages'), /\.css$/).map((f) => `pages/${f}`),
  ];
  let out = '/* larder style.css: src/css 아래 파일을 합친 결과입니다. 각 덩어리 위의 주석이 원본 파일입니다. */\n\n';
  if (fontCss) out += `/* ===== @fontsource/ibm-plex-sans-kr (400, 500, 600 · 글자 범위별 woff2) ===== */\n${fontCss}\n`;
  for (const f of order) out += `/* ===== src/css/${f} ===== */\n${read(path.join(dir, f)).trim()}\n\n`;
  mkdir(path.join(DIST, 'css'));
  fs.writeFileSync(path.join(DIST, 'css', 'style.css'), out);
  return order.length;
}

// ---------- JS ----------
function buildJs() {
  const dir = path.join(SRC, 'js');
  const files = list(dir, /\.js$/);
  let out = '/* larder shop.js: src/js 아래 파일을 이름순으로 합친 결과입니다. 의존성 없음. */\n';
  for (const f of files) {
    out += `\n/* ===== src/js/${f} ===== */\n(function () {\n${read(path.join(dir, f)).trim()}\n})();\n`;
  }
  mkdir(path.join(DIST, 'js'));
  fs.writeFileSync(path.join(DIST, 'js', 'shop.js'), out);
  return files.length;
}

// ---------- 자산 ----------
function copyDir(from, to) {
  if (!exists(from)) return;
  mkdir(to);
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const a = path.join(from, e.name);
    const b = path.join(to, e.name);
    if (e.isDirectory()) copyDir(a, b);
    else fs.copyFileSync(a, b);
  }
}

function buildPhotos() {
  const outDir = path.join(DIST, 'assets', 'photos');
  mkdir(outDir);
  const sources = list(PHOTOS_SRC, /^p.*\.jpg$/i).filter((f) => !/-600\.jpg$/i.test(f));
  const keep = new Set();
  let made = 0;
  let failed = 0;
  for (const f of sources) {
    const from = path.join(PHOTOS_SRC, f);
    const to = path.join(outDir, f);
    const small = path.join(outDir, f.replace(/\.jpg$/i, '-600.jpg'));
    keep.add(path.basename(to));
    keep.add(path.basename(small));
    const srcTime = fs.statSync(from).mtimeMs;
    if (!exists(to) || fs.statSync(to).mtimeMs < srcTime) fs.copyFileSync(from, to);
    if (!exists(small) || fs.statSync(small).mtimeMs < srcTime) {
      try {
        execFileSync('sips', ['-z', '750', '600', from, '--out', small], { stdio: 'ignore' });
        made++;
      } catch {
        failed++;
      }
    }
  }
  // 원본에서 사라진 사진은 dist에서도 지운다
  for (const f of fs.readdirSync(outDir)) if (!keep.has(f)) fs.rmSync(path.join(outDir, f));
  return { count: sources.length, made, failed };
}

// ---------- 빌드 ----------
export function build() {
  const t0 = Date.now();
  mkdir(DIST);
  // 사진·글꼴 폴더는 다시 만들지 않도록 남기고 나머지는 지운다
  for (const e of fs.readdirSync(DIST, { withFileTypes: true })) {
    if (e.name === 'assets') continue;
    fs.rmSync(path.join(DIST, e.name), { recursive: true, force: true });
  }
  for (const e of exists(path.join(DIST, 'assets')) ? fs.readdirSync(path.join(DIST, 'assets')) : []) {
    if (e === 'photos' || e === 'fonts') continue;
    fs.rmSync(path.join(DIST, 'assets', e), { recursive: true, force: true });
  }
  copyDir(path.join(SRC, 'assets'), path.join(DIST, 'assets'));
  const photos = buildPhotos();
  const fonts = buildFonts();
  const cssCount = buildCss(fonts.css);
  const jsCount = buildJs();
  const data = loadData();
  data.fontPreload = pickPreloadFonts(fonts.faces, data.site);
  const env = makeEnv();
  const pages = renderPages(env, data);
  console.log(
    `빌드 완료 ${Date.now() - t0}ms · 화면 ${pages.length}장 · CSS ${cssCount}개 · JS ${jsCount}개 · 사진 ${photos.count}장 · 글꼴 미리 받기 ${data.fontPreload.length}개` +
      (photos.made ? ` (600판 ${photos.made}장 새로 만듦)` : '') +
      (photos.failed ? ` · 600판 실패 ${photos.failed}장` : '')
  );
  return pages;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    build();
  } catch (err) {
    console.error('빌드 실패:', err.message);
    if (!process.argv.includes('--watch')) process.exit(1);
  }
  if (process.argv.includes('--watch')) {
    const { start } = await import('./serve.mjs');
    start();
    let timer = null;
    const rebuild = (why) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        console.log(`바뀜: ${why}`);
        try {
          build();
        } catch (err) {
          console.error('빌드 실패:', err.message);
        }
      }, 150);
    };
    fs.watch(SRC, { recursive: true }, (_, name) => rebuild(`src/${name}`));
    if (exists(PHOTOS_SRC)) fs.watch(PHOTOS_SRC, (_, name) => rebuild(`photos/${name}`));
  }
}
