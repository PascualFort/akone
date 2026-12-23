// AKONE: controles del reproductor del juego.
(function () {
  const player = document.getElementById("gamePlayer");
  const button = document.getElementById("gameFullscreen");

  if (!player || !button) return;

  function updateButton() {
    const isFullscreen = document.fullscreenElement === player;

    button.textContent = isFullscreen
      ? "Salir de pantalla completa"
      : "Pantalla completa";

    button.setAttribute("aria-pressed", String(isFullscreen));
  }

  button.addEventListener("click", async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await player.requestFullscreen();
      }
    } catch (error) {
      console.error("No se pudo activar la pantalla completa:", error);
    }
  });

  document.addEventListener("fullscreenchange", updateButton);

})();