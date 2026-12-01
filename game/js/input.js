// input.js — keyboard and mouse, one object the loop reads. Keys answer in
// the same frame they are pressed: the loop samples this object every tick.

export function makeInput(canvas) {
  const input = {
    left: false, right: false, up: false, down: false,
    mouseX: 480, mouseY: 300,
    mouseActive: false, mouseDown: false,
  };
  const keys = new Set();

  function sync() {
    input.left = keys.has('ArrowLeft') || keys.has('KeyA');
    input.right = keys.has('ArrowRight') || keys.has('KeyD');
    input.up = keys.has('ArrowUp') || keys.has('KeyW');
    input.down = keys.has('ArrowDown') || keys.has('KeyS');
  }

  const onKeyDown = (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) input.pressed = e.code;
    keys.add(e.code);
    sync();
  };
  const onKeyUp = (e) => {
    keys.delete(e.code);
    sync();
  };
  const onMouseMove = (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((e.clientY - rect.top) / rect.height) * canvas.height;
    input.mouseActive = true;
  };
  const onMouseDown = (e) => {
    onMouseMove(e);
    input.mouseDown = true;
    input.clicked = true;
  };
  const onMouseUp = () => {
    input.mouseDown = false;
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  // The loop consumes one-shot events each frame so a press fires exactly once.
  input.consume = function consume() {
    const pressed = input.pressed || null;
    const clicked = input.clicked || false;
    input.pressed = null;
    input.clicked = false;
    return { pressed, clicked };
  };
  return input;
}
