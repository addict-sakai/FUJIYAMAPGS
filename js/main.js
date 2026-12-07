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
