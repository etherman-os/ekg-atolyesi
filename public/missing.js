const copy = {
  en: ['ECG Workshop','Page not found.','Return to ECG Workshop to explore the rhythms.','Back to the simulator '],
  es: ['Taller de ECG','Página no encontrada.','Vuelve al taller para explorar los ritmos.','Volver al simulador '],
};
let language;
try { language = localStorage.getItem('ekg-language'); } catch {}
if (!['tr','en','es'].includes(language)) {
  const path = location.pathname.split('/')[1];
  language = ['en','es'].includes(path) ? path : navigator.language.toLowerCase().split('-')[0];
}
if (Object.hasOwn(copy,language)) {
  const [name,title,message,back] = copy[language];
  document.documentElement.lang = language;
  document.title = name + ' · ' + title;
  document.querySelector('.wordmark span:last-child').textContent = name;
  document.querySelector('.wordmark').href = '/' + language + '/';
  document.querySelector('h1').textContent = title;
  document.querySelector('p').textContent = message;
  document.querySelector('#home').firstChild.textContent = back;
  document.querySelector('#home').href = '/' + language + '/';
}
