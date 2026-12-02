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

const plantPoints = {
  "salt-lake": [40.7608, -111.891],
  tulsa: [36.154, -95.9928],
  "oklahoma-city": [35.4676, -97.5164],
  tolleson: [33.4504, -112.2586],
  spokane: [47.6588, -117.426],
  dallas: [32.7767, -96.797]
};

let plantLocked = false;

function selectPlantFromLink() {
  const requested = new URL(location.href).searchParams.get("planta");
  if (!requested) return;
  const option = [...branchSelect.options].find((item) => item.value === requested);
  if (!option) return;
  plantLocked = true;
  const branchRadio = form.querySelector("input[name='destino'][value='sucursal']");
  if (branchRadio) {
    branchRadio.checked = true;
    showDestino();
  }
  branchSelect.value = requested;
  syncForm();
}

selectPlantFromLink();

function distanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (value) => value * Math.PI / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}

function preselectPlant(lat, lng) {
  if (plantLocked || branchSelect.value) return;
  let chosen = "";
  let best = Infinity;
  Object.entries(plantPoints).forEach(([value, point]) => {
    const km = distanceKm(lat, lng, point[0], point[1]);
    if (km < best) {
      best = km;
      chosen = value;
    }
  });
  if (!chosen || ![...branchSelect.options].some((option) => option.value === chosen)) return;
  branchSelect.value = chosen;
  syncForm();
}

function readGeo(json) {
  const lat = Number(json.latitude);
  const lng = Number(json.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

fetch("https://get.geojs.io/v1/ip/geo.json")
  .then((response) => response.json())
  .then((json) => readGeo(json) || Promise.reject())
  .catch(() => fetch("https://ipwho.is/").then((response) => response.json()).then(readGeo))
  .then((position) => {
    if (position) preselectPlant(position.lat, position.lng);
  })
  .catch(() => {});

branchSelect.addEventListener("change", (event) => {
  if (event.isTrusted) plantLocked = true;
  syncForm();
});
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

const referDialog = document.querySelector("#refer-dialog");
const referButton = document.querySelector("[data-refer]");

function applyLink() {
  const url = new URL(location.href);
  const planta = url.searchParams.get("planta");
  url.hash = "postula";
  url.search = "";
  if (planta) url.searchParams.set("planta", planta);
  return url.href;
}

function fillShareLinks() {
  const link = applyLink();
  const text = EcoLang.t("refer.message");
  const subject = EcoLang.t("refer.subject");
  const set = (kind, href) => {
    const el = referDialog.querySelector(`[data-share="${kind}"]`);
    if (el) el.href = href;
  };
  set("whatsapp", `https://wa.me/?text=${encodeURIComponent(`${text} ${link}`)}`);
  set("mail", `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`${text}\n\n${link}`)}`);
  set("facebook", `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`);
  set("linkedin", `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(link)}`);
  set("x", `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(link)}`);
}

if (referDialog && referButton) {
  const more = referDialog.querySelector("[data-share=more]");
  if (more && navigator.share) more.hidden = false;
  referButton.addEventListener("click", () => {
    fillShareLinks();
    referDialog.showModal();
  });
  referDialog.querySelector("[data-refer-close]").addEventListener("click", () => referDialog.close());
  referDialog.addEventListener("click", (event) => {
    if (event.target === referDialog) referDialog.close();
  });
  referDialog.querySelector("[data-share=copy]").addEventListener("click", async () => {
    const button = referDialog.querySelector("[data-share=copy]");
    try {
      await navigator.clipboard.writeText(applyLink());
      const label = button.querySelector("[data-i18n]") || button;
      label.textContent = EcoLang.t("refer.copied");
      setTimeout(() => { label.textContent = EcoLang.t("refer.copy"); }, 1600);
    } catch {
      const label = button.querySelector("[data-i18n]") || button;
      label.textContent = applyLink();
    }
  });
  if (more) {
    more.addEventListener("click", async () => {
      const link = applyLink();
      try {
        await navigator.share({
          title: EcoLang.t("refer.subject"),
          text: EcoLang.t("refer.message"),
          url: link
        });
      } catch { /* el usuario cerró el menú */ }
    });
  }
}
})();
