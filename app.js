import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.86.0/+esm";

const CONTACT = "wshp.no1@gmail.com";
const ADMIN_EMAIL = "wshp.no1@gmail.com";
const METRIKA_IDS = [114415095, 113666212];
const VISITOR_KEY = "dmb-cal-visitor";
const AUTH_TRACKED_KEY = "dmb-cal-auth-tracked";
const DRAFT_KEY = "dmb-cal-draft";
const INTRO_KEY = "dmb-cal-intro";
const INAPP_DISMISS_KEY = "dmb-cal-inapp-dismiss";
const INAPP_FLAG_KEY = "dmb-cal-inapp";
const supabase = createClient(window.CAL_CONFIG.supabaseUrl, window.CAL_CONFIG.anonKey);

function trackAuthSuccess(via, userId) {
  if (!userId) return;
  try {
    const key = `${AUTH_TRACKED_KEY}:${userId}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {
    /* ignore */
  }
  trackCalendar("auth_success", { via });
}

supabase.auth.onAuthStateChange((event, session) => {
  if (event === "SIGNED_IN" && session?.user?.id) {
    trackAuthSuccess("session", session.user.id);
  }
});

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
  receiptEmail: "",
};

function templateById(id) {
  return templates.find((item) => item.id === id);
}

function visitorId() {
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch {
    return "anon";
  }
}

function metrikaGoal(name) {
  if (typeof ym !== "function") return;
  for (const id of METRIKA_IDS) ym(id, "reachGoal", name);
}

async function trackCalendar(event, meta = {}) {
  metrikaGoal(event);
  const headers = {
    "Content-Type": "application/json",
    apikey: window.CAL_CONFIG.anonKey,
  };
  const session = await supabase.auth.getSession();
  if (session.data.session) {
    headers.Authorization = "Bearer " + session.data.session.access_token;
  }
  try {
    await fetch(`${window.CAL_CONFIG.supabaseUrl}/functions/v1/track-calendar-event`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        event,
        visitor_id: visitorId(),
        template_id: draft.templateId,
        meta,
      }),
    });
  } catch {
    /* аналитика не должна ломать сценарий */
  }
}

async function loadAdminExports(accessToken) {
  const response = await fetch(`${window.CAL_CONFIG.supabaseUrl}/functions/v1/admin-calendar-exports`, {
    headers: {
      apikey: window.CAL_CONFIG.anonKey,
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!response.ok) return null;
  return response.json();
}

function adminExportsHTML(data) {
  if (!data?.orders?.length) {
    return `<section class="admin-exports"><h3>Оплаченные файлы на сервере</h3><p class="hint">Пока нет загруженных PNG. Новые оплаты сохраняются после скачивания на том же устройстве.</p></section>`;
  }
  const rows = data.orders.map((order) => {
    const file = order.download_url
      ? `<a class="ghost" href="${order.download_url}" target="_blank" rel="noopener">PNG</a>`
      : `<span class="hint">ещё не загружен</span>`;
    return `<li>${order.email} · ${order.person_name || "—"} · ${order.amount} ₽ · ${file}</li>`;
  }).join("");
  return `<section class="admin-exports"><h3>Оплаченные файлы на сервере</h3><ul class="steps">${rows}</ul></section>`;
}

async function loadFunnelStats(accessToken) {
  const response = await fetch(`${window.CAL_CONFIG.supabaseUrl}/functions/v1/calendar-stats`, {
    headers: {
      apikey: window.CAL_CONFIG.anonKey,
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!response.ok) return null;
  return response.json();
}

function funnelStatsHTML(stats) {
  const f = stats.funnel;
  return `<section class="funnel-stats" aria-label="Сводка воронки">
    <h3>Воронка календаря</h3>
    <ul class="funnel-grid">
      <li><span>Зашли в конструктор</span><strong>${f.constructor_visitors}</strong><em>уник.</em></li>
      <li><span>Открытий макета</span><strong>${f.constructor_opens}</strong></li>
      <li><span>Регистрация</span><strong>${f.registrations}</strong><em>по почте</em></li>
      <li><span>Превью / пэйвол</span><strong>${f.preview_opens}</strong></li>
      <li><span>Лист HD готов</span><strong>${f.preview_raster_ready ?? "—"}</strong></li>
      <li><span>Письмо входа</span><strong>${f.auth_email_sent ?? "—"}</strong></li>
      <li><span>Вошли (уники)</span><strong>${f.auth_success_users ?? "—"}</strong></li>
      <li><span>Нажали оплату</span><strong>${f.pay_clicks}</strong></li>
      <li><span>Попытки (заказы)</span><strong>${f.pay_attempts}</strong></li>
      <li><span>Оплачено</span><strong>${f.pay_success}</strong></li>
      <li><span>В процессе</span><strong>${f.pay_pending}</strong></li>
    </ul>
    <p class="hint">Обновлено: ${new Date(stats.updated_at).toLocaleString("ru-RU")}. Дубль в Метрике: dmbstory 114415095, dmb 113666212.</p>
    ${funnelDailyHTML(stats.daily)}
  </section>`;
}

function funnelDailyHTML(daily) {
  if (!daily?.length) return "";
  const rows = daily.map((row) => {
    const day = String(row.day ?? "").slice(0, 10);
    return `<li><span>${day}</span><strong>констр. ${row.constructor_open ?? 0}</strong>`
      + `<em>превью ${row.preview_open ?? 0}</em>`
      + `<em>HD ${row.preview_raster_ready ?? 0}</em>`
      + `<em>оплата ${row.pay_click ?? 0}</em></li>`;
  }).join("");
  return `<h4>Последние дни (МСК)</h4><ul class="funnel-days">${rows}</ul>`;
}

function baseAssetSrc(id) {
  const rev = { "v2-red": 3, "v2-white": 12, "v2-plain": 12 };
  const q = rev[id] ? `?v=${rev[id]}` : "";
  return `assets/${id}-base.png${q}`;
}

const PROMO_UNTIL = Date.parse("2026-12-31T23:59:59+03:00");
const PROMO_PRICE = 349;
const REGULAR_PRICE = 549;
const PRINT_PRICE = 1399;
let promoTimerId = null;

function isPromoActive() {
  return Date.now() < PROMO_UNTIL;
}

function digitalPrice() {
  return isPromoActive() ? PROMO_PRICE : REGULAR_PRICE;
}

function checkoutReceiptEmail() {
  const fromField = document.querySelector("#pay-email")?.value;
  const raw = (fromField ?? draft.receiptEmail ?? "").trim().toLowerCase();
  return raw;
}

async function ensureAnonSession() {
  const existing = await supabase.auth.getSession();
  if (existing.data.session) return existing.data.session;
  const anon = await supabase.auth.signInAnonymously();
  if (anon.error || !anon.data.session) {
    throw new Error(anon.error?.message || "Не удалось начать оплату. Обновите страницу.");
  }
  trackAuthSuccess("anonymous", anon.data.session.user.id);
  trackCalendar("auth_anonymous", {});
  return anon.data.session;
}

function reviewsHTML() {
  const items = (window.CAL_REVIEWS || []).filter((item) => item && item.quote);
  if (!items.length) {
    return `<section class="reviews reviews--empty" aria-label="Отзывы">
      <h3>Отзывы</h3>
      <p class="hint">Публикуем только реальные цитаты с согласия покупателя — без выдумок. Готовы поделиться? <a href="mailto:${CONTACT}">${CONTACT}</a></p>
    </section>`;
  }
  const blocks = items.map((item) => (
    `<blockquote class="review-item"><p>${escHtml(item.quote)}</p>`
    + `<footer>— ${escHtml(item.name || "покупатель")}${item.detail ? `, ${escHtml(item.detail)}` : ""}</footer></blockquote>`
  )).join("");
  return `<section class="reviews" aria-label="Отзывы"><h3>Отзывы</h3>${blocks}</section>`;
}

function promoMsLeft() {
  return Math.max(0, PROMO_UNTIL - Date.now());
}

function promoTimeParts() {
  let ms = promoMsLeft();
  const h = Math.floor(ms / 3600000);
  ms %= 3600000;
  const m = Math.floor(ms / 60000);
  ms %= 60000;
  const s = Math.floor(ms / 1000);
  return { h, m, s };
}

function promoClockHTML() {
  const { h, m, s } = promoTimeParts();
  const pad = (n) => String(n).padStart(2, "0");
  return `<span class="promo-digit">${h}</span> ч `
    + `<span class="promo-digit">${pad(m)}</span> м `
    + `<span class="promo-digit">${pad(s)}</span> с`;
}

function stopPromoTimer() {
  if (promoTimerId) clearInterval(promoTimerId);
  promoTimerId = null;
}

function startPromoTimer() {
  stopPromoTimer();
  const clockEl = document.querySelector("#promo-clock");
  if (!clockEl) return;
  const tick = () => {
    if (!isPromoActive()) {
      stopPromoTimer();
      if (draft.screen === "checkout") renderCheckout();
      return;
    }
    clockEl.innerHTML = promoClockHTML();
  };
  tick();
  promoTimerId = setInterval(tick, 1000);
}

function digitalPromoDockLineHTML() {
  if (!isPromoActive()) return "";
  return `<p class="pay-promo-line" id="price-promo">Файл ${PROMO_PRICE}&nbsp;₽ · с&nbsp;1&nbsp;января ${REGULAR_PRICE}&nbsp;₽ · до повышения <span class="promo-clock" id="promo-clock">${promoClockHTML()}</span></p>`;
}

function payCheckoutHTML() {
  return `${digitalPromoDockLineHTML()}
      <div class="pay-checkout" id="pay-email-row">
        <label class="pay-field">Почта для чека<input type="email" id="pay-email" autocomplete="email" placeholder="придёт от ЮKassa" value="${escHtml(draft.receiptEmail || "")}"></label>
      </div>
      <p class="hint pay-short-hint">После оплаты файл скачается на ваше устройство.</p>
      <div class="actions pay-actions">
        <button class="go" id="file" type="button">${payFileCtaLabel()}</button>
      </div>
      <p class="err" id="pay-err"></p>
      <p class="price-note dock-note">Вопросы: <a href="mailto:${CONTACT}">${CONTACT}</a></p>`;
}

function bindCheckoutEmailPayHandlers() {
  const emailInput = document.querySelector("#pay-email");
  const syncEmail = () => {
    draft.receiptEmail = (emailInput?.value || "").trim().toLowerCase();
    saveLocal();
  };
  emailInput?.addEventListener("input", syncEmail);
  emailInput?.addEventListener("change", syncEmail);
  document.querySelector("#file")?.addEventListener("click", () => {
    trackCalendar("pay_click", { kind: "digital" });
    startDigitalPayFromPreview();
  });
}

function payFileCtaLabel() {
  return `Скачать без водяного знака · ${digitalPrice()} ₽`;
}

function escHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function previewMetaLine(template) {
  const parts = [];
  if (draft.name) parts.push(draft.name);
  if (draft.dembel) parts.push(`дембель ${draft.dembel}`);
  if (template.title) parts.push(template.title);
  return parts.length ? parts.join(" · ") : "Твой лист";
}

function fieldsOf(template) {
  if (window.CAL_FIELDS[template.id]) return window.CAL_FIELDS[template.id];
  return window.CAL_FIELDS[template.group];
}

function ink(template) {
  return template.theme === "dark" ? "#ffffff" : "#B40000";
}

function show(html) {
  stopPromoTimer();
  app.innerHTML = html;
  const brand = document.querySelector("#home");
  if (brand) brand.textContent = draft.screen === "catalog" ? "Собери свой ДМБ календарь" : "Назад";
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
      pendingKind: draft.pendingKind,
      receiptEmail: draft.receiptEmail,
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

function photoZoom(photo) {
  return photo && photo.zoom ? photo.zoom : 1;
}

function photoStyle(photo) {
  const x = photo.x ?? 50;
  const y = photo.y ?? 50;
  const z = photoZoom(photo);
  return `object-position:${x}% ${y}%;transform:scale(${z});transform-origin:${x}% ${y}%;`;
}

function applyPhotoStyle(img, photo) {
  if (!img || !photo) return;
  img.style.cssText = photoStyle(photo);
}

function posterHTML(template, opts) {
  const photos = template.photos.map((slot) => {
    const photo = draft.photos[slot.id];
    const loading = photo && photo.loading;
    const inner = photo && !loading
      ? `<img alt="" draggable="false" src="${photo.src}" style="${photoStyle(photo)}">`
      : `<em>${loading ? "Загружаю…" : opts.interactive ? "Добавить фото" : ""}</em>`;
    const tag = opts.interactive ? "button" : "div";
    const busy = loading ? " busy" : "";
    const ready = photo && !loading && opts.interactive ? " ready" : "";
    const v2slot = template.group === "variant2" ? " v2-slot" : "";
    return `<${tag} class="slot${v2slot}${busy}${ready}" data-slot="${slot.id}" type="button" style="left:${slot.x}%;top:${slot.y}%;width:${slot.w}%;height:${slot.h}%">${inner}</${tag}>`;
  }).join("");
  const texts = fieldsOf(template).map((field) => {
    const value = draft[field.id] || "";
    const shift = field.dy ? `transform:translateY(${field.dy}em);` : "";
    const size = field.scale ? `font-size:${(2.15 * field.scale).toFixed(2)}cqi;` : "";
    const weight = field.weight ? `font-weight:${field.weight};` : (field.bold ? "font-weight:700;" : "");
    const stroke = field.bold && !field.font ? "-webkit-text-stroke:0.028em currentColor;" : "";
    const family = field.font
      ? `font-family:"${field.font}",Helvetica,Arial,sans-serif;`
      : "";
  const baseSize = field.font ? 1.92 : 2.15;
    const fontSize = field.scale ? `font-size:${(baseSize * field.scale).toFixed(2)}cqi;` : (field.font ? `font-size:${baseSize}cqi;` : size);
    const sizeStyle = field.font ? fontSize : size;
    return `<div class="on-poster${field.font ? " on-date" : ""}" style="left:${field.x}%;top:${field.y}%;${shift}${sizeStyle}${weight}${stroke}${family}">${value}</div>`;
  }).join("");
  const wmClass = opts.watermark ? " wm-editor" : "";
  const mark = opts.watermark ? `<img class="wm${wmClass}" alt="" src="assets/watermark.png">` : "";
  const scripts = (template.scripts || []).map((layer) =>
    `<img class="script" alt="" src="${layer.src}" style="left:${layer.x}%;top:${layer.y}%;width:${layer.w}%;height:${layer.h}%">`
  ).join("");
  return `<div class="poster ${template.theme}" data-id="${template.id}">
    ${photos}
    <img class="base" alt="" src="${baseAssetSrc(template.id)}">
    ${scripts}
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
  const ready = editorReady(template);
  const look = document.querySelector("#look");
  if (look) look.disabled = !ready;
  const payNow = document.querySelector("#pay-now");
  if (payNow) {
    payNow.disabled = !ready;
    payNow.textContent = payFileCtaLabel();
  }
}

function bindPoster(template) {
  app.querySelectorAll("[data-slot]").forEach((slotEl) => {
    const slotId = slotEl.dataset.slot;
    const photo = draft.photos[slotId];
    if (!photo || photo.loading) {
      slotEl.addEventListener("click", () => pickPhoto(template, slotId));
      return;
    }
    bindSlotAdjust(slotEl, slotId, template);
  });
}

function bindSlotAdjust(slotEl, slotId, template) {
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const photo = () => draft.photos[slotId];
  const img = slotEl.querySelector("img");
  let dragging = false;
  let pinchActive = false;
  let startX = 0;
  let startY = 0;
  let startPhotoX = 0;
  let startPhotoY = 0;
  let pinchStartDist = 0;
  let pinchStartZoom = 1;
  const pointers = new Map();
  let lastTap = 0;
  let didDrag = false;

  const sync = () => {
    applyPhotoStyle(img, photo());
    saveLocal();
  };

  slotEl.addEventListener("click", (event) => {
    if (dragging || didDrag) {
      event.preventDefault();
      didDrag = false;
      return;
    }
    const now = Date.now();
    if (now - lastTap < 380) {
      event.preventDefault();
      pickPhoto(template, slotId);
      return;
    }
    lastTap = now;
  });

  slotEl.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      event.stopPropagation();
      const current = photo();
      if (!current) return;
      const factor = 1 - event.deltaY * 0.002;
      current.zoom = clamp(photoZoom(current) * factor, 1, 3.2);
      sync();
    },
    { passive: false }
  );

  const pointerDistance = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

  slotEl.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pointers.set(event.pointerId, event);
    slotEl.setPointerCapture(event.pointerId);

    if (pointers.size === 2) {
      pinchActive = true;
      dragging = false;
      const [a, b] = [...pointers.values()];
      pinchStartDist = pointerDistance(a, b);
      pinchStartZoom = photoZoom(photo());
      slotEl.classList.add("adjusting");
      return;
    }

    if (pointers.size === 1) {
      dragging = true;
      startX = event.clientX;
      startY = event.clientY;
      const current = photo();
      startPhotoX = current.x ?? 50;
      startPhotoY = current.y ?? 50;
      slotEl.classList.add("adjusting");
    }
  });

  slotEl.addEventListener("pointermove", (event) => {
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, event);
    const current = photo();
    if (!current) return;

    if (pointers.size >= 2) {
      const [a, b] = [...pointers.values()];
      const dist = pointerDistance(a, b);
      if (pinchStartDist > 0) {
        current.zoom = clamp(pinchStartZoom * (dist / pinchStartDist), 1, 3.2);
        sync();
      }
      return;
    }

    if (!dragging) return;
    const rect = slotEl.getBoundingClientRect();
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) didDrag = true;
    current.x = clamp(startPhotoX - (dx / rect.width) * 40, 0, 100);
    current.y = clamp(startPhotoY - (dy / rect.height) * 40, 0, 100);
    sync();
  });

  const endPointer = (event) => {
    pointers.delete(event.pointerId);
    try {
      slotEl.releasePointerCapture(event.pointerId);
    } catch (e) {}

    if (pointers.size === 1) {
      const remaining = [...pointers.values()][0];
      dragging = true;
      pinchActive = false;
      startX = remaining.clientX;
      startY = remaining.clientY;
      const current = photo();
      startPhotoX = current.x ?? 50;
      startPhotoY = current.y ?? 50;
      return;
    }

    if (pointers.size === 0) {
      setTimeout(() => {
        dragging = false;
      }, 0);
      pinchActive = false;
      slotEl.classList.remove("adjusting");
    }
  };

  slotEl.addEventListener("pointerup", endPointer);
  slotEl.addEventListener("pointercancel", endPointer);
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
      draft.photos[slotId] = { src: reader.result, x: 50, y: 50, zoom: 1 };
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
  const groups = [["variant2", "Вариант 2"], ["variant1", "Вариант 1"]];
  const rows = groups.map(([group, title]) => {
    const cards = templates.filter((item) => item.group === group).map((item) => `
      <button class="card" data-open="${item.id}">
        <img alt="${item.title}" src="assets/${item.id}-preview.jpg">
        <span>${item.title}</span>
      </button>`).join("");
    return `<section class="group"><h2>${title}</h2><div class="row">${cards}</div></section>`;
  }).join("");
  show(`<div class="wrap">${rows}</div>`);
  app.querySelectorAll("[data-open]").forEach((card) => {
    card.addEventListener("click", () => {
      draft.templateId = card.dataset.open;
      draft.photos = {};
      saveLocal();
      trackCalendar("constructor_open", { template_id: card.dataset.open });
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
    <p class="hint">${template.hint || "Заполни поля ниже. На листе видно, как это ляжет. Знак на листе — только для предпросмотра."}${template.photos.length ? " Фото в рамке: тяни — сдвиг, щипок или колёсико — крупнее, двойной тап — заменить." : ""}</p>
    ${posterHTML(template, { interactive: true, watermark: true })}
  <div class="field-form">${fieldsFormHTML(template)}</div>
    <div class="actions actions--editor-pay">
      <button class="go" id="pay-now" type="button" ${editorReady(template) ? "" : "disabled"}>${payFileCtaLabel()}</button>
      <button class="ghost" id="order-print" type="button" ${editorReady(template) ? "" : "disabled"}>Заказать печать A2 · ${PRINT_PRICE} ₽</button>
    </div>
    <p class="err" id="err"></p>
  </section>`);
  bindPoster(template);
  bindFields();
  const goCheckout = () => {
    const err = document.querySelector("#err");
    if (!editorReady(template)) {
      err.textContent = "Сначала отметь всё в списке выше.";
      return;
    }
    renderCheckout();
  };
  document.querySelector("#pay-now").addEventListener("click", goCheckout);
  document.querySelector("#order-print").addEventListener("click", () => {
    const err = document.querySelector("#err");
    if (!editorReady(template)) {
      err.textContent = "Сначала отметь всё в списке выше.";
      return;
    }
    draft.returnAfterAddress = "editor";
    trackCalendar("pay_click", { kind: "print" });
    askAddress();
  });
}

function renderCheckout() {
  draft.screen = "checkout";
  saveLocal();
  const template = templateById(draft.templateId);
  trackCalendar("checkout_open");
  show(`<section class="checkout checkout--pay">
    <h2 class="checkout-title">Почта и оплата</h2>
    <p class="preview-meta">${escHtml(previewMetaLine(template))}</p>
    ${payCheckoutHTML()}
  </section>`);
  bindCheckoutEmailPayHandlers();
  if (isPromoActive()) startPromoTimer();
}

function renderPreview() {
  draft.screen = "editor";
  saveLocal();
  renderEditor();
  return;
  const template = templateById(draft.templateId);
  trackCalendar("preview_open");
  show(`<section class="preview">
    <p class="preview-meta">${escHtml(previewMetaLine(template))}</p>
    <p class="zoom-hint">Щипок — приближение. Знак снимется после оплаты.</p>
    <div class="zoom preview-zoom" id="zoom">
      <div class="zoom-stage" id="zoom-stage">
        <div class="zoom-card" id="zoom-card">
          <div class="zoom-sheet" id="zoom-sheet">
            <p class="preview-loading">Готовим лист в высоком качестве…</p>
          </div>
        </div>
      </div>
    </div>
    ${reviewsHTML()}
    <footer class="pay-dock">
      ${payDockHTML()}
    </footer>
  </section>`);
  bindPayDockHandlers();
  try {
    bindPreviewCard();
  } catch (err) {
    console.error("preview gestures", err);
  }
  mountPreviewRaster(template).catch((err) => console.error("preview raster", err));
  if (isPromoActive()) startPromoTimer();
}

function bindPreviewCard() {
  const viewport = document.querySelector("#zoom");
  const stage = document.querySelector("#zoom-stage");
  const card = document.querySelector("#zoom-card");
  const sheet = document.querySelector("#zoom-sheet");
  if (!viewport || !stage || !card || !sheet) return;

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function clampScale(next) {
    return clamp(next, 0.85, 4.5);
  }

  let panX = 0;
  let panY = 0;
  let scale = clampScale(Math.max(1.15, (draft.zoom || 135) / 100));
  let panning = false;
  let pinchActive = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let startPanX = 0;
  let startPanY = 0;
  let pinchStartDist = 0;
  let pinchStartScale = scale;
  let lastTap = 0;
  const pointers = new Map();

  function pointerDistance(a, b) {
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  }

  function touchDistance(touches) {
    return Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
  }

  function clampPan() {
    const box = stage.getBoundingClientRect();
    const w = card.offsetWidth * scale;
    const h = card.offsetHeight * scale;
    const maxX = Math.max(40, (w - box.width) * 0.55 + 36);
    const maxY = Math.max(40, (h - box.height) * 0.55 + 36);
    panX = clamp(panX, -maxX, maxX);
    panY = clamp(panY, -maxY, maxY);
  }

  function saveScale() {
    draft.zoom = Math.round(scale * 100);
    saveLocal();
  }

  function paintView(animate) {
    const ease = animate ? "0.45s cubic-bezier(0.22, 1, 0.36, 1)" : "none";
    sheet.style.transition = animate ? `transform ${ease}` : "none";
    sheet.style.transform = `translate3d(${panX}px, ${panY}px, 0) scale(${scale})`;
  }

  function beginPinch() {
    const pts = [...pointers.values()];
    if (pts.length < 2) return;
    pinchActive = true;
    panning = false;
    pinchStartDist = pointerDistance(pts[0], pts[1]);
    pinchStartScale = scale;
    card.classList.add("pinching");
  }

  paintView(false);
  saveScale();

  viewport.addEventListener("preview-raster-ready", () => paintView(false));

  const onWheel = (event) => {
    event.preventDefault();
    const factor = 1 - event.deltaY * 0.0022;
    scale = clampScale(scale * factor);
    clampPan();
    paintView(false);
    saveScale();
  };

  viewport.addEventListener("wheel", onWheel, { passive: false });
  stage.addEventListener("wheel", onWheel, { passive: false });

  stage.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pointers.set(event.pointerId, event);
    stage.setPointerCapture(event.pointerId);

    if (pointers.size >= 2) {
      beginPinch();
      return;
    }

    const now = Date.now();
    if (event.pointerType === "touch" && now - lastTap < 320) {
      scale = scale < 1.6 ? 2.15 : 1.15;
      clampPan();
      paintView(true);
      saveScale();
      lastTap = 0;
      return;
    }
    lastTap = now;

    panning = true;
    pinchActive = false;
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    startPanX = panX;
    startPanY = panY;
    card.classList.add("dragging");
    paintView(false);
  });

  stage.addEventListener("pointermove", (event) => {
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, event);

    if (pointers.size >= 2) {
      if (!pinchActive) beginPinch();
      const [a, b] = [...pointers.values()];
      const dist = pointerDistance(a, b);
      if (pinchStartDist > 0) {
        scale = clampScale(pinchStartScale * (dist / pinchStartDist));
      }
      clampPan();
      paintView(false);
      saveScale();
      return;
    }

    if (!panning) return;
    const dx = event.clientX - dragStartX;
    const dy = event.clientY - dragStartY;
    panX = startPanX + dx;
    panY = startPanY + dy;
    paintView(false);
  });

  const endPointer = (event) => {
    pointers.delete(event.pointerId);
    try {
      stage.releasePointerCapture(event.pointerId);
    } catch (e) {}

    if (pointers.size === 1) {
      const remaining = [...pointers.values()][0];
      panning = true;
      pinchActive = false;
      dragStartX = remaining.clientX;
      dragStartY = remaining.clientY;
      startPanX = panX;
      startPanY = panY;
      card.classList.remove("pinching");
      pinchStartDist = 0;
      return;
    }

    if (pointers.size === 0) {
      panning = false;
      pinchActive = false;
      card.classList.remove("dragging", "pinching");
      clampPan();
      paintView(true);
      saveScale();
    }
  };

  stage.addEventListener("pointerup", endPointer);
  stage.addEventListener("pointercancel", endPointer);

  viewport.addEventListener(
    "touchstart",
    (event) => {
      if (event.touches.length === 2) {
        pinchActive = true;
        panning = false;
        pinchStartDist = touchDistance(event.touches);
        pinchStartScale = scale;
      }
    },
    { passive: true }
  );

  viewport.addEventListener(
    "touchmove",
    (event) => {
      if (event.touches.length === 2) {
        event.preventDefault();
        if (!pinchStartDist) {
          pinchStartDist = touchDistance(event.touches);
          pinchStartScale = scale;
        }
        const dist = touchDistance(event.touches);
        scale = clampScale(pinchStartScale * (dist / pinchStartDist));
        clampPan();
        paintView(false);
        saveScale();
        return;
      }
      if (event.touches.length === 1 && panning) {
        event.preventDefault();
        const touch = event.touches[0];
        const dx = touch.clientX - dragStartX;
        const dy = touch.clientY - dragStartY;
        panX = startPanX + dx;
        panY = startPanY + dy;
        paintView(false);
      }
    },
    { passive: false }
  );

  viewport.addEventListener("touchend", (event) => {
    if (event.touches.length < 2) {
      pinchStartDist = 0;
      pinchActive = false;
    }
    if (event.touches.length === 0) {
      panning = false;
      card.classList.remove("dragging", "pinching");
      clampPan();
      paintView(true);
      saveScale();
    }
  });
}

function askAddress() {
  if (!draft.returnAfterAddress) {
    draft.returnAfterAddress = draft.screen === "editor" ? "editor" : "checkout";
  }
  draft.screen = "address";
  saveLocal();
  show(`<section class="sheet">
    <h2>Доставка в Ozon</h2>
    <p class="hint">Печатаем A2 и отправляем в ближайший пункт выдачи Ozon. Стоимость доставки в сумму оплаты не входит — напишем на почту после оформления или уточним перед отправкой.</p>
    <label>Город<input id="city" autocomplete="address-level2" placeholder="Например, Казань" value="${escHtml(draft.city)}"></label>
    <label>Пункт Ozon<textarea id="address" rows="3" placeholder="Адрес ПВЗ или как на карте Ozon: улица, дом, номер пункта">${escHtml(draft.address)}</textarea></label>
    <label>Телефон для курьера и связи<input id="phone" value="${escHtml(draft.phone)}" inputmode="tel" autocomplete="tel"></label>
    <label>Почта для чека<input id="pay-email" type="email" autocomplete="email" value="${escHtml(draft.receiptEmail || "")}"></label>
    <div class="actions">
      <button class="go" id="ship" type="button">Дальше к оплате · ${PRINT_PRICE} ₽</button>
      <button class="ghost" id="back" type="button">Назад</button>
    </div>
    <p class="err" id="err"></p>
    <p class="price-note">${PRINT_PRICE} ₽ — печать A2. Доставку Ozon оплачиваешь отдельно: сумму и ссылку пришлём на почту из заказа.</p>
  </section>`);
  document.querySelector("#back").addEventListener("click", () => {
    const back = draft.returnAfterAddress;
    draft.returnAfterAddress = "";
    saveLocal();
    if (back === "checkout") renderCheckout();
    else renderEditor();
  });
  document.querySelector("#ship").addEventListener("click", () => {
    draft.city = document.querySelector("#city").value.trim();
    draft.address = document.querySelector("#address").value.trim();
    draft.phone = document.querySelector("#phone").value.trim();
    saveLocal();
    draft.receiptEmail = (document.querySelector("#pay-email")?.value || "").trim().toLowerCase();
    saveLocal();
    if (!draft.city || !draft.address || !draft.phone) {
      document.querySelector("#err").textContent = "Нужны город, пункт Ozon и телефон.";
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.receiptEmail)) {
      document.querySelector("#err").textContent = "Нужна почта для чека.";
      return;
    }
    startPay("print");
  });
}

async function startPay(kind) {
  draft.pendingKind = kind;
  saveLocal();
  if (kind === "digital") {
    await startDigitalPayFromPreview();
    return;
  }
  await runAnonCheckout(kind);
}

async function startDigitalPayFromPreview() {
  await runAnonCheckout("digital");
}

async function runAnonCheckout(kind) {
  const err = document.querySelector("#pay-err") || document.querySelector("#err");
  const email = checkoutReceiptEmail();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    if (err) err.textContent = "Укажите почту для чека — без письма Sign in.";
    document.querySelector("#pay-email")?.focus();
    return;
  }
  draft.receiptEmail = email;
  saveLocal();
  if (err) err.textContent = "";
  try {
    showPayPending(kind);
    const session = await ensureAnonSession();
    await createAndPay(kind, session, email);
  } catch (error) {
    const msg = String(error?.message ?? error ?? "Оплата не стартовала");
    if (draft.screen === "checkout") {
      renderCheckout();
      const payErr = document.querySelector("#pay-err");
      if (payErr) payErr.textContent = msg;
    } else {
      show(`<section class="sheet"><p class="err">${escHtml(msg)}</p><button class="ghost" id="back-pay" type="button">Назад</button></section>`);
      document.querySelector("#back-pay")?.addEventListener("click", () => renderCheckout());
    }
  }
}

function payTitle(kind) {
  if (kind === "print") return `печать A2 · ${PRINT_PRICE} ₽`;
  return `файл · ${digitalPrice()} ₽`;
}

function showPayPending(kind) {
  show(`<section class="sheet pay-wait" aria-busy="true" aria-live="polite">
    <h2>Оплата</h2>
    <div class="pay-wait__spin" aria-hidden="true"></div>
    <p class="hint">Готовим переход в ЮKassa — <strong>${payTitle(kind)}</strong>. Ещё пара секунд…</p>
    <p class="hint">Если страница оплаты не открылась или долго грузится — выключите VPN и отключите блокировщик всплывающих окон, затем попробуйте снова.</p>
  </section>`);
}

let authEmail = "";

function authLetterStepsHTML(forPay) {
  const step3 = forPay
    ? "Вернитесь на эту страницу и <strong>ещё раз нажмите оплату</strong> — откроется ЮKassa."
    : "После входа откроется кабинет с заказами.";
  return `<ol class="steps auth-letter-steps">
      <li>На почту <strong>${escHtml(authEmail)}</strong> придёт письмо (загляните в «Спам», если пусто).</li>
      <li>В письме нажмите большую кнопку <strong>Sign in</strong> — это вход, пароль не нужен.</li>
      <li>${step3}</li>
    </ol>`;
}

function renderAuth(otpStep) {
  const forPay = Boolean(draft.pendingKind);
  const backPay = forPay
    ? `<div class="actions"><button class="ghost" id="back-preview" type="button">Назад</button></div>`
    : "";
  const goBack = () => {
    if (draft.screen === "checkout") renderCheckout();
    else if (draft.templateId) renderEditor();
    else renderCatalog();
  };

  if (!otpStep) {
    show(`<section class="sheet">
      <h2>${forPay ? "Почта перед оплатой" : "Вход в кабинет"}</h2>
      <p class="hint">Пришлём письмо со ссылкой <strong>Sign in</strong> — это регистрация и вход, отдельный пароль не нужен.</p>
      <label>Почта<input id="email" type="email" autocomplete="email" value="${authEmail}"></label>
      <div class="actions">
        <button class="go" id="send-code" type="button">Отправить письмо</button>
      </div>
      ${backPay}
      <p class="err" id="err"></p>
    </section>`);
    document.querySelector("#send-code").addEventListener("click", sendAuthCode);
    const back = document.querySelector("#back-preview");
    if (back) back.addEventListener("click", goBack);
    return;
  }
  show(`<section class="sheet">
    <h2>Проверьте почту</h2>
    ${authLetterStepsHTML(forPay)}
    <div class="actions">
      <button class="go" id="resend" type="button">Прислать письмо ещё раз</button>
    </div>
    ${backPay}
    <p class="err" id="err"></p>
  </section>`);
  document.querySelector("#resend").addEventListener("click", sendAuthCode);
  const back = document.querySelector("#back-preview");
  if (back) back.addEventListener("click", goBack);
}

function authFetchError(error) {
  const msg = String(error?.message ?? error ?? "");
  if (/failed to fetch|load failed|networkerror/i.test(msg)) {
    return "Сеть не достучалась до сервера. Попробуйте: 1) открыть конструктор в Safari/Chrome (не внутри приложения), 2) отключить блокировщик, 3) ещё раз через минуту.";
  }
  return msg || "Письмо не отправилось";
}

async function deliverAuthEmail(email) {
  try {
    const response = await fetch(`${window.CAL_CONFIG.supabaseUrl}/functions/v1/request-calendar-auth`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: window.CAL_CONFIG.anonKey,
      },
      body: JSON.stringify({ email }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return { ok: false, message: data.message || "Письмо не отправилось" };
    }
    trackCalendar("auth_email_sent", { for_pay: Boolean(draft.pendingKind) });
    return { ok: true };
  } catch (error) {
    return { ok: false, message: authFetchError(error) };
  }
}

async function sendAuthCode() {
  const emailInput = document.querySelector("#email");
  const err = document.querySelector("#err") || document.querySelector("#pay-err");
  const email = (emailInput ? emailInput.value : authEmail).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    if (err) err.textContent = "Нужна почта.";
    return;
  }
  authEmail = email;
  const button = document.querySelector("#send-code") || document.querySelector("#resend") || document.querySelector("#resend-inline");
  if (button) button.disabled = true;
  if (err) err.textContent = "Отправляем письмо…";
  const result = await deliverAuthEmail(email);
  if (!result.ok) {
    if (err) err.textContent = result.message;
    if (button) button.disabled = false;
    return;
  }
  renderAuth(true);
  if (button) button.disabled = false;
}

async function createAndPay(kind, session, receiptEmail) {
  const template = templateById(draft.templateId);
  const email = receiptEmail || session.user.email;
  const inserted = await supabase.from("calendar_orders").insert({
    user_id: session.user.id,
    email,
    visitor_id: visitorId(),
    template_id: template.id,
    kind,
    amount: kind === "print" ? PRINT_PRICE : digitalPrice(),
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
  await Promise.race([
    uploadDraftToServer(inserted.data.id, session.access_token),
    new Promise((resolve) => setTimeout(() => resolve(false), 2500)),
  ]);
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
  trackCalendar("pay_click", { kind, stage: "checkout", order_id: inserted.data.id });
  draft.pendingKind = null;
  saveLocal();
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

function draftSnapshotForOrder() {
  return {
    templateId: draft.templateId,
    name: draft.name,
    callup: draft.callup,
    dembel: draft.dembel,
    photos: draft.photos,
    zoom: draft.zoom,
  };
}

async function uploadDraftToServer(orderId, accessToken) {
  let token = accessToken;
  if (!token) {
    const session = await supabase.auth.getSession();
    token = session.data.session?.access_token;
  }
  if (!token) return false;
  const snapshot = draftSnapshotForOrder();
  let lastErr = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const viaFn = await fetch(`${window.CAL_CONFIG.supabaseUrl}/functions/v1/save-calendar-draft`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: window.CAL_CONFIG.anonKey,
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ orderId, draft: snapshot }),
      });
      if (viaFn.ok) {
        trackCalendar("draft_upload_ok", { order_id: orderId, via: "edge" });
        return true;
      }
      const errBody = await viaFn.json().catch(() => ({}));
      lastErr = errBody.message || `edge ${viaFn.status}`;
    } catch (e) {
      lastErr = e?.message || "edge network";
    }
    const session = await supabase.auth.getSession();
    const userId = session.data.session?.user?.id;
    if (userId) {
      const path = `${userId}/${orderId}.json`;
      const blob = new Blob([JSON.stringify(snapshot)], { type: "application/json" });
      const { error } = await supabase.storage.from("calendar-drafts").upload(path, blob, {
        contentType: "application/json",
        upsert: true,
      });
      if (!error) {
        trackCalendar("draft_upload_ok", { order_id: orderId, via: "client" });
        return true;
      }
      lastErr = error.message;
    }
    await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
  }
  trackCalendar("draft_upload_fail", { order_id: orderId, reason: lastErr });
  return false;
}

async function loadDraftFromServer(orderId, userId) {
  let uid = userId;
  if (!uid) {
    const session = await supabase.auth.getSession();
    uid = session.data.session?.user?.id;
  }
  if (!uid) return null;
  const path = `${uid}/${orderId}.json`;
  const { data, error } = await supabase.storage.from("calendar-drafts").download(path);
  if (error || !data) return null;
  try {
    return JSON.parse(await data.text());
  } catch {
    return null;
  }
}

function draftCanRenderForOrder(order) {
  const template = templateById(order?.template_id || draft.templateId);
  if (!template) return false;
  const nameOk = Boolean((draft.name || order?.person_name || "").trim());
  if (!nameOk) return false;
  if (template.photos?.length) {
    return template.photos.some((slot) => {
      const photo = draft.photos[slot.id];
      return photo?.src && !photo.loading;
    });
  }
  return true;
}

async function hydrateDraftForOrder(order) {
  if (!order?.id) return false;
  const fromIdb = await loadDraft(order.id);
  if (fromIdb) {
    Object.assign(draft, fromIdb);
    if (draftCanRenderForOrder(order)) return true;
  }
  const fromServer = await loadDraftFromServer(order.id, order.user_id);
  if (fromServer) {
    Object.assign(draft, fromServer);
    await saveDraft(order.id);
    if (draftCanRenderForOrder(order)) return true;
  }
  if (order.template_id) draft.templateId = order.template_id;
  if (order.person_name) draft.name = order.person_name;
  if (order.callup) draft.callup = order.callup;
  if (order.dembel) draft.dembel = order.dembel;
  return draftCanRenderForOrder(order);
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const data = reader.result;
      if (typeof data !== "string") {
        reject(new Error("read"));
        return;
      }
      const i = data.indexOf(",");
      resolve(i >= 0 ? data.slice(i + 1) : data);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function buildCalendarBlob(order, opts = {}) {
  if (order.id && order.id !== "preview") {
    await hydrateDraftForOrder(order);
  }
  const template = templateById(order.template_id || draft.templateId);
  if (!template) return null;
  const base = new Image();
  base.src = baseAssetSrc(template.id);
  await base.decode();
  const width = opts.width ?? 3200;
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
    const corner = template.squarePhotos
      ? 0
      : template.group === "variant2" && window.V2_SLOT_RADIUS
        ? dw * window.V2_SLOT_RADIUS
        : dw * 0.03;
    ctx.save();
    roundRect(ctx, dx, dy, dw, dh, corner);
    ctx.clip();
    const scale = Math.max(dw / image.width, dh / image.height) * photoZoom(photo);
    const sw = dw / scale;
    const sh = dh / scale;
    const sx = (image.width - sw) * (photo.x / 100);
    const sy = (image.height - sh) * (photo.y / 100);
    ctx.drawImage(image, sx, sy, sw, sh, dx, dy, dw, dh);
    ctx.restore();
  }
  ctx.drawImage(base, 0, 0, width, height);
  for (const layer of template.scripts || []) {
    const script = new Image();
    script.src = layer.src;
    await script.decode();
    ctx.drawImage(
      script,
      layer.x / 100 * width,
      layer.y / 100 * height,
      layer.w / 100 * width,
      layer.h / 100 * height
    );
  }
  await document.fonts.load('40px "Jar Binks"');
  await document.fonts.load('40px "Helvetica Neue"');
  const baseFontPx = width * 0.018;
  const dateBasePx = width * 0.0162;
  ctx.textBaseline = "top";
  for (const field of fieldsOf(template)) {
    const fontPx = (field.font ? dateBasePx : baseFontPx) * (field.scale || 1);
    let value = draft[field.id] || "";
    if (!value && field.id === "name") value = order.person_name || "";
    if (!value && field.id === "callup") value = order.callup || "";
    if (!value && field.id === "dembel") value = order.dembel || "";
    const x = field.x / 100 * width;
    const y = field.y / 100 * height + (field.dy || 0) * fontPx;
    const family = field.font ? `"${field.font}",Helvetica,Arial,sans-serif` : '"Jar Binks"';
    const sansBold = field.font && (field.weight >= 600 || field.bold);
    ctx.font = `${sansBold ? "bold " : ""}${fontPx}px ${family}`;
    ctx.fillStyle = ink(template);
    if (field.bold && !field.font) {
      ctx.lineWidth = fontPx * 0.045;
      ctx.strokeStyle = ctx.fillStyle;
      ctx.strokeText(value, x, y);
    }
    ctx.fillText(value, x, y);
  }
  if (opts.watermark) {
    const wm = new Image();
    wm.src = "assets/watermark.png";
    await wm.decode();
    ctx.drawImage(wm, 0, 0, width, height);
  }
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

async function mountPreviewRaster(template) {
  const sheet = document.querySelector("#zoom-sheet");
  if (!sheet) return;
  const t0 = performance.now();
  const blob = await buildCalendarBlob(
    {
      id: "preview",
      template_id: template.id,
      person_name: draft.name,
      callup: draft.callup,
      dembel: draft.dembel,
    },
    { watermark: true, width: isInAppCalendar() ? 1600 : 2800 },
  );
  if (!sheet.isConnected || !blob) {
    trackCalendar("preview_raster_error", { ms: Math.round(performance.now() - t0) });
    return;
  }
  const prev = sheet.querySelector("img.preview-raster");
  if (prev?.src) URL.revokeObjectURL(prev.src);
  const url = URL.createObjectURL(blob);
  const img = document.createElement("img");
  img.className = "preview-raster";
  img.alt = "Лист календаря";
  img.draggable = false;
  img.src = url;
  img.onload = () => {
    trackCalendar("preview_raster_ready", { ms: Math.round(performance.now() - t0) });
    document.querySelector("#zoom")?.dispatchEvent(new Event("preview-raster-ready"));
  };
  img.onerror = () => trackCalendar("preview_raster_error", { ms: Math.round(performance.now() - t0) });
  sheet.replaceChildren(img);
}

async function uploadPaidExport(order, existingBlob) {
  if (order.kind !== "digital" || order.status !== "paid") return false;
  if (order.export_path) return true;
  const blob = existingBlob ?? await buildCalendarBlob(order);
  if (!blob) return false;
  const path = `${order.user_id}/${order.id}.png`;
  const session = await supabase.auth.getSession();
  if (!session.data.session) return false;
  const { error: upErr } = await supabase.storage.from("calendar-exports").upload(path, blob, {
    contentType: "image/png",
    upsert: true,
  });
  if (upErr) {
    trackCalendar("export_upload_fail", { order_id: order.id, reason: upErr.message });
    return false;
  }
  const updated = await supabase.from("calendar_orders").update({ export_path: path }).eq("id", order.id);
  if (updated.error) return false;
  order.export_path = path;
  return true;
}

async function emailPaidExport(orderId, blob) {
  const session = await supabase.auth.getSession();
  if (!session.data.session) return false;
  try {
    const body = { orderId };
    if (blob) body.pngBase64 = await blobToBase64(blob);
    const response = await fetch(`${window.CAL_CONFIG.supabaseUrl}/functions/v1/send-calendar-email`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: window.CAL_CONFIG.anonKey,
        Authorization: `Bearer ${session.data.session.access_token}`,
      },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      trackCalendar("export_email_fail", { order_id: orderId, reason: err.message || response.status });
      return false;
    }
    trackCalendar("export_email_ok", { order_id: orderId, via: blob ? "browser" : "storage" });
    return true;
  } catch (e) {
    trackCalendar("export_email_fail", { order_id: orderId, reason: e?.message || "network" });
    return false;
  }
}

async function deliverPaidDigital(order) {
  await fulfillPaidDigitalOrder(order);
}

async function fulfillPaidDigitalOrder(order) {
  if (!order || order.kind !== "digital" || order.status !== "paid") return false;
  const fresh = await supabase.from("calendar_orders").select("*").eq("id", order.id).maybeSingle();
  if (fresh.data) Object.assign(order, fresh.data);
  if (order.file_emailed_at && order.export_path) return true;
  if (order.file_emailed_at && !order.export_path && !await hydrateDraftForOrder(order)) return false;
  if (order.export_path && !order.file_emailed_at) {
    return emailPaidExport(order.id);
  }
  for (let attempt = 0; attempt < 6; attempt++) {
    const again = await supabase.from("calendar_orders").select("*").eq("id", order.id).maybeSingle();
    if (again.data) Object.assign(order, again.data);
    if (order.file_emailed_at) return true;
    const hydrated = await hydrateDraftForOrder(order);
    if (!hydrated) {
      await new Promise((r) => setTimeout(r, 600));
      continue;
    }
    const blob = await buildCalendarBlob(order);
    if (!blob) {
      await new Promise((r) => setTimeout(r, 600));
      continue;
    }
    const mailed = await emailPaidExport(order.id, blob);
    await uploadPaidExport(order, blob);
    if (mailed) return true;
    await new Promise((r) => setTimeout(r, 800));
  }
  return false;
}

async function renderFile(order) {
  const blob = await buildCalendarBlob(order);
  if (!blob) return;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "kto-lyubit-tot-zhdet.png";
  link.click();
  if (order.status === "paid" && order.kind === "digital") {
    deliverPaidDigital(order).catch(() => {});
  }
}

async function syncOrderPayment(orderId) {
  const session = await supabase.auth.getSession();
  if (!session.data.session) return null;
  const response = await fetch(`${window.CAL_CONFIG.supabaseUrl}/functions/v1/sync-calendar-payment`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: window.CAL_CONFIG.anonKey,
      Authorization: `Bearer ${session.data.session.access_token}`,
    },
    body: JSON.stringify({ orderId }),
  });
  return response.json().catch(() => null);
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

function feedbackHTML() {
  return `<form class="feedback" id="feedback">
    <h2>Поделитесь</h2>
    <p>Удобно ли вам было сделать заказ?</p>
    <div class="feedback-choices">
      <button type="button" data-feel="Удобно">Удобно</button>
      <button type="button" data-feel="Так себе">Так себе</button>
      <button type="button" data-feel="Неудобно">Неудобно</button>
    </div>
    <textarea name="note" rows="3" placeholder="Что было понятно, а что мешало"></textarea>
    <button class="go" type="submit">Отправить</button>
  </form>`;
}

function bindFeedback() {
  const form = document.querySelector("#feedback");
  if (!form) return;
  let feel = "";
  form.querySelectorAll("[data-feel]").forEach((button) => {
    button.addEventListener("click", () => {
      feel = button.dataset.feel;
      form.querySelectorAll("[data-feel]").forEach((item) => item.classList.toggle("on", item === button));
    });
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const note = form.note.value.trim();
    if (!feel && !note) {
      feel = "Без оценки";
    }
    const subject = encodeURIComponent("Календарь: удобно ли было заказать");
    const body = encodeURIComponent(`Оценка: ${feel || "не выбрана"}\n\n${note}`);
    form.outerHTML = `<p class="hint feedback-thanks">Спасибо, это помогает доделать конструктор.</p>`;
    location.href = `mailto:${CONTACT}?subject=${subject}&body=${body}`;
  });
}

function paidMessage(order) {
  if (order.kind === "print") {
    return `Печать A2 оплачена (${PRINT_PRICE} ₽). Отправим в указанный пункт Ozon; по стоимости доставки напишем на ${order.email}. Вопросы: ${CONTACT}`;
  }
  if (order.export_path) {
    return `Файл готов. Нажми «Скачать» — PNG без знака. Копия уйдёт на ${order.email}, если почта настроена. Чек — из ЮKassa.`;
  }
  return `Оплата прошла. Сейчас сохраняем файл на сервер… Если кнопка не сработала — откройте эту страницу снова или напишите ${CONTACT}.`;
}

async function renderCabinet() {
  draft.pendingKind = null;
  draft.screen = "cabinet";
  saveLocal();
  const session = await supabase.auth.getSession();
  if (!session.data.session) {
    renderAuth(false);
    return;
  }
  const isAnon = session.data.session.user.is_anonymous === true;
  const linkEmailHTML = isAnon
    ? `<p class="hint">Сохранить заказы на другом устройстве: <button type="button" class="ghost" id="link-email">Привязать почту</button></p>`
    : "";
  const orders = await supabase.from("calendar_orders").select("*").order("created_at", { ascending: false });
  let statsHTML = "";
  let adminExports = "";
  if (session.data.session.user.email?.toLowerCase() === ADMIN_EMAIL) {
    const stats = await loadFunnelStats(session.data.session.access_token);
    if (stats?.funnel) statsHTML = funnelStatsHTML(stats);
    const exports = await loadAdminExports(session.data.session.access_token);
    if (exports) adminExports = adminExportsHTML(exports);
  }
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
      ${order.address ? `<p>Ozon: ${order.city} — ${order.address} · ${order.phone}</p>` : ""}
      ${note}
      ${file}
    </article>`;
  }).join("") || `<p class="hint">Заказов пока нет.</p>`;
  show(`<section class="orders"><h2>Кабинет</h2>
    ${linkEmailHTML}
    ${statsHTML}
    ${adminExports}
    <p class="contact">Почта для связи: <a href="mailto:${CONTACT}">${CONTACT}</a></p>
    ${cards}
    ${feedbackHTML()}
    <div class="actions"><button class="go" id="more" type="button">Сделать ещё один</button></div>
  </section>`);
  bindFeedback();
  document.querySelector("#link-email")?.addEventListener("click", () => renderAuth(false));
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
  for (const order of orders.data || []) {
    if (order.kind === "digital" && order.status === "paid" && !order.export_path) {
      fulfillPaidDigitalOrder(order).catch(() => {});
    }
  }
}

async function resume(orderId) {
  for (let attempt = 0; attempt < 8; attempt++) {
    if (attempt >= 1) await syncOrderPayment(orderId);
    const order = await supabase.from("calendar_orders").select("*").eq("id", orderId).maybeSingle();
    if (order.data && order.data.status === "paid") {
      trackCalendar("pay_success_return", { kind: order.data.kind, order_id: orderId });
      if (order.data.kind === "digital") {
        show(`<section class="sheet" aria-busy="true"><p class="hint">Сохраняем файл после оплаты…</p></section>`);
        await fulfillPaidDigitalOrder(order.data);
        const again = await supabase.from("calendar_orders").select("*").eq("id", orderId).maybeSingle();
        const paidOrder = again.data || order.data;
        show(`<section class="sheet"><p class="hint">${paidMessage(paidOrder)}</p><button class="go" id="dl" type="button">Скачать файл</button><button class="ghost" id="cab" type="button">В кабинет</button>${feedbackHTML()}</section>`);
        document.querySelector("#dl").addEventListener("click", () => renderFile(paidOrder));
        document.querySelector("#cab").addEventListener("click", renderCabinet);
        bindFeedback();
        return;
      }
      show(`<section class="sheet"><p class="hint">${paidMessage(order.data)}</p><button class="go" id="cab" type="button">В кабинет</button>${feedbackHTML()}</section>`);
      document.querySelector("#cab").addEventListener("click", renderCabinet);
      bindFeedback();
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  show(`<section class="sheet"><p class="hint">Оплата пока не видна. Если деньги списались, открой кабинет через минуту.</p><button class="go" id="cab" type="button">Кабинет</button></section>`);
  document.querySelector("#cab").addEventListener("click", renderCabinet);
}

async function resumeAfterMagicLink() {
  if (!location.hash.includes("access_token")) return false;
  const { data } = await supabase.auth.getSession();
  if (!data.session) return false;
  history.replaceState(null, "", location.pathname + location.search);
  trackAuthSuccess("magic_link", data.session.user.id);
  draft.pendingKind = null;
  saveLocal();
  await renderCabinet();
  return true;
}

function isMobileDevice() {
  const ua = navigator.userAgent || "";
  return /iPhone|iPad|iPod|Android/i.test(ua);
}

function isKnownInAppBrowser() {
  const ua = navigator.userAgent || "";
  return /Instagram|FBAN|FBAV|FB_IAB|Line\/|Twitter|Tweetie|TikTok|Snapchat|LinkedInApp|Telegram|VKApp|OkApp/i.test(ua)
    || /DMBWebView|DMBApp|DmbShop/i.test(ua)
    || (/Android/i.test(ua) && /; wv\)|\bwv\b/i.test(ua))
    || Boolean(window.ReactNativeWebView);
}

function persistInAppFlag() {
  const params = new URLSearchParams(location.search);
  const fromUrl = params.get("inapp") === "1" || params.get("embed") === "1" || params.get("from") === "app";
  if (fromUrl) {
    try {
      sessionStorage.setItem(INAPP_FLAG_KEY, "1");
    } catch {
      /* ignore */
    }
    params.delete("inapp");
    params.delete("embed");
    if (params.get("from") === "app") params.delete("from");
    const qs = params.toString();
    history.replaceState(null, "", location.pathname + (qs ? `?${qs}` : "") + location.hash);
  }
}

function isInAppCalendar() {
  try {
    if (sessionStorage.getItem(INAPP_FLAG_KEY) === "1") return true;
  } catch {
    /* ignore */
  }
  return isKnownInAppBrowser() || Boolean(window.ReactNativeWebView);
}

function isEmbeddedWebContext() {
  if (isInAppCalendar()) return true;
  /* На обычном мобильном Safari тоже предлагаем браузер, если пришли с ?inapp=1 ранее не ставили */
  return isMobileDevice();
}

function mountInAppHint() {
  const bar = document.querySelector("#inapp-hint");
  const link = document.querySelector("#inapp-open");
  const close = document.querySelector("#inapp-close");
  if (!bar || !link) return;
  if (!isEmbeddedWebContext()) return;
  try {
    if (sessionStorage.getItem(INAPP_DISMISS_KEY)) return;
  } catch {
    /* ignore */
  }
  const pageUrl = location.origin + location.pathname + location.search;
  link.href = pageUrl;
  link.addEventListener("click", (event) => {
    event.preventDefault();
    trackCalendar("inapp_link_tap");
  });
  close?.addEventListener("click", () => {
    try {
      sessionStorage.setItem(INAPP_DISMISS_KEY, "1");
    } catch {
      /* ignore */
    }
    bar.hidden = true;
  });
  const reveal = () => {
    bar.hidden = false;
    trackCalendar("inapp_hint_show");
  };
  bar.hidden = true;
  const onFirstTouch = () => {
    document.removeEventListener("pointerdown", onFirstTouch, true);
    document.removeEventListener("touchstart", onFirstTouch, true);
    reveal();
  };
  document.addEventListener("pointerdown", onFirstTouch, { capture: true, once: true, passive: true });
  document.addEventListener("touchstart", onFirstTouch, { capture: true, once: true, passive: true });
}

function normalizeBootScreen() {
  if (draft.screen === "cabinet") {
    draft.screen = draft.templateId ? "editor" : "catalog";
    saveLocal();
    return;
  }
  if (draft.screen === "preview") {
    draft.screen = draft.templateId ? "editor" : "catalog";
    saveLocal();
  }
  if (draft.screen === "auth" && !draft.pendingKind) {
    draft.screen = draft.templateId ? "editor" : "catalog";
    saveLocal();
  }
}

function hasReturningDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (data.templateId) return true;
    if (data.screen && data.screen !== "catalog") return true;
    if (data.name || data.callup || data.dembel) return true;
    if (data.photos && Object.keys(data.photos).length) return true;
    return false;
  } catch {
    return false;
  }
}

function shouldShowIntro() {
  return false;
}

function runIntro() {
  const intro = document.querySelector("#intro");
  if (!intro) return Promise.resolve();
  intro.hidden = false;
  document.body.classList.add("intro-active");
  trackCalendar("intro_show");
  return new Promise((resolve) => {
    const finish = () => {
      intro.classList.add("intro-out");
      intro.removeEventListener("click", finish);
      setTimeout(() => {
        intro.hidden = true;
        intro.classList.remove("intro-out");
        document.body.classList.remove("intro-active");
        try {
          sessionStorage.setItem(INTRO_KEY, "1");
        } catch {
          /* ignore */
        }
        resolve();
      }, 520);
    };
    intro.addEventListener("click", finish);
    setTimeout(finish, 3400);
  });
}

async function boot() {
  persistInAppFlag();
  loadLocal();
  normalizeBootScreen();
  await supabase.auth.getSession();
  if (await resumeAfterMagicLink()) return;
  const returned = new URLSearchParams(location.search).get("order");
  if (returned) {
    history.replaceState(null, "", location.pathname);
    resume(returned);
    mountInAppHint();
    return;
  }
  const showIntro = shouldShowIntro();
  if (showIntro) await runIntro();
  if (draft.templateId && draft.screen === "checkout") renderCheckout();
  else if (draft.templateId && draft.screen === "address") askAddress();
  else if (draft.templateId && draft.screen === "auth") renderAuth(false);
  else if (draft.templateId) renderEditor();
  else renderCatalog();
  mountInAppHint();
}

document.querySelector("#home").addEventListener("click", () => {
  if (draft.screen === "checkout" || draft.screen === "address") {
    draft.returnAfterAddress = "";
    saveLocal();
    renderEditor();
    return;
  }
  if (draft.screen === "preview") {
    renderEditor();
    return;
  }
  if (draft.screen === "auth") {
    askAddress();
    return;
  }
  renderCatalog();
});
document.querySelector("#cabinet").addEventListener("click", renderCabinet);
window.addEventListener("popstate", () => {
  if (draft.templateId && draft.screen === "preview") renderEditor();
});
boot().catch((err) => {
  console.error("boot", err);
  const root = document.querySelector("#app");
  if (!root) return;
  const msg = String(err?.message || err || "неизвестная ошибка");
  root.innerHTML = `<section class="sheet"><h2>Не загрузилось</h2>`
    + `<p class="hint">Во встроенном окне приложения так бывает. Зажмите ссылку → «Открыть в Safari» или скопируйте адрес в браузер.</p>`
    + `<p class="err">${escHtml(msg)}</p></section>`;
});