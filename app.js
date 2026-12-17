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
const previewIntro = new URLSearchParams(location.search).has('vinheta') && !motion.matches;
if (first && !motion.matches && !previewIntro) {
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
if (previewIntro) playIntro();
else drift();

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
  const {move,fade} = timeline(duration,journey);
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
  if (sealing) {
    for (const el of [form,$('.invitation')]) el.style.visibility = 'hidden';
    // O envio tem sua própria coreografia. Só a seta e a troca de RA voltam no tempo.
    journey.forEach(a => a.cancel());
    journey = [];
    idle?.cancel();
    shadowIdle?.cancel();
    home.classList.add('graduated');
    done.hidden = false;
    done.inert = true;
    sealLetter();
  } else {
    for (const animation of journey) animation.reverse();
  }
  await Promise.all(journey.map(a => a.finished));
  editor.hidden = true;
  editor.inert = false;
  journey.forEach(a => a.cancel());
  journey = [];
  document.body.classList.remove('busy');
  if (sealing) {
    state = 'done';
    done.inert = false;
    $('#sealed').focus({preventScroll:true});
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

// O aviso só aparece perto do limite, sem ocupar a última linha da carta.
const room = $('#room');
const LIMIT = letter.maxLength;
const nf = new Intl.NumberFormat('pt-BR');
function updateRoom() {
  const left = LIMIT - letter.value.length;
  room.hidden = left > LIMIT * .15;
  room.classList.toggle('full', left <= 0);
  room.textContent = left <= 0 ? 'Limite de ' + nf.format(LIMIT) + ' caracteres'
    : left === 1 ? 'Resta 1 caractere'
    : 'Restam ' + nf.format(left) + ' caracteres';
}
// O maxlength nativo cortaria o final do texto colado sem avisar.
letter.addEventListener('paste', event => {
  const text = event.clipboardData?.getData('text/plain');
  if (!text) return;
  const selected = letter.selectionEnd - letter.selectionStart;
  const excess = letter.value.length - selected + text.replace(/\r\n?/g,'\n').length - LIMIT;
  if (excess <= 0) return;
  event.preventDefault();
  room.hidden = false;
  room.classList.add('full');
  room.textContent = 'Para colar, reduza ' + nf.format(excess) + (excess === 1 ? ' caractere.' : ' caracteres.');
  revealCaret = true;
  track();
});
function updateFinish() {
  finish.disabled = !consent.checked || !letter.value.trim() || letter.value.length > LIMIT;
  updateRoom();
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
  if (state === 'writing' && consent.checked && letter.value.trim()) closeLetter(true);
};
$('#again').onclick = () => {
  form.reset();
  resetLetter();
  done.hidden = true;
  home.classList.remove('graduated');
  if (!motion.matches) float.animate([{opacity:0},{opacity:1}],{duration:360});
  state = 'home';
  home.inert = false;
  for (const el of [form,$('.invitation')]) {
    el.style.visibility = '';
    if (!motion.matches) el.animate([{opacity:0},{opacity:1}],{duration:380});
  }
  drift();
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

// Todas as peças de uma sequência compartilham o mesmo instante de partida.
function timeline(duration, animations) {
  const start = document.timeline.currentTime;
  function move(el, frames) {
    if (frames[0].offset > 0) frames.unshift({...frames[0],offset:0});
    if (frames.at(-1).offset < 1) frames.push({...frames.at(-1),offset:1});
    const animation = el.animate(frames,{duration,fill:'both'});
    if (start !== null) animation.startTime = start;
    animations.push(animation);
  }
  function fade(el,from,to,a,b) {
    move(el,[{offset:a,opacity:from},{offset:b,opacity:to}]);
  }
  return {move,fade};
}

// Prévia opcional. O mesmo selo da ilustração vira o centro do relógio.
async function playIntro() {
  const hero = $('.capsule');
  const clock = $('#clock');
  const animations = [];
  let skipped = false;
  function finishIntro() {
    if (skipped) return;
    skipped = true;
    document.removeEventListener('pointerdown',finishIntro);
    document.removeEventListener('keydown',finishIntro);
    animations.forEach(a => a.cancel());
    home.style.opacity = '';
    drift();
  }
  document.addEventListener('pointerdown',finishIntro);
  document.addEventListener('keydown',finishIntro);
  home.style.opacity = '0';
  await Promise.race([Promise.allSettled([hero.decode(),document.fonts.ready]),new Promise(r=>setTimeout(r,1500))]);
  if (skipped) return;
  const box = hero.getBoundingClientRect();
  const dial = clock.getBoundingClientRect();
  const scale = Math.min(box.width/1446,box.height/1088);
  const x = box.width/2 + (783-723)*scale;
  const y = box.height/2 + (494-544)*scale;
  const dx = dial.left+100-box.left-x;
  const dy = dial.top+100-box.top-y;
  const zoom = .59/scale;
  const mask = radius => 'circle('+radius+'px at '+x+'px '+y+'px)';
  const pose = (progress, size) => 'translate('+dx*progress+'px,'+dy*progress+'px) scale('+size+')';
  const {move,fade} = timeline(2400,animations);
  home.style.opacity = '';
  hero.style.transformOrigin = x+'px '+y+'px';
  move(hero,[
    {offset:.38,opacity:0,transform:pose(1,zoom),clipPath:mask(104*scale)},
    {offset:.415,opacity:1,transform:pose(1,zoom),clipPath:mask(104*scale),easing:smooth},
    {offset:.78,opacity:1,transform:pose(0,1),clipPath:mask(box.width)}
  ]);
  fade($('#dial-seal'),1,0,.41,.46);
  move(clock,[
    {opacity:0,transform:'scale(.76)',easing:ease},
    {offset:.18,opacity:1,transform:'scale(1)'},
    {offset:.41,opacity:1,transform:'scale(1)',easing:smooth},
    {offset:.55,opacity:0,transform:'scale(1.3)'}
  ]);
  move($('#arc'),[{offset:.04,strokeDashoffset:'578.06',easing:smooth},{offset:.43,strokeDashoffset:'0'}]);
  move($('#hand'),[{offset:.04,transform:'rotate(0deg)',easing:smooth},{offset:.43,transform:'rotate(360deg)'}]);
  fade(shadow,0,1,.57,.79);
  fade($('.sky'),0,1,.39,.75);
  [$('.logo'),$('.invitation'),form].forEach((el,i)=>move(el,[
    {offset:.56+i*.09,opacity:0,transform:'translateY(15px)',easing:ease},
    {offset:.81+i*.09,opacity:1,transform:'none'}
  ]));
  await Promise.allSettled(animations.map(a=>a.finished));
  hero.style.transformOrigin = '';
  finishIntro();
}

function sealLetter() {
  const {move,fade} = timeline(motion.matches ? 160 : 2400,journey);
  if (motion.matches) {
    fade(editor,1,0,0,1);
    fade(done,0,1,0,1);
    return;
  }
  const scene = $('.scene').getBoundingClientRect();
  const shift = editor.clientHeight/2 - scene.top - scene.height/2;
  const pose = (y,angle,size) => 'translateY('+y+'px) rotate('+angle+'deg) scale('+size+')';
  // A carta encolhe, entra pela boca do tubo e a tampa assenta com um giro curto.
  fade($('.sheet'),1,0,0,.115);
  move($('.paper'),[
    {opacity:1,transform:'none',easing:smooth},
    {offset:.19,opacity:1,transform:'scale(.71,.18) rotate(-2deg)',easing:ease},
    {offset:.265,opacity:0,transform:'scale(.58,.12)'}
  ]);
  move(float,[
    {offset:.115,opacity:0,transform:pose(shift,37,1.22),easing:ease},
    {offset:.245,opacity:1,transform:pose(shift,37,1.1),easing:smooth},
    {offset:.43,opacity:1,transform:pose(shift*.69,37,.87),easing:ease},
    {offset:.545,opacity:1,transform:pose(shift*.69,37,.89),easing:smooth},
    {offset:.69,opacity:1,transform:pose(shift*.3,7,1.02),easing:smooth},
    {offset:.824,opacity:1,transform:'translate(-4%,7%) rotate(-1deg) scale(.84)',easing:smooth},
    {offset:.91,opacity:1,transform:'translate(-4%,9%) rotate(1deg) scale(.835)',easing:ease},
    {opacity:1,transform:'translate(-4%,8%) rotate(0deg) scale(.84)'}
  ]);
  fade($('.capsule'),0,1,.55,.59);
  fade($('.parts'),1,0,.59,.62);
  fade($('#shell'),1,0,.46,.5);
  fade($('#packet'),1,0,.47,.51);
  fade($('#tube'),0,1,.423,.47);
  move($('#packet'),[
    {offset:.22,transform:'translate(-89px,-6px) scale(1.06)',easing:smooth},
    {offset:.34,transform:'translate(149px,-112px)',easing:smooth},
    {offset:.446,transform:'none'}
  ]);
  move($('#shell'),[
    {offset:.19,transform:'translate(-1230px,926px)',easing:smooth},
    {offset:.428,transform:'none'}
  ]);
  move($('#lid'),[
    {offset:.33,transform:'translate(984px,-750px) rotate(52deg)',easing:ease},
    {offset:.464,transform:'translate(162px,-122px) rotate(10deg)',easing:smooth},
    {offset:.53,transform:'translate(-7px,5px) rotate(-2deg)',easing:ease},
    {offset:.565,transform:'none'}
  ]);
  fade($('#inside'),1,0,.48,.528);
  move($('.gleam'),[
    {offset:.53,opacity:0,backgroundPosition:'100% 0%'},
    {offset:.56,opacity:1,backgroundPosition:'88% 0%'},
    {offset:.698,opacity:1,backgroundPosition:'12% 0%'},
    {offset:.72,opacity:0,backgroundPosition:'0% 0%'}
  ]);
  // O capelo sobe por trás do tubo. O cordão se acomoda depois da aba.
  fade($('.sky'),0,1,.47,.81);
  fade($('.logo'),0,1,.77,.92);
  fade(shadow,0,.85,.69,.92);
  move($('.cap'),[
    {offset:.64,opacity:0,transform:'translate(-20%,-15%) rotate(-36deg) scale(.26)',easing:ease},
    {offset:.76,opacity:1,transform:'translate(-9%,-43%) rotate(-13deg) scale(.87)',easing:'cubic-bezier(.32,0,.68,.2)'},
    {offset:.885,opacity:1,transform:'translate(0,1%) rotate(2deg) scale(1)',easing:ease},
    {offset:.94,opacity:1,transform:'translate(0,-1%) rotate(-1deg) scale(1)',easing:smooth},
    {opacity:1,transform:'translate(0,0) rotate(0deg) scale(1)'}
  ]);
  move($('#tassel'),[
    {offset:.67,transform:'translate(515px,364px) rotate(34deg) translate(-515px,-364px)',easing:smooth},
    {offset:.84,transform:'translate(515px,364px) rotate(7deg) translate(-515px,-364px)',easing:smooth},
    {offset:.92,transform:'translate(515px,364px) rotate(23deg) translate(-515px,-364px)',easing:smooth},
    {transform:'translate(515px,364px) rotate(18deg) translate(-515px,-364px)'}
  ]);
  [...done.children].forEach((el,i)=>move(el,[
    {offset:.765+i*.04,opacity:0,transform:'translateY(17px)',easing:ease},
    {offset:.92+i*.04,opacity:1,transform:'none'}
  ]));
}
