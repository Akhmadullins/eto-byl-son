// Красный вар.2 — свои слоты (не менять). Белый / без рамки — под прозрачные окна в базе.
const V2_PHOTOS_RED = [
  { id: "photo-1", x: 8.9, y: 17.05, w: 39.0, h: 32.9 },
  { id: "photo-2", x: 8.7, y: 52.7, w: 39.3, h: 32.95 }
];
// Радиус окна r=80px на артборде 7087×2 (как в замерах и у красного).
const V2_SLOT_RADIUS = 160 / (0.3873 * 14174);
window.V2_SLOT_RADIUS = V2_SLOT_RADIUS;
// Белый / без рамки: база3, окна без видимой рамки; слоты = замеры 2 вар (как красный).
const V2_PHOTOS_ORIGINS = [
  { id: "photo-1", x: 9.27, y: 17.35, w: 38.19, h: 32.28 },
  { id: "photo-2", x: 9.09, y: 53.01, w: 38.55, h: 32.27 }
];
const V2_PHOTOS_WHITE = V2_PHOTOS_ORIGINS;
const V2_PHOTOS_PLAIN = V2_PHOTOS_ORIGINS;
// Надписи только сверху. Координаты — по чернилам на листе 2200×1562.
const V2_SCRIPT_RED = [
  { src: "assets/v2-ink-love.png", x: 2.3, y: 1.75, w: 46.7, h: 27.25 },
  { src: "assets/v2-ink-wait.png", x: 10.15, y: 71.1, w: 46.5, h: 24.45 }
];
const V2_SCRIPT_WHITE = [
  { src: "assets/v2-red-love.png", x: 2.23, y: 1.75, w: 46.75, h: 27.35 },
  { src: "assets/v2-red-wait.png", x: 10.18, y: 71.13, w: 46.5, h: 24.4 }
];

// Др. вариант: чёрный конверт + скрепка, квадратные окна без скругления.
const V1_ENV_PHOTOS = [
  { id: "photo-1", x: 2.12, y: 47.99, w: 32.87, h: 52 },
  { id: "photo-2", x: 32, y: 47.99, w: 25.91, h: 50.53 },
];
const V1_ENV_OVERLAYS = [
  { src: "assets/v1-env-envelope.png", x: 0.4, y: 45.2, w: 37.2, h: 55.5 },
  { src: "assets/v1-env-clip.png", x: 53.8, y: 47.2, w: 6.2, h: 8.8 },
];

window.CALENDARS = [
  { id: "v1-frame", group: "variant1", title: "С рамкой", theme: "light", photos: [], hint: "" },
  { id: "v1-white", group: "variant1", title: "Белый фон", theme: "light", photos: [], hint: "" },
  { id: "v1-red", group: "variant1", title: "Красный", theme: "dark", photos: [], hint: "" },
  { id: "v1-plain", group: "variant1", title: "Без рамки", theme: "light", photos: [], hint: "" },
  {
    id: "v1-env-black",
    group: "variant1",
    title: "Чёрный конверт",
    theme: "light",
    squarePhotos: true,
    hint: "Слева — фото в конверте, справа — под скрепкой. Оба кадра без скругления.",
    photos: V1_ENV_PHOTOS,
    scripts: V1_ENV_OVERLAYS,
  },
  {
    id: "v2-plain",
    group: "variant2",
    title: "Без рамки",
    theme: "light",
    hint: "Лучше горизонтальные фото в оба окна.",
    photos: V2_PHOTOS_PLAIN,
    scripts: V2_SCRIPT_RED
  },
  {
    id: "v2-white",
    group: "variant2",
    title: "Белый",
    theme: "light",
    hint: "Лучше горизонтальные фото в оба окна.",
    photos: V2_PHOTOS_WHITE,
    scripts: V2_SCRIPT_RED
  },
  {
    id: "v2-red",
    group: "variant2",
    title: "Красный",
    theme: "dark",
    hint: "Лучше горизонтальные фото в оба окна.",
    photos: V2_PHOTOS_RED,
    scripts: V2_SCRIPT_WHITE
  }
];

// Позиции: X/Y из замеров ÷ артборд 7087×5032 (W×H листа в PNG; в Фигме часто пишут W5032 H7087).
const ART_W = 7087;
const ART_H = 5032;

// Вар.1: имя — крупнее; даты в одной колонке, правее имени.
const V1_NAME_X = 728;
const V1_DATE_X = 802;
const V1_LIFT = 28;
const V1_RED_EXTRA_LIFT = 24;
// Вар.2: один X для всех строк; имя чуть ниже, даты чуть выше (Jar Binks на линиях).
const V2_SHIFT_X = 15;
const V2_SHIFT_Y = -15;
const V2_VALUE_X = 6088 + V2_SHIFT_X;
const V2_NAME_Y_NUDGE = 12 + V2_SHIFT_Y;
const V2_DATE_Y_NUDGE = -34 + V2_SHIFT_Y;
const V2_DATE_SCALE = 0.94 / 1.5;
const V2_RED_EXTRA_X = 95;
const V2_RED_EXTRA_LIFT = 52;

const DATE_FIELD = { font: "Helvetica Neue", scale: 0.94 };

function v1Fields(extraLift) {
  const lift = V1_LIFT + extraLift;
  return [
    {
      id: "name",
      label: "Имя",
      placeholder: "Как подписать",
      x: pct(V1_NAME_X, ART_W),
      y: pct(4212 + 18 - lift, ART_H),
      dy: -0.1,
      scale: 1.22,
      bold: true
    },
    {
      id: "callup",
      label: "Призыв",
      placeholder: "01.12.24",
      x: pct(V1_DATE_X, ART_W),
      y: pct(4549 + 22 - 38 - lift, ART_H),
      dy: -0.08,
      ...DATE_FIELD,
      scale: V2_DATE_SCALE,
      weight: 700
    },
    {
      id: "dembel",
      label: "Дембель",
      placeholder: "01.12.25",
      x: pct(V1_DATE_X, ART_W),
      y: pct(4746 + 22 - 38 - lift, ART_H),
      dy: -0.08,
      ...DATE_FIELD,
      scale: V2_DATE_SCALE,
      weight: 700
    }
  ];
}

function v2Fields(extraX, extraLift) {
  const valueX = V2_VALUE_X + extraX;
  const lift = extraLift;
  return [
    {
      id: "name",
      label: "Имя",
      placeholder: "Как подписать",
      x: pct(valueX, ART_W),
      y: pct(214 + V2_NAME_Y_NUDGE - lift, ART_H),
      dy: 0.04,
      bold: true,
      scale: 1.08
    },
    {
      id: "callup",
      label: "Призыв",
      placeholder: "01.12.24",
      x: pct(valueX, ART_W),
      y: pct(551 + V2_DATE_Y_NUDGE - lift, ART_H),
      dy: 0.02,
      ...DATE_FIELD,
      scale: V2_DATE_SCALE,
      weight: 700
    },
    {
      id: "dembel",
      label: "Дембель",
      placeholder: "01.12.25",
      x: pct(valueX, ART_W),
      y: pct(745 + V2_DATE_Y_NUDGE - lift, ART_H),
      dy: 0.02,
      ...DATE_FIELD,
      scale: V2_DATE_SCALE,
      weight: 700
    }
  ];
}

window.CAL_FIELDS = {
  variant1: v1Fields(0),
  "v1-red": v1Fields(V1_RED_EXTRA_LIFT),
  "v1-env-black": [
    {
      id: "name",
      label: "Имя",
      placeholder: "Как подписать",
      x: pct(750, ART_W),
      y: pct(245, ART_H),
      dy: 0.06,
      bold: true,
      scale: 1.06,
    },
    {
      id: "callup",
      label: "Призыв",
      placeholder: "01.12.24",
      x: pct(750, ART_W),
      y: pct(365, ART_H),
      dy: 0.04,
      font: "Helvetica Neue",
      scale: 0.94,
      weight: 700,
    },
    {
      id: "dembel",
      label: "Дембель",
      placeholder: "01.12.25",
      x: pct(750, ART_W),
      y: pct(485, ART_H),
      dy: 0.04,
      font: "Helvetica Neue",
      scale: 0.94,
      weight: 700,
    },
  ],
  variant2: v2Fields(0, 0),
  "v2-red": v2Fields(V2_RED_EXTRA_X, V2_RED_EXTRA_LIFT),
};

function pct(px, base) {
  return Math.round((px / base) * 10000) / 100;
}