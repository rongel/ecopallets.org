(() => {
const API = "https://www.nebulosa.online/FormulariosWeb";
const fieldsHost = document.querySelector("#application-fields");
const actions = document.querySelector("#application-actions");
const status = document.querySelector("#form-status");

let loadToken = 0;
let current = null;
let lastSlug = "";

function tr(key) {
  return window.EcoLang ? EcoLang.t(key) : key;
}

function uiLang() {
  return window.EcoLang ? EcoLang.lang() : "en";
}

function todayIso() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function clearForm() {
  loadToken += 1;
  current = null;
  lastSlug = "";
  fieldsHost.hidden = true;
  fieldsHost.innerHTML = "";
  actions.hidden = true;
}

async function readJson(response) {
  const body = await response.json();
  if (!response.ok || body.success === false) {
    throw new Error(body.message || "No se pudo leer la solicitud.");
  }
  return body.data;
}

function ruleMatches(operator, value, compare) {
  const left = String(value ?? "").toLowerCase();
  const right = String(compare ?? "").toLowerCase();
  switch (String(operator || "").toLowerCase()) {
    case "equals": return left === right;
    case "notequals": return left !== right;
    case "contains": return left.includes(right);
    case "isempty": return !left.trim();
    case "isnotempty": return !!left.trim();
    default: return false;
  }
}

function fieldValue(id) {
  const el = fieldsHost.querySelector(`[data-field-id="${id}"]`);
  if (!el) return "";
  if (el.dataset.fieldType === "YesNo" || el.dataset.fieldType === "Radio") {
    return el.querySelector("input:checked")?.value || "";
  }
  return el.value || "";
}

function applyRules() {
  if (!current) return;
  const values = {};
  fieldsHost.querySelectorAll("[data-field-id]").forEach((el) => {
    values[el.dataset.fieldId] = fieldValue(el.dataset.fieldId);
  });
  (current.form.rules || []).filter((rule) => rule.isActive !== false).forEach((rule) => {
    const wrap = fieldsHost.querySelector(`[data-wrap="${rule.targetFieldId}"]`);
    if (!wrap) return;
    const match = ruleMatches(rule.operator, values[rule.sourceFieldId], rule.compareValue);
    if (rule.action === "Show") wrap.hidden = !match;
    if (rule.action === "Hide") wrap.hidden = match;
    if (rule.action === "Require") {
      wrap.dataset.required = match ? "1" : "0";
      wrap.querySelectorAll("input, select, textarea").forEach((input) => {
        if (input.type !== "radio") input.required = !!match;
      });
    }
  });
}

function labelFor(field) {
  const text = document.createElement("span");
  text.textContent = field.isRequired ? `${field.label} *` : field.label;
  return text;
}

function control(field, jobs, documents) {
  const type = field.fieldType;
  if (type === "LongText") {
    const area = document.createElement("textarea");
    area.rows = 4;
    area.dataset.fieldId = field.id;
    area.dataset.fieldType = type;
    return area;
  }
  if (type === "YesNo" || type === "Radio") {
    const group = document.createElement("div");
    group.className = "yesno";
    group.dataset.fieldId = field.id;
    group.dataset.fieldType = type;
    (field.options || []).forEach((option) => {
      const choice = document.createElement("label");
      const input = document.createElement("input");
      input.type = "radio";
      input.name = field.id;
      input.value = option.value;
      choice.append(input, document.createTextNode(option.label));
      group.append(choice);
    });
    return group;
  }
  if (type === "Dropdown") {
    const select = document.createElement("select");
    select.dataset.fieldId = field.id;
    select.dataset.fieldType = type;
    const empty = document.createElement("option");
    empty.value = "";
    empty.textContent = tr("form.select");
    select.append(empty);
    const name = (field.internalName || "").toLowerCase();
    const purpose = (field.systemPurpose || "").toLowerCase();
    let items = field.options || [];
    if (name === "position_applied" || purpose === "position") items = jobs;
    if (name === "identity_document_type" || purpose === "identification") items = documents;
    items.forEach((item) => {
      const option = document.createElement("option");
      option.value = item.value || item.code;
      option.textContent = item.label || (uiLang() === "en" ? item.nameEn : item.nameEs) || item.nameEs || item.nameEn || option.value;
      select.append(option);
    });
    return select;
  }
  if (type === "File" || type === "Image") {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = field.allowedExtensions || ".pdf,.jpg,.jpeg,.png,image/*";
    input.dataset.fieldId = field.id;
    input.dataset.fieldType = type;
    return input;
  }
  if (type === "DrawnSignature" || type === "Signature") {
    const box = document.createElement("div");
    box.dataset.fieldId = field.id;
    box.dataset.fieldType = type;
    const canvas = document.createElement("canvas");
    canvas.className = "sig-pad";
    canvas.width = 700;
    canvas.height = 180;
    const context = canvas.getContext("2d");
    context.strokeStyle = "#07111f";
    context.lineWidth = 2;
    context.lineCap = "round";
    let drawing = false;
    const point = (event) => {
      const rect = canvas.getBoundingClientRect();
      const source = event.touches ? event.touches[0] : event;
      return {
        x: (source.clientX - rect.left) * (canvas.width / rect.width),
        y: (source.clientY - rect.top) * (canvas.height / rect.height)
      };
    };
    const start = (event) => {
      event.preventDefault();
      drawing = true;
      const p = point(event);
      context.beginPath();
      context.moveTo(p.x, p.y);
    };
    const move = (event) => {
      if (!drawing) return;
      event.preventDefault();
      const p = point(event);
      context.lineTo(p.x, p.y);
      context.stroke();
    };
    canvas.addEventListener("mousedown", start);
    canvas.addEventListener("mousemove", move);
    canvas.addEventListener("mouseup", () => { drawing = false; });
    canvas.addEventListener("mouseleave", () => { drawing = false; });
    canvas.addEventListener("touchstart", start, { passive: false });
    canvas.addEventListener("touchmove", move, { passive: false });
    canvas.addEventListener("touchend", () => { drawing = false; });
    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "linkish";
    clear.textContent = tr("form.clearSign");
    clear.addEventListener("click", () => context.clearRect(0, 0, canvas.width, canvas.height));
    box._empty = () => {
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
      for (let i = 3; i < pixels.length; i += 4) if (pixels[i] !== 0) return false;
      return true;
    };
    box._url = () => canvas.toDataURL("image/png");
    box.append(canvas, clear);
    return box;
  }
  const input = document.createElement("input");
  input.dataset.fieldId = field.id;
  input.dataset.fieldType = type;
  if (type === "Date") input.type = "date";
  else if (type === "Email") input.type = "email";
  else if (type === "Phone") input.type = "tel";
  else input.type = "text";
  return input;
}

function renderRepeatable(field, children) {
  const wrap = document.createElement("div");
  wrap.dataset.fieldId = field.id;
  wrap.dataset.fieldType = "RepeatableGroup";
  const list = document.createElement("div");
  list.className = "rep-list";
  const add = document.createElement("button");
  add.type = "button";
  add.className = "linkish";
  add.textContent = tr("form.addEmployer");
  add.addEventListener("click", () => {
    const card = document.createElement("div");
    card.className = "rep-card";
    children.forEach((child) => {
      const block = document.createElement("label");
      block.append(labelFor({ ...child, isRequired: false }));
      const input = document.createElement(child.fieldType === "LongText" ? "textarea" : "input");
      if (child.fieldType === "Date") input.type = "date";
      else if (input.tagName === "INPUT") input.type = "text";
      input.dataset.repKey = child.internalName || child.label;
      block.append(input);
      card.append(block);
    });
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "linkish";
    remove.textContent = tr("form.remove");
    remove.addEventListener("click", () => card.remove());
    card.append(remove);
    list.append(card);
  });
  wrap.append(list, add);
  return wrap;
}

function renderFields(form, jobs, documents) {
  fieldsHost.innerHTML = "";
  const children = new Map();
  (form.fields || []).forEach((field) => {
    if (!field.parentFieldId) return;
    const list = children.get(field.parentFieldId) || [];
    list.push(field);
    children.set(field.parentFieldId, list);
  });
  const top = (form.fields || [])
    .filter((field) => field.isActive !== false && !field.parentFieldId)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  top.forEach((field) => {
    const name = (field.internalName || "").toLowerCase();
    if (name === "application_date" || name === "cert_date") {
      const hidden = document.createElement("input");
      hidden.type = "hidden";
      hidden.value = todayIso();
      hidden.dataset.fieldId = field.id;
      hidden.dataset.fieldType = "Date";
      fieldsHost.append(hidden);
      return;
    }
    if (field.fieldType === "LegalText") {
      const note = document.createElement("p");
      note.className = "legal";
      note.textContent = field.description || field.label;
      fieldsHost.append(note);
      return;
    }
    if (field.fieldType === "Section") {
      const section = document.createElement("div");
      section.className = "app-section";
      const title = document.createElement("h3");
      title.textContent = field.label;
      section.append(title);
      fieldsHost.append(section);
      return;
    }
    const block = document.createElement("div");
    block.className = "field";
    block.dataset.wrap = field.id;
    if (field.isRequired) block.dataset.required = "1";
    block.append(labelFor(field));
    if (field.description) {
      const help = document.createElement("span");
      help.className = "field-help";
      help.textContent = field.description;
      block.append(help);
    }
    const input = field.fieldType === "RepeatableGroup"
      ? renderRepeatable(field, children.get(field.id) || [])
      : control(field, jobs, documents);
    if (field.isRequired && input.dataset && input.dataset.fieldType !== "YesNo" && input.tagName !== "DIV") {
      input.required = true;
    }
    block.append(input);
    fieldsHost.append(block);
  });
  fieldsHost.hidden = false;
  actions.hidden = false;
  applyRules();
}

function visible(el) {
  return !el.closest("[hidden]") && el.getClientRects().length > 0;
}

function missingRequired() {
  const nodes = [...fieldsHost.querySelectorAll("[data-field-id]")];
  for (const el of nodes) {
    const wrap = el.closest("[data-wrap]") || el;
    if (!visible(wrap)) continue;
    const required = wrap.dataset.required === "1" || el.required;
    if (!required) continue;
    const type = el.dataset.fieldType;
    if (type === "YesNo" || type === "Radio") {
      if (!el.querySelector("input:checked")) return wrap;
      continue;
    }
    if (type === "File" || type === "Image") {
      if (!el.files?.length) return wrap;
      continue;
    }
    if (type === "DrawnSignature" || type === "Signature") {
      if (el._empty()) return wrap;
      continue;
    }
    if (type === "RepeatableGroup") continue;
    if (!String(el.value || "").trim()) return wrap;
  }
  return null;
}

function dataUrlToBlob(dataUrl) {
  const [head, body] = dataUrl.split(",");
  const mime = /data:(.*?);/.exec(head)?.[1] || "image/png";
  const binary = atob(body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

function collect() {
  const answers = [];
  const files = [];
  fieldsHost.querySelectorAll("[data-field-id]").forEach((el) => {
    const fieldId = el.dataset.fieldId;
    const type = el.dataset.fieldType;
    if (type === "File" || type === "Image") {
      [...(el.files || [])].forEach((file) => files.push({ fieldId, file }));
      return;
    }
    if (type === "RepeatableGroup") {
      const entries = [...el.querySelectorAll(".rep-card")].map((card) => {
        const entry = {};
        card.querySelectorAll("[data-rep-key]").forEach((input) => {
          entry[input.dataset.repKey] = input.value;
        });
        return entry;
      });
      answers.push({ fieldId, value: JSON.stringify(entries), valueJson: entries });
      return;
    }
    if (type === "DrawnSignature" || type === "Signature") {
      if (el._empty()) {
        answers.push({ fieldId, value: "" });
        return;
      }
      const dataUrl = el._url();
      answers.push({
        fieldId,
        value: "SIGNED",
        valueJson: { signatureType: "DrawnSignature", dataUrl }
      });
      files.push({ fieldId, file: new File([dataUrlToBlob(dataUrl)], "signature.png", { type: "image/png" }) });
      return;
    }
    if (type === "YesNo" || type === "Radio") {
      answers.push({ fieldId, value: el.querySelector("input:checked")?.value || "" });
      return;
    }
    answers.push({ fieldId, value: el.value || "" });
  });
  return { answers, files };
}

async function load(slug) {
  const token = ++loadToken;
  lastSlug = slug;
  current = null;
  const lang = uiLang();
  fieldsHost.hidden = true;
  fieldsHost.innerHTML = "";
  actions.hidden = true;
  status.textContent = tr("form.loading");
  const headers = { Accept: "application/json", "Accept-Language": lang };
  try {
    const [plant, form, jobs, documents] = await Promise.all([
      fetch(`${API}/api/public/apply/${encodeURIComponent(slug)}?lang=${lang}`, { headers }).then(readJson),
      fetch(`${API}/api/public/forms/ea-application?lang=${lang}`, { headers }).then(readJson),
      fetch(`${API}/api/public/job-positions?lang=${lang}`, { headers }).then(readJson),
      fetch(`${API}/api/public/document-types?lang=${lang}`, { headers }).then(readJson)
    ]);
    if (token !== loadToken) return;
    current = { slug, plant, form };
    renderFields(form, jobs || [], documents || []);
    status.textContent = "";
  } catch {
    if (token !== loadToken) return;
    status.textContent = tr("form.cors");
  }
}

async function submit() {
  if (!current) {
    status.textContent = tr("form.choose");
    return;
  }
  const invalid = missingRequired();
  if (invalid) {
    status.textContent = tr("form.missing");
    invalid.scrollIntoView({ block: "center" });
    return;
  }
  const button = actions.querySelector("button");
  button.disabled = true;
  const lang = uiLang();
  status.textContent = tr("form.sending");
  const payload = collect();
  const body = new FormData();
  body.append("answers", JSON.stringify(payload.answers));
  body.append("lang", lang);
  body.append("plantSlug", current.slug);
  if (current.plant.plantFormId) body.append("plantFormId", current.plant.plantFormId);
  body.append("clientMeta", JSON.stringify({
    collectedAt: new Date().toISOString(),
    pageUrl: location.href,
    language: lang
  }));
  payload.files.forEach(({ fieldId, file }) => body.append(`file_${fieldId}`, file));
  try {
    const response = await fetch(`${API}/api/public/forms/ea-application/submit?lang=${lang}`, {
      method: "POST",
      body,
      headers: { Accept: "application/json" }
    });
    const json = await response.json();
    if (!response.ok || json.success === false) {
      throw new Error(json.message || tr("form.failSave"));
    }
    const number = json.data?.submissionNumber;
    fieldsHost.innerHTML = "";
    actions.hidden = true;
    current = null;
    status.textContent = number
      ? `${json.data.successMessage || tr("form.saved")} ${tr("form.number")} ${number}.`
      : (json.data?.successMessage || json.message || tr("form.saved"));
  } catch (error) {
    status.textContent = error instanceof TypeError
      ? tr("form.failContact")
      : (error.message || tr("form.failSave"));
  } finally {
    button.disabled = false;
  }
}

fieldsHost.addEventListener("input", applyRules);
fieldsHost.addEventListener("change", applyRules);

function setLang() {
  if (lastSlug) load(lastSlug);
}

window.EcoApply = { load, clear: clearForm, submit, setLang };
})();
