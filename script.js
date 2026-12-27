const $ = id => document.getElementById(id);

const numA = $('numA'), denA = $('denA'), barA = $('barA'), circleA = $('circleA').getContext('2d');
const numB = $('numB'), denB = $('denB'), barB = $('barB'), circleB = $('circleB').getContext('2d');
const valA = $('valA'), valB = $('valB');
const compareResult = $('compareResult');
const sumVisual = $('sumVisual'), sumValue = $('sumValue');
const quizCanvas = $('quizCanvas').getContext('2d');
const choices = $('choices'), quizFeedback = $('quizFeedback');
const nextQuiz = $('nextQuiz'), scoreEl = $('score'), attemptsEl = $('attempts');
const resetBtn = $('reset');

let score = 0, attempts = 0, currentQuiz = null;

function gcd(a, b) {
  a = Math.abs(a); b = Math.abs(b);
  while (b) { let t = b; b = a % b; a = t; }
  return a || 1;
}

function simplify(n, d) {
  const g = gcd(n, d);
  return [n / g, d / g];
}

function drawBar(el, n, d) {
  el.innerHTML = '';
  const fill = document.createElement('div');
  fill.className = 'bar-fill';
  fill.style.width = `${Math.min(100, (n / d) * 100)}%`;
  el.appendChild(fill);
}

function drawCircle(ctx, n, d, size = 140) {
  ctx.clearRect(0, 0, size, size);
  const cx = size / 2, cy = size / 2, r = size / 2 - 6;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = '#e7e5e4';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (n <= 0 || d <= 0) return;
  const slices = Math.min(d, 12);
  const angle = (Math.PI * 2) / slices;
  const filled = Math.round((n / d) * slices);
  ctx.fillStyle = '#0f766e';
  for (let i = 0; i < filled; i++) {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, -Math.PI / 2 + i * angle, -Math.PI / 2 + (i + 1) * angle);
    ctx.closePath();
    ctx.fill();
  }
  // dividers
  ctx.strokeStyle = '#78716c';
  ctx.lineWidth = 1;
  for (let i = 0; i < slices; i++) {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + r * Math.cos(-Math.PI / 2 + i * angle), cy + r * Math.sin(-Math.PI / 2 + i * angle));
    ctx.stroke();
  }
}

function update() {
  let na = parseInt(numA.value) || 0;
  let da = parseInt(denA.value) || 1;
  let nb = parseInt(numB.value) || 0;
  let db = parseInt(denB.value) || 1;
  if (da < 1) da = 1; if (db < 1) db = 1;
  if (na > da * 2) na = da * 2; // soft limit
  numA.value = na; denA.value = da; numB.value = nb; denB.value = db;

  const [sna, sda] = simplify(na, da);
  const [snb, sdb] = simplify(nb, db);
  valA.textContent = `${sna}/${sda}`;
  valB.textContent = `${snb}/${sdb}`;

  drawBar(barA, na, da);
  drawBar(barB, nb, db);
  drawCircle(circleA, na, da);
  drawCircle(circleB, nb, db);

  const va = na / da, vb = nb / db;
  if (va < vb) compareResult.textContent = 'A is smaller than B';
  else if (va > vb) compareResult.textContent = 'A is larger than B';
  else compareResult.textContent = 'A equals B';

  // sum with common den
  const common = da * db / gcd(da, db);
  const suma = na * (common / da) + nb * (common / db);
  const [ssn, ssd] = simplify(suma, common);
  sumValue.textContent = `${ssn}/${ssd}`;
  drawBar(sumVisual, suma, common);

  save();
}

function save() {
  localStorage.setItem('lantern-fractions', JSON.stringify({
    numA: numA.value, denA: denA.value,
    numB: numB.value, denB: denB.value,
    score, attempts
  }));
}

function load() {
  try {
    const data = JSON.parse(localStorage.getItem('lantern-fractions') || '{}');
    if (data.numA) numA.value = data.numA;
    if (data.denA) denA.value = data.denA;
    if (data.numB) numB.value = data.numB;
    if (data.denB) denB.value = data.denB;
    score = data.score || 0;
    attempts = data.attempts || 0;
    scoreEl.textContent = score;
    attemptsEl.textContent = attempts;
  } catch {}
  update();
}

function newQuiz() {
  const dens = [2, 3, 4, 5, 6, 8];
  const d = dens[Math.floor(Math.random() * dens.length)];
  const n = Math.floor(Math.random() * (d + 1));
  currentQuiz = { n, d };
  quizCanvas.canvas.width = 180; quizCanvas.canvas.height = 180;
  drawCircle(quizCanvas, n, d, 180);

  const correct = simplify(n, d);
  const options = new Set([`${correct[0]}/${correct[1]}`]);
  while (options.size < 4) {
    const od = dens[Math.floor(Math.random() * dens.length)];
    const on = Math.floor(Math.random() * (od + 1));
    options.add(`${simplify(on, od).join('/')}`);
  }
  const arr = Array.from(options);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }

  choices.innerHTML = '';
  quizFeedback.textContent = '';
  arr.forEach(opt => {
    const btn = document.createElement('button');
    btn.textContent = opt;
    btn.onclick = () => checkQuiz(btn, opt, `${correct[0]}/${correct[1]}`);
    choices.appendChild(btn);
  });
}

function checkQuiz(btn, chosen, correct) {
  attempts++;
  attemptsEl.textContent = attempts;
  const buttons = choices.querySelectorAll('button');
  buttons.forEach(b => b.disabled = true);
  if (chosen === correct) {
    score++;
    scoreEl.textContent = score;
    btn.classList.add('correct');
    quizFeedback.textContent = 'Correct!';
  } else {
    btn.classList.add('wrong');
    quizFeedback.textContent = `Not quite. It is ${correct}.`;
    buttons.forEach(b => { if (b.textContent === correct) b.classList.add('correct'); });
  }
  save();
}

[numA, denA, numB, denB].forEach(el => el.addEventListener('input', update));

nextQuiz.addEventListener('click', newQuiz);

resetBtn.addEventListener('click', () => {
  numA.value = 1; denA.value = 4;
  numB.value = 1; denB.value = 2;
  score = 0; attempts = 0;
  scoreEl.textContent = 0; attemptsEl.textContent = 0;
  localStorage.removeItem('lantern-fractions');
  update();
  newQuiz();
});

load();
newQuiz();
