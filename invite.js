const $ = (selector) => document.querySelector(selector);
const fields = [
  ['first', 'Первое имя', 'text', 35, 'required'],
  ['second', 'Второе имя', 'text', 35, 'required'],
  ['date', 'Дата свадьбы', 'date', 10, 'required'],
  ['time', 'Время начала (Москва)', 'time', 5, 'required'],
  ['greeting', 'Обращение к гостям', 'text', 90, 'required'],
  ['message', 'Текст приглашения', 'textarea', 650, 'required'],
  ['schedule', 'Программа — каждый пункт с новой строки, время в начале', 'textarea', 600, 'required'],
  ['venue', 'Название площадки', 'text', 100, 'required'],
  ['address', 'Адрес', 'text', 180, 'required'],
  ['dress', 'Пожелания по дресс-коду', 'textarea', 360],
  ['rsvp', 'Ссылка для подтверждения (мессенджер или анкета)', 'url', 350],
];
const defaults = {
  first: 'Анастасия', second: 'Денис', date: '2027-06-19', time: '15:30',
  greeting: 'Дорогие наши!',
  message: 'В нашей жизни скоро произойдёт самое важное и трогательное событие — мы создаём семью! И нам очень хочется, чтобы этот день был наполнен не только цветами и музыкой, но и улыбками самых дорогих для нас людей.\n \nПриглашаем вас на нашу свадьбу!',
  schedule: '15:30 Торжественная регистрация брака в отделе ЗАГС по адресу: Краснодар, ул. Офицерская, 47 - Екатерининский зал\n17:00 Сбор в банкетном зале',
  venue: 'Царское село (Хрустальный зал)', address: 'Краснодар, ул. Академика Пустовойта, 6/1',
  dress: 'Дресс-код не обязателен, но мы будем рады, если вы отдадите предпочтение натуральным тканям и тёплым природным оттенкам.', rsvp: '',
};
const key = 'boho-wedding-draft-v1';
const url = new URL(location.href);
const shared = url.hash.startsWith('#invite=');
let data = {...defaults};
try {
  const candidate = JSON.parse(shared ? decodeURIComponent(url.hash.slice(8)) : (localStorage.getItem(key) || 'null'));
  if (candidate && typeof candidate === 'object') {
    for (const [name, , , max] of fields) {
      if (typeof candidate[name] === 'string') data[name] = candidate[name].slice(0, max);
    }
  }
} catch {}

const formatDate = new Intl.DateTimeFormat('ru-RU', {day:'numeric', month:'long', year:'numeric', timeZone:'Europe/Moscow'});
const formatCountdownDate = new Intl.DateTimeFormat('ru-RU', {day:'2-digit', month:'2-digit', year:'numeric', timeZone:'Europe/Moscow'});
function setCountdown() {
  const target = Date.parse(data.date + 'T' + data.time + ':00+03:00');
  const seconds = Math.floor((target - Date.now()) / 1000);
  const timer = $('#countdown');
  if (!Number.isFinite(seconds) || seconds < 0) {
    $('#countdown-block').hidden = true;
    return;
  }
  $('#countdown-block').hidden = false;
  const units = [[Math.floor(seconds / 86400), 'дн.'], [Math.floor(seconds / 3600) % 24, 'ч.'], [Math.floor(seconds / 60) % 60, 'мин.'], [seconds % 60, 'сек.']];
  if (!timer.childElementCount) {
    for (const [, label] of units) {
      const cell = document.createElement('div');
      const caption = document.createElement('small');
      caption.textContent = label;
      cell.append(document.createElement('strong'), caption);
      timer.append(cell);
    }
  }
  units.forEach(([value], index) => {
    timer.children[index].firstElementChild.textContent = String(value).padStart(2, '0');
  });
}

function render() {
  for (const node of document.querySelectorAll('[data-field]')) node.textContent = data[node.dataset.field];
  const date = new Date(data.date + 'T12:00:00+03:00');
  $('[data-date]').textContent = Number.isFinite(+date) ? formatDate.format(date) : '';
  const countdownDate = $('#countdown-date');
  countdownDate.dateTime = data.date;
  countdownDate.textContent = Number.isFinite(+date) ? formatCountdownDate.format(date) : '';
  document.title = data.first + ' и ' + data.second + ' — приглашение на свадьбу';
  const timeline = $('#timeline');
  timeline.replaceChildren();
  for (const entry of data.schedule.trim().split(/\r?\n/)) {
    if (!entry.trim()) continue;
    const row = document.createElement('li');
    const time = document.createElement('time');
    const title = document.createElement('span');
    const match = entry.trim().match(/^(\d{1,2}:\d{2})\s+(.+)$/);
    time.textContent = match?.[1] ?? '';
    title.textContent = match?.[2] ?? entry.trim();
    row.append(time, title);
    timeline.append(row);
  }
  $('#map').hidden = !data.address || data.address === defaults.address;
  $('#map').href = 'https://yandex.ru/maps/?text=' + encodeURIComponent(data.address);
  const rsvp = $('#rsvp');
  rsvp.hidden = true;
  try {
    const link = new URL(data.rsvp);
    if (['https:', 'http:'].includes(link.protocol)) {
      rsvp.href = link.href;
      rsvp.hidden = false;
    }
  } catch {}
  setCountdown();
}

const editor = $('#editor');
const form = $('#edit-form');
const status = $('#status');
for (const [name, label, type, max, required] of fields) {
  const group = document.createElement('label');
  group.textContent = label;
  group.classList.toggle('wide', !['first','second','date','time'].includes(name));
  const control = document.createElement(type === 'textarea' ? 'textarea' : 'input');
  if (type !== 'textarea') control.type = type;
  control.name = name;
  control.maxLength = max;
  control.required = Boolean(required);
  group.append(control);
  $('#fields').append(group);
}
$('#edit').hidden = shared;
$('#edit').addEventListener('click', () => {
  for (const [name] of fields) form.elements.namedItem(name).value = data[name];
  status.textContent = '';
  $('#share-url').hidden = true;
  editor.showModal();
});
$('#close-editor').addEventListener('click', () => editor.close());
function save() {
  if (!form.reportValidity()) return false;
  const next = {};
  for (const [name, label, , , required] of fields) {
    next[name] = form.elements.namedItem(name).value.trim();
    if (required && !next[name]) {
      status.textContent = 'Заполните поле «' + label + '».';
      return false;
    }
  }
  if (next.rsvp && !/^https?:\/\//i.test(next.rsvp)) {
    status.textContent = 'Ссылка для подтверждения должна начинаться с https:// или http://.';
    return false;
  }
  data = next;
  render();
  try {
    localStorage.setItem(key, JSON.stringify(data));
    status.textContent = 'Черновик сохранён в этом браузере.';
  } catch {
    status.textContent = 'Браузер не может сохранить черновик. Скопируйте ссылку, чтобы сохранить эту версию.';
  }
  return true;
}
form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (save()) $('#share-url').hidden = true;
});
$('#share').addEventListener('click', async () => {
  if (!save()) return;
  const link = new URL(location.href);
  link.hash = 'invite=' + encodeURIComponent(JSON.stringify(data));
  const field = $('#share-url');
  field.value = link.href;
  field.hidden = false;
  try {
    await navigator.clipboard.writeText(link.href);
    status.textContent = 'Ссылка скопирована.';
  } catch {
    field.select();
    status.textContent = 'Скопируйте выделенную ссылку.';
  }
});
// Keep the shared payload in the address bar while navigating between sections.
if (shared) {
  for (const link of document.querySelectorAll('a[href^="#"]')) {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      const section = $(link.hash);
      section.tabIndex = -1;
      section.focus({preventScroll: true});
      section.scrollIntoView();
    });
  }
}

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((items) => {
    for (const item of items) {
      if (!item.isIntersecting) continue;
      item.target.classList.add('reveal');
      observer.unobserve(item.target);
    }
  }, {threshold: 0.15});
  for (const section of document.querySelectorAll('.section')) observer.observe(section);
}
render();
setInterval(setCountdown, 1000);

const music = $('#invitation-music');
const musicToggle = $('#music-toggle');
let soundEnabled = true;
music.volume = 0.64;

function startInvitationMusic() {
  if (!soundEnabled || !music.paused) return;
  music.play().catch(() => {
    // The next real click can start audio if autoplay was blocked.
  });
}

musicToggle.addEventListener('click', event => {
  event.stopPropagation();
  soundEnabled = !soundEnabled;
  musicToggle.setAttribute('aria-pressed', String(soundEnabled));
  musicToggle.title = soundEnabled ? 'Выключить музыку' : 'Включить музыку';
  if (soundEnabled) startInvitationMusic();
  else music.pause();
});

document.addEventListener('click', startInvitationMusic);
music.addEventListener('playing', () => {
  document.removeEventListener('click', startInvitationMusic);
}, {once: true});
startInvitationMusic();
