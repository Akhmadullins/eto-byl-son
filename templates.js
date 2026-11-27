window.CALENDARS = [
  { id: "v1-frame", group: "variant1", title: "С рамкой", theme: "light", photos: [], hint: "" },
  { id: "v1-plain", group: "variant1", title: "Без рамки", theme: "light", photos: [], hint: "" },
  { id: "v1-white", group: "variant1", title: "Белый фон", theme: "light", photos: [], hint: "" },
  { id: "v1-red", group: "variant1", title: "Красный", theme: "dark", photos: [], hint: "" },
  {
    id: "v2-plain",
    group: "variant2",
    title: "Без рамки",
    theme: "light",
    hint: "Лучше горизонтальные фото в оба окна.",
    photos: [
      { id: "photo-1", x: 9, y: 17.35, w: 38.73, h: 32.59 },
      { id: "photo-2", x: 9, y: 52.88, w: 38.73, h: 32.59 }
    ]
  },
  {
    id: "v2-white",
    group: "variant2",
    title: "Белый",
    theme: "light",
    hint: "Лучше горизонтальные фото в оба окна.",
    photos: [
      { id: "photo-1", x: 9, y: 17.35, w: 38.73, h: 32.59 },
      { id: "photo-2", x: 9, y: 52.88, w: 38.73, h: 32.59 }
    ]
  },
  {
    id: "v2-red",
    group: "variant2",
    title: "Красный",
    theme: "dark",
    hint: "Лучше горизонтальные фото в оба окна.",
    photos: [
      { id: "photo-1", x: 8.32, y: 18.18, w: 38.77, h: 32.46 },
      { id: "photo-2", x: 8.36, y: 53.01, w: 38.73, h: 32.52 }
    ]
  }
];

window.CAL_FIELDS = {
  variant1: [
    { id: "name", label: "Имя", placeholder: "Как подписать", x: 4.78, y: 41.85, w: 18 },
    { id: "callup", label: "Призыв", placeholder: "01.12.24", x: 6.63, y: 45.2, w: 16 },
    { id: "dembel", label: "Дембель", placeholder: "01.12.25", x: 5.24, y: 47.16, w: 16 }
  ],
  variant2: [
    { id: "name", label: "Имя", placeholder: "Как подписать", x: 42.95, y: 2.13, w: 12 },
    { id: "callup", label: "Призыв", placeholder: "01.12.24", x: 44.13, y: 5.48, w: 11 },
    { id: "dembel", label: "Дембель", placeholder: "01.12.25", x: 44.16, y: 7.4, w: 11 }
  ]
};