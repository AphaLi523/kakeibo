// どちらのデザインで開くかを決めて、画面を組み立てる。記録と計算(app.js)はどちらも同じもの
(() => {
  let old = false; try { old = localStorage.getItem('kakeibo-design') === 'old'; } catch { /* 読めなければ新しい方 */ }
  const color = old ? ['#f2f5f8', '#0f1419'] : ['#f6f8fb', '#0e141b'];
  document.querySelectorAll('meta[name=theme-color]').forEach((m, i) => { m.content = color[i]; });
  const css = document.createElement('link'), js = document.createElement('script');
  css.rel = 'stylesheet'; css.href = old ? 'old.css' : 'style.css'; js.src = old ? 'old.js' : 'new.js';
  css.onload = css.onerror = () => { document.body.append(document.getElementById(old ? 't-old' : 't-new').content, js); };
  document.head.append(css);
})();
