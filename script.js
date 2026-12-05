/* BLADE & CO. — демо-сайт. Онлайн-запись работает без бэкенда: данные никуда не отправляются. */
(function () {
  "use strict";

  // ---------- Данные ----------
  var SERVICES = [
    { id: "haircut", name: "Мужская стрижка", desc: "Консультация, мытьё головы, стрижка и укладка", price: 1500, duration: 60 },
    { id: "combo", name: "Стрижка + борода", desc: "Стрижка, моделирование бороды и горячее полотенце", price: 2300, duration: 90 },
    { id: "beard", name: "Моделирование бороды", desc: "Форма, контур опасной бритвой, уход маслом", price: 1000, duration: 40 },
    { id: "shave", name: "Королевское бритьё", desc: "Распаривание, бритьё опасной бритвой, уход за кожей", price: 1800, duration: 60 },
    { id: "kids", name: "Детская стрижка", desc: "Для мальчиков до 12 лет, спокойно и без спешки", price: 1200, duration: 45 },
    { id: "grey", name: "Камуфляж седины", desc: "Естественное тонирование, седина уходит на 70–80%", price: 1000, duration: 30 }
  ];

  var MASTERS = [
    { id: "artem", name: "Артём Волков", exp: "Стаж 9 лет", spec: "Классические стрижки и фейды любой сложности", photo: "img/master-1.jpg" },
    { id: "ilya", name: "Илья Морозов", exp: "Стаж 7 лет", spec: "Бороды и королевское бритьё опасной бритвой", photo: "img/master-2.jpg" },
    { id: "nikita", name: "Никита Орлов", exp: "Стаж 5 лет", spec: "Современные укладки и детские стрижки", photo: "img/master-3.jpg" }
  ];
  var ANY_MASTER = { id: "any", name: "Любой мастер", exp: "", spec: "Подберём свободного мастера на выбранное время", photo: "" };

  var FIRST_HOUR = 10;
  var LAST_HOUR = 21;
  var DAYS_AHEAD = 7;

  var DOW = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"];
  var DOW_FULL = ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"];
  var MONTHS_SHORT = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
  var MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];

  var CLOCK_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';

  // ---------- Утилиты ----------
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function price(n) { return n.toLocaleString("ru-RU").replace(/ | /g, " ") + " ₽"; }
  function minutes(n) {
    if (n < 60) return n + " мин";
    var h = Math.floor(n / 60), m = n % 60;
    return h + " ч" + (m ? " " + m + " мин" : "");
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function hourLabel(h) { return pad(h) + ":00"; }
  function findById(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return id === "any" ? ANY_MASTER : null;
  }
  function dateKey(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function dateLong(d) { return d.getDate() + " " + MONTHS[d.getMonth()] + ", " + DOW_FULL[d.getDay()]; }

  // Детерминированный «рандом», чтобы занятые слоты не прыгали при повторном открытии дня
  function seeded(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () {
      h += 0x6d2b79f5;
      var t = h;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getDates() {
    var out = [], now = new Date();
    for (var i = 0; i < DAYS_AHEAD; i++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      out.push(d);
    }
    return out;
  }

  function getSlots(masterId, date) {
    var rnd = seeded(masterId + "|" + dateKey(date));
    var now = new Date();
    var isToday = dateKey(now) === dateKey(date);
    var busyShare = masterId === "any" ? 0.2 : 0.38;
    var slots = [];
    for (var h = FIRST_HOUR; h <= LAST_HOUR; h++) {
      var busy = rnd() < busyShare;
      var past = isToday && h <= now.getHours();
      slots.push({ hour: h, free: !busy && !past });
    }
    return slots;
  }
  function hasFreeSlots(masterId, date) {
    return getSlots(masterId, date).some(function (s) { return s.free; });
  }

  // ---------- Рендер статичных блоков ----------
  function renderServices() {
    $("#servicesList").innerHTML = SERVICES.map(function (s) {
      return '<li class="service">' +
        '<h3 class="service__name">' + esc(s.name) + '</h3>' +
        '<span class="service__price">' + price(s.price) + '</span>' +
        '<p class="service__desc">' + esc(s.desc) + '</p>' +
        '<div class="service__meta">' +
          '<span class="duration">' + CLOCK_ICON + minutes(s.duration) + '</span>' +
          '<a href="#booking" class="btn btn--small btn--ghost" data-book-service="' + s.id + '">Записаться</a>' +
        '</div>' +
      '</li>';
    }).join("");
  }

  function renderMasters() {
    $("#mastersList").innerHTML = MASTERS.map(function (m) {
      return '<article class="master">' +
        '<div class="master__photo"><img src="' + m.photo + '" alt="Мастер ' + esc(m.name) + '" loading="lazy" width="600" height="750"></div>' +
        '<div class="master__body">' +
          '<h3 class="master__name">' + esc(m.name) + '</h3>' +
          '<p class="master__exp">' + esc(m.exp) + '</p>' +
          '<p class="master__spec">' + esc(m.spec) + '</p>' +
          '<a href="#booking" class="btn btn--primary btn--block" data-book-master="' + m.id + '">Записаться к мастеру</a>' +
        '</div>' +
      '</article>';
    }).join("");
  }

  // ---------- Онлайн-запись ----------
  var state = { step: 1, service: null, master: null, date: null, hour: null, name: "", phone: "", done: false };

  var app = $("#bookingApp");
  var panel = $("#bookingPanel");
  var summary = $("#bookingSummary");
  var stepper = $("#stepper");

  function isComplete(step) {
    switch (step) {
      case 1: return !!state.service;
      case 2: return !!state.master;
      case 3: return !!state.date;
      case 4: return state.hour !== null;
      case 5: return false;
    }
    return false;
  }
  function firstIncomplete() {
    for (var i = 1; i <= 5; i++) if (!isComplete(i)) return i;
    return 5;
  }
  function canOpen(step) {
    for (var i = 1; i < step; i++) if (!isComplete(i)) return false;
    return true;
  }

  function chips() {
    var parts = [];
    var s = findById(SERVICES, state.service);
    var m = findById(MASTERS, state.master);
    if (s && state.step !== 1) parts.push(s.name + " · " + price(s.price));
    if (m && state.step !== 2) parts.push(m.name);
    if (state.date && state.step > 3) parts.push(state.date.getDate() + " " + MONTHS[state.date.getMonth()]);
    if (state.hour !== null && state.step > 4) parts.push(hourLabel(state.hour));
    if (!parts.length) return "";
    return '<div class="chosen">' + parts.map(function (p) { return '<span class="chip">' + esc(p) + "</span>"; }).join("") + "</div>";
  }

  function navButtons(nextLabel, nextEnabled) {
    var back = state.step > 1 ? '<button type="button" class="btn btn--ghost" data-action="back">Назад</button>' : "";
    return '<div class="panel__nav">' + back +
      '<button type="button" class="btn btn--primary" data-action="next"' + (nextEnabled ? "" : " disabled") + ">" + nextLabel + "</button></div>";
  }

  function renderStep1() {
    return chips() +
      '<h3 class="panel__title">Выберите услугу</h3>' +
      '<p class="panel__hint">Цена фиксированная, без доплат на месте.</p>' +
      '<div class="options">' + SERVICES.map(function (s) {
        return '<button type="button" class="option' + (state.service === s.id ? " is-selected" : "") + '" data-pick-service="' + s.id + '" aria-pressed="' + (state.service === s.id) + '">' +
          '<span class="option__main"><span class="option__title">' + esc(s.name) + '</span><span class="option__sub">' + minutes(s.duration) + "</span></span>" +
          '<span class="option__price">' + price(s.price) + "</span></button>";
      }).join("") + "</div>" +
      navButtons("Далее", isComplete(1));
  }

  function renderStep2() {
    var list = MASTERS.concat([ANY_MASTER]);
    return chips() +
      '<h3 class="panel__title">Выберите мастера</h3>' +
      '<p class="panel__hint">Все мастера выполняют выбранную услугу.</p>' +
      '<div class="options options--masters">' + list.map(function (m) {
        var avatar = m.photo
          ? '<img class="option__avatar" src="' + m.photo + '" alt="" width="48" height="48">'
          : '<span class="option__avatar option__avatar--any" aria-hidden="true">★</span>';
        return '<button type="button" class="option' + (state.master === m.id ? " is-selected" : "") + '" data-pick-master="' + m.id + '" aria-pressed="' + (state.master === m.id) + '">' +
          avatar +
          '<span class="option__main"><span class="option__title">' + esc(m.name) + '</span><span class="option__sub">' + esc(m.exp ? m.exp + " · " + m.spec : m.spec) + "</span></span></button>";
      }).join("") + "</div>" +
      navButtons("Далее", isComplete(2));
  }

  function renderStep3() {
    var today = dateKey(new Date());
    return chips() +
      '<h3 class="panel__title">Выберите дату</h3>' +
      '<p class="panel__hint">Ближайшие 7 дней.</p>' +
      '<div class="dates">' + getDates().map(function (d) {
        var key = dateKey(d);
        var free = hasFreeSlots(state.master, d);
        var selected = state.date && dateKey(state.date) === key;
        var dow = key === today ? "сегодня" : DOW[d.getDay()];
        return '<button type="button" class="date' + (selected ? " is-selected" : "") + '" data-pick-date="' + key + '"' + (free ? "" : " disabled") + ' aria-pressed="' + !!selected + '"' +
          ' aria-label="' + dateLong(d) + (free ? "" : ", нет свободного времени") + '">' +
          '<span class="date__dow">' + dow + '</span><span class="date__day">' + d.getDate() + '</span><span class="date__month">' + MONTHS_SHORT[d.getMonth()] + "</span></button>";
      }).join("") + "</div>" +
      navButtons("Далее", isComplete(3));
  }

  function renderStep4() {
    var slots = getSlots(state.master, state.date);
    var anyFree = slots.some(function (s) { return s.free; });
    return chips() +
      '<h3 class="panel__title">Выберите время</h3>' +
      '<p class="panel__hint">' + esc(dateLong(state.date)) + "</p>" +
      (anyFree
        ? '<div class="slots">' + slots.map(function (s) {
            return '<button type="button" class="slot' + (state.hour === s.hour ? " is-selected" : "") + '" data-pick-hour="' + s.hour + '"' +
              (s.free ? "" : ' disabled aria-label="' + hourLabel(s.hour) + ', занято"') + ">" + hourLabel(s.hour) + "</button>";
          }).join("") + "</div>" +
          '<div class="legend"><span><i class="free"></i>свободно</span><span><i class="busy"></i>занято</span></div>'
        : '<p class="empty-note">На этот день свободного времени нет. Выберите другую дату.</p>') +
      navButtons("Далее", isComplete(4));
  }

  function renderStep5() {
    return chips() +
      '<h3 class="panel__title">Ваши контакты</h3>' +
      '<p class="panel__hint">Пришлём напоминание за 2 часа до визита.</p>' +
      '<form class="form" id="contactForm" novalidate>' +
        '<div class="field" id="fieldName"><label for="inpName">Имя</label>' +
          '<input id="inpName" name="name" type="text" autocomplete="given-name" placeholder="Как к вам обращаться" value="' + esc(state.name) + '" maxlength="40">' +
          '<p class="field__error">Введите имя</p></div>' +
        '<div class="field" id="fieldPhone"><label for="inpPhone">Телефон</label>' +
          '<input id="inpPhone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+7 (___) ___-__-__" value="' + esc(state.phone) + '">' +
          '<p class="field__error">Введите номер полностью: 10 цифр после +7</p></div>' +
        '<p class="form__note">Демо-сайт: данные никуда не отправляются и не сохраняются.</p>' +
        '<div class="panel__nav"><button type="button" class="btn btn--ghost" data-action="back">Назад</button>' +
        '<button type="submit" class="btn btn--primary">Записаться</button></div>' +
      "</form>";
  }

  function summaryList() {
    var s = findById(SERVICES, state.service);
    var m = findById(MASTERS, state.master);
    function row(label, value) {
      return "<div><dt>" + label + "</dt><dd" + (value ? "" : ' class="is-empty"') + ">" + (value ? esc(value) : "не выбрано") + "</dd></div>";
    }
    return '<dl class="summary__list">' +
      row("Услуга", s ? s.name + " · " + minutes(s.duration) : "") +
      row("Мастер", m ? m.name : "") +
      row("Дата", state.date ? dateLong(state.date) : "") +
      row("Время", state.hour !== null ? hourLabel(state.hour) : "") +
      (state.done ? row("Имя", state.name) + row("Телефон", state.phone) : "") +
      "</dl>" +
      '<div class="summary__total"><span>Итого</span><strong>' + (s ? price(s.price) : "—") + "</strong></div>";
  }

  function renderDone() {
    return '<div class="success">' +
      '<div class="success__icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>' +
      '<h3 class="success__title">Вы записаны!</h3>' +
      '<p class="success__text">' + esc(state.name) + ", ждём вас в BLADE &amp; CO. Напомним о визите за 2 часа.</p>" +
      '<div class="ticket">' + summaryList() + "</div>" +
      '<aside class="pitch">' +
        '<p class="pitch__text">Так ваши клиенты будут записываться к вам — без звонков и переписки в директе.</p>' +
        '<p class="pitch__text pitch__text--strong">Хотите такой сайт для своего барбершопа? Сделаю за 5–7 дней.</p>' +
        '<a class="btn btn--primary pitch__btn" href="https://t.me/avmapa" target="_blank" rel="noopener">Написать Максиму в Telegram</a>' +
      "</aside>" +
      '<button type="button" class="btn btn--ghost" data-action="restart">Новая запись</button>' +
      '<p class="success__demo">Это демо: запись никуда не отправлена.</p>' +
    "</div>";
  }

  function render(opts) {
    opts = opts || {};
    app.classList.toggle("is-done", state.done);
    stepper.classList.toggle("is-hidden", state.done);

    $all("li", stepper).forEach(function (li) {
      var n = Number(li.getAttribute("data-step"));
      var btn = $("button", li);
      li.classList.toggle("is-active", !state.done && n === state.step);
      li.classList.toggle("is-done", n !== state.step && isComplete(n));
      btn.disabled = !canOpen(n);
      if (n === state.step) btn.setAttribute("aria-current", "step"); else btn.removeAttribute("aria-current");
    });

    var html;
    if (state.done) html = renderDone();
    else html = [null, renderStep1, renderStep2, renderStep3, renderStep4, renderStep5][state.step]();
    panel.innerHTML = html;

    summary.innerHTML = '<p class="summary__title">Ваша запись</p>' + summaryList();

    if (state.step === 5 && !state.done) bindForm();
    if (opts.focus) focusPanel();
  }

  function focusPanel() {
    var top = app.getBoundingClientRect().top;
    var headerH = $("#header").offsetHeight;
    if (top < headerH || top > window.innerHeight * 0.6) {
      window.scrollTo({ top: window.pageYOffset + top - headerH - 12, behavior: "smooth" });
    }
    panel.focus({ preventScroll: true });
  }

  function goTo(step) {
    if (!canOpen(step)) return;
    state.step = step;
    render({ focus: true });
  }

  // Автопереход на следующий шаг после выбора — без лишнего тапа на телефоне
  function advanceAfterPick() {
    render();
    setTimeout(function () { goTo(firstIncomplete() > state.step ? Math.min(firstIncomplete(), 5) : state.step + 1); }, 180);
  }

  panel.addEventListener("click", function (e) {
    var t = e.target.closest("button");
    if (!t || t.disabled) return;

    if (t.hasAttribute("data-pick-service")) {
      state.service = t.getAttribute("data-pick-service");
      advanceAfterPick();
    } else if (t.hasAttribute("data-pick-master")) {
      var id = t.getAttribute("data-pick-master");
      if (state.master !== id) { state.date = null; state.hour = null; }
      state.master = id;
      advanceAfterPick();
    } else if (t.hasAttribute("data-pick-date")) {
      var key = t.getAttribute("data-pick-date");
      var picked = getDates().filter(function (d) { return dateKey(d) === key; })[0];
      if (!state.date || dateKey(state.date) !== key) state.hour = null;
      state.date = picked;
      advanceAfterPick();
    } else if (t.hasAttribute("data-pick-hour")) {
      state.hour = Number(t.getAttribute("data-pick-hour"));
      advanceAfterPick();
    } else if (t.getAttribute("data-action") === "next") {
      goTo(state.step + 1);
    } else if (t.getAttribute("data-action") === "back") {
      saveForm();
      goTo(state.step - 1);
    } else if (t.getAttribute("data-action") === "restart") {
      resetBooking();
      render({ focus: true });
    }
  });

  stepper.addEventListener("click", function (e) {
    var li = e.target.closest("li");
    if (!li) return;
    saveForm();
    goTo(Number(li.getAttribute("data-step")));
  });

  function resetBooking() {
    state = { step: 1, service: null, master: null, date: null, hour: null, name: "", phone: "", done: false };
  }

  // ---------- Форма контактов ----------
  function formatPhone(value) {
    var d = value.replace(/\D/g, "");
    if (d[0] === "8") d = "7" + d.slice(1);
    if (d[0] !== "7") d = "7" + d;
    d = d.slice(0, 11);
    var r = "+7";
    if (d.length > 1) r += " (" + d.slice(1, 4);
    if (d.length >= 4) r += ")";
    if (d.length > 4) r += " " + d.slice(4, 7);
    if (d.length > 7) r += "-" + d.slice(7, 9);
    if (d.length > 9) r += "-" + d.slice(9, 11);
    return r;
  }
  function phoneDigits(v) { return v.replace(/\D/g, "").length; }

  function saveForm() {
    var n = $("#inpName"), p = $("#inpPhone");
    if (n) state.name = n.value.trim();
    if (p) state.phone = p.value;
  }

  // Маска телефона +7 (___) ___-__-__, общая для записи и сертификата
  function attachPhoneMask(phone, field) {
    phone.addEventListener("focus", function () { if (!phone.value) phone.value = "+7 "; });
    phone.addEventListener("blur", function () { if (phoneDigits(phone.value) <= 1) phone.value = ""; });
    var prevDigits = phoneDigits(phone.value);
    phone.addEventListener("input", function () {
      var d = phone.value.replace(/\D/g, "");
      // Пользователь набирает «8…» или вставляет «+7 8…» поверх префикса +7 — восьмёрку считаем кодом страны
      if (d.length >= 2 && d[0] === "7" && d[1] === "8" && (prevDigits <= 1 || d.length > 11)) d = "7" + d.slice(2);
      else if (d.length > 11 && d[0] === "7" && d[1] === "7") d = "7" + d.slice(2);
      phone.value = d.length ? formatPhone(d) : "";
      prevDigits = phoneDigits(phone.value);
      field.classList.remove("has-error");
    });
  }

  function bindForm() {
    var form = $("#contactForm");
    var name = $("#inpName");
    var phone = $("#inpPhone");

    attachPhoneMask(phone, $("#fieldPhone"));
    name.addEventListener("input", function () { $("#fieldName").classList.remove("has-error"); });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      saveForm();
      var okName = state.name.length >= 2;
      var okPhone = phoneDigits(state.phone) === 11;
      $("#fieldName").classList.toggle("has-error", !okName);
      $("#fieldPhone").classList.toggle("has-error", !okPhone);
      if (!okName) { name.focus(); return; }
      if (!okPhone) { phone.focus(); return; }
      state.done = true;
      render({ focus: true });
    });
  }

  // ---------- Кнопки «Записаться» из других блоков ----------
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-book-service], [data-book-master]");
    if (!t) return;
    e.preventDefault();
    if (state.done) resetBooking();
    var sid = t.getAttribute("data-book-service");
    var mid = t.getAttribute("data-book-master");
    if (sid) state.service = sid;
    if (mid) {
      if (state.master !== mid) { state.date = null; state.hour = null; }
      state.master = mid;
    }
    state.step = Math.min(firstIncomplete(), 5);
    render();
    var top = app.getBoundingClientRect().top + window.pageYOffset - $("#header").offsetHeight - 12;
    window.scrollTo({ top: top, behavior: "smooth" });
    panel.focus({ preventScroll: true });
    var s = findById(SERVICES, state.service), m = findById(MASTERS, state.master);
    toast(mid && m ? "Мастер выбран: " + m.name : s ? "Услуга выбрана: " + s.name : "");
  });

  // ---------- Демо-кнопки мессенджеров ----------
  $all("[data-demo]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      toast("Демо: здесь будет ссылка на " + a.getAttribute("data-demo") + " барбершопа");
    });
  });

  var toastEl = $("#toast"), toastTimer;
  function toast(msg) {
    if (!msg) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-visible"); }, 2600);
  }

  // ---------- Плавающая кнопка: прячем, когда видна запись или подвал ----------
  var sticky = $("#stickyCta");
  if ("IntersectionObserver" in window) {
    var visible = new Set();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) visible.add(en.target); else visible.delete(en.target);
      });
      sticky.classList.toggle("is-hidden", visible.size > 0);
    }, { threshold: 0.05 });
    io.observe($("#booking"));
    io.observe($(".hero__content .btn--primary"));
  }

  // ---------- Подарочный сертификат ----------
  (function initGift() {
    var form = $("#giftForm");
    if (!form) return;
    var amountEl = $("#giftAmount");
    var name = $("#giftName");
    var phone = $("#giftPhone");
    var done = $("#giftDone");
    var serial = $("#giftSerial");

    function selected() { return $("input[name=giftValue]:checked", form).value; }
    function showAmount() { amountEl.textContent = Number(selected()).toLocaleString("ru-RU").replace(/ | /g, " "); }

    $all("input[name=giftValue]", form).forEach(function (r) { r.addEventListener("change", showAmount); });
    attachPhoneMask(phone, $("#giftFieldPhone"));
    name.addEventListener("input", function () { $("#giftFieldName").classList.remove("has-error"); });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var okName = name.value.trim().length >= 2;
      var okPhone = phoneDigits(phone.value) === 11;
      $("#giftFieldName").classList.toggle("has-error", !okName);
      $("#giftFieldPhone").classList.toggle("has-error", !okPhone);
      if (!okName) { name.focus(); return; }
      if (!okPhone) { phone.focus(); return; }
      $("#giftDoneText").innerHTML = esc(name.value.trim()) + ", сертификат на " + price(Number(selected())) +
        ' оформим и позвоним по номеру <span class="nowrap">' + esc(phone.value) + "</span>.";
      form.hidden = true;
      done.hidden = false;
      done.focus();
    });

    $("#giftAgain").addEventListener("click", function () {
      form.reset();
      showAmount();
      serial.textContent = String(Math.floor(1000 + Math.random() * 9000));
      done.hidden = true;
      form.hidden = false;
      name.focus();
    });

    showAmount();
  })();

  // ---------- Старт ----------
  renderServices();
  renderMasters();
  render();
})();
