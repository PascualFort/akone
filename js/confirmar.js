// Página de confirmación de AKONE (código de Levani): registro, cambio de correo y nueva contraseña.
const SUPABASE_URL = "https://htlkjssbpyxfhtxxfxdp.supabase.co";
const ANON_KEY     = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh0bGtqc3NicHl4Zmh0eHhmeGRwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA3MzMzNTksImV4cCI6MjA5NjMwOTM1OX0.ApNiAkdQJ1VNKbKsWaXS7GK2U00BkK8unjwYfA47zgU";
const H = { "apikey": ANON_KEY, "Content-Type": "application/json" };

const $ = id => document.getElementById(id);
const showMsg = (type, text) => { $("msg").className = type; $("msg").textContent = text; $("msg").scrollIntoView({ block: "nearest" }); };

// Supabase devuelve los datos en el fragmento (#access_token=...&type=...)
const hash = new URLSearchParams(location.hash.slice(1));
const query = new URLSearchParams(location.search);
const type = hash.get("type") || query.get("type");
const accessToken = hash.get("access_token");
// Cambio de correo: al confirmar el primero de los dos correos, Supabase devuelve #message=... sin token
const message = hash.get("message") || query.get("message");
const errorDesc = hash.get("error_description") || query.get("error_description");

// Quita el token de la barra de direcciones
history.replaceState(null, "", location.pathname);

if (errorDesc) {
  showMsg("err", "El enlace no es válido o ha caducado. Pide uno nuevo.");
} else if (!accessToken && message) {
  showMsg("ok", "Confirmación recibida. El cambio de correo se aplicará cuando confirmes también el otro correo.");
} else if (!accessToken) {
  showMsg("err", "Enlace no válido.");
} else if (type === "signup") {
  showMsg("ok", "¡Correo confirmado! Ya puedes volver al juego e iniciar sesión.");
} else if (type === "email_change") {
  showMsg("ok", "¡Correo cambiado! Ya puedes iniciar sesión con el nuevo.");
} else if (type === "recovery") {
  $("newPassForm").classList.remove("hidden");
} else {
  showMsg("err", "Enlace no válido.");
}

$("newPassForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const p1 = $("p1").value, p2 = $("p2").value;
  if (p1.length < 8) return showMsg("err", "La contraseña debe tener al menos 8 caracteres.");
  if (p1 !== p2)     return showMsg("err", "Las contraseñas no coinciden.");

  const r = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    method: "PUT",
    headers: { ...H, "Authorization": `Bearer ${accessToken}` },
    body: JSON.stringify({ password: p1 })
  });
  if (r.ok) {
    $("newPassForm").classList.add("hidden");
    showMsg("ok", "Contraseña cambiada. Ya puedes volver al juego e iniciar sesión.");
  } else {
    showMsg("err", "No se pudo cambiar la contraseña. Pide un nuevo enlace.");
  }
});
