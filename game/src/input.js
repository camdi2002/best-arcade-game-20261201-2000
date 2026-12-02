// Same-frame keyboard and pointer input manager with instant edge detection.

import { VIEW } from './config.js';

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();

  const pointer = {
    x: VIEW.width * 0.65,
    y: VIEW.height * 0.5,
    active: false,
    leftDown: false,
    leftPressed: false,
    rightPressed: false,
  };

  function mapCanvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointer.x = ((clientX - rect.left) / rect.width) * VIEW.width;
    pointer.y = ((clientY - rect.top) / rect.height) * VIEW.height;
    pointer.active = true;
  }

  function onKeyDown(ev) {
    const code = ev.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      ev.preventDefault();
    }
    if (!held.has(code)) {
      pressed.add(code);
    }
    held.add(code);
  }

  function onKeyUp(ev) {
    held.delete(ev.code);
  }

  function onPointerMove(ev) {
    mapCanvasCoords(ev.clientX, ev.clientY);
  }

  function onPointerDown(ev) {
    mapCanvasCoords(ev.clientX, ev.clientY);
    if (ev.button === 0) {
      pointer.leftDown = true;
      pointer.leftPressed = true;
    } else if (ev.button === 2) {
      pointer.rightPressed = true;
    }
  }

  function onPointerUp(ev) {
    if (ev.button === 0) pointer.leftDown = false;
  }

  function onContextMenu(ev) {
    ev.preventDefault();
  }

  function onBlur() {
    held.clear();
    pointer.leftDown = false;
  }

  window.addEventListener('keydown', onKeyDown, { passive: false });
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('contextmenu', onContextMenu);

  function getMoveVector() {
    let dx = 0;
    let dy = 0;
    if (held.has('KeyW') || held.has('ArrowUp')) dy -= 1;
    if (held.has('KeyS') || held.has('ArrowDown')) dy += 1;
    if (held.has('KeyA') || held.has('ArrowLeft')) dx -= 1;
    if (held.has('KeyD') || held.has('ArrowRight')) dx += 1;
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    return { dx, dy };
  }

  function wasPressed(code) {
    return pressed.has(code);
  }

  function isHeld(code) {
    return held.has(code);
  }

  function wantsStart() {
    return pressed.has('Enter') || pressed.has('Space') || pointer.leftPressed;
  }

  function wantsRestart() {
    return pressed.has('KeyR') || pressed.has('Enter') || pressed.has('Space') || pointer.leftPressed;
  }

  function wantsLance() {
    return pressed.has('Space') || pressed.has('ShiftLeft') || pressed.has('ShiftRight') || pointer.rightPressed;
  }

  function wantsFire() {
    return pointer.leftDown || held.has('KeyZ') || held.has('KeyJ');
  }

  function endFrame() {
    pressed.clear();
    pointer.leftPressed = false;
    pointer.rightPressed = false;
  }

  return {
    pointer,
    getMoveVector,
    wasPressed,
    isHeld,
    wantsStart,
    wantsRestart,
    wantsLance,
    wantsFire,
    endFrame,
  };
}
