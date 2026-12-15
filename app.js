/* Keçiören Basınevleri Diş Polikliniği — randevu talebi sihirbazı + giriş animasyonları
   Veri saklanmaz, sunucuya gönderilmez: yalnızca ziyaretçinin kendi WhatsApp'ında hazır mesaj açılır. */
(function () {
  "use strict";
  var WA_NUMBER = "905306865806";
  // Yavaş bağlantıda CSS yedeği içeriği zaten gösterdiyse (2,5 sn+), animasyonu tekrar oynatma
  var late = window.performance && performance.now() > 2400;
  document.documentElement.classList.add("js-ready");
  var reduce = (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) || late;

  /* ---------- Giriş / kaydırma animasyonu ---------- */
  var rise = document.querySelectorAll(".rise");
  rise.forEach(function (el, i) {
    el.style.setProperty("--d", (reduce ? 0 : i * 70) + "ms");
  });
  // rAF yerine zamanlayıcı: arka plan sekmesinde de içerik görünür hale gelir
  setTimeout(function () { rise.forEach(function (el) { el.classList.add("is-in"); }); }, 30);

  var reveal = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window) || reduce) {
    reveal.forEach(function (el) { el.classList.add("is-in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      var n = 0;
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.style.setProperty("--d", (n++ * 70) + "ms");
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    reveal.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Sihirbaz ---------- */
  var form = document.querySelector(".wizard__form");
  if (!form) return;
  var steps = form.querySelectorAll("[data-step]");
  var bars = document.querySelectorAll(".progress li");
  var label = document.querySelector("[data-step-label]");
  var btnNext = form.querySelector("[data-next]");
  var btnBack = form.querySelector("[data-back]");
  var btnWa = form.querySelector("[data-wa]");
  var nav = form.querySelector("[data-nav]");
  var alt = form.querySelector("[data-alt]");
  var summary = form.querySelector("[data-summary]");
  var nameInput = form.querySelector("#ad");
  var current = 1;

  function val(name) {
    var c = form.querySelector('input[name="' + name + '"]:checked');
    return c ? c.value : "";
  }
  function stepEl(n) { return form.querySelector('[data-step="' + n + '"]'); }
  var consent = form.querySelector('input[name="kvkk"]');
  function nameOk() { return nameInput.value.trim().length >= 2; }

  // Yan etkisiz doğrulama
  function valid(n) {
    if (n === 1) return !!val("konu");
    if (n === 2) return !!val("aciliyet") && !!val("zaman");
    if (n === 3) return nameOk() && consent.checked;
    return true;
  }

  // Hata göster/gizle; gösterirken ilk hatalı alana odaklan
  function showErr(n, on) {
    var e = stepEl(n).querySelector("[data-err]");
    if (e) e.hidden = !on;
    if (n === 3) {
      if (on) nameInput.setAttribute("aria-invalid", nameOk() ? "false" : "true");
      else nameInput.removeAttribute("aria-invalid");
      [nameInput, consent].forEach(function (el) {
        if (on) el.setAttribute("aria-describedby", "err3"); else el.removeAttribute("aria-describedby");
      });
    }
    if (!on) return;
    var first;
    if (n === 1) first = stepEl(1).querySelector('input[name="konu"]');
    if (n === 2) first = stepEl(2).querySelector(val("aciliyet") ? 'input[name="zaman"]' : 'input[name="aciliyet"]');
    if (n === 3) first = nameOk() ? consent : nameInput;
    if (first) first.focus();
  }

  function buildSummary() {
    var rows = [["Konu", val("konu")], ["Aciliyet", val("aciliyet")], ["Zaman", val("zaman")]];
    var dl = document.createElement("dl");
    rows.forEach(function (r) {
      var dt = document.createElement("dt"); dt.textContent = r[0];
      var dd = document.createElement("dd"); dd.textContent = r[1];
      dl.appendChild(dt); dl.appendChild(dd);
    });
    summary.innerHTML = "";
    summary.appendChild(dl);
  }

  function go(n, dir) {
    var from = stepEl(current);
    var to = stepEl(n);
    from.hidden = true;
    from.classList.remove("is-active", "is-enter", "is-enter-back");
    to.hidden = false;
    to.classList.add("is-active");
    if (!reduce) {
      void to.offsetWidth;
      to.classList.add(dir < 0 ? "is-enter-back" : "is-enter");
    }
    current = n;

    bars.forEach(function (b, i) { b.classList.toggle("is-on", i < Math.min(n, 3)); });
    if (n <= 3) {
      label.textContent = "Adım " + n + " / 3";
      btnBack.hidden = n === 1;
      btnNext.hidden = n === 3;
      btnWa.hidden = n !== 3;
      nav.hidden = false;
      alt.hidden = false;
    } else {
      label.textContent = "Tamamlandı";
      nav.hidden = true;
      alt.hidden = true;
    }
    if (n === 3) buildSummary();

    // Odak: yeni adımın ilk etkileşimli öğesi (ilk yüklemede değil)
    var target = n === 4 ? to : n === 3 ? nameInput : (to.querySelector("input:checked") || to.querySelector("input"));
    if (target) target.focus({ preventScroll: true });
    var box = document.getElementById("randevu");
    var r = box.getBoundingClientRect();
    if (r.top < 0 || r.top > window.innerHeight * 0.6) box.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

  btnNext.addEventListener("click", function () {
    if (!valid(current)) { showErr(current, true); return; }
    showErr(current, false);
    go(current + 1, 1);
  });
  btnBack.addEventListener("click", function () { showErr(current, false); go(current - 1, -1); });

  // Seçim yapılınca hata mesajını gizle; 1. adımda dokunma/tıklama ile seçimde otomatik ilerle
  // (klavyede ok tuşlarıyla gezinirken ilerlemez — erişilebilirlik)
  var pointerPick = false;
  form.addEventListener("pointerdown", function (e) { pointerPick = !!e.target.closest(".chip"); });
  form.addEventListener("keydown", function () { pointerPick = false; });
  form.addEventListener("change", function (e) {
    if (e.target.type === "radio") {
      if (valid(current)) hideErr(current);
      if (current === 1 && pointerPick) setTimeout(function () { if (current === 1 && valid(1)) go(2, 1); }, reduce ? 0 : 260);
    }
    if (e.target.name === "kvkk" && valid(3)) hideErr(3);
  });
  // Yazarken erken kırmızı gösterme; yalnızca hata görünürken, düzelince kaldır
  nameInput.addEventListener("input", function () {
    if (nameInput.getAttribute("aria-invalid") === "true" && nameOk()) nameInput.setAttribute("aria-invalid", "false");
    if (valid(3)) hideErr(3);
  });
  function hideErr(n) { showErr(n, false); }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (current !== 3) return;
    if (!valid(3)) { showErr(3, true); return; }
    showErr(3, false);
    var msg = [
      "Merhaba, web sitenizden randevu talebi:",
      "Ad: " + nameInput.value.trim(),
      "Konu: " + val("konu"),
      "Aciliyet: " + val("aciliyet"),
      "Zaman tercihi: " + val("zaman")
    ].join("\n");
    window.open("https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
    go(4, 1);
  });

  form.querySelector("[data-restart]").addEventListener("click", function () {
    form.reset();
    nameInput.removeAttribute("aria-invalid");
    summary.innerHTML = "";
    go(1, -1);
  });
})();
