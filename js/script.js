// スマホ用メニュー開閉
const menuButton = document.getElementById('menu');
const links = document.getElementById('links');

function closeMenu() {
  links.classList.remove('open');
  menuButton.textContent = '☰';
  menuButton.setAttribute('aria-expanded', 'false');
}

menuButton.addEventListener('click', () => {
  const isOpen = links.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', isOpen);
  menuButton.textContent = isOpen ? '×' : '☰';
});

links.querySelectorAll('a').forEach((a) => {
  a.addEventListener('click', closeMenu);
});

// お問い合わせフォームの表示
const cfToggleBtn = document.getElementById('cf-toggle-btn');
const cfWrap = document.getElementById('cf-wrap');

if (cfToggleBtn && cfWrap) {
  cfToggleBtn.addEventListener('click', () => {
    cfWrap.hidden = false;
    cfWrap.classList.add('show');
    cfToggleBtn.style.display = 'none';
    cfWrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const firstField = document.getElementById('cf-name');
    if (firstField) {
      setTimeout(() => firstField.focus(), 400);
    }
  });
}

// お問い合わせフォームを閉じる（開く前の状態に戻す）
const cfCloseBtn = document.getElementById('cf-close-btn');

if (cfCloseBtn && cfWrap && cfToggleBtn) {
  cfCloseBtn.addEventListener('click', () => {
    // 入力内容と送信結果のメッセージを消去する
    const form = document.getElementById('contact-form');
    const status = document.getElementById('cf-status');
    if (form) form.reset();
    if (status) {
      status.textContent = '';
      status.className = 'cf-status';
    }

    cfWrap.hidden = true;
    cfWrap.classList.remove('show');
    cfToggleBtn.style.display = '';
    cfToggleBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
    cfToggleBtn.focus({ preventScroll: true });
  });
}

// お問い合わせフォームの送信（Web3Forms）
const contactForm = document.getElementById('contact-form');
const cfStatus = document.getElementById('cf-status');
const cfSubmitBtn = document.getElementById('cf-submit');

if (contactForm) {
  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();

    cfStatus.textContent = '';
    cfStatus.className = 'cf-status';
    cfSubmitBtn.disabled = true;
    cfSubmitBtn.textContent = '送信中...';

    // 項目名（日本語）が文字化けしないよう、URLエンコード形式で送信する
    const body = new URLSearchParams(new FormData(contactForm));

    fetch(contactForm.action, {
      method: 'POST',
      headers: { 'Accept': 'application/json' },
      body: body
    })
      .then(async (response) => {
        const text = await response.text();
        let result = {};
        try { result = JSON.parse(text); } catch (_) { /* JSON以外の応答 */ }
        console.log('Web3Forms 応答:', response.status, result, text);
        if (!response.ok || !result.success) {
          throw new Error(result.message || ('HTTP ' + response.status));
        }
        // 送信後も入力内容はそのまま残す
        cfStatus.textContent = '送信しました。担当者よりご連絡いたします。';
        cfStatus.classList.add('ok');
      })
      .catch((err) => {
        console.error('送信エラー:', err);
        cfStatus.textContent = '送信に失敗しました（' + err.message + '）';
        cfStatus.classList.add('err');
      })
      .finally(() => {
        cfSubmitBtn.disabled = false;
        cfSubmitBtn.textContent = '送信する';
      });
  });
}

// スケジュール（お知らせ・カレンダー）の表示
const mainEl = document.getElementById('top');
const scheduleView = document.getElementById('schedule');
const scheduleOpenBtn = document.getElementById('schedule-open-btn');
const scheduleCloseBtn = document.getElementById('schedule-close-btn');

function closeSchedule() {
  if (!scheduleView || scheduleView.hidden) return;
  scheduleView.hidden = true;
  mainEl.classList.remove('is-schedule');
}

if (mainEl && scheduleView && scheduleOpenBtn) {
  scheduleOpenBtn.addEventListener('click', () => {
    mainEl.classList.add('is-schedule');
    scheduleView.hidden = false;
    window.scrollTo({ top: 0 });
  });

  // 「← 戻る」でイベント欄に戻る
  if (scheduleCloseBtn) {
    scheduleCloseBtn.addEventListener('click', () => {
      closeSchedule();
      document.getElementById('events').scrollIntoView({ block: 'start' });
    });
  }

  // メニューやロゴのリンクを押したときは通常表示に戻してから移動する
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', closeSchedule);
  });
}

// =========================================
// お知らせ（Google Apps Script で保存・読み込み）
// =========================================
// Apps Script を「ウェブアプリ」として公開したURLに書き換える
const NEWS_API_URL = 'YOUR_GAS_WEBAPP_URL_HERE';
const newsApiReady = NEWS_API_URL.startsWith('https://script.google.com/');

const newsList = document.querySelector('.news-list');
const newsAddBtn = document.getElementById('news-add-btn');
const newsModal = document.getElementById('news-modal');
const newsLoginForm = document.getElementById('news-login-form');
const newsAddForm = document.getElementById('news-add-form');
const nlStatus = document.getElementById('nl-status');
const naStatus = document.getElementById('na-status');

// ログイン中のID・パスワード（ページを閉じると消える）
let newsAuth = null;

function setStatus(el, text, type) {
  el.textContent = text;
  el.className = 'cf-status' + (type ? ' ' + type : '');
}

function todayStr() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

// お知らせ一覧を表示する（新しい順）
function renderNews(items) {
  newsList.innerHTML = '';
  if (!items.length) {
    const li = document.createElement('li');
    li.className = 'news-empty';
    li.textContent = '現在お知らせはありません。';
    newsList.appendChild(li);
    return;
  }
  items.forEach((item) => {
    const li = document.createElement('li');
    const time = document.createElement('time');
    time.dateTime = item.date;
    time.textContent = item.date.replace(/-/g, '.');
    const span = document.createElement('span');
    span.textContent = item.text;
    li.append(time, span);
    newsList.appendChild(li);
  });
}

function loadNews() {
  if (!newsApiReady || !newsList) return;
  fetch(NEWS_API_URL)
    .then((res) => res.json())
    .then((data) => {
      if (data.success) renderNews(data.items || []);
    })
    .catch((err) => console.error('お知らせの読み込みエラー:', err));
}

// Apps Script へ送信（text/plain で送るので事前確認の通信が発生しない）
function postNews(payload) {
  return fetch(NEWS_API_URL, {
    method: 'POST',
    body: JSON.stringify(payload)
  }).then((res) => res.json());
}

function openNewsModal() {
  newsModal.hidden = false;
  document.body.style.overflow = 'hidden';
  if (newsAuth) {
    newsLoginForm.hidden = true;
    newsAddForm.hidden = false;
    document.getElementById('na-text').focus();
  } else {
    newsLoginForm.hidden = false;
    newsAddForm.hidden = true;
    document.getElementById('nl-id').focus();
  }
}

function closeNewsModal() {
  newsModal.hidden = true;
  document.body.style.overflow = '';
  newsLoginForm.reset();
  setStatus(nlStatus, '');
  setStatus(naStatus, '');
}

if (newsAddBtn && newsModal) {
  loadNews();

  newsAddBtn.addEventListener('click', openNewsModal);

  newsModal.querySelectorAll('[data-modal-close]').forEach((el) => {
    el.addEventListener('click', closeNewsModal);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !newsModal.hidden) closeNewsModal();
  });

  // ログイン（ID・パスワードの判定は Apps Script 側で行う）
  newsLoginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!newsApiReady) {
      setStatus(nlStatus, '保存先（Apps Script）のURLが未設定です。', 'err');
      return;
    }
    const id = document.getElementById('nl-id').value.trim();
    const password = document.getElementById('nl-pw').value;
    const btn = document.getElementById('nl-submit');
    btn.disabled = true;
    setStatus(nlStatus, '確認中...');

    postNews({ action: 'login', id, password })
      .then((data) => {
        if (!data.success) throw new Error(data.message || 'ログインできませんでした');
        newsAuth = { id, password };
        setStatus(nlStatus, '');
        newsLoginForm.hidden = true;
        newsAddForm.hidden = false;
        document.getElementById('na-date').value = todayStr();
        document.getElementById('na-text').focus();
      })
      .catch((err) => setStatus(nlStatus, err.message, 'err'))
      .finally(() => { btn.disabled = false; });
  });

  // お知らせの追加
  newsAddForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const date = document.getElementById('na-date').value;
    const text = document.getElementById('na-text').value.trim();
    if (!text) return;
    const btn = document.getElementById('na-submit');
    btn.disabled = true;
    btn.textContent = '追加中...';
    setStatus(naStatus, '');

    postNews({ action: 'add', id: newsAuth.id, password: newsAuth.password, date, text })
      .then((data) => {
        if (!data.success) throw new Error(data.message || '追加できませんでした');
        document.getElementById('na-text').value = '';
        setStatus(naStatus, 'お知らせを追加しました。', 'ok');
        loadNews();
      })
      .catch((err) => setStatus(naStatus, err.message, 'err'))
      .finally(() => {
        btn.disabled = false;
        btn.textContent = '追加する';
      });
  });
}

// =========================================
// コース料金ポップアップ
// =========================================
const priceModal = document.getElementById('price-modal');

function closePriceModal() {
  priceModal.hidden = true;
  document.body.style.overflow = '';
}

if (priceModal) {
  document.querySelectorAll('.price-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const course = btn.dataset.course;
      priceModal.querySelectorAll('.price-content').forEach((el) => {
        el.hidden = el.dataset.course !== course;
      });
      priceModal.hidden = false;
      document.body.style.overflow = 'hidden';
    });
  });

  priceModal.querySelectorAll('[data-price-close]').forEach((el) => {
    el.addEventListener('click', closePriceModal);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !priceModal.hidden) closePriceModal();
  });
}
