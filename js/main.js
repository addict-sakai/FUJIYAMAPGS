const b = document.getElementById("menu"),
  l = document.getElementById("links");
b.addEventListener("click", () => {
  let o = l.classList.toggle("open");
  b.setAttribute("aria-expanded", o);
  b.textContent = o ? "×" : "☰";
});
l.querySelectorAll("a").forEach((a) =>
  a.addEventListener("click", () => {
    l.classList.remove("open");
    b.textContent = "☰";
    b.setAttribute("aria-expanded", "false");
  }),
);

// ===== お問い合わせフォーム（開閉・送信） =====
const cfToggle = document.getElementById("cf-toggle-btn"),
  cfWrap = document.getElementById("cf-wrap"),
  cfClose = document.getElementById("cf-close-btn"),
  cfForm = document.getElementById("contact-form"),
  cfSubmit = document.getElementById("cf-submit"),
  cfStatus = document.getElementById("cf-status");

let cfSending = false;

if (cfToggle && cfWrap && cfForm && !cfForm.dataset.cfBound) {
  cfForm.dataset.cfBound = "1";

  cfToggle.addEventListener("click", () => {
    cfWrap.hidden = false;
    cfToggle.hidden = true;
    cfWrap.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  cfClose.addEventListener("click", () => {
    cfWrap.hidden = true;
    cfToggle.hidden = false;
    cfStatus.textContent = "";
  });

  cfForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    e.stopImmediatePropagation();
    if (cfSending) return;
    cfSending = true;
    cfSubmit.disabled = true;
    cfSubmit.textContent = "送信中…";
    cfStatus.textContent = "";
    try {
      const res = await fetch(cfForm.action, {
        method: "POST",
        headers: { Accept: "application/json" },
         // body: new FormData(cfForm),
        body: new URLSearchParams(new FormData(cfForm)),
      });
      const data = await res.json();
      if (data.success) {
        cfStatus.textContent = "送信しました。お問い合わせありがとうございます。";
        cfForm.reset();
      } else {
        cfStatus.textContent = "送信に失敗しました。時間をおいて再度お試しください。";
      }
    } catch {
      cfStatus.textContent = "送信に失敗しました。通信環境をご確認ください。";
    } finally {
      cfSending = false;
      cfSubmit.disabled = false;
      cfSubmit.textContent = "送信する";
    }
  });
}

// ===== スケジュール・お知らせ（お知らせ欄・カレンダー）の表示 =====
// 「開催予定」→ #schedule-event、「お知らせ」→ #schedule-news を表示する
const mainEl = document.getElementById("top"),
  scheduleViews = document.querySelectorAll(".schedule-view"),
  scheduleOpenBtns = document.querySelectorAll(".schedule-open-btn");

function closeSchedule() {
  if (!mainEl.classList.contains("is-schedule")) return;
  scheduleViews.forEach((v) => (v.hidden = true));
  mainEl.classList.remove("is-schedule");
}

if (mainEl && scheduleViews.length && scheduleOpenBtns.length) {
  scheduleOpenBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.target);
      if (!target) return;
      scheduleViews.forEach((v) => (v.hidden = v !== target));
      mainEl.classList.add("is-schedule");
      window.scrollTo({ top: 0 });
      target.querySelectorAll(".news-list").forEach(fitNewsList);
    });
  });

  // メニューやロゴのリンクを押したときは通常表示に戻してから移動する
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", closeSchedule);
  });
}

// ===== お知らせ欄の表示行数（5件まで表示し、それ以上はスクロール） =====
const NEWS_VISIBLE_ROWS = 5;

function fitNewsList(list) {
  const rows = list.children;
  list.style.maxHeight = "";
  list.classList.remove("is-scroll");
  if (rows.length <= NEWS_VISIBLE_ROWS || !list.offsetParent) return; // 非表示中は表示したときに計算
  let h = 0;
  for (let i = 0; i < NEWS_VISIBLE_ROWS; i++) h += rows[i].getBoundingClientRect().height;
  list.style.maxHeight = Math.ceil(h) + "px";
  list.classList.add("is-scroll");
  list.scrollTop = 0;
}

window.addEventListener("resize", () => {
  document.querySelectorAll(".news-list").forEach(fitNewsList);
});

// ===== お知らせ欄（Googleスプレッドシートから読み込み） =====
// data-sheet に公開CSVのURLがあるお知らせ欄だけ読み込む
// シートは A列：日付（2026/12/21）、B列：内容。1行目は見出し。
function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

function toIsoDate(v) {
  const m = String(v).trim().match(/^(\d{4})[\/\-.年](\d{1,2})[\/\-.月](\d{1,2})/);
  return m ? `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}` : "";
}

document.querySelectorAll(".news-list[data-sheet]").forEach((list) => {
  fetch(list.dataset.sheet)
    .then((res) => {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.text();
    })
    .then((text) => {
      const items = parseCsv(text)
        .slice(1) // 1行目（見出し）は飛ばす
        .map((r) => ({ date: toIsoDate(r[0] || ""), text: (r[1] || "").trim() }))
        .filter((x) => x.date && x.text)
        .sort((a, b) => b.date.localeCompare(a.date)); // 新しい順

      list.innerHTML = "";
      if (!items.length) {
        const li = document.createElement("li");
        li.textContent = "現在お知らせはありません。";
        list.appendChild(li);
        return;
      }
      items.forEach((item) => {
        const li = document.createElement("li");
        const time = document.createElement("time");
        time.dateTime = item.date;
        time.textContent = item.date.replace(/-/g, ".");
        const span = document.createElement("span");
        span.textContent = item.text;
        span.style.whiteSpace = "pre-line"; // セル内の改行をそのまま表示
        li.append(time, span);
        list.appendChild(li);
      });
      fitNewsList(list);
    })
    .catch((err) => console.error("お知らせの読み込みエラー:", err));
});
