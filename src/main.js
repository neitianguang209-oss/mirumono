// みるもの。下のボタンは 視聴中・今週・気になる・見た・作品。設定は右上の歯車
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { html, takeKeyFromUrl, getKey, lsGet, lsSet, today, daysBetween } from './core.js';
import { Icon } from './icons.js';
import { EntameTab, entameExport } from './entame/index.js';
import * as store from './entame/store.js';
import { urgent } from './entame/logic.js';

const TABS = [
  { id: 'watching', label: '視聴中', icon: 'play' },
  { id: 'week', label: '今週', icon: 'flag' },
  { id: 'want', label: '気になる', icon: 'heart' },
  { id: 'watched', label: '見た', icon: 'done' },
  { id: 'works', label: '作品', icon: 'film' },
];
const THEMES = [['', '端末に合わせる'], ['light', 'ライト'], ['dark', 'ダーク']];

takeKeyFromUrl();
function applyTheme(v) {
  document.documentElement.dataset.theme = v;
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
    const dark = v ? v === 'dark' : m.media.includes('dark');
    m.content = dark ? '#17131a' : '#fbf0ef';
  });
}
applyTheme(lsGet('mirumono:theme') || '');

// #/watching などは下のボタンの画面。#/month と #/cal は「作品」の下の画面
const parse = () => {
  const [, a] = location.hash.split('/');
  if (a === 'settings') return { view: 'settings' };
  if (a === 'month' || a === 'cal') return { view: 'works', page: a };
  return { view: TABS.some((x) => x.id === a) ? a : 'watching' };
};

function KeyGate({ onDone }) {
  const open = async () => { if (await window.Aikotoba?.ask({ app: 'みるもの' })) onDone(); };
  useEffect(() => { open(); }, []);
  return html`<div class="card gate"><h2>合言葉を入れてください</h2>
    <p class="muted">どのアプリも同じ合言葉です。この端末で1回入れると覚えておきます。</p>
    <button class="btn primary" onClick=${open}>合言葉を入れる</button></div>`;
}

function Settings() {
  const [theme, setTheme] = useState(lsGet('mirumono:theme') || '');
  const pickTheme = (v) => { setTheme(v); lsSet('mirumono:theme', v || null); applyTheme(v); };
  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(entameExport(), null, 1)], { type: 'application/json' }));
    a.download = `mirumono-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  return html`<div class="page">
    <header class="top"><a class="back" href="#/watching">‹ 戻る</a><h1>設定<small>みるもの</small></h1></header>
    <section class="card"><h3><span class="dot"></span>明るさ</h3><div class="chips wrap">${THEMES.map(([v, l]) => html`<button key=${v} class=${'chip' + (theme === v ? ' on' : '')} aria-pressed=${theme === v} onClick=${() => pickTheme(v)}>${l}</button>`)}</div></section>
    <section class="card"><h3><span class="dot"></span>通知</h3><p class="muted">配信終了が近い作品の朝の通知は進捗管理から届きます。オン・オフは「進捗管理」の設定で変えられます。</p></section>
    <section class="card"><h3><span class="dot"></span>データの書き出し</h3><p class="muted">この端末にある控えをファイルにします。</p><button class="btn" onClick=${download}>JSONで書き出す</button></section>
    <section class="card"><h3><span class="dot"></span>合言葉</h3><p class="muted">どのアプリも同じ合言葉です。端末の取り消しは「進捗管理」の設定でできます。</p>
      <button class="btn" onClick=${() => window.Aikotoba?.relogin({ app: 'みるもの' })}>合言葉を入れ直す</button></section>
    <section class="card"><h3><span class="dot"></span>ほかのアプリ</h3>
      <a class="mini" href="../hub/"><span class="grow ttl">進捗管理(ToDo・買い物・掃除)</span></a>
      <a class="mini" href="../manabi/"><span class="grow ttl">まなび(勉強)</span></a></section>
  </div>`;
}

function App() {
  const [route, setRoute] = useState(parse);
  const [hasKey, setHasKey] = useState(!!getKey());
  const [s, setS] = useState(store.getState);
  useEffect(() => {
    const f = () => { setRoute(parse()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', f);
    const un = store.subscribe(setS);
    return () => { window.removeEventListener('hashchange', f); un(); };
  }, []);
  useEffect(() => { if (hasKey) store.load(); }, [hasKey]);
  const t = today();
  const ends = urgent(s.works, s.plans || [], t).filter((u) => daysBetween(t, u.until) <= 3).length;
  return html`<div class="shell">
    <main class="main">
      ${!hasKey ? html`<${KeyGate} onDone=${() => setHasKey(true)} />`
        : route.view === 'settings' ? html`<${Settings} />`
        : html`<${EntameTab} view=${route.view} page=${route.page || ''} />`}
      <div class="bottom-space"></div>
    </main>
    <nav class="tabbar">${TABS.map((x) => html`<a key=${x.id} href=${'#/' + x.id} class=${route.view === x.id ? 'on' : ''} style=${{ '--tabc': 'var(--c-entame)' }} aria-current=${route.view === x.id ? 'page' : null}>
      <span class="pill"><${Icon} name=${x.icon} /></span>${x.label}
      ${x.id === 'works' && ends > 0 && html`<span class="badge soon" aria-label=${`配信終了が近い ${ends}件`}>${ends}</span>`}</a>`)}</nav>
  </div>`;
}

createRoot(document.getElementById('root')).render(html`<${App} />`);

if ('serviceWorker' in navigator && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
