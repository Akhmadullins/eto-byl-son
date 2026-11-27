import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.86.0/+esm";

const supabase = createClient(window.CAL_CONFIG.supabaseUrl, window.CAL_CONFIG.anonKey);
const app = document.querySelector("#app");
const templates = window.CALENDARS;

const draft = {
  templateId: null,
  name: "",
  callup: "",
  dembel: "",
  photos: {},
  city: "",
  address: "",
  phone: "",
  zoom: 165,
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

function posterHTML(template, opts) {
  const photos = template.photos.map((slot) => {
    const photo = draft.photos[slot.id];
    const inner = photo
      ? `<img alt="" src="${photo.src}" style="object-position:${photo.x}% ${photo.y}%">`
      : `<em>${opts.interactive ? "Фото" : ""}</em>`;
    const tag = opts.interactive ? "button" : "div";
    return `<${tag} class="slot" data-slot="${slot.id}" type="button" style="left:${slot.x}%;top:${slot.y}%;width:${slot.w}%;height:${slot.h}%">${inner}</${tag}>`;
  }).join("");
  const texts = fieldsOf(template).map((field) => {
    const value = draft[field.id] || "";
    if (!opts.interactive) {
      return `<div class="on-poster" style="left:${field.x}%;top:${field.y}%;width:${field.w}%">${value}</div>`;
    }
    return `<input class="on-poster" data-field="${field.id}" aria-label="${field.id}" style="left:${field.x}%;top:${field.y}%;width:${field.w}%" placeholder="${field.placeholder}" value="${value.replace(/"/g, "&quot;")}">`;
  }).join("");
  const mark = opts.watermark ? `<img class="wm" alt="" src="assets/watermark.png">` : "";
  return `<div class="poster ${template.theme}" data-id="${template.id}">
    ${photos}
    <img class="base" alt="" src="assets/${template.id}-base.png">
    ${texts}
    ${mark}
  </div>`;
}

function bindPoster(template) {
  app.querySelectorAll("[data-field]").forEach((input) => {
    input.addEventListener("input", () => {
      draft[input.dataset.field] = input.value;
    });
  });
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
    const reader = new FileReader();
    reader.onload = () => {
      draft.photos[slotId] = { src: reader.result, x: 50, y: 50 };
      renderEditor();
    };
    reader.readAsDataURL(file);
  });
  input.click();
}

function renderCatalog() {
  const groups = [
    ["variant1", "Вариант 1"],
    ["variant2", "Вариант 2"],
  ];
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
      renderEditor();
    });
  });
}

function renderEditor() {
  const template = templateById(draft.templateId);
  if (!template) return renderCatalog();
  show(`<section class="editor">
    <p class="hint">${template.hint || "Нажми на линии и впиши имя, дату призыва и дату дембеля."}</p>
    ${posterHTML(template, { interactive: true, watermark: false })}
    <div class="actions">
      <button class="go" id="look" type="button">Посмотреть как выглядит</button>
    </div>
    <p class="err" id="err"></p>
  </section>`);
  bindPoster(template);
  document.querySelector("#look").addEventListener("click", () => {
    const missingPhoto = template.photos.some((slot) => !draft.photos[slot.id]);
    const err = document.querySelector("#err");
    if (!draft.name || !draft.callup || !draft.dembel) {
      err.textContent = "Нужны имя, дата призыва и дата дембеля.";
      return;
    }
    if (missingPhoto) {
      err.textContent = "Поставь фото в серые окна.";
      return;
    }
    renderPreview();
  });
}

function renderPreview() {
  const template = templateById(draft.templateId);
  show(`<section class="preview">
    <div class="tools">
      <button type="button" id="out">Дальше</button>
      <button type="button" id="in">Ближе</button>
      <button type="button" id="turn">Повернуть</button>
    </div>
    <div class="zoom" id="zoom">${posterHTML(template, { interactive: false, watermark: true })}</div>
    <div class="actions">
      <button class="go" id="file" type="button">Скачать без водяного знака · ${digitalPrice()} ₽</button>
      <button class="ghost" id="print" type="button">Заказать печать A2 · 1199 ₽</button>
    </div>
    <p class="price-note">Файл до 1 декабря стоит 349 ₽, потом 549 ₽. Доставку печати посчитаем по адресу и напишем на почту. В окне выбора знака нет, здесь он лежит поверх листа.</p>
  </section>`);
  const poster = app.querySelector(".poster");
  const applyZoom = () => { poster.style.width = draft.zoom + "%"; };
  applyZoom();
  document.querySelector("#in").addEventListener("click", () => { draft.zoom = Math.min(320, draft.zoom + 40); applyZoom(); });
  document.querySelector("#out").addEventListener("click", () => { draft.zoom = Math.max(100, draft.zoom - 40); applyZoom(); });
  document.querySelector("#turn").addEventListener("click", () => {
    poster.style.transform = poster.style.transform ? "" : "rotate(90deg)";
  });
  document.querySelector("#file").addEventListener("click", () => startPay("digital"));
  document.querySelector("#print").addEventListener("click", () => askAddress());
}

function askAddress() {
  show(`<section class="sheet">
    <h2>Куда везти A2</h2>
    <label>Город<input id="city" value="${draft.city}"></label>
    <label>Адрес<textarea id="address" rows="3">${draft.address}</textarea></label>
    <label>Телефон<input id="phone" value="${draft.phone}" inputmode="tel"></label>
    <div class="actions">
      <button class="go" id="ship" type="button">Дальше к оплате · 1199 ₽</button>
      <button class="ghost" id="back" type="button">Назад к листу</button>
    </div>
    <p class="err" id="err"></p>
    <p class="price-note">1199 ₽ за печать листа. Доставка сверху, сумму напишем на почту перед отправкой.</p>
  </section>`);
  document.querySelector("#back").addEventListener("click", renderPreview);
  document.querySelector("#ship").addEventListener("click", () => {
    draft.city = document.querySelector("#city").value.trim();
    draft.address = document.querySelector("#address").value.trim();
    draft.phone = document.querySelector("#phone").value.trim();
    if (!draft.city || !draft.address || !draft.phone) {
      document.querySelector("#err").textContent = "Нужны город, адрес и телефон.";
      return;
    }
    startPay("print");
  });
}

async function startPay(kind) {
  const session = await supabase.auth.getSession();
  if (!session.data.session) {
    draft.pendingKind = kind;
    renderAuth();
    return;
  }
  await createAndPay(kind, session.data.session);
}

function renderAuth() {
  show(`<section class="sheet">
    <h2>Почта</h2>
    <p class="hint">Так заказ останется в кабинете. Пароль придумаешь сейчас, письмо подтверждать не нужно.</p>
    <label>Почта<input id="email" type="email" autocomplete="email"></label>
    <label>Пароль<input id="password" type="password" autocomplete="new-password"></label>
    <div class="actions">
      <button class="go" id="enter" type="button">Продолжить</button>
    </div>
    <p class="err" id="err"></p>
  </section>`);
  document.querySelector("#enter").addEventListener("click", async () => {
    const email = document.querySelector("#email").value.trim().toLowerCase();
    const password = document.querySelector("#password").value;
    const err = document.querySelector("#err");
    if (!email || password.length < 6) {
      err.textContent = "Нужны почта и пароль от 6 знаков.";
      return;
    }
    let auth = await supabase.auth.signInWithPassword({ email, password });
    if (auth.error) {
      auth = await supabase.auth.signUp({ email, password });
    }
    if (auth.error || !auth.data.session) {
      err.textContent = auth.error ? auth.error.message : "Не вышло войти. Напиши другой пароль, если почта уже занята.";
      return;
    }
    await createAndPay(draft.pendingKind, auth.data.session);
  });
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
    tx.objectStore("drafts").put(draft, orderId);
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
    if (!photo) continue;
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

async function renderCabinet() {
  const session = await supabase.auth.getSession();
  if (!session.data.session) {
    draft.pendingKind = null;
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
    return `<article>
      <strong>${template ? template.title : order.template_id}</strong>
      <p>${order.kind === "print" ? "Печать A2" : "Файл"} · ${order.amount} ₽ · ${paid ? "оплачен" : "ждёт оплату"}</p>
      <p>${order.person_name || ""} · ${order.callup || ""} – ${order.dembel || ""}</p>
      ${order.address ? `<p>${order.city}, ${order.address}</p>` : ""}
      ${file}
    </article>`;
  }).join("") || `<p class="hint">Заказов пока нет.</p>`;
  show(`<section class="orders"><h2>Кабинет</h2>${cards}<div class="actions"><button class="go" id="more" type="button">Сделать ещё один</button></div></section>`);
  document.querySelector("#more").addEventListener("click", renderCatalog);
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
      if (order.data.kind === "digital") await renderFile(order.data);
      await renderCabinet();
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  show(`<section class="sheet"><p class="hint">Оплата пока не видна. Если деньги списались, открой кабинет через минуту.</p><button class="go" id="cab" type="button">Кабинет</button></section>`);
  document.querySelector("#cab").addEventListener("click", renderCabinet);
}

document.querySelector("#home").addEventListener("click", renderCatalog);
document.querySelector("#cabinet").addEventListener("click", renderCabinet);

const returned = new URLSearchParams(location.search).get("order");
if (returned) {
  history.replaceState(null, "", location.pathname);
  resume(returned);
} else {
  renderCatalog();
}
