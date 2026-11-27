import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.86.0/+esm";

const CONTACT = "wshp.no1@gmail.com";
const DRAFT_KEY = "dmb-cal-draft";
const supabase = createClient(window.CAL_CONFIG.supabaseUrl, window.CAL_CONFIG.anonKey);
const app = document.querySelector("#app");
const templates = window.CALENDARS;

const draft = {
  templateId: null,
  screen: "catalog",
  name: "",
  callup: "",
  dembel: "",
  photos: {},
  city: "",
  address: "",
  phone: "",
  zoom: 165,
  pendingKind: null,
};

function templateById(id) {
  return templates.find((item) => item.id === id);
}

function digitalPrice() {
  return Date.now() < Date.parse("2026-12-01T00:00:00+03:00") ? 349 : 549;
}

function fieldsOf(template) {
  return window.CAL_FIELDS[template.group];
}

function ink(template) {
  return template.theme === "dark" ? "#ffffff" : "#B40000";
}

function show(html) {
  app.innerHTML = html;
}

function saveLocal() {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({
      templateId: draft.templateId,
      screen: draft.screen,
      name: draft.name,
      callup: draft.callup,
      dembel: draft.dembel,
      city: draft.city,
      address: draft.address,
      phone: draft.phone,
      zoom: draft.zoom,
      photos: draft.photos,
    }));
  } catch (e) {}
}

function loadLocal() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    Object.assign(draft, data);
  } catch (e) {}
}

function posterHTML(template, opts) {
  const photos = template.photos.map((slot) => {
    const photo = draft.photos[slot.id];
    const loading = photo && photo.loading;
    const inner = photo && !loading
      ? `<img alt="" src="${photo.src}" style="object-position:${photo.x}% ${photo.y}%">`
      : `<em>${loading ? "Загружаю…" : opts.interactive ? "Добавить фото" : ""}</em>`;
    const tag = opts.interactive ? "button" : "div";
    const busy = loading ? " busy" : "";
    return `<${tag} class="slot${busy}" data-slot="${slot.id}" type="button" style="left:${slot.x}%;top:${slot.y}%;width:${slot.w}%;height:${slot.h}%">${inner}</${tag}>`;
  }).join("");
  const texts = fieldsOf(template).map((field) => {
    const value = draft[field.id] || "";
    return `<div class="on-poster" style="left:${field.x}%;top:${field.y}%">${value}</div>`;
  }).join("");
  const wmClass = opts.watermark ? " wm-editor" : "";
  const mark = opts.watermark ? `<img class="wm${wmClass}" alt="" src="assets/watermark.png">` : "";
  return `<div class="poster ${template.theme}" data-id="${template.id}">
    ${photos}
    <img class="base" alt="" src="assets/${template.id}-base.png">
    ${texts}
    ${mark}
  </div>`;
}

function checklistHTML(template) {
  const need = [
    { ok: Boolean(draft.name), text: "Имя" },
    { ok: Boolean(draft.callup), text: "Дата призыва" },
    { ok: Boolean(draft.dembel), text: "Дата дембеля" },
  ];
  if (template.photos.length) {
    template.photos.forEach((slot, index) => {
      need.push({ ok: Boolean(draft.photos[slot.id] && !draft.photos[slot.id].loading), text: "Фото " + (index + 1) });
    });
  }
  return `<ul class="steps">${need.map((item) => `<li class="${item.ok ? "done" : ""}">${item.text}</li>`).join("")}</ul>`;
}

function fieldsFormHTML(template) {
  return fieldsOf(template).map((field) => `
    <label>${field.label}
      <input data-field="${field.id}" placeholder="${field.placeholder}" value="${(draft[field.id] || "").replace(/"/g, "&quot;")}">
    </label>`).join("");
}

function bindFields() {
  app.querySelectorAll("[data-field]").forEach((input) => {
    input.addEventListener("input", () => {
      draft[input.dataset.field] = input.value;
      saveLocal();
      syncPosterText();
      syncChecklist();
    });
  });
}

function syncPosterText() {
  const template = templateById(draft.templateId);
  if (!template) return;
  const nodes = [...app.querySelectorAll(".on-poster")];
  fieldsOf(template).forEach((field, index) => {
    if (nodes[index]) nodes[index].textContent = draft[field.id] || "";
  });
}

function syncChecklist() {
  const template = templateById(draft.templateId);
  const list = app.querySelector(".steps");
  if (!list || !template) return;
  list.outerHTML = checklistHTML(template);
  const look = document.querySelector("#look");
  if (look) look.disabled = !editorReady(template);
}

function bindPoster(template) {
  app.querySelectorAll("[data-slot]").forEach((slot) => {
    slot.addEventListener("click", () => pickPhoto(template, slot.dataset.slot));
  });
}

function pickPhoto(template, slotId) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.addEventListener("change", () => {
    const file = input.files && input.files[0];
    if (!file) return;
    draft.photos[slotId] = { loading: true };
    saveLocal();
    renderEditor();
    const reader = new FileReader();
    reader.onload = () => {
      draft.photos[slotId] = { src: reader.result, x: 50, y: 50 };
      saveLocal();
      renderEditor();
    };
    reader.onerror = () => {
      delete draft.photos[slotId];
      saveLocal();
      renderEditor();
    };
    reader.readAsDataURL(file);
  });
  input.click();
}

function renderCatalog() {
  draft.screen = "catalog";
  saveLocal();
  const groups = [["variant1", "Вариант 1"], ["variant2", "Вариант 2"]];
  const rows = groups.map(([group, title]) => {
    const cards = templates.filter((item) => item.group === group).map((item) => `
      <button class="card" data-open="${item.id}">
        <img alt="${item.title}" src="assets/${item.id}-preview.jpg">
        <span>${item.title}</span>
      </button>`).join("");
    return `<section class="group"><h2>${title}</h2><div class="row">${cards}</div></section>`;
  }).join("");
  show(`<div class="wrap">${rows}<section class="group"><h2>Другие</h2><p class="soon">Следующие листы добавим следом.</p></section></div>`);
  app.querySelectorAll("[data-open]").forEach((card) => {
    card.addEventListener("click", () => {
      draft.templateId = card.dataset.open;
      draft.photos = {};
      saveLocal();
      renderEditor();
    });
  });
}

function editorReady(template) {
  const missingPhoto = template.photos.some((slot) => !draft.photos[slot.id] || draft.photos[slot.id].loading);
  return draft.name && draft.callup && draft.dembel && !missingPhoto;
}

function renderEditor() {
  const template = templateById(draft.templateId);
  if (!template) return renderCatalog();
  draft.screen = "editor";
  saveLocal();
  show(`<section class="editor">
    ${checklistHTML(template)}
    <p class="hint">${template.hint || "Заполни поля ниже. На листе видно, как это ляжет. Знак на листе — только для предпросмотра."}</p>
    ${posterHTML(template, { interactive: true, watermark: true })}
  <div class="field-form">${fieldsFormHTML(template)}</div>
    <div class="actions">
      <button class="go" id="look" type="button" ${editorReady(template) ? "" : "disabled"}>Посмотреть крупно</button>
    </div>
    <p class="err" id="err"></p>
  </section>`);
  bindPoster(template);
  bindFields();
  document.querySelector("#look").addEventListener("click", () => {
    const err = document.querySelector("#err");
    if (!editorReady(template)) {
      err.textContent = "Сначала отметь всё в списке выше.";
      return;
    }
    renderPreview();
  });
}

function renderPreview() {
  draft.screen = "preview";
  saveLocal();
  const template = templateById(draft.templateId);
  show(`<section class="preview">
    <div class="tools">
      <button type="button" id="out">Дальше</button>
      <button type="button" id="in">Ближе</button>
      <button type="button" id="back-edit">Правки</button>
    </div>
    <p class="zoom-hint">Потяни лист пальцем или мышью — чуть наклонится, как карточка.</p>
    <div class="zoom" id="zoom">
      <div class="zoom-stage" id="zoom-stage">
        <div class="zoom-card" id="zoom-card">${posterHTML(template, { interactive: false, watermark: true })}</div>
      </div>
    </div>
    <div class="actions">
      <button class="go" id="file" type="button">Скачать без водяного знака · ${digitalPrice()} ₽</button>
      <button class="ghost" id="print" type="button">Заказать печать A2 · 1199 ₽</button>
    </div>
    <p class="price-note">После оплаты файл скачивается в кабинете (PNG под печать A2, не PDF). Чек ЮKassa придёт на почту, если в магазине включены чеки. Вопросы: <a href="mailto:${CONTACT}">${CONTACT}</a></p>
  </section>`);
  const cardUi = bindPreviewCard();
  document.querySelector("#in").addEventListener("click", () => {
    draft.zoom = Math.min(320, draft.zoom + 40);
    cardUi.applyZoom();
    saveLocal();
  });
  document.querySelector("#out").addEventListener("click", () => {
    draft.zoom = Math.max(100, draft.zoom - 40);
    cardUi.applyZoom();
    saveLocal();
  });
  document.querySelector("#back-edit").addEventListener("click", renderEditor);
  document.querySelector("#file").addEventListener("click", () => startPay("digital"));
  document.querySelector("#print").addEventListener("click", () => askAddress());
}

function bindPreviewCard() {
  const stage = document.querySelector("#zoom-stage");
  const card = document.querySelector("#zoom-card");
  const poster = card && card.querySelector(".poster");
  if (!stage || !card || !poster) return { applyZoom: () => {} };

  let panX = 0;
  let panY = 0;
  let active = false;
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let startPanX = 0;
  let startPanY = 0;

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  const clampPan = () => {
    const stageRect = stage.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    const maxX = Math.max(24, (cardRect.width - stageRect.width) * 0.45 + 32);
    const maxY = Math.max(24, (cardRect.height - stageRect.height) * 0.45 + 32);
    panX = clamp(panX, -maxX, maxX);
    panY = clamp(panY, -maxY, maxY);
  };

  const setTransform = (tiltX, tiltY, animate) => {
    card.style.transition = animate ? "transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)" : "none";
    card.style.transform = `translate3d(${panX}px, ${panY}px, 0) rotateX(${tiltX}deg) rotateY(${tiltY}deg)`;
  };

  const applyZoom = () => {
    poster.style.width = draft.zoom + "%";
    requestAnimationFrame(clampPan);
    setTransform(0, 0, true);
  };

  applyZoom();

  stage.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    active = true;
    pointerId = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    startPanX = panX;
    startPanY = panY;
    stage.setPointerCapture(event.pointerId);
    card.classList.add("dragging");
    setTransform(0, 0, false);
  });

  stage.addEventListener("pointermove", (event) => {
    if (!active || event.pointerId !== pointerId) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    panX = startPanX + dx;
    panY = startPanY + dy;
    const tiltY = clamp(dx * 0.055, -16, 16);
    const tiltX = clamp(-dy * 0.055, -16, 16);
    setTransform(tiltX, tiltY, false);
  });

  const endDrag = (event) => {
    if (!active || (event.pointerId !== undefined && event.pointerId !== pointerId)) return;
    active = false;
    card.classList.remove("dragging");
    try {
      stage.releasePointerCapture(pointerId);
    } catch (e) {}
    clampPan();
    setTransform(0, 0, true);
  };

  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);

  return { applyZoom };
}

function askAddress() {
  draft.screen = "address";
  saveLocal();
  show(`<section class="sheet">
    <h2>Куда везти A2</h2>
    <label>Город<input id="city" value="${draft.city}"></label>
    <label>Адрес<textarea id="address" rows="3">${draft.address}</textarea></label>
    <label>Телефон<input id="phone" value="${draft.phone}" inputmode="tel"></label>
    <div class="actions">
      <button class="go" id="ship" type="button">Дальше к оплате · 1199 ₽</button>
      <button class="ghost" id="back" type="button">Назад</button>
    </div>
    <p class="err" id="err"></p>
    <p class="price-note">1199 ₽ — печать. Доставку посчитаем и напишем на твою почту. Я вижу заказ в базе и связываюсь сам, если нужно уточнить адрес.</p>
  </section>`);
  document.querySelector("#back").addEventListener("click", renderPreview);
  document.querySelector("#ship").addEventListener("click", () => {
    draft.city = document.querySelector("#city").value.trim();
    draft.address = document.querySelector("#address").value.trim();
    draft.phone = document.querySelector("#phone").value.trim();
    saveLocal();
    if (!draft.city || !draft.address || !draft.phone) {
      document.querySelector("#err").textContent = "Нужны город, адрес и телефон.";
      return;
    }
    startPay("print");
  });
}

async function startPay(kind) {
  draft.pendingKind = kind;
  saveLocal();
  const session = await supabase.auth.getSession();
  if (!session.data.session) {
    renderAuth();
    return;
  }
  await createAndPay(kind, session.data.session);
}

let authEmail = "";

function renderAuth(otpStep) {
  if (!otpStep) {
    show(`<section class="sheet">
      <h2>Почта</h2>
      <p class="hint">Пришлём код. На эту же почту уйдёт чек от ЮKassa, здесь останется заказ.</p>
      <label>Почта<input id="email" type="email" autocomplete="email" value="${authEmail}"></label>
      <div class="actions">
        <button class="go" id="send-code" type="button">Получить код</button>
      </div>
      <p class="err" id="err"></p>
    </section>`);
    document.querySelector("#send-code").addEventListener("click", sendAuthCode);
    return;
  }
  show(`<section class="sheet">
    <h2>Код из письма</h2>
    <p class="hint">Отправили на ${authEmail}. Если письма нет, загляни в «Спам».</p>
    <label>Код<input id="otp" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="8"></label>
    <div class="actions">
      <button class="go" id="verify-code" type="button">${draft.pendingKind ? "Войти и оплатить" : "Войти в кабинет"}</button>
      <button class="ghost" id="resend" type="button">Отправить код снова</button>
    </div>
    <p class="err" id="err"></p>
  </section>`);
  document.querySelector("#verify-code").addEventListener("click", verifyAuthCode);
  document.querySelector("#resend").addEventListener("click", sendAuthCode);
}

async function sendAuthCode() {
  const emailInput = document.querySelector("#email");
  const err = document.querySelector("#err");
  const email = (emailInput ? emailInput.value : authEmail).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    err.textContent = "Нужна почта.";
    return;
  }
  authEmail = email;
  const button = document.querySelector("#send-code") || document.querySelector("#resend");
  if (button) button.disabled = true;
  err.textContent = "Отправляем код.";
  const sent = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true },
  });
  if (button) button.disabled = false;
  if (sent.error) {
    err.textContent = sent.error.message;
    return;
  }
  renderAuth(true);
}

async function verifyAuthCode() {
  const err = document.querySelector("#err");
  const token = document.querySelector("#otp").value.trim().replace(/\s+/g, "");
  if (!token) {
    err.textContent = "Введи код из письма.";
    return;
  }
  const auth = await supabase.auth.verifyOtp({
    email: authEmail,
    token,
    type: "email",
  });
  if (auth.error || !auth.data.session) {
    err.textContent = auth.error ? auth.error.message : "Код не подошёл.";
    return;
  }
  if (draft.pendingKind) await createAndPay(draft.pendingKind, auth.data.session);
  else await renderCabinet();
}

async function createAndPay(kind, session) {
  const template = templateById(draft.templateId);
  const inserted = await supabase.from("calendar_orders").insert({
    user_id: session.user.id,
    email: session.user.email,
    template_id: template.id,
    kind,
    amount: kind === "print" ? 1199 : digitalPrice(),
    status: "pending",
    person_name: draft.name,
    callup: draft.callup,
    dembel: draft.dembel,
    city: draft.city,
    address: draft.address,
    phone: draft.phone,
  }).select("id").single();
  if (inserted.error) {
    show(`<section class="sheet"><p class="err">${inserted.error.message}</p></section>`);
    return;
  }
  await saveDraft(inserted.data.id);
  const response = await fetch(window.CAL_CONFIG.supabaseUrl + "/functions/v1/create-calendar-payment", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: window.CAL_CONFIG.anonKey,
      Authorization: "Bearer " + session.access_token,
    },
    body: JSON.stringify({ orderId: inserted.data.id }),
  });
  const data = await response.json();
  if (!response.ok || !data.confirmation_url) {
    show(`<section class="sheet"><p class="err">${data.message || "Оплата не открылась"}</p></section>`);
    return;
  }
  location.href = data.confirmation_url;
}

function db() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("dmb-cal", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("drafts");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveDraft(orderId) {
  const database = await db();
  await new Promise((resolve, reject) => {
    const tx = database.transaction("drafts", "readwrite");
    tx.objectStore("drafts").put({ ...draft }, orderId);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

async function loadDraft(orderId) {
  const database = await db();
  return new Promise((resolve, reject) => {
    const tx = database.transaction("drafts", "readonly");
    const request = tx.objectStore("drafts").get(orderId);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function renderFile(order) {
  const saved = await loadDraft(order.id);
  if (saved) Object.assign(draft, saved);
  const template = templateById(order.template_id || draft.templateId);
  const base = new Image();
  base.src = `assets/${template.id}-base.png`;
  await base.decode();
  const width = 3200;
  const height = Math.round(width * base.height / base.width);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  for (const slot of template.photos) {
    const photo = draft.photos[slot.id];
    if (!photo || photo.loading) continue;
    const image = new Image();
    image.src = photo.src;
    await image.decode();
    const dx = slot.x / 100 * width;
    const dy = slot.y / 100 * height;
    const dw = slot.w / 100 * width;
    const dh = slot.h / 100 * height;
    ctx.save();
    roundRect(ctx, dx, dy, dw, dh, dw * 0.03);
    ctx.clip();
    const scale = Math.max(dw / image.width, dh / image.height);
    const sw = dw / scale;
    const sh = dh / scale;
    const sx = (image.width - sw) * (photo.x / 100);
    const sy = (image.height - sh) * (photo.y / 100);
    ctx.drawImage(image, sx, sy, sw, sh, dx, dy, dw, dh);
    ctx.restore();
  }
  ctx.drawImage(base, 0, 0, width, height);
  await document.fonts.load('40px "Jar Binks"');
  ctx.fillStyle = ink(template);
  ctx.font = `${width * 0.018}px "Jar Binks"`;
  ctx.textBaseline = "top";
  for (const field of fieldsOf(template)) {
    ctx.fillText(draft[field.id] || "", field.x / 100 * width, field.y / 100 * height);
  }
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "kto-lyubit-tot-zhdet.png";
  link.click();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function paidMessage(order) {
  if (order.kind === "print") {
    return `Печать A2 оплачена. Мы напишем на ${order.email} по доставке. Вопросы: ${CONTACT}`;
  }
  return `Файл готов. Нажми «Скачать» — это PNG без знака, под печать A2. Чек ЮKassa уйдёт на ${order.email}.`;
}

async function renderCabinet() {
  const session = await supabase.auth.getSession();
  if (!session.data.session) {
    renderAuth();
    return;
  }
  const orders = await supabase.from("calendar_orders").select("*").order("created_at", { ascending: false });
  const cards = (orders.data || []).map((order) => {
    const template = templateById(order.template_id);
    const paid = order.status === "paid";
    const file = paid && order.kind === "digital"
      ? `<button class="ghost" data-file="${order.id}" type="button">Скачать файл</button>`
      : "";
  const note = paid ? `<p class="hint">${paidMessage(order)}</p>` : "";
    return `<article>
      <strong>${template ? template.title : order.template_id}</strong>
      <p>${order.kind === "print" ? "Печать A2" : "Файл"} · ${order.amount} ₽ · ${paid ? "оплачен" : "ждёт оплату"}</p>
      <p>${order.person_name || ""} · ${order.callup || ""} – ${order.dembel || ""}</p>
      ${order.address ? `<p>${order.city}, ${order.address}, ${order.phone}</p>` : ""}
      ${note}
      ${file}
    </article>`;
  }).join("") || `<p class="hint">Заказов пока нет.</p>`;
  show(`<section class="orders"><h2>Кабинет</h2>
    <p class="contact">Почта для связи: <a href="mailto:${CONTACT}">${CONTACT}</a></p>
    ${cards}
    <div class="actions"><button class="go" id="more" type="button">Сделать ещё один</button></div>
  </section>`);
  document.querySelector("#more").addEventListener("click", () => {
    draft.templateId = null;
    draft.photos = {};
    renderCatalog();
  });
  app.querySelectorAll("[data-file]").forEach((button) => {
    button.addEventListener("click", async () => {
      const order = (orders.data || []).find((item) => item.id === button.dataset.file);
      await renderFile(order);
    });
  });
}

async function resume(orderId) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const order = await supabase.from("calendar_orders").select("*").eq("id", orderId).maybeSingle();
    if (order.data && order.data.status === "paid") {
      if (order.data.kind === "digital") {
        show(`<section class="sheet"><p class="hint">${paidMessage(order.data)}</p><button class="go" id="dl" type="button">Скачать файл</button><button class="ghost" id="cab" type="button">В кабинет</button></section>`);
        document.querySelector("#dl").addEventListener("click", () => renderFile(order.data));
        document.querySelector("#cab").addEventListener("click", renderCabinet);
        return;
      }
      show(`<section class="sheet"><p class="hint">${paidMessage(order.data)}</p><button class="go" id="cab" type="button">В кабинет</button></section>`);
      document.querySelector("#cab").addEventListener("click", renderCabinet);
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  show(`<section class="sheet"><p class="hint">Оплата пока не видна. Если деньги списались, открой кабинет через минуту.</p><button class="go" id="cab" type="button">Кабинет</button></section>`);
  document.querySelector("#cab").addEventListener("click", renderCabinet);
}

function boot() {
  loadLocal();
  const returned = new URLSearchParams(location.search).get("order");
  if (returned) {
    history.replaceState(null, "", location.pathname);
    resume(returned);
    return;
  }
  if (draft.templateId && draft.screen === "preview") renderPreview();
  else if (draft.templateId && draft.screen === "address") askAddress();
  else if (draft.templateId) renderEditor();
  else renderCatalog();
}

document.querySelector("#home").addEventListener("click", renderCatalog);
document.querySelector("#cabinet").addEventListener("click", renderCabinet);
boot();