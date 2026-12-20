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
