// Decorative illustration only. No level geometry or hit targets.
export function drawScene(canvas) {
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(canvas.width / 360, canvas.height / 272);

  function block(x, y, w, h, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.fill();
  }

  function road(x, y, width) {
    block(x, y, width, 54, 3, '#374c59');
    for (let i = 8; i < width - 12; i += 24) {
      block(x + i, y + 25, 12, 4, 2, '#ffe9b8');
    }
  }

  function tree(x, y) {
    block(x - 15, y - 6, 32, 12, 6, '#78b55a');
    block(x - 4, y - 18, 8, 18, 3, '#825538');
    block(x - 14, y - 50, 28, 38, 14, '#127565');
    block(x - 11, y - 48, 17, 26, 8, '#33a675');
  }

  // A stream separates the two banks.
  block(20, 59, 326, 206, 30, '#ead6b2');
  block(16, 47, 328, 208, 24, '#287b9b');
  block(16, 29, 328, 208, 24, '#62d2dd');
  for (const x of [16, 224]) {
    block(x, 45, 120, 206, 22, '#588653');
    block(x, 29, 120, 206, 22, '#aae179');
    road(x, 91, 120);
  }
  for (const [x, y] of [[150, 42], [183, 60], [163, 75], [151, 153]]) {
    block(x, y, 21, 4, 2, '#b7f5ed');
  }
  ctx.strokeStyle = '#176980';
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 5]);
  ctx.strokeRect(144, 85, 72, 66);

  // Loose bridge tile, with raised orange edges.
  block(139, 180, 82, 76, 9, '#207d91');
  block(139, 167, 82, 78, 9, '#bb5128');
  block(139, 159, 82, 76, 9, '#ff9935');
  road(139, 170, 82);
  for (const y of [162, 227]) block(146, y, 68, 4, 2, '#ffe18e');

  tree(53, 70);
  tree(85, 79);
  tree(302, 66);
  tree(278, 203);
  tree(310, 219);
  tree(85, 212);

  // Toy car with a cream roof, windshield and headlamps.
  block(49, 107, 56, 32, 12, '#203746');
  block(48, 98, 56, 34, 12, '#c64835');
  block(48, 96, 56, 30, 12, '#ff6744');
  block(57, 97, 31, 28, 8, '#173c4e');
  block(61, 97, 18, 28, 6, '#fff5dc');
  for (const y of [101, 116]) block(98, y, 5, 6, 2, '#fff4af');
  ctx.restore();
}
