/* ============================================================
   MOSAICO · blocos que trocam de lugar e de tamanho conforme o peso

   O que mais precisa da pessoa vem primeiro, grande e na área de cor. O
   que zerou sai do mosaico e vira uma linha embaixo. Quando os números
   mudam, os blocos andam até o lugar novo, sem recarregar a tela.

     NRO.mosaico($('#sec-pend'), [
       { id:'aprovar', titulo:'Para aprovar', icone:'visto', href:'#/caixa', n:5, peso:97,
         corpo: t => html,           // t: 'g' (o primeiro), 'l' (largo), 'm' (metade) ou 'p' (pequeno)
         arte:['fitas'],             // a pintura do bloco; fitas ficam no pé, livres de texto; o primeiro é sempre seda
         zero:'aprovações' },        // com n 0, entra na linha "Em dia"
     ], { rotulo:'O que espera por você', fixo:'agenda', aoFixar:id => {}, vazioHtml })

   n null: o bloco aparece sem número e nunca zera (a agenda, por exemplo).
   O tamanho sai de quantos blocos há; quem chama só diz o peso.
   ============================================================ */
(raiz => {
  const { UI, NRO } = raiz, esc = UI.esc;
  /* quanto cada um ocupa das doze colunas; o primeiro, de três blocos em diante, tem duas fileiras */
  const VAOS = { 1:[12], 2:[7, 5], 3:[6, 6, 6], 4:[6, 6, 3, 3], 5:[6, 3, 3, 3, 3], 6:[6, 6, 3, 3, 6, 6], 7:[6, 6, 3, 3, 4, 4, 4], 8:[6, 3, 3, 3, 3, 4, 4, 4] };
  const forma = (v, i) => i === 0 ? 'g' : v >= 12 ? 'l' : v >= 5 ? 'm' : 'p';
  /* tipos dentro de um bloco: [[quantidade, nome, href, tom]] */
  const tipos = l => `<ul class="n-tipos">${l.filter(t => t[0]).map(([n, nome, href, tom]) => { const t = href ? 'a' : 'span'; return `<li class="${tom ? 'tom-' + tom : ''}"><${t}${href ? ` href="${esc(href)}"` : ''}><b>${n}</b> ${esc(nome)}</${t}></li>`; }).join('')}</ul>`;
  function arrumar(blocos, fixo) {
    const vivos = blocos.filter(b => b && (b.n == null || b.n > 0)).sort((a, b) => (b.id === fixo) - (a.id === fixo) || (b.peso || 0) - (a.peso || 0)).slice(0, 8);
    return { vivos, vaos:VAOS[vivos.length] || [], zerados:blocos.filter(b => b && b.n === 0 && b.zero) };
  }
  const bloco = (b, v, i, total, fixo) => { const f = forma(v, i);
    return `<section class="n-widget n-mz ${f}${i === 0 ? ' luz' : ''}${b.classe ? ' ' + b.classe : ''}${b.tom && i ? ' tom-' + b.tom : ''}${b.impar ? ' impar' : ''}" id="mz-${esc(b.id)}" data-mz="${esc(b.id)}" style="grid-column:span ${v}${i === 0 && total > 2 ? ';grid-row:span 2' : ''}" aria-labelledby="mz-${esc(b.id)}-t">${i === 0 ? UI.pintura('seda', { noite:true, vivo:true }) : b.arte && b.arte[0] !== 'fitas' ? UI.pintura(...b.arte) : ''}
      <header>${b.icone ? UI.quadro(b.icone, { classe:'p', tom:b.tom }) : ''}<h2 id="mz-${esc(b.id)}-t">${b.href ? `<a href="${esc(b.href)}">${esc(b.titulo)}</a>` : esc(b.titulo)}</h2><button type="button" class="n-bic p n-mz-op" data-mz-op="${esc(b.id)}" aria-haspopup="menu" aria-label="Opções de ${esc(b.titulo)}">${UI.ic('opcoes')}</button></header>
      ${b.corpo(f)}${i && b.arte?.[0] === 'fitas' ? `<div class="n-mz-arte">${UI.pintura(...b.arte)}</div>` : ''}</section>`; };
  function mosaico(el, blocos, { rotulo = '', fixo = null, aoFixar, vazioHtml = '' } = {}) {
    if (!el) return;
    const { vivos, vaos, zerados } = arrumar(blocos, fixo);
    /* no celular os pequenos andam aos pares: se sobra um, ele ocupa a linha */
    const ps = vivos.filter((b, i) => forma(vaos[i], i) === 'p'); vivos.forEach(b => { b.impar = ps.length % 2 === 1 && b === ps.at(-1); });
    const lista = zerados.map(b => b.zero), html = (vivos.length ? vivos.map((b, i) => bloco(b, vaos[i], i, vivos.length, fixo)).join('') : vazioHtml)
      + (lista.length ? `<p class="n-mz-zero">${UI.ic('visto')}<span>Em dia: ${esc(lista.length > 1 ? `${lista.slice(0, -1).join(', ')} e ${lista.at(-1)}` : lista[0])}.</span></p>` : '');
    el._mz = { blocos, op:{ rotulo, fixo, aoFixar, vazioHtml } };
    if (el._mzHtml === html) return;
    const antes = new Map([...el.querySelectorAll('[data-mz]')].map(x => [x.dataset.mz, x.getBoundingClientRect()]));
    const enchia = new Map([...el.querySelectorAll('[data-mz] .n-onda')].map(x => [x.closest('[data-mz]').dataset.mz, +x.dataset.v])), fases = new Map([...el.querySelectorAll('[data-mz] n-pintura:not(.n-onda *)')].map(x => [x.closest('[data-mz]').dataset.mz + x.getAttribute('cena'), x.fase]));
    /* o foco volta para o mesmo lugar do mesmo bloco */
    const foco = el.contains(document.activeElement) ? document.activeElement : null, dono = foco?.closest('[data-mz]'), k = dono ? [...dono.querySelectorAll('a,button')].indexOf(foco) : -1;
    el.classList.add('n-mosaico'); el.setAttribute('role', 'group'); if (rotulo) el.setAttribute('aria-label', rotulo);
    el.innerHTML = html; el._mzHtml = html;
    if (dono) { const d = el.querySelector(`[data-mz="${CSS.escape(dono.dataset.mz)}"]`), a = d?.querySelectorAll('a,button'); (a?.[Math.min(k, a.length - 1)])?.focus({ preventScroll:true }); }
    /* redesenhar não faz a pintura pular: cada bloco segue de onde a dele estava */
    el.querySelectorAll('[data-mz] n-pintura:not(.n-onda *)').forEach(x => { const f = fases.get(x.closest('[data-mz]').dataset.mz + x.getAttribute('cena')); if (f != null) x.fase = f; });
    if (matchMedia('(prefers-reduced-motion:reduce)').matches || document.hidden) return;
    /* a frente sai de onde estava: resolver uma coisa faz a superfície encher */
    el.querySelectorAll('[data-mz] .n-onda').forEach(x => { const de = enchia.get(x.closest('[data-mz]').dataset.mz) ?? 0, ate = +x.dataset.v; if (de === ate) return;
      x.firstElementChild.encher?.(de); });
    if (!antes.size) return;
    el.querySelectorAll('[data-mz]').forEach(x => { const a = antes.get(x.dataset.mz), d = x.getBoundingClientRect();
      if (!a) return x.animate([{ opacity:0, transform:'scale(.97)' }, { opacity:1, transform:'none' }], { duration:260, easing:'cubic-bezier(.2,.7,.2,1)' });
      const dx = a.left - d.left, dy = a.top - d.top; if (Math.abs(dx) + Math.abs(dy) < 2) return;
      x.animate([{ transform:`translate(${dx}px,${dy}px)`, zIndex:1 }, { transform:'none', zIndex:1 }], { duration:420, easing:'cubic-bezier(.2,.7,.2,1)' }); });
  }
  if (raiz.document) document.addEventListener('click', e => { const bt = e.target.closest?.('[data-mz-op]'); if (!bt) return;
    const el = bt.closest('.n-mosaico'), m = el?._mz, id = bt.dataset.mzOp, b = m?.blocos.find(x => x && x.id === id); if (!b) return;
    const fixar = v => { m.op.aoFixar?.(v); mosaico(el, m.blocos, { ...m.op, fixo:v }); };
    NRO.menu(bt, [b.href && { texto:'Abrir', icone:'ir', fazer:() => { location.hash = b.href.replace(/^#/, ''); } }, m.op.fixo === id ? { texto:'Voltar à ordem automática', icone:'atualizar', fazer:() => fixar(null) } : { texto:'Fixar em primeiro', icone:'fixar', fazer:() => fixar(id) }].filter(Boolean)); });
  NRO.mosaico = mosaico; UI.tipos = tipos;
})(typeof window !== 'undefined' ? window : globalThis);
