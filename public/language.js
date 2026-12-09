(() => {
  const url = new URL(location.href);
  const supported = new Set(['tr','en','es']);
  const page = document.documentElement.lang;
  const requested = url.searchParams.get('lang');
  let preference;
  try { preference = localStorage.getItem('ekg-language'); } catch {}
  if (supported.has(requested)) {
    if (requested !== page) {
      url.pathname = requested === 'tr' ? '/' : '/' + requested + '/';
      location.replace(url);
      return;
    }
    try { localStorage.setItem('ekg-language', requested); } catch {}
    url.searchParams.delete('lang');
    history.replaceState(null,'',url);
    return;
  }
  if (url.pathname !== '/' && url.pathname !== '/index.html') return;
  if (!supported.has(preference)) {
    preference = (navigator.languages?.length ? navigator.languages : [navigator.language])
      .map(code => code.toLowerCase().split('-')[0]).find(code => supported.has(code)) ?? 'en';
  }
  if (preference !== 'tr') {
    url.pathname = '/' + preference + '/';
    location.replace(url);
  }
})();
