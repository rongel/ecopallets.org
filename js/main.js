const header = document.querySelector("[data-header]");
const menu = document.querySelector("[data-menu]");
const nav = document.querySelector("[data-nav]");
const year = document.querySelector("#year");
const form = document.querySelector("#apply-form");
const status = document.querySelector("#form-status");
const branchSelect = document.querySelector("#sucursal");
const companyLine = document.querySelector("[data-empresa]");
const branchField = document.querySelector("[data-sucursal]");
const official = document.querySelector("#official-form");
const frame = document.querySelector("#apply-frame");
const APPLY_PAGE = "https://www.nebulosa.online/FormulariosWeb/apply";

if (year) year.textContent = String(new Date().getFullYear());

function onScroll() {
  header.classList.toggle("is-stuck", window.scrollY > 24);
}
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

menu.addEventListener("click", () => {
  const open = nav.classList.toggle("is-open");
  menu.setAttribute("aria-expanded", open ? "true" : "false");
  menu.querySelector(".sr-only").textContent = open ? "Cerrar menú" : "Abrir menú";
});

nav.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    nav.classList.remove("is-open");
    menu.setAttribute("aria-expanded", "false");
  }
});

function destino() {
  return form.querySelector("input[name='destino']:checked").value;
}

function showDestino() {
  companyLine.hidden = destino() !== "empresa";
  branchField.hidden = false;
  branchSelect.required = true;
}

function syncForm() {
  const option = branchSelect.selectedOptions[0];
  const slug = option?.dataset.slug || "";
  if (!branchSelect.value) {
    official.hidden = true;
    frame.removeAttribute("src");
    status.textContent = "";
    return;
  }
  if (!slug) {
    official.hidden = true;
    frame.removeAttribute("src");
    status.textContent = "Esa sucursal todavía no está habilitada para la solicitud completa.";
    return;
  }
  const next = `${APPLY_PAGE}/${encodeURIComponent(slug)}?lang=es`;
  if (frame.getAttribute("src") !== next) frame.src = next;
  official.hidden = false;
  status.textContent = "";
}

form.querySelectorAll("input[name='destino']").forEach((input) => {
  input.addEventListener("change", showDestino);
});
showDestino();

document.querySelectorAll("[data-branch]").forEach((button) => {
  button.addEventListener("click", () => {
    form.querySelector("input[value='sucursal']").checked = true;
    const match = [...branchSelect.options].find((option) => option.textContent === button.dataset.branch);
    if (match) branchSelect.value = match.value;
    showDestino();
    syncForm();
    document.querySelector("#postula").scrollIntoView();
  });
});

branchSelect.addEventListener("change", syncForm);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  syncForm();
});
