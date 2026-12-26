/* O caminho de um pedido, com duas formas a mais que a pílula deitada:
     UI.caminho(etapas, rotulo, { dePe:true })   uma embaixo da outra
     etapa sem situacao                          a etapa em si, num fluxo que
                                                 ninguém percorre agora
   etapas: [{ nome, situacao:'feito'|'agora'|'falta'|'parou'|'', pessoa, texto }] */
(function (raiz) {
  'use strict';
  const UI = raiz.UI, DIZ = { feito:'concluída', agora:'em andamento', falta:'ainda não começou', parou:'interrompida' }, IC = { feito:'visto', parou:'fechar' };
  UI.caminho = (etapas, rotulo, { dePe } = {}) => `<ol class="n-caminho${dePe ? ' de-pe' : ''}" aria-label="${UI.esc(rotulo || 'Etapas do pedido')}">${etapas.map(e => { const s = e.situacao || '';
    return `<li class="${s}"${s === 'agora' ? ' aria-current="step"' : ''}><span class="n-etapa"><b title="${UI.esc(e.nome)}">${UI.esc(e.nome)}</b>${DIZ[s] ? `<span class="sr">${DIZ[s]}</span>` : ''}${IC[s] ? UI.ic(IC[s]) : ''}</span>${e.texto || e.pessoa ? `<div class="n-etapa-d">${e.pessoa ? UI.pessoa(e.pessoa, e.texto || false, 'p') : `<span>${UI.esc(e.texto)}</span>`}</div>` : ''}</li>`; }).join('')}</ol>`;
})(typeof window !== 'undefined' ? window : globalThis);
