// 结构工作室 · 放在主程序里（研究线第 04 步、目录）时的回归测试：node --test incubator/structure-studio/
// 主程序打开第 04 步时推两次语言（app/line.js，隔 1.5 秒）。开场时结构算完就进演示，平面底图 planBase 要到退出演示才画；
// 原来第二次推语言落在这段时间里，就会把卡片全部重画、缩略图从空的底图上截图而报 drawImage 错（2026-12-12）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('index.html', import.meta.url), 'utf8');

test('card thumbnails wait for the plan base: none is cut from it while it is still empty', () => {
  assert.match(html, /const step = \(\) => \{ if \(i >= imgs\.length \|\| imgs\[0\]\.parentNode !== host \|\| F !== F0 \|\| DEMO\.on\) return; if \(!planBase\) \{ setTimeout\(step, 250\); return; \}/, 'the thumbnail loop waits while planBase is empty');
  assert.ok(/function thumb\(c\)[\s\S]{0,600}drawImage\(planBase/.test(html) && /function overviewThumb\(\)[^\n]*planBase/.test(html), 'both thumbnails are cut from the plan base, so one guard covers them');
  // the base is drawn, and the cards built again, wherever the plan is shown after the opening
  assert.match(html, /function demoExit[\s\S]{0,1500}?makePlanBase\(\);(\s*\/\*[^*]*\*\/)?\s*buildCards\(\);/, 'leaving the demo draws the base, then the cards');
});

test('a language message from the main app redraws only when the language changes', () => {
  const on = html.match(/window\.addEventListener\('message', e => \{[^\n]*l2100:lang[^\n]*\}\);/);
  assert.ok(on, 'the app listens for l2100:lang');
  assert.match(on[0], /!== LANG\) setLang\(e\.data\.lang\)/, 'the same language again does nothing');
  assert.match(html, /LANG = \/\^en\/\.test\(lang \|\| ''\) \? 'en' : 'zh'/, 'and it is compared the way setLang reads it');
});
