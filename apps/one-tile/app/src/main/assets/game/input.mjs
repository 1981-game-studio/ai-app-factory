const sameCell = (a, b) => a && b && a.r === b.r && a.c === b.c;

// Bind once for the page. Restarts only clear state, never add more listeners.
export function bindInput(board, { canInput, source, level, submit, feedback, change, discard }) {
  let selected = false;
  let gesture = null;

  function position(event) {
    const rect = board.getBoundingClientRect();
    const { cols, rows } = level();
    const c = (event.clientX - rect.left) * cols / rect.width;
    const r = (event.clientY - rect.top) * rows / rect.height;
    if (!(r >= 0 && r < rows && c >= 0 && c < cols)) return null;
    return {
      cell: { r: Math.floor(r), c: Math.floor(c) },
      ghost: { r: r - 0.5, c: c - 0.5 }
    };
  }

  function release() {
    const id = gesture?.id;
    gesture = null;
    if (id !== undefined && board.hasPointerCapture(id)) board.releasePointerCapture(id);
  }

  function cancel() {
    release();
    selected = false;
    change(false, null);
  }

  function interrupt() {
    discard();
    cancel();
  }

  function activate(cell) {
    if (!canInput()) return cancel();
    const from = source();
    const to = level().sockets.find(socket => sameCell(cell, socket));
    if (sameCell(cell, from)) {
      selected = true;
      change(true, null);
      return;
    }
    const valid = selected && to;
    cancel();
    if (valid) submit(from, to);
    else feedback();
  }

  // Capture at the document so a second finger outside the grid also cancels.
  document.addEventListener('pointerdown', event => {
    if (!event.isPrimary || gesture) {
      interrupt();
      return;
    }
    if (event.button !== 0 || !board.contains(event.target) || !canInput()) return;
    const start = position(event)?.cell;
    const drag = sameCell(start, source());
    gesture = { id: event.pointerId, start, drag };
    board.setPointerCapture(event.pointerId);
    if (drag) {
      selected = true;
      change(true, null);
    }
  }, true);

  board.addEventListener('pointermove', event => {
    if (event.pointerId !== gesture?.id || !gesture.drag) return;
    if (!canInput()) return cancel();
    change(true, position(event)?.ghost ?? null);
  });

  board.addEventListener('pointerup', event => {
    if (event.pointerId !== gesture?.id) return;
    const { start, drag } = gesture;
    const end = position(event)?.cell;
    release();
    activate(drag || sameCell(start, end) ? end : null);
  });

  document.addEventListener('pointercancel', interrupt, true);
  board.addEventListener('lostpointercapture', event => {
    if (event.pointerId === gesture?.id) interrupt();
  });

  for (const [id, cell] of [['source', source], ['target', () => level().sockets[0]], ['target2', () => level().sockets[1]]]) {
    document.getElementById(id).addEventListener('click', event => {
      // Keyboard and assistive clicks have no pointer sequence.
      if (event.detail === 0 && !gesture && canInput()) activate(cell());
    });
  }
  return cancel;
}
