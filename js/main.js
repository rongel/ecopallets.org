const header = document.querySelector("[data-header]");
const menu = document.querySelector("[data-menu]");
const nav = document.querySelector("[data-nav]");
const year = document.querySelector("#year");
const form = document.querySelector("#apply-form");
const status = document.querySelector("#form-status");
const branchSelect = document.querySelector("#sucursal");
const companyLine = document.querySelector("[data-empresa]");
const branchField = document.querySelector("[data-sucursal]");
const INTAKE_URL = "https://www.nebulosa.online/FormulariosWeb/api/public/apply/intake";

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
  const company = destino() === "empresa";
  companyLine.hidden = !company;
  branchField.hidden = company;
  branchSelect.required = !company;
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
    document.querySelector("#postula").scrollIntoView();
    branchSelect.focus();
  });
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const kind = destino();
  const option = branchSelect.selectedOptions[0];
  const payload = {
    destino: kind,
    fullName: String(data.get("nombre") || "").trim(),
    email: String(data.get("email") || "").trim(),
    phone: String(data.get("telefono") || "").trim(),
    position: String(data.get("puesto") || "").trim(),
    message: String(data.get("mensaje") || "").trim()
  };

  if (kind === "sucursal") {
    if (!branchSelect.value) {
      status.textContent = "Elige la sucursal donde se registrará la postulación.";
      branchSelect.focus();
      return;
    }
    payload.plantSlug = option?.dataset.slug || "";
    payload.plantLabel = option?.textContent?.trim() || "";
  }

  const button = form.querySelector("button[type='submit']");
  button.disabled = true;
  status.textContent = "Enviando…";
  try {
    const response = await fetch(INTAKE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload)
    });
    let body = null;
    try { body = await response.json(); } catch { body = null; }
    if (!response.ok || body?.success === false) {
      status.textContent = body?.message || "No se pudo registrar la postulación.";
      return;
    }
    const number = body?.data?.applicationNumber;
    status.textContent = number
      ? `Postulación registrada. Número ${number}.`
      : "Postulación registrada.";
    form.reset();
    form.querySelector("input[value='empresa']").checked = true;
    showDestino();
  } catch {
    status.textContent = "No se pudo contactar el sistema de postulaciones. Intenta de nuevo.";
  } finally {
    button.disabled = false;
  }
});
