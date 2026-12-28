const get = selector => document.querySelector(selector);
const size = get('#size');
function resizeText(on) {
  document.documentElement.classList.toggle('large',on);
  size.setAttribute('aria-pressed',String(on));
  size.textContent = on ? 'Standard text' : 'Larger text';
}
try { resizeText(localStorage.getItem('shore-large') === 'true'); } catch {}
size.onclick = () => {
  const on = size.getAttribute('aria-pressed') !== 'true';
  resizeText(on);
  try { localStorage.setItem('shore-large',String(on)); } catch {}
};
const menu = get('#menu');
function toggle(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? 'Close ×' : 'Menu ☰';
}
menu.onclick = () => toggle(menu.getAttribute('aria-expanded') !== 'true');
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    toggle(false);
    menu.focus();
  }
});
const form = get('form');
const service = form.elements.service;
const requested = new URLSearchParams(location.search).get('service');
if (requested) service.value = requested;
const backup = get('#backup');
function updateJobs() {
  let count = 0;
  document.querySelectorAll('[name=extra]').forEach(box => {
    box.disabled = box.value === service.value;
    box.parentElement.hidden = box.disabled;
    if (box.disabled) box.checked = false;
    if (box.checked) count++;
  });
  get('#more summary').textContent = count ? 'Extra jobs ('+count+')' : 'Add more jobs';
  backup.hidden = true;
}
updateJobs();
form.oninput = updateJobs;
document.querySelectorAll('[data-job]').forEach(a => a.onclick = () => {
  service.value = a.dataset.job;
  updateJobs();
});
form.onsubmit = event => {
  event.preventDefault();
  const data = new FormData(form);
  const message = ['Hi Four Shore, could I get a free quote?',[data.get('service'), ...data.getAll('extra')].join(', '),data.get('town'),data.get('timing'),data.get('info'),data.get('phone')].filter(Boolean).join('\n');
  get('#backup textarea').value = message;
  get('#backup span').textContent = '';
  backup.hidden = false;
  backup.scrollIntoView({block:'nearest'});
  if (event.submitter?.value === 'copy') return copyMessage();
  location.href = 'mailto:four.shore21@gmail.com?subject=Free%20quote%20request&body=' + encodeURIComponent(message);
};
get('#backup button').onclick = copyMessage;
async function copyMessage() {
  const field = get('#backup textarea');
  try {
    await navigator.clipboard.writeText(field.value);
    get('#backup span').textContent = 'Copied. Paste it into your email or text app.';
  } catch {
    field.select();
    get('#backup span').textContent = 'Choose Copy for the selected text.';
  }
};
const search = get('input[type=search]');
if (search) {
  function filter() {
    const query = search.value.trim().toLowerCase();
    let count = 0;
    document.querySelectorAll('.season').forEach(section => {
      section.querySelectorAll('article').forEach(job => {
        const terms = (section.id+' '+job.querySelector('h3').textContent.toLowerCase()+' '+job.querySelector('p').textContent.toLowerCase()).replaceAll('leaves','leaf');
        const synonyms = {grass:'lawn', mow:'mow', leaves:'leaf', leaf:'leaf', rake:'rak', shovel:'shovel', shoveling:'shovel', driveway:'driveway', gardens:'garden'};
        job.hidden = !query.split(/\s+/).every(word => terms.includes(Object.hasOwn(synonyms,word) ? synonyms[word] : word));
        if (!job.hidden) count++;
      });
      section.hidden = !section.querySelector('article:not([hidden])');
    });
    get('#count').textContent = count ? count+' of 12 listings' : 'No matches. Try another word or choose a season.';
  }
  search.oninput = filter;
  document.querySelectorAll('.actions a[href^="#"]').forEach(a => a.onclick = () => {search.value=''; filter()});

}
const dialog = get('dialog');
if (dialog) {
  const photos = [...document.querySelectorAll('.gallery a')];
  let index;
  function show(i) {
    index = (i + photos.length) % photos.length;
    const img = photos[index].querySelector('img');
    get('dialog img').src = img.src;
    get('dialog img').alt = img.alt;
    get('dialog p').textContent = (index+1)+' of '+photos.length+' · '+img.alt;
  }
  photos.forEach((a,i) => a.onclick = event => {
    event.preventDefault();
    show(i);
    dialog.showModal();
  });
  get('#close').onclick = () => dialog.close();
  get('#prev').onclick = () => show(index-1);
  get('#next').onclick = () => show(index+1);
  dialog.onkeydown = e => {
    if (e.key==='ArrowLeft') show(index-1);
    if (e.key==='ArrowRight') show(index+1);
  };
}
document.querySelectorAll('.js').forEach(el => el.hidden=false);
