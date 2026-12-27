/* a aparência escolhida vale antes de a página pintar, sem piscar; depois quem cuida é o NRO.tema */
(r => {
  let t = 'claro';
  try { t = localStorage.getItem('nd.tema') || t; const x = localStorage.getItem('nd.texto'); if (x) r.dataset.texto = x; } catch { /* sem armazenamento */ }
  r.dataset.tema = t !== 'sistema' ? t : matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro';
})(document.documentElement);
