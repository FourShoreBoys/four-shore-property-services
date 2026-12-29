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
const requested = new URLSearchParams(location.search).get('service') || form.dataset.service;
const listed = requested && [...service.options].some(o => o.value === requested);
if (listed) service.value = requested;
const roofNote = get('#roof-snow-removal');
function showWinterNotice() {
  if (!roofNote) return;
  roofNote.hidden = location.hash !== '#roof-snow-removal';
  if (!roofNote.hidden) roofNote.scrollIntoView({block:'start'});
}
window.addEventListener('hashchange', showWinterNotice);
window.addEventListener('pageshow', showWinterNotice);
const backup = get('#backup');
const linkNotice = document.createElement('div');
linkNotice.hidden = true;
linkNotice.setAttribute('role','status');
form.querySelector('label').before(linkNotice);
function forgetLink() {
  linkNotice.hidden = true;
  if (!requested) return;
  try {
    const url = new URL(location.href);
    url.searchParams.delete('service');
    history.replaceState(history.state,'',url);
  } catch {}
}
function buildMessage() {
  const data = new FormData(form);
  return ['Hi Four Shore, could I get a free quote?',[data.get('service') || '[Choose a job]', ...data.getAll('extra')].join(', '),'Area: '+(data.get('town').trim() || '[Enter your town]'),data.get('timing') && 'Timing: '+data.get('timing'),data.get('info'),data.get('phone') && 'Phone: '+data.get('phone')].filter(Boolean).join('\n');
}
const chosen = get('#chosen');
const extraBoxes = [...form.querySelectorAll('[name=extra]')];
// Keep one editable timing line so text, email and Crew Desk all receive the same request.
const timingField = form.elements.timing;
const visit = document.createElement('details');
visit.className = 'review';
visit.innerHTML = '<summary>Request a day or time (optional)</summary><p>Choose below or type your timing. Changing the day or time replaces the text in the box. Choosing a time here doesn’t book a visit.</p><label>Preferred day<input type="date"></label><label>Time of day<select><option value="">Any time</option><option>Morning</option><option>Afternoon</option><option>Evening</option></select></label><p role="status"></p>';
const visitDate = visit.querySelector('input');
const period = visit.querySelector('select');
const visitStatus = visit.querySelector('p[role]');
const ontarioToday = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Toronto'}).format(new Date());
const timingLabel = () => { visit.querySelector('summary').textContent = timingField.value.trim() ? 'Review requested timing' : 'Request a day or time (optional)'; };
const readTiming = () => {
  timingLabel();
  const m = /^Preferred (\d{4}-\d{2}-\d{2})(?: · (Morning|Afternoon|Evening))?$/.exec(timingField.value);
  visitDate.value = m ? m[1] : '';
  const flexible = /^Preferred (Morning|Afternoon|Evening)$/.exec(timingField.value);
  period.value = m ? m[2] || '' : flexible ? flexible[1] : '';
  visitStatus.textContent = m ? 'Preference added. We’ll confirm the visit separately.' : '';
};
const setTiming = () => {
  if (!visitDate.value && period.value) {
    timingField.value = 'Preferred '+period.value;
    visitStatus.textContent = 'Time requested. You can leave the day open.';
  } else {
    timingField.value = visitDate.value ? 'Preferred '+visitDate.value+(period.value?' · '+period.value:'') : '';
    visitStatus.textContent = visitDate.value ? 'Preference added. We’ll confirm the visit separately.' : '';
  }
  timingLabel();
  timingField.dispatchEvent(new Event('input',{bubbles:true}));
};
visitDate.min = ontarioToday();
visitDate.onchange = period.onchange = setTiming;
visitDate.oninvalid = () => { visit.open=true; visitStatus.textContent='Choose today or a later day, or remove the date.'; };
visit.addEventListener('toggle',()=>{visitDate.min=ontarioToday()});
timingField.addEventListener('input',e=>{if(e.isTrusted) readTiming()});
timingField.closest('label').firstChild.textContent='Timing or useful dates (optional)';
visit.append(timingField.closest('label'));
get('#optional').before(visit);
window.addEventListener('pageshow',()=>{visitDate.min=ontarioToday();queueMicrotask(readTiming)});
form.addEventListener('reset',()=>queueMicrotask(readTiming));

const fields = ['service','town','timing','info','phone'];
const keep = get('#keep');
const draftKey = 'shore-draft-v1';
function showExtras() {
  const list = chosen.querySelector('ul');
  list.replaceChildren();
  extraBoxes.filter(box => box.checked).forEach(box => {
    const row = document.createElement('li');
    const label = document.createElement('span');
    label.textContent = box.value;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label','Remove '+box.value);
    remove.onclick = () => {
      const index = [...list.children].indexOf(row);
      box.checked = false;
      updateJobs();
      if (keep.checked) remember();
      const buttons = list.querySelectorAll('button');
      (buttons[index] || buttons[index-1] || get('#more summary')).focus();
    };
    row.append(label,remove);
    list.append(row);
  });
  chosen.hidden = !list.childElementCount;
}
function updateJobs() {
  if (service.value === requested || extraBoxes.some(box => box.value === requested && box.checked)) {
    linkNotice.hidden = true;
  }
  const hint = hints[service.value] || 'A rough size or a short description is fine.';
  if (get('#tip').textContent !== hint) get('#tip').textContent = hint;
  get('#info').placeholder = '';
  let count = 0;
  document.querySelectorAll('[name=extra]').forEach(box => {
    box.disabled = box.value === service.value;
    box.parentElement.hidden = box.disabled;
    if (box.disabled) box.checked = false;
    if (box.checked) count++;
  });
  showExtras();
  const details = get('#optional');
  const filled = ['info','phone'].filter(name => form.elements[name].value.trim()).length;
  details.querySelector('summary').textContent = filled ? 'Job details ('+filled+' filled in)' : 'Add details (optional)';
  get('#discard').hidden = !keep.checked && !count && !fields.some(name => form.elements[name].value);
  get('#more summary').textContent = count ? 'Change or add jobs' : 'Add more jobs';

  get('#preview').textContent = buildMessage();
  if (service.hasAttribute("aria-invalid")) validateField(service);
  backup.hidden = true;
  get('#backup textarea').value = '';
  get('#backup span').textContent = '';
}
const hints = {
  'Spring yard cleanups':'Are there branches, leaves or both? Which areas need clearing?',
  'Leaf raking and bagging':'Tell us which areas need raking and where you want the bags left.',
  'Garden bed help':'How many beds need work? Mention weeding, cleanup or mulch.',
  'Lawn mowing':'Is it the front lawn, back lawn or both? Mention any narrow gates.',
  'Garden maintenance':'Tell us how many beds need watering or weeding.',
  'Outdoor odd jobs':'What needs moving or stacking, and how far?',
  'Fall yard cleanups':'Mention leaves, branches and which parts of the yard need work.',
  'Outdoor organizing':'What would you like moved, and where should it go?',
  'Snow shovelling':'How many steps or walkways? For a driveway, how many cars fit?',
  'Winter property help':'Which areas need attention after the snow?',
  'Something else':'Tell us what you’d like done. We’ll let you know if we can help.'
};
function remember() {
  try {
    if (!keep.checked) {
      sessionStorage.removeItem(draftKey);
      get('#draft').textContent = 'Draft saving is off.';
      return;
    }
    const data = new FormData(form);
    const draft = Object.fromEntries(fields.map(name => [name,data.get(name)]));
    draft.extra = data.getAll('extra');
    sessionStorage.setItem(draftKey,JSON.stringify(draft));
    if (!get('#draft').textContent.startsWith('Saved')) get('#draft').textContent = 'Saved in this tab. Uncheck to remove the saved copy.';
  } catch {
    keep.checked = false;
    get('#draft').textContent = 'This browser couldn’t update the saved copy. You can still copy your message.';
  }
}
function checkLinkedService() {
  linkNotice.replaceChildren();
  linkNotice.hidden = true;
  if (!requested || (!form.dataset.service && !new URLSearchParams(location.search).has('service'))) return;
  if (service.value === requested || extraBoxes.some(box=>box.value===requested && box.checked)) return;
  const explanation = document.createElement('p');
  linkNotice.append(explanation);
  linkNotice.hidden = false;
  if (!listed) {
    explanation.textContent = 'The job in that link is no longer listed. Check the options below before sending.';
    return;
  }
  const extra = extraBoxes.find(box=>box.value===requested);
  if (!extra && service.value) {
    explanation.textContent = 'We kept your saved job. You can describe a different request under Add details.';
    return;
  }
  explanation.textContent = 'We kept your saved draft. The job you opened isn’t included yet.';
  const add = document.createElement('button');
  add.type = 'button';
  add.textContent = 'Add ' + requested;
  add.onclick = () => {
    if (service.value && extra) extra.checked = true;
    else service.value = requested;
    forgetLink();
    updateJobs();
    if (keep.checked) remember();
    service.focus();
  };
  const skip = document.createElement('button');
  skip.type = 'button';
  skip.className = 'copy';
  skip.textContent = 'Keep draft as it is';
  skip.onclick = () => { forgetLink(); service.focus(); };
  linkNotice.append(add,skip);
}
function restore() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(draftKey));
    if (saved) {
      if (!Array.isArray(saved.extra)) saved.extra = [];
      fields.forEach(name => form.elements[name].value = saved[name] || '');
      if (service.selectedIndex < 0) service.selectedIndex = 0;
      form.querySelectorAll('[name=extra]').forEach(box => box.checked = saved.extra.includes(box.value));
      if (saved.service && !service.value || saved.extra.some(n=>!extraBoxes.some(box=>box.value===n))) {
        keep.checked = true;
        remember();
        get('#draft').textContent = 'A job is no longer listed. Review your draft before sending.';
        updateJobs();
        return;
      }
      keep.checked = true;
      get('#draft').textContent = 'Saved draft restored. Uncheck to remove the saved copy.';
    }
  } catch {}
  updateJobs();
}
restore();
checkLinkedService();
window.addEventListener('pageshow',event => {
  if (!event.persisted) return;
  if (keep.checked) {
    form.reset();
    get('#draft').textContent = '';
  }
  restore();
  checkLinkedService();
});
form.oninput = () => {
  updateJobs();
  if (keep.checked) remember();
};
keep.onchange = remember;
service.onchange = () => {if (service.value==='Something else') get('#optional').open=true;};
get('#discard').onclick = () => {
  if (!confirm('Clear the jobs, details and saved copy in this tab?')) return;
  forgetLink();
  form.reset();
  form.querySelectorAll('details').forEach(d => d.open = false);
  form.querySelectorAll('[aria-invalid]').forEach(f => f.removeAttribute('aria-invalid'));
  form.querySelectorAll('.error').forEach(e => e.hidden = true);
  updateJobs();
  get('#draft').textContent = 'Request cleared.';
  try { sessionStorage.removeItem(draftKey); }
  catch { get('#draft').textContent = 'Form cleared. Your browser blocked access to saved drafts.'; }
  service.focus();
};
function chooseJob(name) {
    const previous = service.value;
    service.value = name;
    if (name==='Something else') get('#optional').open = true;
    if (keep.checked && previous && previous !== service.value) {
      form.querySelectorAll('[name=extra]').forEach(box => {
        if (box.value === previous) box.checked = true;
      });
    }
    updateJobs();
    if (keep.checked) remember();
}
document.querySelectorAll('[data-job]').forEach(a => {
  a.href = '#request';
  a.onclick = () => chooseJob(a.dataset.job);
});
// Phones differ in how they open a prefilled message. Always keep a copy option.
const applePhone = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (applePhone || /Android/.test(navigator.userAgent)) {
  const emailDraft = form.querySelector('button[type="submit"]');
  const textDraft = document.createElement('button');
  textDraft.type = 'submit';
  textDraft.className = 'btn';
  textDraft.value = 'text';
  textDraft.textContent = 'Open text draft';
  emailDraft.before(textDraft);
  emailDraft.classList.add('copy');
  form.querySelector('button[value="copy"]').textContent = 'Copy message';
}
function textLink(message) {
  return 'sms:+17059702074' + (applePhone ? '&' : '?') + 'body=' + encodeURIComponent(message);
}
form.onsubmit = event => {
  event.preventDefault();
  const message = buildMessage();
  get('#backup textarea').value = message;
  get('#backup span').textContent = '';
  get('#manual').hidden = false;
  get('#paste').hidden = true;
  backup.hidden = false;
  backup.scrollIntoView({block:'nearest'});
  if (event.submitter?.value === 'copy') return copyMessage();
  if (event.submitter?.value === 'text') {
    get('#backup span').textContent = 'Check the text and press Send. If it opens blank, come back here and copy the message below.';
    location.href = textLink(message);
    return;
  }
  get('#backup span').textContent = 'Press Send in your email app to finish.';
  location.href = 'mailto:four.shore21@gmail.com?subject=Free%20quote%20request&body=' + encodeURIComponent(message);
};
get('#backup button').onclick = copyMessage;
async function copyMessage() {
  const field = get('#backup textarea');
  const message = field.value;
  try {
    await navigator.clipboard.writeText(message);
    if (backup.hidden || field.value !== message) return;
    get('#manual').hidden = true;
    get('#paste').hidden = false;
    get('#backup span').textContent = 'Copied. Open a text, paste the message and press Send.';
    get('#paste').focus();
  } catch {
    if (backup.hidden || field.value !== message) return;
    get('#manual').hidden = false;
    get('#paste').hidden = true;
    field.focus();
    field.select();
    get('#backup span').textContent = 'Choose Copy for the selected text.';
  }
};
const search = get('#finder input[type=search]');
if (search || get('#lookup')) {
  const aliases = {
    'Spring yard cleanups':'spring cleanup twigs sticks work waste',
    'Leaf raking and bagging':'leaf cleanup bags yard rake collect collection',
    'Garden bed help':'flower beds gardening weeds mulch',
    'Lawn mowing':'grass cutting lawn care trim edging maintenance work',
    'Garden maintenance':'gardening flower beds weeds water',
    'Outdoor odd jobs':'stack wood firewood patio furniture move',
    'Fall yard cleanups':'autumn cleanup sticks twigs work waste',
    'Outdoor organizing':'patio furniture tidy move',
    'Snow shovelling':'snow removal clear path sidewalk stairs walkway driveway shovel',
    'Winter property help':'winter outdoor jobs'
  };
  function words(text) {
    return text.toLowerCase().replace(/clean[ -]+up/g,'cleanup').replace(/leaves/g,'leaf')
      .replace(/flower[ -]?beds?/g,'flower bed').replace(/yard[ -]?work/g,'yard work')
      .replace(/shovell?(ing|ed)/g,'shovel').replace(/raking/g,'rake')
      .replace(/autumn/g,'fall').replace(/cutting/g,'cut').replace(/mow(ing|ed|er)/g,'mow')
      .replace(/remov(e|al|ed|ing)\b/g,'remove').replace(/clearing|cleared/g,'clear')
      .replace(/\b(clean|tidy) up\b/g,'cleanup')
      .replace(/\b(my|to|i|the|of|a|an|and|for|need|help|with|please|can|you|me|get|on|off|out|in|at|from|our|would|like|someone|do|have|some|is|there)\b/g,' ')
      .split(/[^a-z0-9]+/).filter(Boolean).map(w=>w.replace(/([^s])s$/,'$1'));
  }
  const lookup = get('#lookup');
  if (lookup) {
    const data = JSON.parse(get('#job-data').textContent);
    const choices = data.map(item => ({
      ...item, terms:words([item.name,item.detail,item.seasons.join(' '),aliases[item.name]].join(' '))
    }));
    const results = get('#suggestions');
    const clear = get('#erase');
    const hits = get('#hits');
    function renderResults() {
      const active = Boolean(lookup.value.trim());
      results.replaceChildren();
      get('#browse').hidden = active;
      results.hidden = clear.hidden = !active;
      hits.textContent = '';
      if (!active) return;
      const query = words(lookup.value);
      if (query.some(w=>w.startsWith('roof'))) {
        hits.textContent='For roof work, please contact a qualified, insured specialist.';
        results.hidden=true;
        return;
      }
      const matches = query.length ? choices.filter(item=>query.every(word=>item.terms.some(term=>term.startsWith(word)))) : [];
      hits.textContent = matches.length ? matches.length+(matches.length===1?' job found':' jobs found') : 'No matching jobs. You can still ask the crew.';
      if (!matches.length) matches.push({name:'Something else',detail:'Describe the work and we’ll let you know if we can help.'});
      matches.forEach(item=>{
        const row = document.createElement('div');
        const text = document.createElement('div');
        const title = document.createElement('h3');
        const detail = document.createElement('p');
        const link = document.createElement('a');
        title.textContent = item.name;
        detail.textContent = item.detail;
        link.textContent = 'Get a quote';
        link.setAttribute('aria-label','Get a quote for '+item.name);
        link.href = '#request';
        link.onclick = () => chooseJob(item.name);
        text.append(title,detail);
        row.append(text,link);
        results.append(row);
      });
    }
    clear.onclick = () => { lookup.value=''; renderResults(); lookup.focus(); };
    lookup.oninput=renderResults;
    lookup.onkeydown = e=>{
      if(e.isComposing) return;
      if(e.key==='Escape') { e.preventDefault(); clear.click(); }
      if(e.key==='Enter' && results.childElementCount) {
        e.preventDefault();
        results.querySelector('a').focus({preventScroll:true});
        get('.lookup').scrollIntoView({block:'start'});
      }
    };
    addEventListener('pageshow',renderResults);
  }
  if (search) {
  const listings = [...document.querySelectorAll('.season article')].map(job=>{
    const title = job.querySelector('h3').textContent;
    return {job,terms:words([job.closest('section').id,title,job.querySelector('p').textContent,aliases[title]].join(' '))};
  });
  function filter() {
    const query = words(search.value);
    let count = 0;
    for (const {job,terms} of listings) {
      job.hidden = (search.value.trim() !== '' && !query.length) || !query.every(word => terms.some(term=>term.startsWith(word)));
      if (!job.hidden) count++;
    }
    document.querySelectorAll('.season').forEach(section => {
      section.hidden = !section.querySelector('article:not([hidden])');
    });
    get('#empty').hidden = count > 0;
    get('#count').textContent = count ? count+' of '+listings.length+' listings' : 'No matches. Try another word or ask us about the job.';
    const roof = query.some(w=>w.startsWith('roof'));
    get('#empty a').hidden = roof;
    if (roof) get('#count').textContent='For roof work, please contact a qualified, insured specialist.';
    get('#reset-search').hidden = !search.value || !count;
  }
  function clearSearch() { search.value=''; filter(); }
  search.oninput = filter;
  search.onkeydown = event => {
    if (event.isComposing) return;
    if (event.key === 'Escape' && search.value) {
      event.preventDefault();
      clearSearch();
    }
    if (event.key !== 'Enter') return;
    event.preventDefault();
    const matches = listings.filter(entry => !entry.job.hidden);
    if (matches.length === 1) {
      matches[0].job.focus({preventScroll:true});
      matches[0].job.scrollIntoView({block:'start'});
    } else if (matches.length > 1) {
      search.blur();
      get('#count').scrollIntoView({block:'start'});
    } else {
      get('#clear').focus();
    }
  };
  document.querySelectorAll('.jump a,.again').forEach(link => link.onclick = clearSearch);
  get('#clear').onclick = get('#reset-search').onclick = () => {clearSearch(); search.focus()};
  addEventListener('pageshow',filter);
  filter();
  }
}
const hero = get('.hero');
if (hero) {
  const cover = new Image();
  cover.onerror = () => hero.classList.add('no-photo');
  cover.src = '/assets/job1/dylan-thumbs-up.jpg';
}
document.querySelectorAll('.season-art, .split img, .gallery img').forEach(image => {
  function fallback() {
    image.hidden = true;
    const split = image.closest('.split');
    if (split) {
      split.classList.add('no-photo');
      if (image.closest('a')) image.closest('a').hidden = true;
    }
    if (image.closest('.gallery')) image.closest('a').classList.add('missing');
  }
  image.addEventListener('error', fallback);
  if (image.complete && !image.naturalWidth) fallback();
});
const dialog = get('dialog');
if (dialog) {
  const photos = [...document.querySelectorAll('.gallery a')];
  let index;
  const display = get('dialog img');
  const failed = get('#failed');
  display.onerror = () => {
    display.hidden = true;
    failed.hidden = false;
  };
  display.onload = () => {
    const thumb = photos[index].querySelector('img');
    if (thumb.hidden) {
      thumb.src = display.src;
      thumb.hidden = false;
      photos[index].classList.remove('missing');
    }
  };
  get('#retry').onclick = () => { show(index); get('#close').focus(); };
  function show(i) {
    index = (i + photos.length) % photos.length;
    const img = photos[index].querySelector('img');
    display.hidden = false;
    failed.hidden = true;
    display.src = img.src;
    get('dialog img').alt = '';
    get('dialog p').textContent = (index+1)+' of '+photos.length+' · '+photos[index].querySelector('span').textContent.trim();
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
document.querySelectorAll('a[href="#quote"]').forEach(link => link.href = '#request');
if (location.hash === '#request') form.scrollIntoView();
get('#print').onclick = () => {document.body.classList.add('print-card'); window.print()};
window.addEventListener('afterprint', () => document.body.classList.remove('print-card'));
if (dialog) {
  const picture = get('dialog img');
  let touch;
  picture.addEventListener('touchstart', e => {
    touch = e.touches.length === 1 ? e.touches[0] : null;
  },{passive:true});
  picture.addEventListener('touchend', e => {
    if (!touch || e.touches.length) return;
    const dx = e.changedTouches[0].clientX - touch.clientX;
    const dy = e.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > 2*Math.abs(dy)) get(dx<0 ? '#next':'#prev').click();
    touch = null;
  });
  dialog.onclick = e => {
    const r = dialog.getBoundingClientRect();
    if (e.target === dialog && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) dialog.close();
  };
}
const town = form.elements.town;
function validateField(field) {
  const error = get('#'+field.name+'-error');
  const invalid = !field.validity.valid;
  error.hidden = !invalid;
  field.setAttribute('aria-invalid',String(invalid));
}
[service,town].forEach(field=>{
  field.oninvalid = () => validateField(field);
  field.addEventListener('input',()=>validateField(field));
});
