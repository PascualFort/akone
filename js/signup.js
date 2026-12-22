// === CONFIGURA AQUÍ ===
// Clave anónima (publishable) de Supabase: es pública por diseño; la protección real está en RLS.
const SUPABASE_URL = "https://htlkjssbpyxfhtxxfxdp.supabase.co";
const ANON_KEY     = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh0bGtqc3NicHl4Zmh0eHhmeGRwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA3MzMzNTksImV4cCI6MjA5NjMwOTM1OX0.ApNiAkdQJ1VNKbKsWaXS7GK2U00BkK8unjwYfA47zgU";
// ======================

// Formulario de registro de AKONE: mismo comportamiento que el formulario original del juego
// (validación en cliente, RPC is_player_name_available, Edge Function quick-responder y
// auth/v1/signup, en ese orden).

const SUPABASE_ERROR_MESSAGES = {
  "user_already_exists":          "Ya existe una cuenta con ese correo. ¿Quizás querías iniciar sesión?",
  "email_exists":                 "Ya existe una cuenta con ese correo. ¿Quizás querías iniciar sesión?",
  "weak_password":                "La contraseña es demasiado débil. Usa mínimo 8 caracteres, con letras y números.",
  "email_address_invalid":        "El correo no es válido o usa un dominio no permitido (no se aceptan @example.com ni dominios de prueba).",
  "validation_failed":            "Alguno de los campos no tiene el formato esperado. Revisa el correo y la contraseña.",
  "over_request_rate_limit":      "Demasiados intentos desde tu IP en poco tiempo. Espera unos minutos e inténtalo de nuevo.",
  "signup_disabled":              "El registro de nuevas cuentas está temporalmente desactivado. Vuelve más tarde.",
  "email_provider_disabled":      "El registro con email está desactivado en este momento.",
  "captcha_failed":               "No se pudo verificar el CAPTCHA. Recarga la página e inténtalo de nuevo.",
  "email_address_not_authorized": "Este dominio de correo no está autorizado para recibir emails. Usa otro.",
  "bad_jwt":                      "La clave de configuración del proyecto no es válida. Avísanos si ves esto.",
  "player_name_taken":            "Ese nombre de jugador ya está en uso. Prueba con otro.",
  "unexpected_failure":           "Error interno del servidor de autenticación. Inténtalo de nuevo en unos minutos."
};

const form       = document.getElementById("signupForm");
const btn        = document.getElementById("btn");
const msg        = document.getElementById("msg");
const usernameEl = document.getElementById("username");
const userHint   = document.getElementById("userHint");
const emailEl    = document.getElementById("email");
const emailHint  = document.getElementById("emailHint");
const passEl     = document.getElementById("password");
const passHint   = document.getElementById("passHint");
const passEl2    = document.getElementById("password2");
const pass2Hint  = document.getElementById("pass2Hint");
const INPUTS     = [usernameEl, emailEl, passEl, passEl2];

function isValidEmail(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
}

function validateClientSide() {
  let ok = true;
  INPUTS.forEach(el => el.classList.remove("invalid"));

  // Nombre de jugador
  const uname = usernameEl.value.trim();
  if (!uname) {
    userHint.textContent = "El nombre de jugador es obligatorio.";
    usernameEl.classList.add("invalid");
    ok = false;
  } else if (uname.length < 3) {
    userHint.textContent = "El nombre debe tener al menos 3 caracteres.";
    usernameEl.classList.add("invalid");
    ok = false;
  } else if (!/^[A-Za-z0-9_-]+$/.test(uname)) {
    userHint.textContent = "Solo letras, números, guion y guion bajo.";
    usernameEl.classList.add("invalid");
    ok = false;
  } else {
    userHint.textContent = "";
  }

  // Email
  if (!emailEl.value.trim()) {
    emailHint.textContent = "El correo es obligatorio.";
    emailEl.classList.add("invalid");
    ok = false;
  } else if (!isValidEmail(emailEl.value.trim())) {
    emailHint.textContent = "Escribe un correo con formato válido, p.ej. jugador@correo.com";
    emailEl.classList.add("invalid");
    ok = false;
  } else {
    emailHint.textContent = "";
  }

  // Contraseña
  if (!passEl.value) {
    passHint.textContent = "La contraseña es obligatoria.";
    passEl.classList.add("invalid");
    ok = false;
  } else if (passEl.value.length < 8) {
    passHint.textContent = `Te faltan ${8 - passEl.value.length} caracteres para llegar a 8.`;
    passEl.classList.add("invalid");
    ok = false;
  } else {
    passHint.textContent = "";
  }

  // Repetir contraseña
  if (!passEl2.value) {
    pass2Hint.textContent = "Vuelve a escribir la contraseña.";
    passEl2.classList.add("invalid");
    ok = false;
  } else if (passEl2.value !== passEl.value) {
    pass2Hint.textContent = "Las contraseñas no coinciden.";
    passEl2.classList.add("invalid");
    ok = false;
  } else {
    pass2Hint.textContent = "";
  }

  return ok;
}

function showMsg(type, text) {
  msg.className = type;
  msg.textContent = text;
}

function clearMsg() {
  msg.className = "";
  msg.textContent = "";
}

function checkPassMatch() {
  if (!passEl2.value) return; // no avisar hasta que se escriba algo en el segundo campo

  if (passEl2.value !== passEl.value) {
    pass2Hint.textContent = "Las contraseñas no coinciden.";
    passEl2.classList.add("invalid");
  } else {
    pass2Hint.textContent = "";
    passEl2.classList.remove("invalid");
  }
}

// Comprueba en la función RPC si el nombre de jugador está libre
async function checkPlayerName(name) {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/is_player_name_available`, {
      method: "POST",
      headers: { "apikey": ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ p_name: name })
    });
    if (r.ok) {
      const libre = await r.json();
      if (libre === false) throw { status: 400, data: { code: "player_name_taken" } };
    } else {
      console.error("check-name falló:", r.status, await r.text());
    }
  } catch (e) {
    if (e?.data?.code === "player_name_taken") throw e;
    // Error de red: se sigue, el índice único protege igualmente
    console.error("check-name error de red:", e);
  }
}

// Comprueba con la Edge Function si el email ya existe
async function checkEmail(email) {
  try {
    const r = await fetch(`${SUPABASE_URL}/functions/v1/quick-responder`, {
      method: "POST",
      headers: { "apikey": ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ email })
    });
    if (r.ok) {
      const checkData = await r.json();
      if (checkData.exists) throw { status: 400, data: { code: "user_already_exists" } };
    } else {
      console.error("check-email falló:", r.status, await r.text());
    }
  } catch (e) {
    if (e?.data?.code === "user_already_exists") throw e;
    console.error("check-email error de red:", e);
  }
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearMsg();

  if (!validateClientSide()) {
    showMsg("err", "Revisa los campos marcados en rojo.");
    return;
  }

  btn.disabled = true;
  const originalText = btn.textContent;
  btn.textContent = "Registrando…";

  const playerName = usernameEl.value.trim();
  const email      = emailEl.value.trim();
  const password   = passEl.value;

  try {
    await checkPlayerName(playerName);
    await checkEmail(email);

    const res = await fetch(`${SUPABASE_URL}/auth/v1/signup?redirect_to=${encodeURIComponent("https://akone.net/confirmar.html")}`, {
      method: "POST",
      headers: {
        "apikey": ANON_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email,
        password,
        data: {
          player_name: playerName,
          newsletter_opt_in: document.getElementById("newsletter").checked
        }   // lo recoge el trigger handle_new_user
      })
    });

    if (!res.ok) {
      let data = {};
      try { data = await res.json(); } catch (_) {}
      throw { status: res.status, data };
    }

    const data = await res.json();

    if (data.session && data.session.access_token) {
      showMsg("ok", "¡Cuenta creada! Ya puedes volver al juego e iniciar sesión.");
    } else {
      showMsg("warn", "¡Cuenta creada! Revisa tu correo (incluida la carpeta de spam) y pulsa el enlace de confirmación antes de iniciar sesión en el juego.");
    }
    form.reset();

  } catch (err) {
    const code     = err?.data?.code;
    const fallback = err?.data?.msg || err?.message || "No se pudo completar el registro.";

    if (code && SUPABASE_ERROR_MESSAGES[code]) {
      showMsg("err", SUPABASE_ERROR_MESSAGES[code]);
    } else if (err?.status === 500 && /Database error saving new user/i.test(fallback)) {
      // Lo lanza el trigger; casi siempre es un nombre que otro jugador ha cogido a la vez
      showMsg("err", "No se pudo crear la cuenta. Si ese nombre ya lo usa otro jugador, prueba con otro.");
    } else if (err?.status === 0 || err?.name === "TypeError") {
      showMsg("err", "Sin conexión con el servidor. Comprueba tu internet e inténtalo de nuevo.");
    } else if (err?.status >= 500) {
      showMsg("err", "El servicio de autenticación no está disponible ahora mismo. Inténtalo en unos minutos.");
    } else {
      showMsg("err", `Error al registrar: ${fallback}`);
    }
  } finally {
    btn.disabled = false;
    btn.textContent = originalText;
  }
});

INPUTS.forEach(el => {
  el.addEventListener("input", () => {
    el.classList.remove("invalid");
    clearMsg();
  });
});

passEl.addEventListener("input", checkPassMatch);
passEl2.addEventListener("input", checkPassMatch);
