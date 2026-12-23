(() => {
  const logoDataUri = "__GACHA_HUB_LOGO_DATA_URI__";
  document.querySelectorAll(".navbar-logo").forEach((logo) => {
    logo.src = logoDataUri;
  });

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reducedMotion.matches) return;

  let framePending = false;
  let pointerX = 0;
  let pointerY = 0;

  function applyPointerPosition() {
    document.documentElement.style.setProperty("--pointer-x", `${pointerX}px`);
    document.documentElement.style.setProperty("--pointer-y", `${pointerY}px`);
    framePending = false;
  }

  window.addEventListener(
    "pointermove",
    (event) => {
      pointerX = ((event.clientX / window.innerWidth) - 0.5) * -54;
      pointerY = ((event.clientY / window.innerHeight) - 0.5) * -38;

      if (!framePending) {
        framePending = true;
        window.requestAnimationFrame(applyPointerPosition);
      }
    },
    { passive: true },
  );

  window.addEventListener("pointerleave", () => {
    pointerX = 0;
    pointerY = 0;
    if (!framePending) {
      framePending = true;
      window.requestAnimationFrame(applyPointerPosition);
    }
  });
})();
