(() => {
const header = document.querySelector("[data-header]");
const menu = document.querySelector("[data-menu]");
const nav = document.querySelector("[data-nav]");
const year = document.querySelector("#year");
const form = document.querySelector("#apply-form");
const status = document.querySelector("#form-status");
const branchSelect = document.querySelector("#sucursal");
const companyLine = document.querySelector("[data-empresa]");
const branchField = document.querySelector("[data-sucursal]");

if (year) year.textContent = String(new Date().getFullYear());

function onScroll() {
  header.classList.toggle("is-stuck", window.scrollY > 24);
}
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

menu.addEventListener("click", () => {
  const open = nav.classList.toggle("is-open");
  menu.setAttribute("aria-expanded", open ? "true" : "false");
  menu.querySelector(".sr-only").textContent = open ? EcoLang.t("menu.close") : EcoLang.t("menu.open");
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

function plantMatches(option, plant) {
  const text = option.textContent.toLowerCase();
  const city = (plant.city || "").toLowerCase();
  const name = (plant.name || "").toLowerCase();
  const state = (plant.stateName || "").toLowerCase();
  if (city && text.includes(city)) return true;
  if (name && text.includes(name)) return true;
  return state && text.includes(state);
}

function bindPlants(plants) {
  [...branchSelect.options].filter((option) => option.value).forEach((option) => {
    const matches = plants.filter((plant) => plant.slug && plantMatches(option, plant));
    if (matches.length === 1) option.dataset.slug = matches[0].slug;
  });
  if (branchSelect.value) syncForm();
}

fetch("https://www.nebulosa.online/FormulariosWeb/api/public/apply/plants", {
  headers: { Accept: "application/json" }
})
  .then((response) => response.json())
  .then((json) => {
    if (Array.isArray(json?.data)) bindPlants(json.data);
  })
  .catch(() => {});

function syncForm() {
  const option = branchSelect.selectedOptions[0];
  const slug = option?.dataset.slug || "";
  if (!branchSelect.value) {
    EcoApply.clear();
    status.textContent = "";
    return;
  }
  if (!slug) {
    EcoApply.clear();
    status.textContent = EcoLang.t("branch.unavailable");
    return;
  }
  EcoApply.load(slug, option.textContent.trim());
}

form.querySelectorAll("input[name='destino']").forEach((input) => {
  input.addEventListener("change", showDestino);
});
showDestino();

branchSelect.addEventListener("change", syncForm);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  EcoApply.submit();
});

const visitLine = document.querySelector(".visits");
const visitCount = document.querySelector("#visit-count");
const visitUrl = "https://counter.itzadetunji.com/track?type=website&url=" + encodeURIComponent("https://ecopallets.org");

let visitsTotal = null;

function showVisits(total) {
  visitsTotal = total;
  visitCount.textContent = Number(total).toLocaleString(document.documentElement.lang === "en" ? "en-US" : "es");
  visitLine.hidden = false;
}

if (visitLine && visitCount) {
  const seen = sessionStorage.getItem("eco-visit") === "1";
  fetch(seen ? `${visitUrl}&preview=1` : visitUrl)
    .then((response) => response.json())
    .then((json) => {
      const total = json?.data?.total_visits;
      if (typeof total !== "number") return;
      showVisits(total);
      sessionStorage.setItem("eco-visit", "1");
    })
    .catch(() => {});
  document.addEventListener("click", (event) => {
    if (visitsTotal == null || !event.target.closest("[data-lang]")) return;
    showVisits(visitsTotal);
  });
}
})();
