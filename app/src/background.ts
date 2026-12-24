/** Adds the subtle pointer drift used by the Quarto dashboard backdrop. */
export function attachBackgroundMotion(): () => void {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reducedMotion.matches) return () => undefined;

  let framePending = false;
  let pointerX = 0;
  let pointerY = 0;

  const applyPosition = () => {
    document.documentElement.style.setProperty("--pointer-x", `${pointerX}px`);
    document.documentElement.style.setProperty("--pointer-y", `${pointerY}px`);
    framePending = false;
  };

  const queuePosition = () => {
    if (framePending) return;
    framePending = true;
    window.requestAnimationFrame(applyPosition);
  };

  const onPointerMove = (event: PointerEvent) => {
    pointerX = ((event.clientX / window.innerWidth) - 0.5) * -54;
    pointerY = ((event.clientY / window.innerHeight) - 0.5) * -38;
    queuePosition();
  };

  const onPointerLeave = () => {
    pointerX = 0;
    pointerY = 0;
    queuePosition();
  };

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerleave", onPointerLeave);
  return () => {
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerleave", onPointerLeave);
  };
}
