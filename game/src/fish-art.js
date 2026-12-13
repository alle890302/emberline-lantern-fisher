// Drawing the twelve species. One painter, parameterised by each species' shape,
// colours and pattern, so a Reed Perch never reads as a Glass Eel: deep bodies,
// long pike snouts, eel ribbons, glow spots for the night fish.

/**
 * Draw a fish centred at (x, y), head toward +x when dir=1. `length` is nose-to-tail
 * in pixels; `wag` is the tail-beat phase; `silhouette` paints the almanac shadow.
 */
export function drawFish(ctx, species, x, y, length, dir, wag, options = {}) {
  const { silhouette = false, alpha = 1, tilt = 0 } = options;
  const height = length * species.shape;
  const body = silhouette ? '#31456a' : species.body;
  const belly = silhouette ? '#31456a' : species.belly;
  const fin = silhouette ? '#26385a' : species.fin;
  const mark = silhouette ? '#31456a' : species.mark;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(tilt * dir);
  ctx.scale(dir, 1);

  const tailSwing = Math.sin(wag) * length * 0.10;
  const noseX = length * 0.5;
  const tailBaseX = -length * 0.34;

  // Forked tail, swinging against the body.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(tailBaseX, 0);
  ctx.lineTo(-length * 0.56, -height * 0.52 + tailSwing);
  ctx.lineTo(-length * 0.47, tailSwing * 0.6);
  ctx.lineTo(-length * 0.56, height * 0.52 + tailSwing);
  ctx.closePath();
  ctx.fill();

  // Dorsal fin along the back.
  ctx.beginPath();
  ctx.moveTo(-length * 0.18, -height * 0.42);
  ctx.quadraticCurveTo(length * 0.02, -height * 0.78, length * 0.20, -height * 0.40);
  ctx.quadraticCurveTo(0, -height * 0.30, -length * 0.18, -height * 0.42);
  ctx.fill();

  // Body: a tapered lens, fuller toward the head.
  const gradient = ctx.createLinearGradient(0, -height / 2, 0, height / 2);
  gradient.addColorStop(0, body);
  gradient.addColorStop(0.55, body);
  gradient.addColorStop(1, belly);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(noseX, 0);
  ctx.bezierCurveTo(length * 0.28, -height * 0.52, -length * 0.10, -height * 0.50, tailBaseX, -height * 0.10);
  ctx.lineTo(tailBaseX, height * 0.10);
  ctx.bezierCurveTo(-length * 0.10, height * 0.50, length * 0.28, height * 0.52, noseX, 0);
  ctx.closePath();
  ctx.fill();

  // Pattern, clipped to the body so marks never spill into the water.
  if (!silhouette) {
    ctx.save();
    ctx.clip();
    paintPattern(ctx, species, length, height, mark);
    // A soft sheen along the flank.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.ellipse(length * 0.05, -height * 0.20, length * 0.34, height * 0.16, -0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Pectoral fin, fanning with the tail beat.
  ctx.fillStyle = fin;
  ctx.save();
  ctx.translate(length * 0.16, height * 0.16);
  ctx.rotate(0.5 + Math.sin(wag) * 0.25);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-length * 0.16, height * 0.10, -length * 0.20, height * 0.34);
  ctx.quadraticCurveTo(-length * 0.04, height * 0.26, 0, 0);
  ctx.fill();
  ctx.restore();

  // Gill curve and mouth.
  ctx.strokeStyle = silhouette ? body : 'rgba(0,0,0,0.28)';
  ctx.lineWidth = Math.max(1, length * 0.02);
  ctx.beginPath();
  ctx.arc(length * 0.24, 0, height * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(noseX, height * 0.04);
  ctx.quadraticCurveTo(noseX - length * 0.07, height * 0.10, noseX - length * 0.12, height * 0.05);
  ctx.stroke();

  // Catfish whiskers / eel feelers come free with the plain+long shapes.
  if (species.id === 'silt-catfish' && !silhouette) {
    ctx.strokeStyle = mark;
    ctx.lineWidth = Math.max(1.2, length * 0.018);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(noseX - 2, s * height * 0.08);
      ctx.quadraticCurveTo(noseX + length * 0.16, s * height * 0.30, noseX + length * 0.10, s * height * 0.52);
      ctx.stroke();
    }
  }

  // Eye: white, pupil, glint — the detail that makes it read as alive.
  if (!silhouette) {
    const eyeX = length * 0.34;
    const eyeY = -height * 0.14;
    const eyeR = Math.min(6.5, Math.max(2.2, length * 0.045));
    ctx.fillStyle = '#fff8ea';
    ctx.beginPath(); ctx.arc(eyeX, eyeY, eyeR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#17202e';
    ctx.beginPath(); ctx.arc(eyeX + eyeR * 0.25, eyeY, eyeR * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(eyeX + eyeR * 0.45, eyeY - eyeR * 0.35, eyeR * 0.22, 0, Math.PI * 2); ctx.fill();
  }

  ctx.restore();
}

/** Stripes, spots, a lateral band, or glowing lantern dots, per species. */
function paintPattern(ctx, species, length, height, mark) {
  ctx.fillStyle = mark;
  if (species.pattern === 'stripes') {
    ctx.globalAlpha *= 0.55;
    for (let i = 0; i < 5; i += 1) {
      const sx = length * (0.22 - i * 0.13);
      ctx.beginPath();
      ctx.moveTo(sx, -height * 0.55);
      ctx.lineTo(sx - length * 0.045, height * 0.55);
      ctx.lineTo(sx - length * 0.10, height * 0.55);
      ctx.lineTo(sx - length * 0.055, -height * 0.55);
      ctx.closePath();
      ctx.fill();
    }
  } else if (species.pattern === 'spots') {
    ctx.globalAlpha *= 0.7;
    const spots = [[0.18, -0.18], [0.02, 0.05], [-0.12, -0.22], [-0.24, 0.02], [0.10, 0.24], [-0.05, -0.32]];
    for (const [fx, fy] of spots) {
      ctx.beginPath();
      ctx.ellipse(length * fx, height * fy, length * 0.035, height * 0.09, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'band') {
    ctx.globalAlpha *= 0.6;
    ctx.beginPath();
    ctx.moveTo(length * 0.48, -height * 0.05);
    ctx.quadraticCurveTo(0, -height * 0.16, -length * 0.36, -height * 0.02);
    ctx.lineTo(-length * 0.36, height * 0.10);
    ctx.quadraticCurveTo(0, height * 0.02, length * 0.48, height * 0.10);
    ctx.closePath();
    ctx.fill();
  } else if (species.pattern === 'glow') {
    // Lantern dots along the flank, with a halo — these fish carry their own light.
    for (let i = 0; i < 6; i += 1) {
      const gx = length * (0.30 - i * 0.12);
      const gy = Math.sin(i * 1.4) * height * 0.10;
      const halo = ctx.createRadialGradient(gx, gy, 0, gx, gy, length * 0.07);
      halo.addColorStop(0, 'rgba(255,217,77,0.85)');
      halo.addColorStop(1, 'rgba(255,217,77,0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(gx, gy, length * 0.07, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = mark;
      ctx.beginPath(); ctx.arc(gx, gy, Math.max(1.6, length * 0.022), 0, Math.PI * 2); ctx.fill();
    }
  }
}
