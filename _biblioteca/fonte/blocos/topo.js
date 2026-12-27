/* ============================================================
   TOPO · no celular, a barra de cima some ao descer e volta ao subir

   Não se chama: vale em qualquer página com .n-topo. A barra continua à
   vista perto do começo da página, com a gaveta aberta, com o foco dentro
   dela e ao trocar de tela. Os 12 px de folga evitam piscar com o tremor do
   dedo. O que gruda no alto usa var(--topo), que vai a zero junto com ela.
   ============================================================ */
(() => {
  'use strict';
  const raiz = document.documentElement, movel = matchMedia('(max-width:900px)');
  let antes = window.scrollY, soma = 0;
  const mostrar = () => { raiz.classList.remove('topo-oculto'); soma = 0; };
  addEventListener('scroll', () => {
    const y = Math.max(0, window.scrollY), d = y - antes; antes = y;
    const topo = document.querySelector('.n-topo');
    if (!topo || !movel.matches || y < 60 || document.querySelector('.n-app.gaveta') || document.body.classList.contains('menu-open') || topo.contains(document.activeElement)) return mostrar();
    soma = Math.sign(d) === Math.sign(soma) ? soma + d : d;
    if (soma > 12) raiz.classList.add('topo-oculto');
    else if (soma < -12) raiz.classList.remove('topo-oculto');
  }, { passive:true });
  addEventListener('hashchange', mostrar);
  addEventListener('popstate', mostrar);
  movel.addEventListener('change', mostrar);
  document.addEventListener('focusin', e => { if (e.target.closest?.('.n-topo')) mostrar(); });
})();
