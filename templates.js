window.CALENDARS = [
  {
    id: "v1-frame",
    group: "variant1",
    title: "С рамкой",
    theme: "light",
    photos: [],
    hint: ""
  },
  {
    id: "v1-plain",
    group: "variant1",
    title: "Без рамки",
    theme: "light",
    photos: [],
    hint: ""
  },
  {
    id: "v1-white",
    group: "variant1",
    title: "Белый фон",
    theme: "light",
    photos: [],
    hint: ""
  },
  {
    id: "v1-red",
    group: "variant1",
    title: "Красный",
    theme: "dark",
    photos: [],
    hint: ""
  },
  {
    id: "v2-plain",
    group: "variant2",
    title: "Без рамки",
    theme: "light",
    hint: "В эти окна лучше ложатся горизонтальные фото.",
    photos: [
      { id: "photo-1", x: 9.09, y: 17.41, w: 38.64, h: 32.39 },
      { id: "photo-2", x: 9.09, y: 53.01, w: 38.64, h: 32.39 }
    ]
  },
  {
    id: "v2-white",
    group: "variant2",
    title: "Белый",
    theme: "light",
    hint: "В эти окна лучше ложатся горизонтальные фото.",
    photos: [
      { id: "photo-1", x: 9.09, y: 17.41, w: 38.64, h: 32.39 },
      { id: "photo-2", x: 9.09, y: 53.01, w: 38.64, h: 32.39 }
    ]
  },
  {
    id: "v2-red",
    group: "variant2",
    title: "Красный",
    theme: "dark",
    hint: "В эти окна лучше ложатся горизонтальные фото.",
    photos: [
      { id: "photo-1", x: 9.09, y: 17.41, w: 38.64, h: 32.39 },
      { id: "photo-2", x: 9.09, y: 53.01, w: 38.64, h: 32.39 }
    ]
  }
];

window.CAL_FIELDS = {
  variant1: [
    { id: "name", placeholder: "Имя", x: 14.2, y: 83.6, w: 24 },
    { id: "callup", placeholder: "Призыв", x: 16.6, y: 88.2, w: 22 },
    { id: "dembel", placeholder: "Дембель", x: 18.2, y: 92.8, w: 20 }
  ],
  variant2: [
    { id: "name", placeholder: "", x: 88.4, y: 5.5, w: 10 },
    { id: "callup", placeholder: "", x: 88.4, y: 9.7, w: 10 },
    { id: "dembel", placeholder: "", x: 88.4, y: 13.9, w: 10 }
  ]
};
