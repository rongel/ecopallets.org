const header = document.querySelector("[data-header]");
const menu = document.querySelector("[data-menu]");
const nav = document.querySelector("[data-nav]");
const year = document.querySelector("#year");
const form = document.querySelector("#contact-form");
const status = document.querySelector("#form-status");
const CONTACT_EMAIL = "contacto@ecopallets.org";

if (year) year.textContent = String(new Date().getFullYear());

function onScroll() {
  header.classList.toggle("is-stuck", window.scrollY > 8);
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

document.querySelectorAll("[data-filter]").forEach((button) => {
  button.addEventListener("click", () => {
    const filter = button.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach((item) => {
      const on = item === button;
      item.classList.toggle("is-on", on);
      item.setAttribute("aria-pressed", on ? "true" : "false");
    });
    document.querySelectorAll(".plant").forEach((plant) => {
      const show = filter === "all" || plant.dataset.country === filter;
      plant.hidden = !show;
    });
  });
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const nombre = String(data.get("nombre") || "").trim();
  const email = String(data.get("email") || "").trim();
  const telefono = String(data.get("telefono") || "").trim();
  const asunto = String(data.get("asunto") || "Contacto web").trim();
  const mensaje = String(data.get("mensaje") || "").trim();

  if (!nombre || !email || !mensaje || !email.includes("@")) {
    status.textContent = "Completa nombre, email y mensaje.";
    return;
  }

  const body = [
    `Nombre: ${nombre}`,
    `Email: ${email}`,
    `Teléfono: ${telefono || "—"}`,
    "",
    mensaje
  ].join("\n");

  window.location.href =
    `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(body)}`;
  status.textContent = `Se abrió tu correo para enviar el mensaje a ${CONTACT_EMAIL}.`;
});
