/* Uma casca e duas telas, só com blocos da biblioteca: ponto de partida, não modelo de conteúdo.
   Troque DADOS pelo banco e acrescente as telas em TELAS e em apps/{id}/rotas.json, no brand. */
const $ = s => document.querySelector(s), eu = { nome: 'Ana Lima' };
const DADOS = [{ id: 1, titulo: 'Item de exemplo', prazo: 'até 15 de janeiro', com: 'Ana Lima' }];

const TELAS = {
  '/': { nome: 'Início', icone: 'inicio', html: () => UI.cab({ titulo: 'Início' })
    + UI.secao({ titulo: 'Em andamento', info: 'Mostra só o que está com você.', corpoHtml: UI.lista(DADOS.map(d => UI.item({ iconeHtml: UI.quadro('documento'), titulo: d.titulo, detalhe: `Com ${d.com}, ${d.prazo}` })), UI.vazio({ titulo: 'Nada em andamento.' })) }) },
  '/arquivo': { nome: 'Arquivo', icone: 'arquivar', html: () => UI.cab({ titulo: 'Arquivo' })
    + UI.secao({ corpoHtml: UI.vazio({ titulo: 'Nenhum item arquivado.', acaoHtml: '<a class="btn" href="#/">Voltar ao início</a>' }) }) },
};

const gaveta = abrir => { $('#app').classList.toggle('gaveta', abrir); $('#burger').setAttribute('aria-expanded', abrir); $('#burger').setAttribute('aria-label', abrir ? 'Fechar o menu' : 'Abrir o menu'); };
function desenhar() {
  const rota = location.hash.slice(1) || '/', t = TELAS[rota] || TELAS['/'];
  $('#main').innerHTML = t.html(); document.title = `${t.nome} | {nome} | NeuroDynamics`;
  $('#menu nav').innerHTML = Object.entries(TELAS).map(([r, x]) => `<a class="n-espaco" href="#${r}"${x === t ? ' aria-current="page"' : ''}>${UI.ic(x.icone)}<span class="rot">${UI.esc(x.nome)}</span></a>`).join('');
  gaveta(false);
}

$('#burger').innerHTML = UI.ic('menu'); $('#burger').onclick = () => gaveta(!$('#app').classList.contains('gaveta')); $('#veu').onclick = () => gaveta(false);
addEventListener('keydown', e => { if (e.key === 'Escape' && $('#app').classList.contains('gaveta')) { gaveta(false); $('#burger').focus(); } });
$('#conta').innerHTML = `${UI.retrato(eu)}<span class="sr">Conta de ${UI.esc(eu.nome)}</span>`;
$('#conta').onclick = e => NRO.menu(e.currentTarget, [{ eu, detalhe: 'Equipe' }, { linha: 'Aparência', opcoes: [['claro', 'Clara'], ['escuro', 'Escura'], ['sistema', 'Do sistema']], valor: NRO.temaEscolhido(), aoMudar: NRO.tema }], { rotulo: 'Conta' });
addEventListener('hashchange', () => { desenhar(); $('#main').focus(); });
desenhar();
