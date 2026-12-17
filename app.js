const $ = selector => document.querySelector(selector);
const home = $('#home');
const form = $('#student');
const ra = $('#ra');
const birth = $('#birth');
const editor = $('#editor');
const letter = $('#letter');
const finish = $('#finish');
const consent = $('#consent');
const pen = $('.pen');
const mirror = $('#mirror');
const float = $('.float');
const shadow = $('.ground');
const done = $('#done');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const viewport = window.visualViewport;
const ease = 'cubic-bezier(.2,.72,.28,1)';
const smooth = 'cubic-bezier(.45,0,.2,1)';
let state = 'home';
let idle, shadowIdle;
let journey = [];

function drift() {
  idle?.cancel();
  shadowIdle?.cancel();
  if (!motion.matches && state === 'home') {
    const timing = {duration:6200,iterations:Infinity,easing:'ease-in-out'};
    shadowIdle = shadow.animate([
      {opacity:1,transform:'translateY(-3%) scale(1)'},
      {opacity:.72,transform:'translateY(-3%) scale(1.04,1.18)'},
      {opacity:1,transform:'translateY(-3%) scale(1)'}
    ],timing);
    idle = float.animate([
      {transform:'translateY(0)'}, {transform:'translateY(-6px) rotate(-1.2deg)'}, {transform:'translateY(0)'}
    ],timing);
  }
}

motion.addEventListener('change', drift);
let first = true;
try {
  first = !sessionStorage.getItem('intro');
  sessionStorage.setItem('intro','1');
} catch { /* O navegador pode bloquear armazenamento. */ }
if (first && !motion.matches) {
  $('.capsule').animate([
    {opacity:0, transform:'translate(-12%,16%) scale(.73) rotate(24deg)'},
    {opacity:1, offset:.62, transform:'translate(0,-1%) scale(1.02) rotate(-1deg)'},
    {opacity:1, transform:'none'}
  ], {duration:820,easing:ease});
  shadow.animate([{opacity:0},{opacity:1}],{duration:720,easing:ease});
  $('.sky').animate([{opacity:0,transform:'scale(.75)'},{opacity:1,transform:'scale(1)'}],{duration:800,easing:ease});
  [$('.logo'), $('.invitation'), form].forEach((el,i) => el.animate(
    [{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],
    {duration:490, delay:i*95, easing:ease, fill:'backwards'}));
}
drift();

// No Safari, o teclado pode cobrir parte do layout sem alterar o tamanho do documento.
// Medimos o formulário sem a translação animada para evitar oscilações durante o foco.
let focusFrame = 0;
let focusTimer;
function fitStudentForm() {
  focusFrame = 0;
  const field = document.activeElement;
  if (state !== 'home' || (field !== ra && field !== birth)) {
    home.style.removeProperty('--lift');
    return;
  }
  const height = viewport?.height ?? innerHeight;
  const bottom = (viewport?.offsetTop ?? 0) + height;
  const start = document.body.getBoundingClientRect().top + home.offsetTop + form.offsetTop;
  const end = form.offsetHeight + 32 <= height
    ? start + form.offsetHeight
    : start + field.closest('.field').offsetTop + field.closest('.field').offsetHeight;
  const dy = Math.min(0,Math.floor(bottom - end - 20));
  home.style.setProperty('--lift',dy+'px');
}
function queueFormFit() {
  if (!focusFrame) focusFrame = requestAnimationFrame(fitStudentForm);
}
form.addEventListener('focusin', () => {
  clearTimeout(focusTimer);
  queueFormFit();
  focusTimer = setTimeout(queueFormFit,420);
});
form.addEventListener('focusout', () => {
  clearTimeout(focusTimer);
  focusTimer = setTimeout(queueFormFit,160);
});
new ResizeObserver(queueFormFit).observe(form);
viewport?.addEventListener('resize',queueFormFit);
viewport?.addEventListener('scroll',queueFormFit);
window.addEventListener('resize',queueFormFit);
window.addEventListener('scroll',queueFormFit,{passive:true});

function clearError() {
  $('#error').textContent = '';
  form.querySelectorAll('[aria-invalid]').forEach(el => el.removeAttribute('aria-invalid'));
}
function invalid(input, message) {
  input.setAttribute('aria-invalid','true');
  $('#error').textContent = message;
  input.focus();
}
form.addEventListener('input', clearError);
ra.addEventListener('keydown', event => {
  if (event.key === 'Enter') {
    event.preventDefault();
    birth.focus();
  }
});
birth.addEventListener('input', () => {
  const raw = birth.value;
  const digits = raw.replace(/\D/g,'').slice(0,8);
  const pos = raw.slice(0,birth.selectionStart).replace(/\D/g,'').length;
  birth.value = digits.replace(/^(\d{2})(\d)/,'$1/$2').replace(/^(\d{2}\/\d{2})(\d)/,'$1/$2');
  const caret = pos + Number(pos > 2) + Number(pos > 4);
  birth.setSelectionRange(caret,caret);
});
function validBirth() {
  const [d,m,y] = birth.value.split('/').map(Number);
  const date = new Date(y,m-1,d);
  return birth.value.length === 10 && date.getFullYear() === y && date.getMonth() === m-1
    && date.getDate() === d && date <= new Date();
}
form.addEventListener('submit', event => {
  event.preventDefault();
  if (state !== 'home') return;
  clearError();
  if (!ra.value.trim()) return invalid(ra,'Preencha seu RA.');
  if (!validBirth()) return invalid(birth,'Informe uma data de nascimento válida (DD/MM/AAAA).');
  openLetter();
});

function fitPaper() {
  // O teclado pode recolher durante a volta. A composição só muda depois do desfoque.
  if (editor.hidden || state === 'closing') return;
  const height = viewport?.height ?? innerHeight;
  if (height !== $('.sheet').clientHeight && document.activeElement === letter) revealCaret = true;
  const top = viewport?.offsetTop ?? 0;
  editor.style.setProperty('--visible',height+'px');
  editor.style.setProperty('--top',top+'px');
  editor.classList.toggle('compact',height<590);
  editor.classList.toggle('short',height<400);
  editor.classList.toggle('tiny',height<315);
  track();
}
viewport?.addEventListener('resize',fitPaper);
viewport?.addEventListener('scroll',fitPaper);
window.addEventListener('resize',fitPaper);

// Cada peça usa o mesmo relógio. Ao voltar, a sequência roda ao contrário.
function buildJourney() {
  const rect = $('.scene').getBoundingClientRect();
  const paperHeight = editor.clientHeight;
  const center = paperHeight/2;
  const shift = center - document.body.getBoundingClientRect().top - home.offsetTop
    - $('.scene').offsetTop - rect.height/2;
  const start = getComputedStyle(float).transform;
  idle?.pause();
  shadowIdle?.pause();
  const duration = motion.matches ? 100 : 1300;
  const startTime = document.timeline.currentTime;
  function move(el,frames) {
    // Evita que o navegador interpole de volta ao estilo original nos intervalos.
    if (frames[0].offset > 0) frames.unshift({...frames[0],offset:0});
    if (frames.at(-1).offset < 1) frames.push({...frames.at(-1),offset:1});
    const animation = el.animate(frames,{duration,fill:'both'});
    animation.startTime = startTime;
    journey.push(animation);
  }
  function fade(el,from,to,a,b) {
    move(el,[{offset:a,opacity:from},{offset:b,opacity:to}]);
  }
  if (motion.matches) {
    fade(editor,0,1,0,1);
    return;
  }
  [$('.logo'),$('.invitation'),form,$('.sky')].forEach(el => fade(el,1,0,0,.195));
  fade(shadow,Number(getComputedStyle(shadow).opacity),0,0,.19);
  move(float,[
    {transform:start,easing:smooth},
    {offset:.29,transform:'translate(-5%,'+shift+'px) rotate(37deg) scale(.84)',easing:smooth},
    {offset:.59,transform:'translate(0,'+shift+'px) rotate(37deg) scale(1.12)',easing:ease},
    {transform:'translate(0,'+shift+'px) rotate(37deg) scale(1.24)'}
  ]);
  // A imagem inteira mantém os detalhes durante a flutuação. As peças
  // coincidem com a imagem antes de a tampa começar a se soltar.
  fade($('.parts'),0,1,.025,.075);
  fade($('.capsule'),1,0,.07,.12);
  move($('#lid'),[
    {offset:.12,transform:'none',easing:smooth},
    {offset:.21,transform:'translate(-10px,7px) rotate(-3deg)',easing:ease},
    {offset:.33,transform:'translate(164px,-124px) rotate(6deg)',easing:'cubic-bezier(.42,0,.9,.65)'},
    {offset:.55,transform:'translate(832px,-702px) rotate(41deg)'}
  ]);
  fade($('#inside'),0,1,.205,.235);
  fade($('#shell'),0,1,.18,.24);
  fade($('#packet'),0,1,.21,.25);
  fade($('#tube'),1,0,.27,.36);
  move($('#shell'),[
    {offset:.345,transform:'none',easing:smooth},
    {offset:.72,transform:'translate(-1280px,965px)'}
  ]);
  move($('#packet'),[
    {offset:.33,transform:'none',easing:smooth},
    {offset:.49,transform:'translate(40px,-30px)',easing:smooth},
    {offset:.66,transform:'translate(-125px,-5px) scale(1.09)'}
  ]);
  fade(float,1,0,.53,.64);

  // Uma superfície contínua, com a mesma textura da carta pronta.
  const scale = Math.min(.38,rect.height * .3 / paperHeight);
  move($('.paper'),[
    {offset:.515,opacity:0,transform:'scale(.54,'+scale+')',easing:smooth},
    {offset:.62,opacity:1,transform:'scale(.78,'+(scale*1.6)+')',easing:ease},
    {offset:.77,opacity:1,transform:'scale(1)'}
  ]);
  // Um breve instante de papel em branco, depois os detalhes ganham foco.
  const details = [$('.sheet header'),$('#salutation'),$('.writing'),$('.sheet footer')];
  details.forEach((el,i) => {
    move(el,[
      {offset:.765+i*.018,opacity:0,filter:'blur(6px)',transform:'translateY(7px)',easing:ease},
      {offset:.935+i*.018,opacity:1,filter:'blur(0px)',transform:'translateY(0)'}
    ]);
  });
  move($('.pen svg'),[
    {offset:.8,transform:'translate(52%,-125%) rotate(-9deg)',opacity:0,easing:ease},
    {transform:'translate(-1%,-96%)',opacity:1}
  ]);
}

function dateLetter() {
  const stamp = $('#written-on');
  if (stamp.dateTime) return;
  const now = new Date();
  const zone = {timeZone:'America/Sao_Paulo'};
  stamp.dateTime = now.toLocaleDateString('sv-SE',zone);
  stamp.textContent = now.toLocaleDateString('pt-BR',zone);
}

async function openLetter() {
  state = 'opening';
  const keyboardOpen = parseFloat(home.style.getPropertyValue('--lift')) < 0
    || (viewport && viewport.height < home.clientHeight - 120);
  document.activeElement?.blur();
  home.style.removeProperty('--lift');
  dateLetter();
  if (keyboardOpen && !motion.matches) {
    // Deixa o formulário voltar e o teclado recolher antes de medir a cena.
    await new Promise(resolve => setTimeout(resolve,260));
  }
  document.body.classList.add('busy');
  editor.hidden = false;
  revealCaret = true;
  fitPaper();
  // O teclado volta somente quando o aluno toca na área pautada.
  $('#salutation').focus({preventScroll:true});
  home.inert = true;
  track();
  buildJourney();
  await Promise.all(journey.map(a => a.finished));
  if (state === 'opening') {
    state = 'writing';
    track();
  }
}
async function closeLetter(sealing, switchStudent = false) {
  if (state !== 'writing' && state !== 'opening') return;
  state = 'closing';
  letter.blur();
  editor.inert = true;
  if (switchStudent) form.reset();
  // Inverte os próprios efeitos no ponto atual, com a mesma duração e curva.
  for (const animation of journey) animation.reverse();
  if (sealing) {
    for (const el of [form,$('.invitation')]) el.style.visibility = 'hidden';
  }
  await Promise.all(journey.map(a => a.finished));
  editor.hidden = true;
  editor.inert = false;
  journey.forEach(a => a.cancel());
  journey = [];
  document.body.classList.remove('busy');
  if (sealing) {
    state = 'done';
    done.hidden = false;
    $('#sealed').focus({preventScroll:true});
    if (!motion.matches) done.animate([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],{duration:440,easing:ease});
  } else {
    state = 'home';
    home.inert = false;
    if (switchStudent) resetLetter();
    const target = switchStudent ? ra : $('form button');
    target.focus({preventScroll:true});
    idle?.play();
    shadowIdle?.play();
  }
}
$('#back').onclick = () => closeLetter(false);
$('#switch-ra').onclick = () => closeLetter(false, true);

function updateFinish() {
  finish.disabled = !consent.checked || !letter.value.trim();
}
function resetLetter() {
  $('#written-on').dateTime = '';
  letter.value = '';
  mirror.textContent = '';
  consent.checked = false;
  last = null;
  updateFinish();
}
consent.addEventListener('change', updateFinish);
form.addEventListener('input', () => {
  consent.checked = false;
  updateFinish();
});
finish.onclick = () => {
  if (consent.checked && letter.value.trim()) closeLetter(true);
};
$('#again').onclick = () => {
  form.reset();
  resetLetter();
  done.hidden = true;
  state = 'home';
  home.inert = false;
  for (const el of [form,$('.invitation')]) {
    el.style.visibility = '';
    if (!motion.matches) el.animate([{opacity:0},{opacity:1}],{duration:380});
  }
  idle?.play();
  shadowIdle?.play();
  $('form button').focus({preventScroll:true});
};

// O espelho usa exatamente as mesmas métricas e quebras da área de texto.
let pending = 0;
let last;
let stroke;
let writing = false;
let revealCaret = false;
function track() {
  if (pending || editor.hidden) return;
  pending = requestAnimationFrame(positionPen);
}
function positionPen() {
  pending = 0;
  if (editor.hidden) return;
  const text = letter.value;
  const cursor = letter.selectionEnd;
  if (mirror.textContent !== text + '\u200b') mirror.textContent = text + '\u200b';
  const range = document.createRange();
  range.setStart(mirror.firstChild,cursor);
  range.collapse(true);
  const caret = range.getBoundingClientRect();
  const box = mirror.getBoundingClientRect();
  const line = parseFloat(getComputedStyle(letter).lineHeight);
  const row = Math.max(0,Math.round((caret.top-box.top)/line));
  const visible = letter.clientHeight;
  const start = getComputedStyle(pen).transform;
  const x = caret.left-box.left;
  let scroll = letter.scrollTop;
  if (revealCaret) {
    // Em alguns navegadores, colar texto não desloca a área de escrita.
    const bottom = (row+1)*line;
    const next = Math.max(0,Math.min(row*line,Math.max(scroll,bottom-visible)));
    if (next !== scroll) letter.scrollTop = scroll = next;
    revealCaret = false;
  }
  const y = row*line + line*.67 - scroll;
  $('.writing').style.backgroundPositionY = -scroll+'px';
  pen.style.opacity = y<0 || y>visible+4 || letter.selectionStart!==cursor ? '0' : '1';
  const pose = (x,y,angle=0) => 'translate('+x+'px,'+y+'px) rotate('+angle+'deg)';
  const target = pose(x,y);
  const prev = last;
  const draw = writing && prev && row===prev.row && x>prev.x && cursor===text.length && prev.cursor===cursor-1;
  writing = false;
  last = {x,y,row,cursor};
  if (prev && prev.x===x && prev.y===y && prev.cursor===cursor) return;
  pen.style.transform = target;
  stroke?.cancel();
  letter.getAnimations().forEach(a => a.cancel());
  if (!prev || motion.matches || state!=='writing' || (prev.cursor===cursor && prev.row===row)) return;
  const lift = row!==prev.row || x<prev.x;
  const duration = lift ? 172 : 108;
  const frames = lift
    ? [start,pose((prev.x+x)/2,Math.min(prev.y,y)-14,-6),target]
    : [start,pose(prev.x+(x-prev.x)*.46,y-10,-4),pose(prev.x+(x-prev.x)*.7,y+1,2),target];
  stroke = pen.animate(frames.map(transform=>({transform})),{duration,easing:'ease-out'});
  if (draw) {
    // A tinta aparece à medida que a ponta avança.
    const baseline = row*line-scroll;
    const mask = edge => 'polygon(0 0,100% 0,100% '+baseline+'px,'+edge+'px '+baseline+'px,'+edge+'px 100%,0 100%)';
    letter.animate([{clipPath:mask(prev.x)},{clipPath:mask(x+6)}],{duration,easing:'ease-out'});
  }
}
letter.addEventListener('input',event => {
  revealCaret = true;
  writing = event.inputType==='insertText' && !event.isComposing;
  updateFinish();
  track();
});
letter.addEventListener('scroll',track);
document.addEventListener('selectionchange',track);
letter.addEventListener('selectionchange',track);
document.fonts.ready.then(track);
