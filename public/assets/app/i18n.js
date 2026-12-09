import { spanish } from './spanish.js';

export const languages = { tr:'Türkçe', en:'English', es:'Español' };
export const languagePath = code => code === 'tr' ? '/' : '/' + code + '/';

export function translate(code, tr, en) {
  if (code === 'tr') return tr;
  if (code === 'es') return spanish[en] ?? en;
  return en;
}

export const translations = (tr, en) => ({ tr, en, es:translate('es',tr,en) });
