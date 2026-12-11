const meadow = document.querySelector('#meadow-walk');
const brush = meadow.getContext('2d');
const envelope = document.querySelector('#envelope-intro');
const watercolor = new Image();
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const tau = Math.PI * 2;
const walkDuration = 12;
const pace = tau / 1.6;
let width, height, density;
let elapsed = 0;
let lastFrame = 0;
let animationFrame = 0;
let paused = reducedMotion.matches;
let inView = true;
let coupleMask;

function prepareCouple() {
  coupleMask = document.createElement('canvas');
  coupleMask.width = watercolor.naturalWidth;
  coupleMask.height = watercolor.naturalHeight;
  const maskBrush = coupleMask.getContext('2d');
  maskBrush.drawImage(watercolor, 0, 0);
  const mask = maskBrush.getImageData(0, 0, coupleMask.width, coupleMask.height);
  // Suppress grass inside the painted silhouettes while keeping soft edges.
  for (let i = 3; i < mask.data.length; i += 4) {
    mask.data[i] = Math.min(255, mask.data[i] * 5);
  }
  maskBrush.putImageData(mask, 0, 0);
  resize();
}

function oval(x, y, rx, ry, color, tilt = 0) {
  brush.beginPath();
  brush.ellipse(x, y, rx, ry, tilt, 0, tau);
  brush.fillStyle = color;
  brush.fill();
}

function paintWalk(source, phase, figureWidth, figureHeight, visibleFraction) {
  const sourceWidth = watercolor.naturalWidth;
  const sourceHeight = watercolor.naturalHeight;
  const bands = 36;
  const shoulders = 9;
  const columns = [0, .21, .39, .52, .65, .79, 1];
  const motion = [.45, -.72, .55, -.3, .75, -.88, .34];
  const upper = shoulders / bands;
  brush.drawImage(source, 0, 0, sourceWidth, upper * sourceHeight,
    -figureWidth / 2, 0, figureWidth, upper * figureHeight + .25);
  const lastBand = Math.min(bands, Math.ceil((visibleFraction + .04) * bands));
  for (let band = shoulders; band < lastBand; band++) {
    const row = band / bands;
    const shoulderSway = Math.sin(phase) * Math.sin((row - upper) * Math.PI) * .009;
    const bend = Math.max(0, (row - .48) / .52);
    const stride = Math.sin(phase + bend * .75) * bend * .084;
    for (let i = 0; i < columns.length - 1; i++) {
      const left = columns[i];
      const right = columns[i + 1];
      const leftShift = stride * motion[i];
      const rightShift = stride * motion[i + 1];
      brush.drawImage(source,
        left * sourceWidth, row * sourceHeight,
        (right - left) * sourceWidth, sourceHeight / bands,
        (left - .5 + shoulderSway + leftShift) * figureWidth, row * figureHeight,
        (right - left + rightShift - leftShift) * figureWidth + .25, figureHeight / bands + .25);
    }
  }
}

function couple(time) {
  if (!coupleMask) return;
  const position = (time % walkDuration) / walkDuration;
  const ease = position * position * (3 - 2 * position);
  const phase = time * pace;
  const nearHeight = Math.min(height * 2.32, width * 2.12);
  const farHeight = Math.min(height * .94, width * 1.45);
  const figureHeight = nearHeight + (farHeight - nearHeight) * ease;
  const figureWidth = figureHeight * watercolor.naturalWidth / watercolor.naturalHeight;
  // Keep the lower framing on the shoulder blades first and the knees last.
  const visibleFraction = .35 + .38 * ease;
  const center = width * (.49 + .028 * ease);
  const rise = Math.cos(phase * 2) * Math.min(3, figureHeight * .004);

  brush.save();
  brush.globalAlpha = paused ? 1 : Math.min(1, (1 - position) * 30, time < walkDuration ? 1 : position * 38);
  brush.translate(center + Math.sin(phase) * width * .004, height - visibleFraction * figureHeight + rise);
  brush.rotate(Math.sin(phase) * .008);
  brush.globalCompositeOperation = 'destination-out';
  paintWalk(coupleMask, phase, figureWidth, figureHeight, visibleFraction);
  brush.globalCompositeOperation = 'source-over';
  paintWalk(watercolor, phase, figureWidth, figureHeight, visibleFraction);
  brush.restore();
}

function grasses(time) {
  const shades = ['#a87b4a', '#c39760', '#dfb782', '#a29969'];
  for (let i = 0; i < 26; i++) {
    const spread = ((i * 61) % 43) / 215;
    const x = width * (i % 2 ? 1 - spread : spread);
    const bottom = height * (1.02 + (i % 5) * .013);
    const stem = height * (.09 + ((i * 19) % 30) / 160);
    const lean = (i % 2 ? -1 : 1) * width * (.032 + i % 4 * .009);
    const bend = lean + Math.sin(time * 2.1 + i * .7) * width * .012;
    const top = bottom - stem;
    const color = shades[i % shades.length];
    brush.globalAlpha = .53 + (i % 4) * .11;
    brush.beginPath();
    brush.moveTo(x,bottom);
    brush.quadraticCurveTo(x + bend * .24,top + stem * .42,x + bend,top);
    brush.strokeStyle = color;
    brush.lineWidth = .8 + i % 3 * .27;
    brush.stroke();
    const scale = Math.min(width / 310, height / 460);
    for (let j = 0; j < 5; j++) {
      oval(x + bend - j * bend * .032,top + j * 3 * scale,
        (2.1 + j * .33) * scale,4.6 * scale,color, -bend / stem + (j % 2 ? .22 : -.22));
    }
  }
  brush.globalAlpha = 1;
}

function draw() {
  brush.setTransform(density,0,0,density,0,0);
  brush.clearRect(0,0,width,height);
  brush.lineCap = 'round';
  brush.lineJoin = 'round';
  grasses(elapsed);
  couple(elapsed);
}

function resize() {
  const bounds = meadow.getBoundingClientRect();
  width = bounds.width;
  height = bounds.height;
  density = Math.min(devicePixelRatio || 1, 2);
  meadow.width = Math.round(width * density);
  meadow.height = Math.round(height * density);
  draw();
}

function animate(now) {
  if (lastFrame) elapsed += Math.min(now - lastFrame, 60) / 1000;
  lastFrame = now;
  draw();
  animationFrame = requestAnimationFrame(animate);
}

function updatePlayback() {
  cancelAnimationFrame(animationFrame);
  lastFrame = 0;
  if (!paused && inView && !document.hidden && !envelope.open) animationFrame = requestAnimationFrame(animate);
}

if (brush) {
  envelope.addEventListener('close', () => {
    elapsed = 0;
    draw();
    updatePlayback();
  });
  watercolor.addEventListener('load', prepareCouple, {once: true});
  watercolor.src = 'watercolor-couple.png';
  new ResizeObserver(resize).observe(meadow);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    updatePlayback();
  }).observe(meadow);
  reducedMotion.addEventListener('change', event => {
    paused = event.matches;
    updatePlayback();
  });
  document.addEventListener('visibilitychange', updatePlayback);
}
