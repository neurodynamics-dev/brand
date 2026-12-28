/* ============================================================
   GALERIA · uma casa grande por lugar, com o ícone à esquerda

   Para escolher entre poucos destinos (até umas 12 casas). Lista longa, ou
   com coluna para comparar, é UI.lista ou UI.tabela.

     UI.galeria([{ href, icone, tom, titulo, detalhe, fimHtml, inativo }], { rotulo })

   tom      o pigmento do ícone, o mesmo de UI.quadro; inativo: sem cor no ícone e no título
   fimHtml  o estado, na segunda linha: um só por casa
   ============================================================ */
(raiz => {
  const { UI } = raiz, esc = UI.esc;
  const casa = i => { const miolo = `${UI.quadro(i.icone, { tom:i.inativo ? '' : i.tom, classe:'g' })}<span class="txt"><b>${esc(i.titulo)}</b>${i.detalhe ? `<small>${esc(i.detalhe)}</small>` : ''}${i.fimHtml || ''}</span>${UI.ic('ir', 'n-seta')}`;
    return `<li><a class="n-galeria-casa${i.inativo ? ' inativo' : ''}" href="${esc(i.href)}">${miolo}</a></li>`; };
  UI.galeria = (itens, { rotulo } = {}) => `<ul class="n-galeria"${rotulo ? ` aria-label="${esc(rotulo)}"` : ''}>${itens.map(casa).join('')}</ul>`;
})(typeof window !== 'undefined' ? window : globalThis);
