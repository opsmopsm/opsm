// OPSM データベース：daijiten/data.js（hpdata から自動生成）をまとめて検索・閲覧するページ
(function () {
  const D = window.D || {};
  const BASE = (window.DB_CONFIG && window.DB_CONFIG.mediaBase) || '../daijiten/';
  const SONG_PAGE = id => '../daijiten/#song-' + id;
  const STORY_PAGE = k => '../daijiten/#story-' + k;
  const src = p => (!p ? '' : /^https?:/.test(p) ? p : BASE + p);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').toLowerCase().normalize('NFKC').replace(/[ァ-ン]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
  const songs = D.songs || [], byId = {};
  songs.forEach(s => (byId[s.id] = s));
  const songLinks = ids => (ids || []).map(id => byId[id]).filter(Boolean)
    .map(s => `<a class="chip" href="#song/${esc(s.id)}">♪ ${esc(s.t)}</a>`).join('');

  // ---------- 画像素材：全部の画像を1つの一覧に ----------
  const imgs = [], seen = new Set();
  const addImg = (f, cap, group, w, h, full) => {
    if (!f || seen.has(f)) return;
    seen.add(f); imgs.push({ f, cap: cap || '', g: group, w, h, full: full || f });
  };
  (D.gallery || []).forEach(g => addImg(g.f, g.l, g.g, g.w, g.h));
  songs.forEach(s => addImg(s.cov, s.t, 'ジャケット'));
  (D.chars || []).forEach(c => { addImg(c.img, c.n, 'キャラクター'); (c.sheet || []).forEach(f => addImg(f, c.n + '（三面図）', 'キャラシート')); (c.gal || []).forEach(f => addImg(f, c.n, 'キャラクター')); });
  (D.stories || []).forEach(s => { addImg(s.hero, s.t, 'ストーリー'); addImg(s.img2, s.t, 'ストーリー'); });
  (D.vpub || []).concat(D.vwip || []).forEach(v => addImg(v.img, v.t, '動画'));
  (D.activity || []).forEach(a => addImg(a.img, a.t, '活動'));
  (D.ads || []).forEach(a => addImg(a.img, a.t, 'バナー'));

  // ---------- 活動録：活動・沿革・曲・動画を日付順に ----------
  const log = [];
  (D.activity || []).forEach(a => log.push({ d: a.d, c: a.c || '活動', t: a.t, x: a.x, img: a.img, href: a.href && a.href[0] === '#' ? '../daijiten/' + a.href : a.href }));
  (D.history || []).forEach(h => log.push({ d: h.m, c: '沿革', t: h.h, x: h.d, href: h.so ? '#song/' + h.so : null }));
  songs.forEach(s => s.d && log.push({ d: s.d, c: '曲', t: s.t, x: s.note, img: s.cov, href: '#song/' + s.id }));
  (D.vpub || []).forEach(v => log.push({ d: (byId[v.so] || {}).d || '', c: '動画', t: v.t, x: v.d, img: v.img, href: v.url }));
  log.sort((a, b) => String(b.d).localeCompare(String(a.d)));

  const TABS = [
    ['home', 'すべて'], ['log', '活動録'], ['img', '素材集（画像）'], ['lyrics', '歌詞集'], ['cover', 'カバー用歌詞'],
    ['concept', 'コンセプト'], ['omoi', '曲への想い'], ['chara', 'キャラクター'], ['story', 'ストーリー'], ['proj', 'プロジェクト'], ['song', '曲']
  ];
  const $ = id => document.getElementById(id);
  const main = $('main'), q = $('q');
  $('built').textContent = D.built || '';
  $('tabs').innerHTML = TABS.map(([k, n]) => `<a href="#${k}" data-k="${k}">${n}</a>`).join('');

  let imgGroup = '';
  const hit = (text) => { const w = norm(q.value).trim().split(/\s+/).filter(Boolean); if (!w.length) return true; const t = norm(text); return w.every(x => t.includes(x)); };
  const empty = (msg) => `<p class="empty">${msg || 'みつかりませんでした。'}</p>`;
  const thumb = (f, cap, cls, full) => f ? `<img class="${cls || 'th'}" loading="lazy" src="${esc(src(f))}" alt="${esc(cap)}" data-f="${esc(full || f)}" data-cap="${esc(cap)}">` : `<div class="${cls || 'th'} noimg">no image</div>`;

  // ---------- 各ページ ----------
  const V = {};
  V.home = () => {
    const st = D.stats || {};
    const box = (k, n, label) => `<a class="stat" href="#${k}"><b>${n}</b><span>${label}</span></a>`;
    let h = `<section class="stats">${box('song', songs.length, '曲')}${box('img', imgs.length, '画像')}${box('lyrics', songs.filter(s => s.ly).length, '歌詞')}${box('chara', (D.chars || []).length, 'キャラ')}${box('story', (D.stories || []).length, 'ストーリー')}${box('proj', (D.proj || []).length, 'プロジェクト')}${box('log', log.length, '活動の記録')}</section>`;
    if (q.value.trim()) {
      const parts = [['曲', V.song(true)], ['画像', V.img(true)], ['キャラクター', V.chara(true)], ['ストーリー', V.story(true)], ['プロジェクト・用語', V.proj(true) + V.concept(true)], ['活動録', V.log(true)]];
      h += parts.filter(p => p[1] && !p[1].includes('class="empty"')).map(p => `<h2>${p[0]}</h2>${p[1]}`).join('') || empty();
    } else {
      h += `<h2>最近の活動</h2>` + logList(log.slice(0, 12)) + `<p><a class="more" href="#log">活動録をぜんぶ見る →</a></p>`;
      h += `<h2>新しい画像</h2>` + imgGrid(imgs.slice(0, 18)) + `<p><a class="more" href="#img">素材集をぜんぶ見る →</a></p>`;
    }
    return h;
  };
  const logList = (items) => items.length ? `<ol class="log">${items.map(e => `<li>${e.img ? thumb(e.img, e.t, 'lt') : '<span class="lt"></span>'}<div><time>${esc(e.d)}</time> <span class="cat">${esc(e.c)}</span><h3>${e.href ? `<a href="${esc(e.href)}"${/^https?:/.test(e.href) ? ' target="_blank" rel="noopener"' : ''}>${esc(e.t)}</a>` : esc(e.t)}</h3>${e.x ? `<p>${esc(e.x)}</p>` : ''}</div></li>`).join('')}</ol>` : empty();
  V.log = (part) => logList(log.filter(e => hit([e.d, e.c, e.t, e.x].join(' '))).slice(0, part ? 8 : 9999));

  const imgGrid = (list) => list.length ? `<div class="grid">${list.map(i => `<figure>${thumb(i.f, i.cap, 'th', i.full)}<figcaption>${esc(i.cap)}</figcaption></figure>`).join('')}</div>` : empty();
  V.img = (part) => {
    const groups = [...new Set(imgs.map(i => i.g))];
    const list = imgs.filter(i => (!imgGroup || part || i.g === imgGroup) && hit(i.cap + ' ' + i.g));
    if (part) return imgGrid(list.slice(0, 12));
    return `<div class="chips">${['', ...groups].map(g => `<button class="chip${g === imgGroup ? ' on' : ''}" data-g="${esc(g)}">${g || 'ぜんぶ'} <small>${g ? imgs.filter(i => i.g === g).length : imgs.length}</small></button>`).join('')}</div>
      <p class="hint">画像をクリックすると「コピー」「保存」「URLをコピー」ができます。</p>` + imgGrid(list);
  };

  const songRow = (s, extra) => `<article class="row">${thumb(s.cov, s.t, 'st')}<div><h3><a href="#song/${esc(s.id)}">${esc(s.t)}</a></h3><p class="meta">${esc(s.d)}${(s.tags || []).map(t => ` <span class="tag">#${esc(t)}</span>`).join('')}</p>${extra || ''}</div></article>`;
  V.song = (part) => { const l = songs.filter(s => hit([s.t, s.y, s.note, s.ly, (s.tags || []).join(' '), s.d].join(' '))); return l.length ? l.slice(0, part ? 8 : 9999).map(s => songRow(s, s.note ? `<p>${esc(s.note)}</p>` : '')).join('') : empty(); };
  V.lyrics = () => { const l = songs.filter(s => s.ly && hit(s.t + ' ' + s.ly)); return (l.length ? l.map(s => songRow(s, `<details><summary>歌詞をひらく</summary><pre class="ly">${esc(s.ly)}</pre><button class="cp" data-copy="${esc(s.ly)}">歌詞をコピー</button></details>`)).join('') : empty()) + `<p class="hint">歌詞は曲の「歌詞.txt」か投稿フォームの歌詞欄に入れると、ここに増えていきます。</p>`; };
  V.omoi = () => { const l = songs.filter(s => (s.omoi || s.note) && hit(s.t + ' ' + (s.omoi || '') + ' ' + (s.note || ''))); return l.length ? l.map(s => songRow(s, `<blockquote>${esc(s.omoi || s.note)}</blockquote>`)).join('') : empty(); };
  V.cover = () => `<div class="soon"><h2>カバー用歌詞</h2><p>ここは準備中です。カバー用の歌詞は、公開してよいか（自分だけ見られるほうがよいか）を決めてから入れます。</p></div>`;

  const charaCard = (c) => { const i = D.chars.indexOf(c); return `<article class="card" style="--c:${esc(c.c || '#888')}">${thumb(c.img, c.n, 'ci')}<h3><a href="#chara/${i}">${esc(c.n)}</a></h3><p class="meta">${esc(c.w)}${c.grp && c.grp !== c.w ? ' ／ ' + esc(c.grp) : ''}${c.sheet ? ' ／ 三面図あり' : ''}</p><p>${esc(c.d)}</p><div>${c.st ? `<a class="chip" href="#story/${esc(c.st)}">📖 ストーリー</a>` : ''}${songLinks(c.so)}</div></article>`; };
  let charaGrp = '';
  V.chara = (part) => {
    const all = D.chars || [];
    const grps = [...new Set(all.map(c => c.grp).filter(Boolean))];
    const l = all.filter(c => (part || !charaGrp || c.grp === charaGrp) && hit([c.n, c.y, c.w, c.d, c.grp].join(' ')));
    const chips = !part && grps.length ? `<div class="links grp">${['', ...grps].map(g => `<button class="chip${g === charaGrp ? ' on' : ''}" data-grp="${esc(g)}">${g ? esc(g) : 'ぜんぶ'}</button>`).join('')}</div>` : '';
    return chips + (l.length ? `<div class="cards">${l.slice(0, part ? 6 : 999).map(charaCard).join('')}</div>` : empty());
  };
  V.story = (part) => { const l = (D.stories || []).filter(s => hit([s.t, s.en, s.genre, s.lead, (s.body || []).join(' '), (s.chars || []).join(' ')].join(' '))); return l.length ? `<div class="cards">${l.slice(0, part ? 6 : 99).map(s => `<article class="card">${thumb(s.hero, s.t, 'ci')}<h3><a href="#story/${esc(s.k)}">${esc(s.t)}</a></h3><p class="meta">${esc(s.genre)} ${esc(s.since)}</p><p>${esc(s.lead)}</p></article>`).join('')}</div>` : empty(); };
  V.proj = (part) => { const l = (D.proj || []).filter(p => hit(p.t + ' ' + p.k + ' ' + p.d)); return l.length ? `<div class="list">${l.slice(0, part ? 6 : 99).map(p => `<article class="item"><span class="cat">${esc(p.k)}</span><h3>${esc(p.t)}</h3><p>${esc(p.d)}</p></article>`).join('')}</div>` : empty(); };
  V.concept = (part) => {
    const st = (D.stories || []).filter(s => !part && hit(s.t + ' ' + (s.world || []).flat().join(' ') + (s.making || []).join(' ')));
    const gl = (D.gloss || []).filter(g => hit(g.t + ' ' + g.y + ' ' + g.d));
    let h = '';
    if (st.length) h += `<h2>作品の世界観</h2>` + st.map(s => `<article class="item"><h3><a href="#story/${esc(s.k)}">${esc(s.t)}</a></h3>${(s.world || []).map(w => `<p><b>${esc(w[0])}</b>：${esc(w[1])}</p>`).join('')}${(s.making || []).length ? `<p class="meta">できるまで：${s.making.map(esc).join(' ／ ')}</p>` : ''}</article>`).join('');
    if (gl.length) h += (part ? '' : `<h2>OPSM用語集</h2>`) + `<dl class="gloss">${gl.slice(0, part ? 6 : 999).map(g => `<dt>${esc(g.t)} <small>${esc(g.y)}</small></dt><dd>${esc(g.d)}</dd>`).join('')}</dl>`;
    return h || empty();
  };

  // ---------- 1曲・1ストーリーの詳しいページ ----------
  V['song/'] = (id) => {
    const s = byId[id]; if (!s) return empty('その曲はみつかりませんでした。');
    const chars = (D.chars || []).filter(c => (c.so || []).includes(id));
    const vids = (D.vpub || []).filter(v => v.so === id);
    return `<article class="detail">${thumb(s.cov, s.t, 'big')}<div><h2>${esc(s.t)}</h2><p class="meta">${esc(s.y)} ／ ${esc(s.d)}</p>
      ${s.au ? `<audio controls preload="none" src="${esc(src(s.au))}"></audio>` : ''}
      ${s.omoi ? `<h3>曲への想い</h3><blockquote>${esc(s.omoi)}</blockquote>` : ''}
      ${s.note ? `<h3>紹介</h3><blockquote>${esc(s.note)}</blockquote>` : ''}
      <div class="links">${s.suno ? `<a class="chip" target="_blank" rel="noopener" href="${esc(s.suno)}">Suno</a>` : ''}${vids.map(v => `<a class="chip" target="_blank" rel="noopener" href="${esc(v.url)}">▶ ${esc(v.kind || '動画')}</a>`).join('')}${chars.map(c => `<a class="chip" href="#chara/${D.chars.indexOf(c)}">👤 ${esc(c.n)}</a>`).join('')}${s.ser ? `<a class="chip" href="#story/${esc(s.ser)}">📖 ストーリー</a>` : ''}<a class="chip" href="${SONG_PAGE(esc(s.id))}">大辞典のページ</a></div>
      ${s.ly ? `<h3>歌詞</h3><pre class="ly">${esc(s.ly)}</pre><button class="cp" data-copy="${esc(s.ly)}">歌詞をコピー</button>` : ''}</div></article>`;
  };
  V['chara/'] = (i) => {
    const c = (D.chars || [])[+i]; if (!c) return empty('そのキャラはみつかりませんでした。');
    const st = c.st && (D.stories || []).find(x => x.k === c.st);
    return `<article class="detail chara" style="--c:${esc(c.c || '#888')}">${thumb(c.img, c.n, 'big')}<div><h2>${esc(c.n)}</h2><p class="meta">${esc(c.y)}${c.w ? ' ／ ' + esc(c.w) : ''}${c.grp && c.grp !== c.w ? ' ／ ' + esc(c.grp) : ''}</p>
      ${c.d ? `<p>${esc(c.d)}</p>` : ''}
      <div class="links">${st ? `<a class="chip" href="#story/${esc(st.k)}">📖 ${esc(st.t)}</a>` : ''}${songLinks(c.so)}</div>
      <h3>キャラクターシート（三面図）</h3>${(c.sheet || []).length ? `<div class="sheet">${c.sheet.map(f => thumb(f, c.n + '（三面図）', 'sh')).join('')}</div>` : '<p class="meta">まだありません</p>'}
      ${(c.gal || []).length ? `<h3>そのほかの画像</h3>${imgGrid(c.gal.map(f => ({ f, cap: c.n })))}` : ''}</div></article>`;
  };
  V['story/'] = (k) => {
    const s = (D.stories || []).find(x => x.k === k); if (!s) return empty();
    const chars = (D.chars || []).filter(c => c.st === k);
    return `<article class="detail story">${thumb(s.hero, s.t, 'big')}<div><h2>${esc(s.t)}</h2><p class="meta">${esc(s.en)} ／ ${esc(s.genre)} ${esc(s.since)}</p><p class="lead">${esc(s.lead)}</p>${(s.body || []).map(p => `<p>${esc(p)}</p>`).join('')}
      ${(s.world || []).length ? `<h3>世界観</h3>` + s.world.map(w => `<p><b>${esc(w[0])}</b>：${esc(w[1])}</p>`).join('') : ''}
      ${chars.length ? `<h3>キャラクター</h3><div class="links">${chars.map(c => `<a class="chip" href="#chara/${D.chars.indexOf(c)}">👤 ${esc(c.n)}</a>`).join('')}</div>` : ''}
      <div class="links">${songLinks(s.so)}<a class="chip" href="${STORY_PAGE(esc(s.k))}">大辞典のページ</a></div>
      <h3>画像</h3>${imgGrid(imgs.filter(i => i.g === s.t || i.cap === s.t || chars.some(c => c.img === i.f)))}</div></article>`;
  };

  function render() {
    const h = decodeURIComponent((location.hash || '#home').slice(1));
    const m = h.match(/^(song|story|chara)\/(.+)$/);
    const k = m ? m[1] + '/' : (V[h] ? h : 'home');
    document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.k === (m ? m[1] : k)));
    main.innerHTML = m ? V[k](m[2]) : V[k]();
  }
  window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
  let t; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(render, 150); });

  // ---------- 画像のコピー・保存 ----------
  const toast = (msg) => { const el = $('toast'); el.textContent = msg; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (el.hidden = true), 1800); };
  const lb = $('lb'); let cur = null;
  const absUrl = f => new URL(src(f), location.href).href;
  const fileName = (f, cap) => ((cap || 'opsm').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 40) || 'opsm') + '.' + (f.split('.').pop() || 'webp');
  main.addEventListener('click', e => {
    const gb = e.target.closest('button[data-grp]');
    if (gb) { charaGrp = gb.dataset.grp; render(); return; }
    const im = e.target.closest('img[data-f]');
    if (im) {
      cur = { f: im.dataset.f, cap: im.dataset.cap };
      $('lb-img').src = src(cur.f); $('lb-cap').textContent = cur.cap;
      $('lb-dl').href = src(cur.f); $('lb-dl').download = fileName(cur.f, cur.cap); $('lb-open').href = src(cur.f);
      lb.hidden = false; return;
    }
    const g = e.target.closest('[data-g]'); if (g) { imgGroup = g.dataset.g; render(); return; }
    const cp = e.target.closest('[data-copy]'); if (cp) navigator.clipboard.writeText(cp.dataset.copy).then(() => toast('コピーしました'), () => toast('コピーできませんでした'));
  });
  // 別のサイト（R2）の画像は download 属性が効かないので、いったん読み込んでから保存する
  $('lb-dl').addEventListener('click', async e => {
    const url = new URL(src(cur.f), location.href);
    if (url.origin === location.origin) return;
    e.preventDefault();
    try {
      const b = await (await fetch(url, { mode: 'cors' })).blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b); a.download = fileName(cur.f, cur.cap);
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch (err) { window.open(url, '_blank'); }
  });
  $('lb-close').onclick = () => (lb.hidden = true);
  lb.addEventListener('click', e => { if (e.target === lb) lb.hidden = true; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') lb.hidden = true; });
  $('lb-url').onclick = () => navigator.clipboard.writeText(absUrl(cur.f)).then(() => toast('URLをコピーしました'), () => toast('コピーできませんでした'));
  $('lb-copy').onclick = async () => {
    try {
      // クリップボードはPNGしか受け付けないことが多いので、PNGに変換してからコピー
      const png = new Promise((res, rej) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); c.toBlob(b => b ? res(b) : rej(), 'image/png'); }; i.onerror = rej; i.crossOrigin = 'anonymous'; i.src = src(cur.f); });
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
      toast('画像をコピーしました（そのまま貼り付けできます）');
    } catch (err) { toast('このブラウザではコピーできません。「画像を保存」を使ってください'); }
  };

  // ---------- R2 に入れた素材（db/media.json）を足す ----------
  // hpdata/<コーナー>/<作品>/<ファイル> と同じ形で R2 に入っている。一覧用の小さい画像（t）があるものだけ並べる
  const IMG_EXT = /\.(png|jpe?g|webp|gif|avif|jfif|bmp)$/i;
  fetch('media.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(m => {
    if (!m || !m.items) return;
    const add = [];
    m.items.forEach(it => {
      if (!it.t || !IMG_EXT.test(it.k)) return;
      const parts = it.k.split('/');            // hpdata / 02_素材 / 作品 / file
      const corner = (parts[1] || '').replace(/^\d+_/, '').replace(/_[a-z]+$/, '');
      const work = parts.length > 3 ? parts[2].replace(/^\d{6}_/, '') : '';
      const name = parts[parts.length - 1].replace(/\.[^.]+$/, '');
      const f = m.base + it.t;
      if (seen.has(f)) return;
      seen.add(f);
      add.push({ f, full: m.base + it.k, cap: work ? `${work} / ${name}` : name, g: corner || '素材' });
    });
    imgs.unshift(...add);
    render();
  }).catch(() => {});

  render();
})();
