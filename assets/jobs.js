// Share a public listing. Never include the visitor's search, draft or current URL parameters.
const serviceList = document.querySelector('#finder');
const serviceSearch = serviceList.querySelector('input[type=search]');
const baseURL = document.querySelector('link[rel=canonical]').href;
serviceList.querySelectorAll('.copy-link').forEach(button => button.hidden = false);
function revealService() {
  const target = document.getElementById(location.hash.slice(1));
  if (!target || !target.matches('.season, .season article')) return;
  if (target.hidden || target.closest('.season').hidden) {
    serviceSearch.value = '';
    serviceSearch.dispatchEvent(new Event('input'));
  }
  target.scrollIntoView({block:'start'});
}
window.addEventListener('hashchange', revealService);
window.addEventListener('pageshow', event => {
  if (!event.persisted) revealService();
});
serviceList.addEventListener('click', async event => {
  const button = event.target.closest('.copy-link');
  if (!button) return;
  const article = button.closest('article');
  const result = article.querySelector('.link-result');
  const link = baseURL + '#' + article.id;
  result.replaceChildren();
  try {
    await navigator.clipboard.writeText(link);
    result.textContent = 'Link copied. Paste it into a message.';
    setTimeout(() => {
      if (!result.querySelector('input')) result.textContent = '';
    }, 4500);
  } catch {
    const field = document.createElement('input');
    field.type = 'text';
    field.readOnly = true;
    field.value = link;
    field.setAttribute('aria-label','Link to '+article.querySelector('h3').textContent);
    result.append('Select Copy to share this link.',field);
    field.focus();
    field.select();
  }
});
