// Configuración de cuenta de AKONE (código de Levani): novedades, contraseña y correo.
// === CONFIGURA AQUÍ ===
const SUPABASE_URL   = "https://htlkjssbpyxfhtxxfxdp.supabase.co";
const ANON_KEY       = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh0bGtqc3NicHl4Zmh0eHhmeGRwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA3MzMzNTksImV4cCI6MjA5NjMwOTM1OX0.ApNiAkdQJ1VNKbKsWaXS7GK2U00BkK8unjwYfA47zgU";
const REDIRECT_CONFIRM = "https://akone.net/confirmar.html"; // tiene que estar en Redirect URLs de Supabase
// ======================

const H = { "apikey": ANON_KEY, "Content-Type": "application/json" };
let accessToken = null; // Solo en memoria: al recargar hay que volver a iniciar sesión
let userEmail   = null;

const $ = id => document.getElementById(id);
const show = (el, on) => el.classList.toggle("hidden", !on);
const showMsg = (type, text) => { $("msg").className = type; $("msg").textContent = text; $("msg").scrollIntoView({ block: "nearest" }); };
const clearMsg = () => { $("msg").className = ""; $("msg").textContent = ""; };
const isValidEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

// Devuelve un texto de error o null si la nueva contraseña es válida
function checkNewPass(p1, p2) {
  if (p1.length < 8) return "La nueva contraseña debe tener al menos 8 caracteres.";
  if (p1 !== p2)     return "Las contraseñas no coinciden.";
  return null;
}

async function rpc(name, body, token) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { ...H, "Authorization": `Bearer ${token || ANON_KEY}` },
    body: JSON.stringify(body)
  });
  if (!r.ok) {
    const e = await r.json().catch(() => ({}));
    throw new Error(e.message || `HTTP ${r.status}`);
  }
  return r.json();
}

// ---------- Modo 1: baja con token ----------
const token = new URLSearchParams(location.search).get("token");
const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token || "");

if (isUuid) {
  show($("unsubView"), true);
  $("unsubBtn").addEventListener("click", async () => {
    const b = $("unsubBtn");
    b.disabled = true;
    clearMsg();
    try {
      const ok = await rpc("unsubscribe_newsletter", { p_token: token });
      show($("unsubView"), false);
      showMsg(ok ? "ok" : "err", ok
        ? "Te has dado de baja de las novedades de AKONE."
        : "Este enlace no es válido o ya estabas dado de baja.");
    } catch (err) {
      showMsg("err", "No se pudo completar la baja. Inténtalo más tarde.");
      b.disabled = false;
    }
  });
} else {
  show($("loginView"), true);
}

// ---------- Modo 2: inicio de sesión ----------
$("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  clearMsg();
  const btn = $("loginBtn");
  btn.disabled = true;
  try {
    const email = $("email").value.trim();
    const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: H,
      body: JSON.stringify({ email, password: $("password").value })
    });
    const data = await r.json().catch(() => ({}));
    if (data.error_code === "email_not_confirmed") throw new Error("Confirma tu correo antes de iniciar sesión.");
    if (!r.ok || !data.access_token) throw new Error("Correo o contraseña incorrectos.");

    accessToken = data.access_token;
    userEmail   = data.user?.email || email;
    $("password").value = "";
    await loadPrefs();
  } catch (err) {
    showMsg("err", err.message || "No se pudo iniciar sesión.");
  } finally {
    btn.disabled = false;
  }
});

// ---------- Recuperar contraseña (sin sesión) ----------
$("forgotLink").addEventListener("click", () => {
  clearMsg();
  show($("loginForm"), false);
  show($("forgotLink"), false);
  show($("forgotView"), true);
});

$("backToLogin").addEventListener("click", () => {
  clearMsg();
  show($("forgotView"), false);
  show($("loginForm"), true);
  show($("forgotLink"), true);
});

$("forgotBtn").addEventListener("click", async () => {
  const email = $("forgotEmail").value.trim();
  clearMsg();
  if (!isValidEmail(email)) {
    showMsg("err", "Escribe un correo con formato válido.");
    return;
  }
  $("forgotBtn").disabled = true;
  try {
    await fetch(`${SUPABASE_URL}/auth/v1/recover?redirect_to=${encodeURIComponent(REDIRECT_CONFIRM)}`, {
      method: "POST",
      headers: H,
      body: JSON.stringify({ email })
    });
  } catch (_) { /* se ignora: el mensaje es el mismo exista o no la cuenta */ }
  // Mensaje genérico: no revela si el correo está registrado
  showMsg("ok", "Si el correo existe, te hemos enviado un enlace para cambiar la contraseña.");
  $("forgotEmail").value = "";
  $("forgotBtn").disabled = false;
});

// ---------- Cargar preferencias ----------
async function loadPrefs() {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/email_preferences?select=newsletter_opt_in,opt_in_at,opt_out_at`, {
    headers: { ...H, "Authorization": `Bearer ${accessToken}` }
  });
  if (!r.ok) throw new Error("No se pudieron cargar tus preferencias.");
  const [row] = await r.json();

  $("optIn").checked = !!row?.newsletter_opt_in;
  $("optInInfo").textContent = row?.newsletter_opt_in && row.opt_in_at
    ? `Consentimiento dado el ${new Date(row.opt_in_at).toLocaleDateString("es-ES")}.`
    : "";
  $("currentEmail").textContent = userEmail;

  show($("loginView"), false);
  show($("prefsView"), true);
}

$("optIn").addEventListener("change", async (e) => {
  const cb = e.target;
  cb.disabled = true;
  clearMsg();
  try {
    const granted = await rpc("set_newsletter_consent", { p_granted: cb.checked }, accessToken);
    showMsg("ok", granted
      ? "Te has suscrito a las novedades."
      : "Te has dado de baja de las novedades.");
  } catch (err) {
    cb.checked = !cb.checked; // revertir
    showMsg("err", "No se pudo guardar el cambio. Inténtalo de nuevo.");
  } finally {
    cb.disabled = false;
  }
});

// ---------- Cambiar contraseña (con sesión) ----------
$("passBtn").addEventListener("click", async () => {
  clearMsg();
  const current = $("curPass").value;
  const p1 = $("newPass").value;
  const p2 = $("newPass2").value;

  if (!current) return showMsg("err", "Escribe tu contraseña actual.");
  const error = checkNewPass(p1, p2);
  if (error) return showMsg("err", error);
  if (current === p1) return showMsg("err", "La nueva contraseña debe ser distinta de la actual.");

  $("passBtn").disabled = true;
  try {
    // 1. Comprobar la contraseña actual
    const check = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: H,
      body: JSON.stringify({ email: userEmail, password: current })
    });
    if (!check.ok) throw new Error("La contraseña actual no es correcta.");

    // 2. Cambiarla
    const r = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      method: "PUT",
      headers: { ...H, "Authorization": `Bearer ${accessToken}` },
      body: JSON.stringify({ password: p1 })
    });
    if (!r.ok) throw new Error("No se pudo cambiar la contraseña. Inténtalo de nuevo.");

    $("curPass").value = "";
    $("newPass").value = "";
    $("newPass2").value = "";
    showMsg("ok", "Contraseña cambiada correctamente.");
  } catch (err) {
    showMsg("err", err.message);
  } finally {
    $("passBtn").disabled = false;
  }
});

// ---------- Cambiar correo (con sesión) ----------
$("emailBtn").addEventListener("click", async () => {
  clearMsg();
  const newEmail = $("newEmail").value.trim();

  if (!isValidEmail(newEmail)) return showMsg("err", "Escribe un correo nuevo con formato válido.");
  if (newEmail.toLowerCase() === userEmail.toLowerCase()) return showMsg("err", "Ese ya es tu correo actual.");

  $("emailBtn").disabled = true;
  try {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/user?redirect_to=${encodeURIComponent(REDIRECT_CONFIRM)}`, {
      method: "PUT",
      headers: { ...H, "Authorization": `Bearer ${accessToken}` },
      body: JSON.stringify({ email: newEmail })
    });
    if (!r.ok) {
      const e = await r.json().catch(() => ({}));
      throw new Error(e.msg || "No se pudo iniciar el cambio de correo. Inténtalo de nuevo.");
    }
    $("newEmail").value = "";
    showMsg("ok", "Te hemos enviado un enlace de confirmación al correo actual y al nuevo. Hasta que confirmes ambos, seguirás usando el correo actual.");
  } catch (err) {
    showMsg("err", err.message);
  } finally {
    $("emailBtn").disabled = false;
  }
});

// ---------- Cerrar sesión ----------
$("logoutBtn").addEventListener("click", () => {
  accessToken = null;
  userEmail   = null;
  clearMsg();
  ["curPass", "newPass", "newPass2", "newEmail"].forEach(id => $(id).value = "");
  show($("prefsView"), false);
  show($("loginView"), true);
  show($("forgotView"), false);
  show($("loginForm"), true);
  show($("forgotLink"), true);
});
