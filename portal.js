(function () {
  'use strict';

  const D = window.D;
  const BASE = 'daijiten/';

  // Prefix media paths from data.js with daijiten/
  (function fixPaths(o) {
    for (const k in o) {
      const v = o[k];
      if (typeof v === 'string' && /^[acghv]\/[^/]+\.(webp|png|jpe?g|mp3|mp4)$/i.test(v)) {
        o[k] = BASE + v;
      } else if (v && typeof v === 'object') {
        fixPaths(v);
      }
    }
  })(D);

  const SECTIONS = [
    { k: 'top',    t: 'トップ',       en: 'HOME',      d: 'ポータル・最新情報' },
    { k: 'music',  t: 'AI音楽',       en: 'MUSIC',     d: '全曲リストと試聴・ペルソナ' },
    { k: 'image',  t: 'AI画像',       en: 'IMAGE',     d: 'ギャラリーと投稿作品' },
    { k: 'video',  t: 'AI動画',       en: 'VIDEO',     d: 'MV・ショート・制作中' },
    { k: 'game',   t: 'AIゲーム',     en: 'GAME',      d: 'ブラウザで遊べる作品' },
    { k: 'chara',  t: 'キャラクター', en: 'CHARACTER', d: 'なかまたちの図鑑' },
    { k: 'story',  t: 'ストーリー',   en: 'STORY',     d: '曲から生まれた物語' },
    { k: 'manga',  t: 'AI漫画',       en: 'MANGA',     d: 'AIで描く漫画企画' },
    { k: 'topics', t: 'トピック',     en: 'TOPICS',    d: '最近のできごと' },
    { k: 'about',  t: 'OPSMとは',     en: 'ABOUT',     d: '自己紹介・沿革・用語集' },
    { k: 'links',  t: 'リンク',       en: 'LINKS',     d: 'Suno・YouTube・アーカイブ' },
  ];

  const GAMES = [
    { t: '満員電車サバイバー', sub: '〜サラリーマン通勤あるある〜', d: '通勤あるあるをミニゲームに。満員電車を生きのびろ！ブラウザですぐ遊べます。', u: 'mansha/', img: 'img/mansha.webp', st: 'あそべる' },
    { t: '紅葉ノ異界', sub: 'Three.jsのドット絵紅葉', d: '紅葉に包まれた異界を360°見わたせるドット絵の3D風景。黄昏・宵・夜で光が移ろいます。', u: 'koyo/', img: 'img/koyo.webp', st: 'あそべる' },
    { t: 'モモンガと光の森', sub: 'モモンガのブラウザゲーム', d: 'OPSMのマスコット・モモンガが光の森を翔けるオリジナルブラウザゲーム。', u: 'momonga/', img: D.chars[0] && D.chars[0].img, st: 'あそべる' },
    { t: 'SKY CITY', sub: 'Three.jsの未来都市', d: 'ブラウザの中に浮かぶ3Dの未来都市。ぐるっと見回して遊べます。', u: 'skycity/', img: null, st: 'あそべる' },
    { t: 'ChordTab', sub: '自作コード譜ツール', d: 'Sunoの曲をギターで弾くために作ったコード譜作成・閲覧ツール。', u: 'https://opsmopsm.github.io/chordtab/', img: null, st: 'ツール' },
    { t: '芽室まちもり大作戦！', sub: 'AIコミソンフェス in 芽室町', d: 'AIコミソンフェス in 芽室町のために制作中のミニゲーム。', u: null, img: null, st: '準備中' },
  ];

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const songById = Object.fromEntries(D.songs.map(s => [s.id, s]));
  const storyByK = Object.fromEntries(D.stories.map(s => [s.k, s]));
  const ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
  const ICON_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>';
  const isExt = h => /^https?:/.test(h || '');
  const tgt = h => isExt(h) ? ' target="_blank" rel="noopener"' : '';
  const app = $('#app');
  const SITE = 'OPSM PORTAL｜おぽのAI創作ポータル';

  function fmtD(d) {
    if (!d) return '';
    const p = d.split('-');
    return p.length === 3 ? `${p[0]}.${p[1]}.${p[2]}` : `${p[0]}.${p[1]}`;
  }
  function hue(s) { let h = 0; for (const c of String(s)) h = (h * 31 + c.codePointAt(0)) % 360; return h; }
  function ph(t) { const h = hue(t); return `<div class="ph" style="background:linear-gradient(135deg,hsl(${h} 38% 30%),hsl(${(h + 50) % 360} 32% 16%))"><span>${esc(t)}</span></div>`; }
  function coverHTML(s, lazy = true) { return s.cov ? `<img src="${s.cov}" alt="" ${lazy ? 'loading="lazy"' : ''}>` : ph(s.t); }
  function playBtn(s, lg = false) { return s.au ? `<button class="play-btn${lg ? ' lg' : ''}" type="button" data-play="${s.id}" aria-label="${esc(s.t)} を試聴">${ICON_PLAY}</button>` : ''; }
  function fixH(h) {
    if (!h) return '';
    return h
      .replace(/^#movie$/, '#video')
      .replace(/^#art$/, '#image')
      .replace(/^#index$/, '#about-glossary')
      .replace(/^#history$/, '#about-history');
  }
  function secCount(k) {
    return {
      music: `${D.songs.length}`,
      image: `${D.gallery.length}`,
      video: `${D.vpub.length + D.vwip.length}`,
      manga: '制作中',
      game: `${GAMES.length}`,
      chara: `${D.chars.length}`,
      story: `${D.stories.length}`,
      about: `${D.stats.months}か月`,
      links: `${D.links.length + 2}`,
      topics: `${D.activity.length}`,
    }[k] || '';
  }

  function charCard(c, i) {
    const pic = c.img
      ? `<img src="${c.img}" alt="${esc(c.n)}" loading="lazy">`
      : `<div class="ini" style="background:${c.c || '#333'}">${esc(c.n[0])}</div>`;
    return `<button type="button" class="ccard" data-char="${i}"><div class="pic">${pic}</div><div><b>${esc(c.n)}</b><small>${esc(c.w)}</small></div><i class="dot" style="background:${c.c || '#888'}"></i></button>`;
  }

  function phead(en, jp, p, crumb) {
    return `<div class="phead"><div class="wrap">${crumb ? `<div class="crumb">${crumb}</div>` : ''}<span class="en">${en}</span><h1>${jp}</h1>${p ? `<p>${p}</p>` : ''}</div></div>`;
  }

  function subTabs(list, on) {
    return `<div class="sub-tabs">${list.map(([h, t]) => `<a href="#${h}" class="${h === on ? 'on' : ''}">${t}</a>`).join('')}</div>`;
  }

  /* =========================================================================
     HEADER, HEADROOM STICKY, MANIFESTO DRAWER, FOOTER, VALUES BAND
     ========================================================================= */
  $('#mainNav').innerHTML = SECTIONS.map(s => `<a href="#${s.k}" data-nav="${s.k}">${s.t}</a>`).join('');
  $('#drawerList').innerHTML = SECTIONS.map(s => `<a href="#${s.k}"><span>${s.t}</span><small>${s.en}</small></a>`).join('')
    + `<a href="daijiten/"><span>OPSM大辞典</span><small>ARCHIVE</small></a>`
    + `<a href="roulette.html"><span>3Dルーレット版</span><small>ROULETTE</small></a>`;

  const manifestoBtn = $('#manifestoBtn');
  const manifestoDrawer = $('#manifestoDrawer');
  manifestoBtn.onclick = () => {
    const open = manifestoDrawer.classList.toggle('open');
    manifestoBtn.setAttribute('aria-expanded', String(open));
  };

  // Headroom-style sticky header (Patagonia style: hide on scroll down, reveal on scroll up)
  let lastScrollY = window.scrollY;
  const siteHeader = $('#siteHeader');
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    siteHeader.classList.toggle('is-scrolled', y > 20);
    if (y > 180 && y > lastScrollY + 6) {
      siteHeader.classList.add('is-hidden');
    } else if (y < lastScrollY - 4 || y <= 80) {
      siteHeader.classList.remove('is-hidden');
    }
    lastScrollY = y;
  }, { passive: true });

  // Global Search
  $('#globalSearchForm').addEventListener('submit', e => {
    e.preventDefault();
    const q = $('#globalSearchInput').value.trim();
    location.hash = q ? '#search-' + encodeURIComponent(q) : '#search';
  });

  // Values Band (Patagonia 5-column black band)
  $('#valuesGrid').innerHTML = [
    {
      icon: '<svg viewBox="0 0 24 24"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
      t: `${D.stats.songs}曲のAI音楽`,
      d: `Sunoで生み出した全${D.stats.songs}曲。うち${D.stats.audio}曲はその場で30秒試聴できます。`,
      h: '#music', l: '全曲を聴く →'
    },
    {
      icon: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-5-5L5 20"/></svg>',
      t: `${D.stats.images}点のAIアート`,
      d: 'ちちぷい・あいぴく投稿作から設定画、ジャケットアートまで収録。',
      h: '#image', l: 'ギャラリーを見る →'
    },
    {
      icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M5 20c0-3.8 3.1-6 7-6s7 2.2 7 6"/></svg>',
      t: `${D.stats.chars}人のキャラクター`,
      d: '曲や企画から生まれた個性豊かな仲間たちのプロフィール図鑑。',
      h: '#chara', l: 'キャラ図鑑へ →'
    },
    {
      icon: '<svg viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5z"/><path d="M8 7h8M8 11h8M8 15h5"/></svg>',
      t: `${D.stats.stories}つの物語世界`,
      d: 'SF・特撮パロディ・バンド・恋シリーズなど広がるオリジナルストーリー。',
      h: '#story', l: '物語を読む →'
    },
    {
      icon: '<svg viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="12" rx="4"/><path d="M6 12h4M8 10v4"/><circle cx="16.5" cy="10.5" r="1"/><circle cx="18.5" cy="12.5" r="1"/></svg>',
      t: '遊べるAIゲーム',
      d: '満員電車サバイバーや3Dドット紅葉など、ブラウザですぐ遊べます。',
      h: '#game', l: 'ゲームで遊ぶ →'
    }
  ].map(v => `<div class="val-item">${v.icon}<b>${v.t}</b><p>${v.d}</p><a href="${v.h}">${v.l}</a></div>`).join('');

  // Footer
  const footerPillsData = [
    ...D.links.filter(l => !/旧サイト/.test(l.n)).map(l => ({ n: l.n + ' ↗', u: l.u })),
    { n: 'OPSM大辞典', u: 'daijiten/' },
    { n: 'ルーレット版', u: 'roulette.html' },
    { n: '旧サイト', u: 'old.html' },
  ];
  $('#footerPills').innerHTML = footerPillsData.map(l => `<a href="${l.u}"${tgt(l.u)}>${esc(l.n)}</a>`).join('');
  $('#footerLinks').innerHTML = SECTIONS.map(s => `<a href="#${s.k}">${s.t}</a>`).join('') + `<a href="#about-history">沿革</a><a href="#about-glossary">用語集</a>`;
  $('#footerStats').textContent = `収録：曲 ${D.stats.songs} ／ 画像 ${D.stats.images} ／ キャラ ${D.stats.chars} ／ ストーリー ${D.stats.stories} ／ 活動 ${D.stats.months}か月（更新 ${D.built.replace(/-/g, '.')}）`;

  /* =========================================================================
     AUDIO PLAYER
     ========================================================================= */
  const audio = $('#audio');
  let queue = D.songs.filter(s => s.au).slice();
  let cur = null;

  function setPP() {
    const playing = cur && !audio.paused;
    $('#ppp').innerHTML = playing ? ICON_PAUSE : ICON_PLAY;
    $$('[data-play]').forEach(b => {
      const on = playing && b.dataset.play === cur.id;
      b.classList.toggle('on', on);
      b.innerHTML = on ? ICON_PAUSE : ICON_PLAY;
    });
  }
  function play(id) {
    const s = songById[id];
    if (!s || !s.au) return;
    if (cur && cur.id === id) {
      audio.paused ? audio.play().catch(() => {}) : audio.pause();
      return;
    }
    cur = s;
    audio.src = s.au;
    audio.play().catch(() => {});
    $('#player').classList.add('show');
    $('#pimg').src = s.cov || '';
    $('#ptitle').textContent = s.t;
    $('#psub').textContent = `試聴30秒 ・ ${fmtD(s.d)}`;
    const su = $('#psuno');
    if (s.suno) { su.href = s.suno; su.style.display = ''; } else { su.style.display = 'none'; }
  }
  function playRandom() {
    const playable = D.songs.filter(s => s.au);
    if (!playable.length) return;
    const pick = playable[Math.floor(Math.random() * playable.length)];
    play(pick.id);
  }
  function step(n) {
    if (!cur) return play(queue[0].id);
    const i = queue.findIndex(s => s.id === cur.id);
    play(queue[(i + n + queue.length) % queue.length].id);
  }
  audio.addEventListener('play', setPP);
  audio.addEventListener('pause', setPP);
  audio.addEventListener('ended', () => step(1));
  audio.addEventListener('timeupdate', () => {
    const p = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
    $('#pprog i').style.width = p + '%';
  });
  $('#ppp').onclick = () => cur ? play(cur.id) : step(0);
  $('#pnext').onclick = () => step(1);
  $('#pprev').onclick = () => step(-1);
  $('#pclose').onclick = () => { audio.pause(); $('#player').classList.remove('show'); };
  $('#pprog').onclick = e => { if (audio.duration) audio.currentTime = (e.offsetX / e.currentTarget.clientWidth) * audio.duration; };
  $('#shufflePlayBtn').onclick = playRandom;
  $('#footerShuffleBtn').onclick = playRandom;
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-play]');
    if (b) { e.preventDefault(); play(b.dataset.play); }
    const sh = e.target.closest('[data-shuffle]');
    if (sh) { e.preventDefault(); playRandom(); }
  });

  /* =========================================================================
     LIGHTBOX, CHARACTER MODAL, DRAWER
     ========================================================================= */
  let lbList = [], lbI = 0;
  function lbShow(i) {
    lbI = (i + lbList.length) % lbList.length;
    const g = lbList[lbI];
    $('#lbi').src = g.f;
    $('#lbi').alt = g.l || '';
    $('#lbc').textContent = `${g.l || g.g}　${lbI + 1} / ${lbList.length}`;
    $('#lb').classList.add('open');
  }
  $('#lbx').onclick = () => $('#lb').classList.remove('open');
  $('#lbp').onclick = () => lbShow(lbI - 1);
  $('#lbn').onclick = () => lbShow(lbI + 1);
  $('#lb').addEventListener('click', e => { if (e.target.id === 'lb') $('#lb').classList.remove('open'); });
  function bindLB(list) { lbList = list; $$('[data-lb]').forEach(b => b.onclick = () => lbShow(+b.dataset.lb)); }

  function openChar(i) {
    const c = D.chars[i];
    if (!c) return;
    const pic = c.img
      ? `<img src="${c.img}" alt="${esc(c.n)}">`
      : `<div class="ini big" style="background:${c.c || '#333'}">${esc(c.n[0])}</div>`;
    const so = c.so.map(id => songById[id]).filter(Boolean)
      .map(s => `<li><a href="#song-${s.id}" data-mclose>♪ ${esc(s.t)}</a></li>`).join('');
    $('#mbox').innerHTML = `<div class="pic">${pic}</div><div class="in"><button class="close" type="button" data-mclose>閉じる</button><span class="chip">${esc(c.w)}</span><h2>${esc(c.n)}</h2><p>${esc(c.d)}</p>${c.st ? `<p><a class="pill-btn black sm" href="#story-${c.st}" data-mclose>ストーリーを読む →</a></p>` : ''}${so ? `<ul class="mlist">${so}</ul>` : ''}</div>`;
    $('#modal').classList.add('open');
  }
  document.addEventListener('click', e => {
    const c = e.target.closest('[data-char]');
    if (c) { openChar(+c.dataset.char); return; }
    if (e.target.closest('[data-mclose]') || e.target.id === 'modal') $('#modal').classList.remove('open');
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      $('#modal').classList.remove('open');
      $('#lb').classList.remove('open');
      $('#drawer').classList.remove('open');
    }
    if ($('#lb').classList.contains('open')) {
      if (e.key === 'ArrowLeft') lbShow(lbI - 1);
      if (e.key === 'ArrowRight') lbShow(lbI + 1);
    }
  });
  $('#menuToggle').onclick = () => $('#drawer').classList.add('open');
  $('#drawerClose').onclick = () => $('#drawer').classList.remove('open');
  $('#drawer').addEventListener('click', e => { if (e.target.id === 'drawer') $('#drawer').classList.remove('open'); });
  $$('#drawerList a').forEach(a => a.addEventListener('click', () => $('#drawer').classList.remove('open')));

  /* =========================================================================
     VIEW: TOP (YAHOO! JAPAN PORTAL × PATAGONIA EDITORIAL)
     ========================================================================= */
  let heroTimer = null;
  let activeTopicTab = '主要';

  const HERO_SLIDES = [
    {
      eyebrow: 'FEATURED STORY & AI READING',
      title: '断腕の継承者ルナ',
      desc: '戦争で右腕を失った少女と、敵の最強兵器「Akuma」の右腕。AI音楽・設定画・AI朗読動画で紡ぐダークSFストーリー。',
      video: storyByK.luna && storyByK.luna.video,
      img: storyByK.luna && storyByK.luna.hero,
      cta1: { t: 'ストーリーを読む', h: '#story-luna' },
      cta2: { t: 'キャラクターを見る', h: '#chara' },
    },
    {
      eyebrow: 'NEW GROUP · ALIEN GIRLS',
      title: 'エイリアンガールズ',
      desc: '地球を潰しに来たのに、地球が好きになってしまった4人組。歌詞欄なしで生み出した宇宙語ボーカル楽曲とビジュアル世界。',
      img: storyByK.alien && storyByK.alien.hero,
      cta1: { t: 'エイリアンガールズを見る', h: '#story-alien' },
      cta2: { t: 'AI音楽を聴く', h: '#music' },
    },
    {
      eyebrow: 'TOKUSATSU PARODY',
      title: 'お相撲戦隊ドスコイジャー！',
      desc: 'おしだせ！世界の平和！小説から始まり、主題歌・OP映像・怪人ヒョロガリーまで広がる全力特撮パロディ。',
      video: storyByK.dosukoi && storyByK.dosukoi.video,
      img: storyByK.dosukoi && storyByK.dosukoi.hero,
      cta1: { t: 'ドスコイジャーを見る', h: '#story-dosukoi' },
      cta2: { t: 'AI動画コーナーへ', h: '#video' },
    },
    {
      eyebrow: 'BROWSER GAMES · PLAY NOW',
      title: '遊べるAIゲーム＆3D空間',
      desc: '満員電車サバイバー、ドット絵3D「紅葉ノ異界」、モモンガと光の森まで。インストール不要で今すぐ遊べます。',
      img: 'img/koyo.webp',
      cta1: { t: 'ゲーム一覧へ', h: '#game' },
      cta2: { t: '紅葉ノ異界をひらく ↗', h: 'koyo/' },
    },
  ];

  function topicTabItems(tab) {
    if (tab === '主要') {
      return {
        items: D.activity.slice(0, 8).map((a, idx) => ({
          badge: idx < 2 ? 'NEW' : a.c,
          isNew: idx < 2,
          title: a.t,
          date: fmtD(a.d),
          href: fixH(a.href) || '#topics',
        })),
        pick: D.ads[0],
      };
    }
    if (tab === '新曲') {
      return {
        items: D.songs.slice(0, 8).map((s, idx) => ({
          badge: idx < 2 ? 'NEW' : (s.au ? '試聴' : '曲'),
          isNew: idx < 2,
          title: s.t,
          date: fmtD(s.d),
          href: `#song-${s.id}`,
        })),
        pick: { k: 'NEW MUSIC', t: D.songs[0].t, s: D.songs[0].note || `全${D.songs.length}曲のSuno楽曲アーカイブ`, img: D.songs[0].cov, href: `#song-${D.songs[0].id}` },
      };
    }
    if (tab === '動画') {
      const allV = [...D.vpub.map(v => ({ ...v, _u: v.url, _b: v.kind })), ...D.vwip.slice(0, 3).map(v => ({ ...v, _u: '#video', _b: v.st }))];
      return {
        items: allV.slice(0, 8).map(v => ({ badge: v._b, isNew: v._b === 'MV', title: v.t, date: '', href: v._u })),
        pick: { k: 'YOUTUBE MV', t: D.vpub[0].t, s: D.vpub[0].d, img: D.vpub[0].img, href: D.vpub[0].url },
      };
    }
    if (tab === 'ゲーム') {
      return {
        items: GAMES.map(g => ({ badge: g.st, isNew: g.st === 'あそべる', title: `${g.t} — ${g.sub}`, date: '', href: g.u || '#game' })),
        pick: { k: 'PLAYABLE GAME', t: GAMES[1].t, s: GAMES[1].d, img: GAMES[1].img, href: GAMES[1].u },
      };
    }
    if (tab === 'ストーリー') {
      return {
        items: D.stories.map(s => ({ badge: s.genre, isNew: false, title: s.t, date: s.since, href: `#story-${s.k}` })),
        pick: { k: 'STORY PICK UP', t: D.stories[1].t, s: D.stories[1].lead, img: D.stories[1].hero, href: `#story-${D.stories[1].k}` },
      };
    }
    // 制作
    return {
      items: D.proj.slice(0, 8).map(p => ({ badge: p.k, isNew: false, title: p.t, date: '', href: '#story' })),
      pick: D.ads[7] || D.ads[0],
    };
  }

  function renderTopicTabContent(tab) {
    const data = topicTabItems(tab);
    const p = data.pick;
    const phref = fixH(p.href || '#top');
    return `
      <ul class="y-list">
        ${data.items.map(it => `<li><span class="y-badge${it.isNew ? ' new' : ''}">${esc(it.badge)}</span><a href="${it.href}"${tgt(it.href)}>${esc(it.title)}</a>${it.date ? `<span class="y-date num">${it.date}</span>` : ''}</li>`).join('')}
      </ul>
      <a class="y-pick-card" href="${phref}"${tgt(phref)}>
        ${p.img ? `<img src="${p.img}" alt="" loading="lazy">` : ''}
        <div class="in"><span class="k">${esc(p.k || 'PICK UP')}</span><b>${esc(p.t)}</b><small>${esc(p.s || '')}</small></div>
      </a>`;
  }

  function viewTop() {
    const playableLatest = D.songs.filter(s => s.cov && s.au).slice(0, 6);
    const storyMix = [];
    // Interleave video cards (Patagonia serif overlay) and story editorial cards (light gray card)
    const maxMix = Math.max(D.vpub.length, D.stories.length);
    for (let i = 0; i < maxMix; i++) {
      if (D.vpub[i]) storyMix.push({ kind: 'vid', item: D.vpub[i] });
      if (D.stories[i]) storyMix.push({ kind: 'st', item: D.stories[i] });
    }

    return `
    <!-- ===== PATAGONIA FULL-BLEED CINEMATIC HERO ===== -->
    <section class="hero" aria-label="注目特集">
      <div class="hero-slides" id="heroSlides">
        ${HERO_SLIDES.map((sl, i) => `
          <div class="hero-slide${i === 0 ? ' active' : ''}" data-slide="${i}">
            ${sl.video
              ? `<video class="hero-media" src="${sl.video}" poster="${sl.img || ''}" autoplay loop muted playsinline></video>`
              : `<img class="hero-media" src="${sl.img}" alt="">`}
            <div class="hero-scrim"></div>
            <div class="wrap hero-inner">
              <div class="hero-copy">
                <span class="hero-eyebrow">${esc(sl.eyebrow)}</span>
                <h1>${esc(sl.title)}</h1>
                <p>${esc(sl.desc)}</p>
                <div class="hero-btns">
                  <a class="pill-btn white" href="${sl.cta1.h}"${tgt(sl.cta1.h)}>${esc(sl.cta1.t)}</a>
                  <a class="pill-btn outline-w" href="${sl.cta2.h}"${tgt(sl.cta2.h)}>${esc(sl.cta2.t)}</a>
                </div>
              </div>
            </div>
          </div>`).join('')}
      </div>
      <div class="hero-dots" id="heroDots">
        ${HERO_SLIDES.map((sl, i) => `<button type="button" class="hero-dot${i === 0 ? ' active' : ''}" data-dot="${i}" aria-label="${esc(sl.title)}"></button>`).join('')}
      </div>
    </section>

    <!-- ===== PATAGONIA QUICK CATEGORY LINK STRIP ===== -->
    <div class="quick-strip">
      <div class="wrap in">
        <a href="#music">全${D.songs.length}曲リスト</a>
        <a href="#music" data-preset="audio">30秒試聴（${D.stats.audio}曲）</a>
        <a href="#music" data-preset="lyrics">歌詞つき楽曲</a>
        <a href="#game">遊べるAIゲーム（${GAMES.length}）</a>
        <a href="#chara">キャラクター図鑑（${D.chars.length}）</a>
        <a href="#story">7つのオリジナル物語</a>
        <a href="#image">AI画像ギャラリー（${D.gallery.length}）</a>
        <a href="https://suno.com/@opsm" target="_blank" rel="noopener">Suno公式 ↗</a>
      </div>
    </div>

    <!-- ===== YAHOO! JAPAN-STYLE 3-COLUMN PORTAL HUB ===== -->
    <section class="portal-section" aria-label="OPSMポータルハブ">
      <div class="wrap portal-grid">
        <!-- Left Column: Service Directory -->
        <aside class="portal-left">
          <div class="p-box">
            <div class="p-box-head"><h2>コーナー一覧</h2></div>
            <ul class="svc-list">
              ${SECTIONS.filter(s => s.k !== 'top').map(s => `<li><a href="#${s.k}"><span>${s.t}</span><span class="cnt num">${secCount(s.k)}</span></a></li>`).join('')}
            </ul>
          </div>
          <div class="p-box">
            <div class="p-box-head"><h2>外部サービス</h2><a class="more" href="#links">一覧</a></div>
            <div class="svc-ext">
              ${D.links.filter(l => !/旧サイト/.test(l.n)).map(l => `<a href="${l.u}" target="_blank" rel="noopener">${esc(l.n)} ↗</a>`).join('')}
              <a href="daijiten/">大辞典</a>
              <a href="roulette.html">ルーレット版</a>
            </div>
          </div>
        </aside>

        <!-- Center Column: Yahoo Topics Tabs + Quick Playable Songs -->
        <div class="portal-center">
          <div class="p-box">
            <div class="y-tabs" id="yTabs" role="tablist">
              ${['主要', '新曲', '動画', 'ゲーム', 'ストーリー', '制作'].map(t => `<button type="button" class="y-tab${t === activeTopicTab ? ' on' : ''}" data-ytab="${t}" role="tab">${t}</button>`).join('')}
            </div>
            <div class="y-topics-body" id="yTopicsBody">
              ${renderTopicTabContent(activeTopicTab)}
            </div>
          </div>

          <div class="p-box">
            <div class="p-box-head">
              <h2>新着・試聴できる曲</h2>
              <a class="more" href="#music">全${D.songs.length}曲を見る →</a>
            </div>
            <div class="song-feed">
              ${playableLatest.map(s => `
                <div class="sf-item">
                  <div class="sf-th">${coverHTML(s)}${playBtn(s)}</div>
                  <div class="sf-info">
                    <a href="#song-${s.id}">${esc(s.t)}</a>
                    <small class="num">${fmtD(s.d)}${s.suno ? ' · Sunoあり' : ''}</small>
                  </div>
                </div>`).join('')}
            </div>
          </div>
        </div>

        <!-- Right Column: OPSM Profile + Quick Play + Game Launcher -->
        <aside class="portal-right">
          <div class="p-box">
            <div class="opsm-card-head">
              <img src="${D.chars[0].img}" alt="OPSMモモンガ">
              <div>
                <b>OPSM（おぽ）</b>
                <small>AIで遊ぶEnjoy勢クリエイター</small>
              </div>
            </div>
            <div class="mini-stats">
              <div><b class="num">${D.stats.songs}</b><small>曲</small></div>
              <div><b class="num">${D.stats.images}</b><small>画像</small></div>
              <div><b class="num">${D.stats.chars}</b><small>キャラ</small></div>
              <div><b class="num">${D.stats.stories}</b><small>物語</small></div>
            </div>
            <button type="button" class="pill-btn black sm" style="width:100%" data-shuffle>▶ きょうの1曲（おまかせ試聴）</button>
          </div>

          <div class="p-box">
            <div class="p-box-head"><h2>いますぐ遊べるゲーム</h2><a class="more" href="#game">すべて</a></div>
            <div class="mini-games">
              ${GAMES.filter(g => g.u).map(g => `<a class="mg-row" href="${g.u}"${tgt(g.u)}><b>${esc(g.t)}</b><span>${esc(g.st)} →</span></a>`).join('')}
            </div>
          </div>
        </aside>
      </div>
    </section>

    <!-- ===== PATAGONIA HORIZONTAL CATEGORY / FEATURE CARDS CAROUSEL ===== -->
    <section class="ed-section">
      <div class="wrap">
        <div class="ed-head">
          <div>
            <h2>注目プロジェクト＆特集</h2>
            <p>OPSMの代表的なシリーズ・アルバム・ショート企画</p>
          </div>
          <a class="more" href="#story">すべての物語・企画</a>
        </div>
        <div class="carousel-wrap">
          <button type="button" class="car-arrow prev" data-car-prev="catCar" aria-label="前へ">‹</button>
          <div class="carousel" id="catCar">
            ${D.ads.map(a => {
              const h = fixH(a.href);
              return `<article class="cat-card">
                <a class="thumb" href="${h}"${tgt(h)}>${a.img ? `<img src="${a.img}" alt="${esc(a.t)}" loading="lazy">` : ph(a.t)}</a>
                <span class="k">${esc(a.k)}</span>
                <h3>${esc(a.t)}</h3>
                <p>${esc(a.s)}</p>
                <div><a class="pill-btn black sm" href="${h}"${tgt(h)}>見る</a></div>
              </article>`;
            }).join('')}
          </div>
          <button type="button" class="car-arrow next" data-car-next="catCar" aria-label="次へ">›</button>
        </div>
      </div>
    </section>

    <!-- ===== PATAGONIA FULL-BLEED FEATURE BANNER (NANO-AIR STYLE) ===== -->
    <section class="feature-banner" aria-label="ロデオフィックス特集">
      <img src="${storyByK.potechi.hero}" alt="ポテチバンド／ロデオフィックス" loading="lazy">
      <div class="in">
        <span class="en">FEATURED ALBUM &amp; BAND PROJECT</span>
        <h2>RODEOFIX — ポテチバンド</h2>
        <p>ポテチ色の8人組が奏でる全16曲のコンセプトアルバム。各メンバーのキャラクター設定画と世界観を一挙公開中。</p>
        <div class="btns">
          <a class="pill-btn white" href="#story-potechi">ストーリーを見る</a>
          <a class="pill-btn white" href="#chara">8人のメンバーを見る</a>
          <a class="pill-btn outline-w" href="#image">設定画ギャラリー</a>
        </div>
      </div>
    </section>

    <!-- ===== PATAGONIA 3-COLUMN WORLD GRID (SPORTS SECTION STYLE) ===== -->
    <section class="ed-section">
      <div class="wrap">
        <div class="ed-head">
          <div>
            <h2>ジャンルから探索する</h2>
            <p>音楽・物語・インタラクティブ作品、3つの入り口</p>
          </div>
        </div>
        <div class="world-grid">
          <div class="world-card">
            <a class="pic" href="#music"><img src="${D.ads[5].img}" alt="AI音楽" loading="lazy"></a>
            <h3>AI音楽を聴く</h3>
            <ul class="world-links">
              <li><a href="#music">全${D.songs.length}曲リスト →</a></li>
              <li><a href="#music" data-preset="audio">30秒試聴できる曲（${D.stats.audio}曲） →</a></li>
              <li><a href="#music" data-preset="lyrics">歌詞つき楽曲 →</a></li>
              <li><a href="#music-persona">歌声ペルソナ（Supekoi / Distortion） →</a></li>
            </ul>
          </div>
          <div class="world-card">
            <a class="pic" href="#story"><img src="${storyByK.alien.hero}" alt="物語とキャラクター" loading="lazy"></a>
            <h3>物語とキャラクター</h3>
            <ul class="world-links">
              <li><a href="#story">7つのオリジナルストーリー →</a></li>
              <li><a href="#chara">全${D.chars.length}人のキャラクター図鑑 →</a></li>
              <li><a href="#image">AI画像ギャラリー（${D.gallery.length}点） →</a></li>
              <li><a href="#manga">AI漫画・ホラー企画 →</a></li>
            </ul>
          </div>
          <div class="world-card">
            <a class="pic" href="#game"><img src="img/mansha.webp" alt="ゲームと動画" loading="lazy"></a>
            <h3>ゲームとAI動画</h3>
            <ul class="world-links">
              <li><a href="#game">遊べるブラウザゲーム（${GAMES.length}本） →</a></li>
              <li><a href="#video">公開中のMV・ショート動画 →</a></li>
              <li><a href="#about-history">活動の沿革タイムライン →</a></li>
              <li><a href="#about-glossary">OPSM用語集 →</a></li>
            </ul>
          </div>
        </div>
      </div>
    </section>

    <!-- ===== PATAGONIA "LATEST STORIES" MIXED CAROUSEL (VIDEO SERIF + GRAY EDITORIAL) ===== -->
    <section class="ed-section alt">
      <div class="wrap">
        <div class="ed-head">
          <div>
            <h2>最新のストーリー＆映像</h2>
            <p>YouTube公開MVと、曲から生まれたオリジナル物語</p>
          </div>
          <a class="more" href="#video">動画コーナーを見る</a>
        </div>
        <div class="carousel-wrap">
          <button type="button" class="car-arrow prev" data-car-prev="storyCar" aria-label="前へ">‹</button>
          <div class="carousel" id="storyCar">
            ${storyMix.map(entry => {
              if (entry.kind === 'vid') {
                const v = entry.item;
                return `<a class="story-card-vid" href="${v.url}" target="_blank" rel="noopener">
                  <img src="${v.img}" alt="${esc(v.t)}" loading="lazy">
                  <div class="in">
                    <h3>${esc(v.t)}</h3>
                    <div class="meta">
                      <span class="pill-btn outline-w sm">見る ↗</span>
                      <span>${esc(v.kind)}</span>
                    </div>
                  </div>
                </a>`;
              }
              const s = entry.item;
              return `<a class="story-card-ed" href="#story-${s.k}">
                <div class="top-pic"><img src="${s.hero}" alt="${esc(s.t)}" loading="lazy"></div>
                <div class="body">
                  <h3>${esc(s.t)}</h3>
                  <p>${esc(s.lead)}</p>
                  <div class="foot">
                    <span>${esc(s.since)}</span>
                    <span class="tag-pill">${esc(s.genre)}</span>
                  </div>
                </div>
              </a>`;
            }).join('')}
          </div>
          <button type="button" class="car-arrow next" data-car-next="storyCar" aria-label="次へ">›</button>
        </div>
      </div>
    </section>`;
  }

  function initTop() {
    // Hero slideshow
    let slideIdx = 0;
    const slides = $$('#heroSlides .hero-slide');
    const dots = $$('#heroDots .hero-dot');
    function goSlide(i) {
      slideIdx = (i + slides.length) % slides.length;
      slides.forEach((el, k) => el.classList.toggle('active', k === slideIdx));
      dots.forEach((el, k) => el.classList.toggle('active', k === slideIdx));
    }
    dots.forEach(d => d.onclick = () => { goSlide(+d.dataset.dot); resetTimer(); });
    function resetTimer() {
      clearInterval(heroTimer);
      heroTimer = setInterval(() => goSlide(slideIdx + 1), 6500);
    }
    resetTimer();

    // Yahoo Topics Tabs
    $$('#yTabs .y-tab').forEach(btn => {
      btn.onclick = () => {
        activeTopicTab = btn.dataset.ytab;
        $$('#yTabs .y-tab').forEach(x => x.classList.toggle('on', x === btn));
        $('#yTopicsBody').innerHTML = renderTopicTabContent(activeTopicTab);
      };
    });

    // Horizontal carousel arrows
    $$('[data-car-next]').forEach(b => b.onclick = () => {
      const el = document.getElementById(b.dataset.carNext);
      if (el) el.scrollBy({ left: 560, behavior: 'smooth' });
    });
    $$('[data-car-prev]').forEach(b => b.onclick = () => {
      const el = document.getElementById(b.dataset.carPrev);
      if (el) el.scrollBy({ left: -560, behavior: 'smooth' });
    });

    // Music preset filter shortcuts
    $$('[data-preset]').forEach(a => a.onclick = () => {
      mf = a.dataset.preset === 'audio' ? '試聴あり' : a.dataset.preset === 'lyrics' ? '歌詞あり' : 'すべて';
    });
  }

  /* =========================================================================
     VIEW: SEARCH (YAHOO!-STYLE CROSS-SITE SEARCH)
     ========================================================================= */
  function viewSearch(rawQ) {
    const q = (rawQ || '').trim();
    const ql = q.toLowerCase();
    const keywords = ['ルナ', 'モモンガ', 'エイリアン', 'ドスコイ', '恋', 'ポテチ', '学級崩壊', '紅葉'];
    if (!q) {
      return phead('Search', 'サイト内横断検索', '曲・キャラクター・ストーリー・動画・画像・ゲーム・用語からまとめて検索できます。')
        + `<div class="wrap" style="padding-bottom:64px">
            <p class="count-txt">おすすめの検索キーワード：</p>
            <div class="chips">${keywords.map(k => `<a class="chip-b" href="#search-${encodeURIComponent(k)}">${esc(k)}</a>`).join('')}</div>
          </div>`;
    }
    const rSongs = D.songs.filter(s => `${s.t} ${s.y} ${s.tags.join(' ')} ${s.ev.join(' ')} ${s.note || ''} ${s.ly || ''}`.toLowerCase().includes(ql));
    const rChars = D.chars.map((c, i) => [c, i]).filter(([c]) => `${c.n} ${c.y} ${c.w} ${c.d}`.toLowerCase().includes(ql));
    const rStories = D.stories.filter(s => `${s.t} ${s.en} ${s.genre} ${s.lead} ${(s.body || []).join(' ')}`.toLowerCase().includes(ql));
    const rGames = GAMES.filter(g => `${g.t} ${g.sub} ${g.d}`.toLowerCase().includes(ql));
    const rVideos = [...D.vpub.map(v => ({ ...v, _u: v.url, _k: v.kind })), ...D.vwip.map(v => ({ ...v, _u: '#video', _k: v.st }))]
      .filter(v => `${v.t} ${v.d}`.toLowerCase().includes(ql));
    const rGloss = D.gloss.filter(g => `${g.t} ${g.y} ${g.d}`.toLowerCase().includes(ql));
    const rTopics = D.activity.filter(a => `${a.t} ${a.c} ${a.x}`.toLowerCase().includes(ql));
    const total = rSongs.length + rChars.length + rStories.length + rGames.length + rVideos.length + rGloss.length + rTopics.length;

    return phead('Search Results', `「${esc(q)}」の検索結果`, `${total} 件ヒットしました。`)
      + `<div class="wrap" style="padding-bottom:64px">
          ${!total ? `<p>一致する項目が見つかりませんでした。別のキーワードをお試しください。</p><div class="chips">${keywords.map(k => `<a class="chip-b" href="#search-${encodeURIComponent(k)}">${esc(k)}</a>`).join('')}</div>` : ''}
          ${rSongs.length ? `<div class="search-group"><h2>AI音楽（${rSongs.length}）</h2><ol class="slist">${rSongs.slice(0, 30).map(s => `<li><div class="th">${coverHTML(s)}${playBtn(s)}</div><div class="ti"><a href="#song-${s.id}">${esc(s.t)}</a><small>${s.tags.slice(0, 3).map(esc).join('・')}</small></div><span class="d num">${fmtD(s.d)}</span><span class="fl">${s.suno ? `<a href="${s.suno}" target="_blank" rel="noopener">Suno↗</a>` : ''}</span></li>`).join('')}</ol></div>` : ''}
          ${rChars.length ? `<div class="search-group"><h2>キャラクター（${rChars.length}）</h2><div class="cgrid">${rChars.map(([c, i]) => charCard(c, i)).join('')}</div></div>` : ''}
          ${rStories.length ? `<div class="search-group"><h2>ストーリー（${rStories.length}）</h2><div class="card-grid-3">${rStories.map(s => `<a class="mcard" href="#story-${s.k}"><div class="th"><img src="${s.hero}" alt="" loading="lazy"><span class="k-badge">${esc(s.genre)}</span></div><div class="in"><b>${esc(s.t)}</b><p>${esc(s.lead)}</p></div></a>`).join('')}</div></div>` : ''}
          ${rGames.length ? `<div class="search-group"><h2>AIゲーム（${rGames.length}）</h2><div class="card-grid-3">${rGames.map(g => `<a class="mcard" href="${g.u || '#game'}"${tgt(g.u)}><div class="th">${g.img ? `<img src="${g.img}" alt="">` : ph(g.t)}<span class="k-badge">${esc(g.st)}</span></div><div class="in"><b>${esc(g.t)}</b><small>${esc(g.sub)}</small><p>${esc(g.d)}</p></div></a>`).join('')}</div></div>` : ''}
          ${rVideos.length ? `<div class="search-group"><h2>AI動画（${rVideos.length}）</h2><div class="card-grid-3">${rVideos.map(v => `<a class="mcard" href="${v._u}"${tgt(v._u)}><div class="th">${v.img ? `<img src="${v.img}" alt="">` : ph(v.t)}<span class="k-badge">${esc(v._k)}</span></div><div class="in"><b>${esc(v.t)}</b><p>${esc(v.d)}</p></div></a>`).join('')}</div></div>` : ''}
          ${rTopics.length ? `<div class="search-group"><h2>トピック（${rTopics.length}）</h2><ul class="y-list">${rTopics.map(a => `<li><span class="y-badge">${esc(a.c)}</span><a href="${fixH(a.href) || '#topics'}"${tgt(a.href)}>${esc(a.t)}</a><span class="y-date num">${fmtD(a.d)}</span></li>`).join('')}</ul></div>` : ''}
          ${rGloss.length ? `<div class="search-group"><h2>用語集（${rGloss.length}）</h2><dl class="facts">${rGloss.map(g => `<dt>${esc(g.t)}（${esc(g.y)}）</dt><dd>${esc(g.d)}</dd>`).join('')}</dl></div>` : ''}
        </div>`;
  }

  /* =========================================================================
     SUBPAGES (MUSIC, PERSONA, SONG, IMAGE, VIDEO, GAME, CHARA, STORY, MANGA, ABOUT, LINKS, TOPICS)
     ========================================================================= */
  let mq = '', mf = 'すべて';
  function viewMusic() {
    const sers = D.stories.filter(st => D.songs.some(s => s.ser === st.k));
    const chips = ['すべて', '試聴あり', '歌詞あり', ...sers.map(s => s.t), '2026', '2025'];
    return phead('AI Music', 'AI音楽', `Sunoで制作した全${D.songs.length}曲。▶で30秒試聴、曲名クリックで歌詞・Sunoリンク・関連キャラページへ。`)
      + `<div class="wrap">${subTabs([['music', '全曲リスト'], ['music-persona', 'ペルソナ']], 'music')}
        <div class="tools-bar"><input id="mq" type="search" placeholder="曲名・よみ・タグ・メモで絞り込み" value="${esc(mq)}"><button class="pill-btn black sm" id="playall" type="button">▶ 表示中を連続試聴</button></div>
        <div class="chips">${chips.map(c => `<button type="button" class="chip-b${mf === c ? ' on' : ''}" data-mf="${esc(c)}">${esc(c)}</button>`).join('')}</div>
        <p class="count-txt" id="mcount"></p>
        <ol class="slist" id="slist"></ol></div>`;
  }
  function musicList() {
    const q = mq.trim().toLowerCase();
    return D.songs.filter(s => {
      if (mf === '試聴あり' && !s.au) return false;
      if (mf === '歌詞あり' && !s.ly) return false;
      if (/^20\d\d$/.test(mf) && !s.d.startsWith(mf)) return false;
      const st = storyByK[s.ser];
      if (!['すべて', '試聴あり', '歌詞あり'].includes(mf) && !/^20\d\d$/.test(mf) && !(st && st.t === mf)) return false;
      return !q || `${s.t} ${s.y} ${s.tags.join(' ')} ${s.ev.join(' ')} ${s.note || ''}`.toLowerCase().includes(q);
    });
  }
  function renderMusic() {
    const L = musicList();
    $('#mcount').textContent = `${L.length}曲を表示中`;
    $('#slist').innerHTML = L.map(s => `<li><div class="th">${coverHTML(s)}${playBtn(s)}</div><div class="ti"><a href="#song-${s.id}">${esc(s.t)}</a><small>${s.tags.filter(t => t !== 'シリーズ').slice(0, 3).map(esc).join('・')}${s.ev.length ? '　#' + esc(s.ev[0]) : ''}</small></div><span class="d num">${fmtD(s.d)}</span><span class="fl">${s.ly ? '<i title="歌詞あり">詞</i>' : ''}${s.suno ? `<a href="${s.suno}" target="_blank" rel="noopener">Suno↗</a>` : ''}</span></li>`).join('') || '<li>見つかりませんでした</li>';
    setPP();
  }
  function initMusic() {
    renderMusic();
    $('#mq').oninput = e => { mq = e.target.value; renderMusic(); };
    $$('[data-mf]').forEach(b => b.onclick = () => {
      mf = b.dataset.mf;
      $$('[data-mf]').forEach(x => x.classList.toggle('on', x === b));
      renderMusic();
    });
    $('#playall').onclick = () => {
      const L = musicList().filter(s => s.au);
      if (L.length) { queue = L.slice(); cur = null; play(L[0].id); }
    };
  }

  function viewPersona() {
    const icons = D.gallery.filter(g => g.g === 'ペルソナ・アイコン');
    const sp = D.chars.find(c => c.n === 'スペ恋ちゃん');
    const pc = D.chars.find(c => /ペルソナ/.test(c.n));
    const spi = D.chars.indexOf(sp);
    return phead('AI Music · Persona', 'ペルソナ（歌声たち）', 'Sunoのペルソナ（現Voice）として育ててきた声とキャラクター。')
      + `<div class="wrap" style="padding-bottom:64px">${subTabs([['music', '全曲リスト'], ['music-persona', 'ペルソナ']], 'music-persona')}
        <div class="card-grid-3">
          ${sp ? `<button type="button" class="mcard" style="text-align:left" data-char="${spi}"><div class="th"><img src="${sp.img}" alt=""><span class="k-badge">MAIN PERSONA</span></div><div class="in"><b>${esc(sp.n)}</b><p>${esc(sp.d)}</p></div></button>` : ''}
          ${pc ? `<div class="mcard"><div class="th">${pc.img ? `<img src="${pc.img}" alt="">` : ph(pc.n)}<span class="k-badge">ABOUT</span></div><div class="in"><b>${esc(pc.n)}</b><p>${esc(pc.d)} Supekoiはスペ恋ちゃんの声、Distortionは「テキーラディストーション」のディス姉から生まれた声です。</p></div></div>` : ''}
        </div>
        <div class="ed-head"><div><h2>ペルソナ・アイコンギャラリー</h2></div></div>
        <div class="masonry">${icons.map((g, i) => `<button type="button" data-lb="${i}"><img src="${g.f}" alt="" loading="lazy"><span>${esc(g.l || g.g)}</span></button>`).join('')}</div></div>`;
  }

  function viewSong(id) {
    const s = songById[id];
    if (!s) return viewNotFound();
    const i = D.songs.indexOf(s), newer = D.songs[i - 1], older = D.songs[i + 1];
    const st = s.ser && storyByK[s.ser];
    const chars = D.chars.map((c, ci) => [c, ci]).filter(([c, ci]) => c.so.includes(s.id) || (s.ch || []).includes(ci));
    const vids = D.vpub.filter(v => v.so === s.id);
    return `<div class="wrap sd-wrap"><div class="sd">
      <div class="cover">${coverHTML(s, false)}</div>
      <div>
        <div class="crumb"><a href="#music">AI音楽</a> ／ ${fmtD(s.d).slice(0, 4)}年</div>
        <div>${s.tags.map(t => `<span class="chip">${esc(t)}</span>`).join('')}</div>
        <h1>${esc(s.t)}</h1>
        <div class="meta"><span>公開 <b class="num">${fmtD(s.d)}</b></span>${s.ev.length ? `<span>イベント <b>${s.ev.map(e => '#' + esc(e)).join(' ')}</b></span>` : ''}${s.dur ? `<span>尺 <b class="num">${Math.floor(s.dur / 60)}:${String(s.dur % 60).padStart(2, '0')}</b></span>` : ''}</div>
        ${s.au ? `<div class="pline">${playBtn(s, true)}<span>30秒試聴を再生</span></div>` : '<p class="count-txt">この曲の試聴音源はまだありません。</p>'}
        <div class="btns">${s.suno ? `<a class="pill-btn black" href="${s.suno}" target="_blank" rel="noopener">Sunoでフル再生 ↗</a>` : ''}${st ? `<a class="pill-btn outline-b" href="#story-${st.k}">ストーリー「${esc(st.t)}」→</a>` : ''}${vids.map(v => `<a class="pill-btn outline-b" href="${v.url}" target="_blank" rel="noopener">YouTubeで${esc(v.kind)} ↗</a>`).join('')}${(s.mv || []).filter(u => !vids.some(v => v.url === u)).map((u, k) => `<a class="pill-btn outline-b" href="${esc(u)}" target="_blank" rel="noopener">MV${k ? k + 1 : ''}を見る ↗</a>`).join('')}${s.full ? `<a class="pill-btn outline-b" href="${esc(s.full)}" target="_blank" rel="noopener">フル音源 ↗</a>` : ''}${(s.lk || []).map(([n, u]) => `<a class="pill-btn outline-b" href="${esc(u)}"${u[0] === '#' ? '' : ' target="_blank" rel="noopener"'}>${esc(n)}${u[0] === '#' ? ' →' : ' ↗'}</a>`).join('')}</div>
        ${s.one ? `<p class="note" style="font-weight:700">${esc(s.one)}</p>` : ''}
        ${s.note ? `<p class="note">${esc(s.note)}</p>` : ''}
        ${chars.length ? `<h3 style="margin:24px 0 12px">関連キャラクター</h3><div class="cgrid">${chars.map(([c, ci]) => charCard(c, ci)).join('')}</div>` : ''}
        ${s.ly ? `<details class="ly" open><summary>歌詞を見る</summary><div class="lyrics">${esc(s.ly)}</div></details>` : ''}
      </div></div>
      <div class="pn">${newer ? `<a href="#song-${newer.id}"><small>← 次に新しい曲</small>${esc(newer.t)}</a>` : '<span></span>'}${older ? `<a href="#song-${older.id}" class="r"><small>ひとつ前の曲 →</small>${esc(older.t)}</a>` : ''}</div></div>`;
  }

  let artF = 'すべて';
  function viewImage() {
    const groups = ['すべて', ...Array.from(new Set(D.gallery.map(g => g.g)))];
    return phead('AI Image', 'AI画像ギャラリー', `ちちぷい・あいぴくへの投稿作品、ジャケット、キャラクター設定画など全${D.gallery.length}点。タップで拡大表示。`)
      + `<div class="wrap" style="padding-bottom:64px">
        <div class="chips">${groups.map(g => `<button type="button" class="chip-b${artF === g ? ' on' : ''}" data-g="${esc(g)}">${esc(g)} <span class="num">${g === 'すべて' ? D.gallery.length : D.gallery.filter(x => x.g === g).length}</span></button>`).join('')}</div>
        <div class="masonry" id="mas"></div>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><a class="pill-btn black sm" href="https://www.chichi-pui.com/" target="_blank" rel="noopener">ちちぷい ↗</a><a class="pill-btn outline-b sm" href="https://www.aipictors.com/users/7218661c-88a6-f43e-5a90-08c52fb4da4d" target="_blank" rel="noopener">あいぴく ↗</a></div></div>`;
  }
  function renderArt() {
    const L = D.gallery.filter(g => artF === 'すべて' || g.g === artF);
    $('#mas').innerHTML = L.map((g, i) => `<button type="button" data-lb="${i}"><img src="${g.f}" width="${g.w}" height="${g.h}" alt="" loading="lazy"><span>${esc(g.l || g.g)}</span></button>`).join('');
    bindLB(L);
  }
  function initImage() {
    renderArt();
    $$('[data-g]').forEach(b => b.onclick = () => {
      artF = b.dataset.g;
      $$('[data-g]').forEach(x => x.classList.toggle('on', x === b));
      renderArt();
    });
  }

  function viewVideo() {
    return phead('AI Video', 'AI動画', `YouTube公開中のMV・ショート動画と、制作中の映像プロジェクト（手元クリップ素材 ${D.stats.clips}本以上）。`)
      + `<div class="wrap" style="padding-bottom:48px">
        <div class="ed-head"><div><h2>公開中（YouTube）</h2></div><a class="more" href="https://www.youtube.com/@OPSM_opsm" target="_blank" rel="noopener">チャンネルへ ↗</a></div>
        <div class="card-grid-3">${D.vpub.map(v => `<a class="mcard" href="${v.url}" target="_blank" rel="noopener"><div class="th"><img src="${v.img}" alt="" loading="lazy"><span class="yt-play">▶</span><span class="k-badge">${esc(v.kind)}</span></div><div class="in"><b>${esc(v.t)}</b><p>${esc(v.d)}</p></div></a>`).join('')}</div>
        <div class="ed-head"><div><h2>制作中・テスト映像</h2></div></div>
        <div class="card-grid-3">${D.vwip.map(v => `<div class="mcard"><div class="th">${v.video ? `<video src="${v.video}" poster="${v.img || ''}" controls preload="none" playsinline></video>` : v.img ? `<img src="${v.img}" alt="" loading="lazy">` : ph('COMING SOON')}<span class="k-badge">${esc(v.st)}</span></div><div class="in"><b>${esc(v.t)}</b><p>${esc(v.d)}</p></div></div>`).join('')}</div></div>`;
  }

  function viewGame() {
    return phead('AI Game', 'AIゲーム＆ツール', 'AIと一緒に作った、ブラウザですぐ遊べるゲームと自作ツール。')
      + `<div class="wrap" style="padding-bottom:56px"><div class="card-grid-3">${GAMES.map(g => {
        const tag = g.u ? 'a' : 'div';
        return `<${tag} class="mcard"${g.u ? ` href="${g.u}"${tgt(g.u)}` : ''}><div class="th">${g.img ? `<img src="${g.img}" alt="" loading="lazy">` : ph(g.t)}<span class="k-badge">${esc(g.st)}</span></div><div class="in"><b>${esc(g.t)}</b><small>${esc(g.sub)}</small><p>${esc(g.d)}</p>${g.u ? `<div><span class="pill-btn black sm">${g.st === 'ツール' ? 'ツールをひらく' : 'ブラウザで遊ぶ'} →</span></div>` : ''}</div></${tag}>`;
      }).join('')}</div></div>`;
  }

  let chF = 'すべて';
  function viewChara() {
    const works = ['すべて', ...Array.from(new Set(D.chars.map(c => c.w)))];
    return phead('Character', 'キャラクター図鑑', `曲やストーリーに登場する全${D.chars.length}人の仲間たち。カードを押すと詳しいプロフィールが開きます。`)
      + `<div class="wrap"><div class="chips">${works.map(w => `<button type="button" class="chip-b${chF === w ? ' on' : ''}" data-w="${esc(w)}">${esc(w)}</button>`).join('')}</div><div class="cgrid" id="cg"></div></div>`;
  }
  function initChara() {
    const r = () => $('#cg').innerHTML = D.chars.map((c, i) => [c, i]).filter(([c]) => chF === 'すべて' || c.w === chF).map(([c, i]) => charCard(c, i)).join('');
    r();
    $$('[data-w]').forEach(b => b.onclick = () => {
      chF = b.dataset.w;
      $$('[data-w]').forEach(x => x.classList.toggle('on', x === b));
      r();
    });
  }

  function viewStoryList() {
    return phead('Story', 'ストーリー＆企画', '曲から生まれたオリジナル物語と、これから形にしていく企画メモ。')
      + `<div class="wrap" style="padding-bottom:56px">
        <div class="card-grid-3">${D.stories.map(s => `<a class="mcard" href="#story-${s.k}"><div class="th"><img src="${s.hero}" alt="" loading="lazy"><span class="k-badge">${esc(s.genre)}</span></div><div class="in"><small>${esc(s.en)} · ${esc(s.since)}</small><b>${esc(s.t)}</b><p>${esc(s.lead)}</p><div><span class="pill-btn black sm">物語を読む →</span></div></div></a>`).join('')}</div>
        <div class="ed-head"><div><h2>企画ファイル</h2></div></div>
        <div class="card-grid-3">${D.proj.map(p => `<div class="p-box"><span class="chip">${esc(p.k)}</span><h3 style="margin:8px 0 6px;font-size:16px">${esc(p.t)}</h3><p style="margin:0;font-size:13.5px;color:var(--ink-2)">${esc(p.d)}</p></div>`).join('')}</div></div>`;
  }

  function viewStory(k) {
    const s = storyByK[k];
    if (!s) return viewNotFound();
    const chars = D.chars.map((c, i) => [c, i]).filter(([c]) => c.st === k);
    const sl = s.so.map(id => songById[id]).filter(Boolean);
    const idx = D.stories.indexOf(s), nx = D.stories[(idx + 1) % D.stories.length];
    return `<section class="shero"><img src="${s.hero}" alt=""><div class="wrap in"><div class="crumb"><a href="#story" style="color:#fff">ストーリー</a> ／ ${esc(s.genre)}</div><span class="hero-eyebrow">${esc(s.en)}</span><h1>${esc(s.t)}</h1><p>${esc(s.lead)}</p></div></section>
      <div class="wrap sbody">
        <div>
          <div class="prose">${s.body.map(p => `<p>${esc(p)}</p>`).join('')}</div>
          ${s.video ? `<figure class="vbox"><video src="${s.video}" poster="${s.img2 || s.hero}" controls preload="none" playsinline></video><figcaption>${esc(s.video_cap || '')}</figcaption></figure>` : (s.img2 ? `<figure class="vbox"><img src="${s.img2}" alt="" loading="lazy"></figure>` : '')}
          ${s.album ? `<h2>アルバム収録曲</h2><ol style="line-height:2;margin-bottom:28px">${s.album.map(t => `<li>${esc(t)}</li>`).join('')}</ol>` : ''}
          ${chars.length ? `<h2>登場キャラクター</h2><div class="cgrid">${chars.map(([c, i]) => charCard(c, i)).join('')}</div>` : ''}
          ${sl.length ? `<h2>関連曲</h2><div class="song-feed">${sl.map(so => `<div class="sf-item"><div class="sf-th">${coverHTML(so)}${playBtn(so)}</div><div class="sf-info"><a href="#song-${so.id}">${esc(so.t)}</a><small class="num">${fmtD(so.d)}</small></div></div>`).join('')}</div>` : ''}
        </div>
        <aside>
          <div class="side-box">
            <h3>世界のメモ</h3>
            <dl class="facts">${(s.world || []).map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
            ${s.making && s.making.length ? `<h3>制作メモ</h3><ul style="padding-left:18px;font-size:13.5px;color:var(--ink-2)">${s.making.map(m => `<li>${esc(m)}</li>`).join('')}</ul>` : ''}
            <div style="display:flex;flex-direction:column;gap:8px;margin-top:18px">
              ${s.yt ? `<a class="pill-btn black sm" href="${s.yt}" target="_blank" rel="noopener">YouTubeで見る ↗</a>` : ''}
              <a class="pill-btn outline-b sm" href="#story-${nx.k}">次の物語：${esc(nx.t)} →</a>
            </div>
          </div>
        </aside>
      </div>`;
  }

  function viewManga() {
    const P = D.proj.filter(p => /漫画|ホラー/.test(p.k + p.t));
    const A = D.activity.filter(a => /漫画|ホラー/.test(a.t + a.x));
    return phead('AI Manga', 'AI漫画', 'AIで描く漫画プロジェクト。完成したページから順次ここで公開していきます。')
      + `<div class="wrap" style="padding-bottom:64px">
        <div class="card-grid-3">${P.map((p, i) => `<div class="mcard"><div class="th">${ph(p.t)}<span class="k-badge">${i === 0 ? '制作中' : '構想中'}</span></div><div class="in"><b>${esc(p.t)}</b><small>${esc(p.k)}</small><p>${esc(p.d)}</p></div></div>`).join('')}</div>
        ${A.length ? `<div class="ed-head"><div><h2>制作メモ</h2></div></div><ul class="y-list">${A.map(a => `<li><span class="y-badge">${esc(a.c)}</span><b>${esc(a.t)}</b><span style="color:var(--ink-2);font-size:13px">${esc(a.x)}</span><span class="y-date num">${fmtD(a.d)}</span></li>`).join('')}</ul>` : ''}
      </div>`;
  }

  function viewTopics() {
    return phead('Topics', 'トピック一覧', 'OPSMの最近のできごと。新曲、新作ゲーム、動画、制作の進み具合など。')
      + `<div class="wrap" style="padding-bottom:56px"><ul class="news-full">${D.activity.map(a => {
        const h = fixH(a.href);
        return `<li class="${a.img ? '' : 'noimg'}">${a.img ? `<img src="${a.img}" alt="" loading="lazy">` : ''}<div><div><span class="y-date num">${fmtD(a.d)}</span> <span class="y-badge">${esc(a.c)}</span></div><h3>${h ? `<a href="${h}"${tgt(h)} style="color:var(--accent)">${esc(a.t)}</a>` : esc(a.t)}</h3><p>${esc(a.x)}</p></div></li>`;
      }).join('')}</ul><a class="pill-btn black sm" href="#about-history">これまでの沿革を見る →</a></div>`;
  }

  function viewAbout() {
    const tools = ['Suno', 'Suno Studio', 'Mureka', 'ちちぷい', 'あいぴく（Aipictors）', 'SeaArt', 'ChatGPT画像', 'Midjourney', 'Higgsfield', 'Kling', 'Seedance', 'Grok', 'fal.ai', 'Blender', 'Mixamo', 'DaVinci Resolve', 'Filmora', 'JIZURA', 'ElevenLabs', 'Style-Bert-VITS2', 'Cubase', 'Cakewalk', 'Ableton Note', 'Notion', 'note', 'Claude', 'Claude Code'];
    return phead('About OPSM', 'OPSMとは', 'AIで遊ぶEnjoy勢、おぽのこと。')
      + `<div class="wrap">${subTabs([['about', '自己紹介'], ['about-history', '沿革'], ['about-glossary', '用語集']], 'about')}
        <div class="about-grid"><img src="${D.chars[0].img}" alt="モモンガ"><div class="prose">
          <h2>OPSM（おぽ）です</h2>
          <p>名前の由来は「オポッサム」です。かわいい動物の名前にしたかったのですが、有名な動物の名前はすでに使われていることが多く、あまり被らなさそうでユニークな動物としてオポッサムを選びました。略してOPSM、気軽に呼べるよう「おぽ」と呼んでいます。アイコンは初MVをきっかけにモモンガになりました。</p>
          <h2>創作スタンス</h2>
          <p>AIを頼り、失敗しながら、色々調べながら、草の根魂でやっています。「やってみたい！」が軸のEnjoy勢です。純粋に楽しいからやる「一次的欲求」を大切に、誰かのなぞりにはしない。作品を出すことがクリエイターとしての存在証明だと思っています。</p>
        </div></div>
        <div class="ed-head"><div><h2>使っている道具</h2></div></div>
        <div class="tag-cloud">${tools.map(t => `<span>${esc(t)}</span>`).join('')}</div></div>`;
  }

  function viewHistory() {
    return phead('About OPSM · History', '沿革', '2025年6月にSunoと出会ってから今日までの歩み。')
      + `<div class="wrap">${subTabs([['about', '自己紹介'], ['about-history', '沿革'], ['about-glossary', '用語集']], 'about-history')}
        <ol class="tl">${D.history.slice().reverse().map(h => {
          const s = h.so && songById[h.so];
          return `<li><div class="ym num">${esc(h.m.replace('-', '年'))}月</div><h3>${esc(h.h)}</h3><p>${esc(h.d)}</p>${s ? `<a href="#song-${s.id}" style="color:var(--accent);font-weight:700;font-size:13.5px">♪ ${esc(s.t)} →</a>` : ''}</li>`;
        }).join('')}</ol></div>`;
  }

  function viewGlossary() {
    return phead('About OPSM · Glossary', 'OPSM用語集', 'OPSMの活動や作品に登場するキーワード解説。')
      + `<div class="wrap" style="padding-bottom:64px">${subTabs([['about', '自己紹介'], ['about-history', '沿革'], ['about-glossary', '用語集']], 'about-glossary')}
        <div class="card-grid-3">${D.gloss.map(g => `<div class="p-box"><b>${esc(g.t)}</b><small style="display:block;color:var(--muted);font-size:12px;margin-bottom:6px">${esc(g.y)}</small><p style="margin:0;font-size:13.5px;color:var(--ink-2)">${esc(g.d)}</p></div>`).join('')}</div></div>`;
  }

  function viewLinks() {
    const L = [
      ...D.links.filter(l => !/旧サイト/.test(l.n)),
      { n: 'OPSM大辞典', h: 'daijiten/', u: 'daijiten/', d: '全データを一冊にまとめた辞典デザイン版' },
      { n: 'OPSM ROULETTE', h: 'roulette.html', u: 'roulette.html', d: '3Dルーレットを回して巡るデザイン版' },
      { n: '旧サイト（β版）', h: 'old.html', u: 'old.html', d: '初期に公開していたOPSMのAI創作基地' },
    ];
    return phead('Links', 'リンク＆アーカイブ', 'OPSMの活動場所と、歴代のデザインアーカイブ。')
      + `<div class="wrap" style="padding-bottom:64px"><div class="card-grid-3">${L.map(l => `<a class="p-box" href="${l.u}"${tgt(l.u)} style="display:block"><b style="font-size:16px">${esc(l.n)}${isExt(l.u) ? ' ↗' : ' →'}</b><small style="display:block;color:var(--accent);font-weight:700;margin:2px 0 8px">${esc(l.h)}</small><p style="margin:0;font-size:13.5px;color:var(--ink-2)">${esc(l.d)}</p></a>`).join('')}</div></div>`;
  }

  function viewNotFound() {
    return phead('404', 'ページが見つかりません', 'URLをご確認いただくか、トップページからもう一度お探しください。')
      + '<div class="wrap" style="padding-bottom:64px"><a class="pill-btn black" href="#top">トップへ戻る</a></div>';
  }

  /* =========================================================================
     ROUTER
     ========================================================================= */
  function route() {
    clearInterval(heroTimer);
    const h = (location.hash || '#top').slice(1);
    let html, init = null, nav = h.split('-')[0];
    if (!h || h === 'top') { html = viewTop(); init = initTop; nav = 'top'; }
    else if (h === 'search') { html = viewSearch(''); nav = ''; }
    else if (h.startsWith('search-')) {
      const q = decodeURIComponent(h.slice(7));
      $('#globalSearchInput').value = q;
      html = viewSearch(q);
      nav = '';
    }
    else if (h === 'music') { html = viewMusic(); init = initMusic; }
    else if (h === 'music-persona') { html = viewPersona(); init = () => bindLB(D.gallery.filter(g => g.g === 'ペルソナ・アイコン')); nav = 'music'; }
    else if (h.startsWith('song-')) { html = viewSong(h.slice(5)); nav = 'music'; }
    else if (h === 'image') { html = viewImage(); init = initImage; }
    else if (h === 'video') { html = viewVideo(); }
    else if (h === 'game') { html = viewGame(); }
    else if (h === 'chara') { html = viewChara(); init = initChara; }
    else if (h === 'story') { html = viewStoryList(); }
    else if (h.startsWith('story-')) { html = viewStory(h.slice(6)); nav = 'story'; }
    else if (h === 'manga') { html = viewManga(); }
    else if (h === 'topics') { html = viewTopics(); }
    else if (h === 'about') { html = viewAbout(); }
    else if (h === 'about-history') { html = viewHistory(); nav = 'about'; }
    else if (h === 'about-glossary') { html = viewGlossary(); nav = 'about'; }
    else if (h === 'links') { html = viewLinks(); }
    else { html = viewNotFound(); nav = ''; }

    app.innerHTML = html;
    $$('#mainNav a').forEach(a => a.classList.toggle('on', a.dataset.nav === nav));
    if (init) init();
    setPP();
    window.scrollTo(0, 0);
    const h1 = $('h1', app);
    document.title = (nav === 'top' || !h1 ? SITE : `${h1.textContent.trim()}｜${SITE}`);
  }

  window.addEventListener('hashchange', route);
  route();
})();
