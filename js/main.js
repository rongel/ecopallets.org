const header = document.querySelector("[data-header]");
const menu = document.querySelector("[data-menu]");
const nav = document.querySelector("[data-nav]");
const year = document.querySelector("#year");
const form = document.querySelector("#apply-form");
const status = document.querySelector("#form-status");
const branchSelect = document.querySelector("#sucursal");
const branchField = document.querySelector("[data-sucursal]");
const companyLine = document.querySelector("[data-empresa]");
const CONTACT_EMAIL = "contacto@ecopallets.org";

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
  const branch = destino() === "sucursal";
  branchField.hidden = !branch;
  companyLine.hidden = branch;
  branchSelect.required = branch;
}

form.querySelectorAll("input[name='destino']").forEach((input) => {
  input.addEventListener("change", showDestino);
});

document.querySelectorAll("[data-branch]").forEach((button) => {
  button.addEventListener("click", () => {
    form.querySelector("input[value='sucursal']").checked = true;
    branchSelect.value = button.dataset.branch;
    showDestino();
    document.querySelector("#postula").scrollIntoView();
    branchSelect.focus();
  });
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const nombre = String(data.get("nombre") || "").trim();
  const email = String(data.get("email") || "").trim();
  const telefono = String(data.get("telefono") || "").trim();
  const puesto = String(data.get("puesto") || "").trim();
  const mensaje = String(data.get("mensaje") || "").trim();
  const sucursal = String(data.get("sucursal") || "").trim();
  const esSucursal = destino() === "sucursal";

  if (!nombre || !email || !mensaje || !email.includes("@")) {
    status.textContent = "Completa nombre, email y mensaje.";
    return;
  }
  if (esSucursal && !sucursal) {
    status.textContent = "Elige la sucursal.";
    branchSelect.focus();
    return;
  }

  const donde = esSucursal ? sucursal : "Eco Service LLC";
  const asunto = `Postulación · ${donde}`;
  const body = [
    `Destino: ${esSucursal ? "Sucursal" : "Empresa"}`,
    `Empresa o sucursal: ${donde}`,
    `Nombre: ${nombre}`,
    `Email: ${email}`,
    `Teléfono: ${telefono || "—"}`,
    `Puesto: ${puesto || "—"}`,
    "",
    mensaje
  ].join("\n");

  window.location.href =
    `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(body)}`;
  status.textContent = `Postulación a ${donde}. Se abrió tu correo.`;
});
