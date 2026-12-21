/* Aviso de cookies y Google Analytics 4.
   GA no se carga hasta que la persona acepta; si rechaza, no se carga nunca.
   La elección se guarda en localStorage y se puede cambiar desde el pie. */
(function () {
  "use strict";
  var GA_ID = "G-Z7575ND83V";
  var KEY = "akone-consent";
  var loaded = false;

  function loadGA() {
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("consent", "default", {
      ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied",
      analytics_storage: "granted"
    });
    window.gtag("js", new Date());
    window.gtag("config", GA_ID, { anonymize_ip: true });
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
    document.head.appendChild(s);
  }

  function read() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function save(v) {
    try { localStorage.setItem(KEY, v); } catch (e) { /* sin almacenamiento: se vuelve a preguntar */ }
  }

  function clearGACookies() {
    document.cookie.split(";").forEach(function (c) {
      var name = c.split("=")[0].trim();
      if (name.indexOf("_ga") === 0) {
        ["", "; domain=" + location.hostname, "; domain=." + location.hostname].forEach(function (d) {
          document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + d;
        });
      }
    });
  }

  var banner;
  function show() {
    if (banner) { banner.hidden = false; return; }
    banner = document.createElement("div");
    banner.className = "consent";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-live", "polite");
    banner.setAttribute("aria-label", "Cookies");
    banner.innerHTML =
      '<p>Usamos cookies de Google Analytics para saber cuánta gente visita la web y desde dónde llega. ' +
      'Solo se activan si aceptas. <a class="textlink" href="/cookies.html">Más información</a></p>' +
      '<div class="consent__btns">' +
      '<button type="button" class="btn btn--small" data-c="granted"><span>Aceptar</span></button>' +
      '<button type="button" class="btn btn--small btn--ghost" data-c="denied"><span>Rechazar</span></button>' +
      "</div>";
    banner.addEventListener("click", function (ev) {
      var b = ev.target.closest("button[data-c]");
      if (!b) return;
      var v = b.getAttribute("data-c");
      save(v);
      banner.hidden = true;
      if (v === "granted") loadGA();
      else if (loaded) { clearGACookies(); location.reload(); }
      else clearGACookies();
    });
    document.body.appendChild(banner);
  }

  var choice = read();
  if (choice === "granted") loadGA();

  document.addEventListener("DOMContentLoaded", function () {
    if (choice !== "granted" && choice !== "denied") show();
    document.querySelectorAll("[data-consent-open]").forEach(function (el) {
      el.addEventListener("click", function (ev) { ev.preventDefault(); show(); });
    });
  });
})();
