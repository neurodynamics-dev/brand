/* ============================================================
   NRO · Biblioteca de interface: os blocos em JavaScript

   UI.*   devolve HTML em texto (para os templates do portal). Todo
          texto que entra é escapado aqui; o que já é HTML entra por
          um campo de nome terminado em Html (corpoHtml, acoesHtml).
   NRO.*  o que tem comportamento: janela, folha, menu, dica, recado.

   Sem dependência, sem build, sem shadow DOM: a folha de estilo da
   página veste tudo, no portal e no React.
   ============================================================ */
(function (raiz) {
  'use strict';
  const esc = v => v == null ? '' : String(v).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const junta = (...c) => c.flat().filter(Boolean).join(' ');
  const attrs = o => Object.entries(o || {}).map(([k, v]) => v === true ? ` ${k}` : v == null || v === false ? '' : ` ${k}="${esc(v)}"`).join('');
  const html = x => Array.isArray(x) ? x.filter(Boolean).join('') : (x || '');

  /* ---------- ícone e estado ---------- */
  const ic = (nome, cls) => {
    const d = raiz.NRO_ICONES?.[nome];
    return d ? `<svg class="${junta('n-ic', cls)}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>` : '';
  };
  /* nome do estado → a marca (icones.js) e o tom */
  const TOM = { rascunho:'', aberto:'', andamento:'info', andamento1:'info', andamento2:'info', andamento3:'info', espera:'atencao', aprovado:'ok', recusado:'erro', cancelado:'', vencido:'erro' };
  const estado = (chave, texto, op = {}) => {
    const m = raiz.NRO_ESTADOS?.[chave] || '';
    return `<span class="${junta('n-estado', op.tom ?? TOM[chave], op.fraco && 'fraco')}"><svg viewBox="0 0 16 16" aria-hidden="true">${m}</svg>${esc(texto)}</span>`;
  };

  /* ---------- pessoa ---------- */
  const iniciais = n => String(n || '?').trim().split(/\s+/).filter(p => !/^(d[aeo]s?|e)$/i.test(p)).map(p => p[0]).filter((_, i, a) => i === 0 || i === a.length - 1).join('').toUpperCase();
  const retrato = (p, tam) => {
    const foto = p?.foto_url || p?.foto;
    return `<span class="${junta('n-retrato', tam)}" aria-hidden="true">${foto ? `<img src="${esc(foto)}" alt="" loading="lazy" onerror="this.replaceWith('${esc(iniciais(p?.nome)).replace(/'/g, '')}')">` : esc(iniciais(p?.nome))}</span>`;
  };
  const pessoa = (p, sub, tam) => p ? `<span class="n-pessoa">${retrato(p, tam)}<span><b>${esc(p.nome)}</b>${sub === false ? '' : (sub ?? p.cargo) ? `<small>${esc(sub ?? p.cargo)}</small>` : ''}</span></span>` : '';
  const pessoas = (l, max = 4, tam = 'p') => {
    l = l || []; const nomes = l.map(p => p.nome).join(', ');
    return `<span class="n-pessoas" role="img" aria-label="${esc(nomes)}" title="${esc(nomes)}">${l.slice(0, max).map(p => retrato(p, tam)).join('')}${l.length > max ? `<span class="mais">e mais ${l.length - max}</span>` : ''}</span>`;
  };

  /* ---------- tempo em palavras ---------- */
  const dia0 = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const data = v => { if (!v) return null; const s = String(v); const d = new Date(/^\d{4}-\d\d-\d\d$/.test(s) ? s + 'T12:00:00' : v); return isNaN(d) ? null : d; };
  const hora = v => data(v)?.toLocaleTimeString('pt-BR', { hour:'2-digit', minute:'2-digit' }) || '';
  const SEM = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const dataCurta = v => { const d = data(v); if (!d) return ''; const mesmoAno = d.getFullYear() === new Date().getFullYear();
    return d.toLocaleDateString('pt-BR', mesmoAno ? { day:'numeric', month:'short' } : { day:'numeric', month:'short', year:'numeric' }).replace(/\.(?=\s|$)/g, '').replace(/ de /g, ' '); };
  const quando = v => { const d = data(v); if (!d) return ''; const min = Math.round((Date.now() - d) / 6e4), dif = Math.round((dia0(Date.now()) - dia0(d)) / 864e5);
    if (min < 1 && min > -1) return 'agora'; if (min > 0 && min < 60) return `há ${min} min`;
    if (dif === 0) return `hoje, ${hora(d)}`; if (dif === 1) return `ontem, ${hora(d)}`; if (dif > 1 && dif < 7) return `${SEM[d.getDay()]}, ${hora(d)}`; return dataCurta(d); };
  const prazo = v => { const d = data(v); if (!d) return ''; const dif = Math.round((dia0(d) - dia0(Date.now())) / 864e5), h = Math.round((d - Date.now()) / 36e5);
    if (d < Date.now() && dif <= 0) return dif === 0 ? 'venceu hoje' : dif === -1 ? 'venceu ontem' : `venceu há ${-dif} dias`;
    if (dif === 0) return h <= 1 ? 'vence em menos de 1 h' : `vence hoje, ${hora(d)}`; if (dif === 1) return 'vence amanhã'; if (dif < 7) return `vence ${SEM[d.getDay()]}`; return `até ${dataCurta(d)}`; };
  const horas = n => n == null ? '' : n < 24 ? `${n} h` : n % 24 === 0 && n / 24 === 1 ? '1 dia' : `${Math.round(n / 24)} dias`;

  /* ---------- cabeçalho, seção, lista ---------- */
  /* (i): a única morada da explicação. Uma ou duas frases, e só quando mudam o que a pessoa faz. Abre com o mouse, o foco e o toque. */
  const info = (texto, rotulo) => texto ? `<button type="button" class="n-info" data-dica="${esc(texto)}" aria-label="${esc(rotulo || 'Informação')}" aria-expanded="false">${ic('info')}</button>` : '';
  /* um título (ou rótulo) com o (i) ao lado, fora do nome dele para o leitor de tela */
  const comInfo = (h, sobre, rotulo) => sobre ? `<div class="n-tit">${h}${info(sobre, rotulo)}</div>` : h;
  const cab = ({ voltar, trilha, titulo, info:sobre, guia, guiaHtml, meta, acoes, id } = {}) => `<header class="n-cab">
    ${trilha ? `<nav class="n-trilha" aria-label="Trilha">${trilha.map(([t, h]) => h ? `<a href="${esc(h)}">${esc(t)}</a>` : `<span aria-current="page">${esc(t)}</span>`).join('')}</nav>`
      : voltar ? `<a class="n-voltar" href="${esc(voltar[1])}" data-voltar>${ic('voltar', 'p')}${esc(voltar[0])}</a>` : ''}
    <div class="n-cab-linha">${comInfo(`<h1${id ? ` id="${id}"` : ''}>${esc(titulo)}</h1>`, sobre, `Sobre ${titulo}`)}${acoes?.length ? `<div class="n-cab-acoes">${html([].concat(acoes))}</div>` : ''}</div>
    ${meta?.length ? `<div class="n-cab-meta">${html([].concat(meta))}</div>` : ''}
    ${guiaHtml || guia ? `<p class="n-guia">${guiaHtml || esc(guia)}</p>` : ''}</header>`;
  const secao = ({ titulo, info:sobre, acaoHtml, corpoHtml, id, solta } = {}) => `<section class="${junta('n-secao', solta && 'solta')}"${id ? ` id="${id}"` : ''}>${titulo ? `<div class="n-secao-topo">${comInfo(`<h2>${esc(titulo)}</h2>`, sobre, `Sobre ${titulo}`)}${acaoHtml || ''}</div>` : ''}${corpoHtml || ''}</section>`;
  /* luz:true faz dele a área de cor da tela: uma só, para o que mais importa */
  const widget = ({ titulo, tam = '', acaoHtml, corpoHtml, id, luz } = {}) => `<section class="${junta('n-widget', tam, luz && 'luz')}"${id ? ` id="${id}"` : ''}><header><h2>${esc(titulo)}</h2>${acaoHtml || ''}</header><div class="n-widget-corpo">${corpoHtml || ''}</div></section>`;
  /* item: { href | onclick, iconeHtml (retrato ou ícone), titulo, detalhe, fimHtml, atual, quebra } */
  const item = ({ href, onclick, iconeHtml, titulo, tituloHtml, detalhe, detalheHtml, fimHtml, atual, quebra, classe, dados } = {}) => {
    const acoes = /<(a|button)\b/.test(fimHtml || ''), marca = href && !acoes ? 'a' : onclick && !acoes ? 'button' : 'div';
    const alvo = marca === 'a' ? ` href="${esc(href)}"` : marca === 'button' ? ` type="button" onclick="${esc(onclick)}"` : '';
    const t = tituloHtml || esc(titulo);
    const nome = marca !== 'div' || (!href && !onclick) ? t : href ? `<a class="n-cobre" href="${esc(href)}">${t}</a>` : `<button type="button" class="n-cobre" onclick="${esc(onclick)}">${t}</button>`;
    return `<${marca} class="${junta('n-item', (href || onclick) && 'clica', quebra && 'quebra', classe)}"${alvo}${atual ? ' aria-current="true"' : ''}${attrs(dados)}>${iconeHtml || ''}<span class="n-item-tx"><b>${nome}</b>${detalheHtml || detalhe ? `<small>${detalheHtml || esc(detalhe)}</small>` : ''}</span>${fimHtml ? `<span class="n-item-fim">${fimHtml}</span>` : ''}</${marca}>`; };
  const lista = (itens, seVazio) => itens?.length ? `<div class="n-lista">${itens.join('')}</div>` : (seVazio || '');
  const vazio = ({ titulo, texto, acaoHtml } = {}) => `<div class="n-vazio">${titulo ? `<b>${esc(titulo)}</b>` : ''}${texto ? `<p>${esc(texto)}</p>` : ''}${acaoHtml ? `<div class="n-acoes">${acaoHtml}</div>` : ''}</div>`;
  const nota = (tipo, corpoHtml) => `<div class="${junta('n-nota', tipo)}"${tipo === 'erro' ? ' role="alert"' : ''}>${corpoHtml}</div>`;
  /* número: [valor, rótulo, { un, sub, peHtml, href }]. un vem ao lado, em cinza; peHtml é a forma do dado (UI.riscos, UI.partes) */
  const metricas = l => `<div class="n-metricas">${l.map(([v, r, o = {}]) => { const m = o.href ? 'a' : 'div'; return `<${m} class="n-metrica"${o.href ? ` href="${esc(o.href)}"` : ''}><b>${esc(v)}${o.un ? ` <i>${esc(o.un)}</i>` : ''}</b><span>${esc(r)}</span>${o.sub ? `<small>${esc(o.sub)}</small>` : ''}${o.peHtml ? `<div class="n-pe">${o.peHtml}</div>` : ''}</${m}>`; }).join('')}</div>`;
  /* partes de um todo: [[quantidade, tom, nome]]. tom: '', 'ok', 'atencao', 'erro', 'info', 'fraco', 'falta' (hachurado) */
  const partes = (l, rotulo) => `<div class="n-partes" role="img" aria-label="${esc(rotulo || l.filter(p => p[0]).map(([n, , t]) => `${n} ${t || ''}`.trim()).join(', '))}">${l.filter(([n]) => n > 0).map(([n, tom]) => `<i class="${tom || ''}" style="--p:${n}"></i>`).join('')}</div>`;
  /* série miúda: um risco por ponto, o último (ou o de índice "on") em destaque */
  const riscos = (v, { on = v.length - 1, rotulo, largo } = {}) => { const mx = Math.max(1, ...v); return `<div class="${junta('n-riscos', largo && 'largo')}" role="img" aria-label="${esc(rotulo || v.join(', '))}">${v.map((x, i) => `<i${i === on ? ' class="on"' : ''} style="--v:${Math.round(x / mx * 100)}%"></i>`).join('')}</div>`; };
  const feito = ({ titulo, texto, textoHtml, acaoHtml, corpoHtml, id } = {}) => `<section class="n-feito"${id ? ` id="${id}"` : ''}><div class="n-feito-marca">${ic('visto')}</div><h1 tabindex="-1">${esc(titulo)}</h1>${textoHtml || texto ? `<p>${textoHtml || esc(texto)}</p>` : ''}${corpoHtml || ''}${acaoHtml ? `<div class="n-acoes">${acaoHtml}</div>` : ''}</section>`;
  /* o quadro de um ícone leva a cor do assunto: uma família por assunto, sempre a mesma */
  const TOM_DE = { agenda:'ion', evento:'ion', calendario:'ion', atividades:'retina', tarefa:'retina', quadro:'retina', checklist:'retina', pedido:'cortex', pedidos:'cortex', caixa:'cortex', visto:'cortex', assinatura:'cortex', atendimento:'cortex',
    pessoa:'neuron', pessoas:'neuron', cracha:'neuron', organograma:'neuron', presenca:'neuron', rosto:'neuron', acessos:'nexo', chave:'nexo', sistema:'nexo', escudo:'nexo', cadeado:'nexo', conta:'nexo', senha:'lumen', cofre:'lumen',
    treinamento:'dendrito', capelo:'dendrito', certificado:'dendrito', documento:'glia', documentos:'glia', pasta:'glia', relatorio:'glia', livro:'glia', anexo:'glia', formulario:'glia', patrimonio:'ritmo', etiqueta:'ritmo', eletrodo:'ritmo', bancada:'ritmo', labbio:'ritmo', recursos:'ritmo',
    projetos:'ion', alvo:'ion', marco:'ion', publicacao:'plexo', megafone:'plexo', camera:'plexo', galeria:'plexo', video:'plexo', studio:'plexo', marca:'plexo', agente:'iris', selecao:'iris', codigo:'iris', ramo:'iris', relogio:'lumen', dinheiro:'neuron', alerta:'impulso', gestao:'glia' };
  const tomDe = nome => TOM_DE[nome] || '';
  const quadro = (nome, { tom, classe } = {}) => { const t = tom ?? tomDe(nome); return `<span class="${junta('n-quadro', t && 'tom-' + t, classe)}">${ic(nome)}</span>`; };
  const pares = l => `<dl class="n-pares">${l.filter(Boolean).filter(([, v]) => v != null && v !== '').map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  const indice = l => `<div class="n-indice">${l.map(x => `<a href="${esc(x.href)}"${x.fora ? ' target="_blank" rel="noopener"' : ''}><b>${esc(x.titulo)}</b>${x.detalhe ? `<small>${esc(x.detalhe)}</small>` : ''}${ic(x.fora ? 'abrir-fora' : 'ir')}</a>`).join('')}</div>`;
  const esqueleto = (n = 4) => `<div class="n-lista" aria-hidden="true">${Array.from({ length:n }, (_, i) => `<div class="n-item"><span class="n-esq" style="width:36px;height:36px;border-radius:12px"></span><span class="n-item-tx"><span class="n-esq" style="width:${[52, 38, 61, 45][i % 4]}%"></span></span></div>`).join('')}</div>`;

  /* seções: [chave, rótulo, href, contagem] */
  const secoes = (l, atual, rotulo) => `<nav class="n-secoes" aria-label="${esc(rotulo || 'Seções')}">${l.filter(Boolean).map(([k, t, h, n]) => `<a href="${esc(h)}"${k === atual ? ' aria-current="page"' : ''}>${esc(t)}${n ? ` <span class="n">${esc(n)}</span>` : ''}</a>`).join('')}</nav>`;
  /* recorte: [valor, rótulo]; aoMudar recebe o valor */
  const recorte = (l, atual, aoMudar, rotulo) => `<div class="n-recorte" role="group" aria-label="${esc(rotulo || 'Mostrar')}">${l.map(([v, t]) => `<button type="button" aria-pressed="${v === atual}" onclick="${esc(`${aoMudar}('${v}')`)}">${esc(t)}</button>`).join('')}</div>`;

  /* ---------- formulário ---------- */
  const campo = ({ id, rotulo, tipo = 'text', valor, exemplo, ajuda, info:sobre, opcional, opcoes, controleHtml, linhas, extra } = {}) => {
    const aj = ajuda ? `${id}-aj` : null, at = attrs({ id, name:id, placeholder:exemplo, 'aria-describedby':junta(aj, `${id}-er`), ...extra });
    const c = controleHtml || (opcoes ? `<select${at}>${opcoes.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}"${String(v) === String(valor ?? '') ? ' selected' : ''}>${esc(t)}</option>`; }).join('')}</select>`
      : linhas ? `<textarea rows="${linhas}"${at}>${esc(valor)}</textarea>` : `<input type="${tipo}" value="${esc(valor)}"${at}>`);
    return `<div class="fld">${comInfo(`<label for="${id}">${esc(rotulo)}${opcional ? ' <span class="n-opcional">opcional</span>' : ''}</label>`, sobre, `Sobre ${rotulo}`)}${c}${ajuda ? `<p class="n-ajuda" id="${aj}">${esc(ajuda)}</p>` : ''}<p class="n-erro" id="${id}-er"></p></div>`; };
  /* opcoes: [{valor, nome, detalhe, fim, desligada}] */
  const opcoes = ({ nome, rotulo, info:sobre, itens, valor, aoMudar } = {}) => `<fieldset class="fld" style="border:0"><legend class="n-rot" style="margin-bottom:6px">${esc(rotulo)}${info(sobre, `Sobre ${rotulo}`)}</legend><div class="n-opcoes">${itens.map(o => `<label class="n-opcao"><input type="radio" name="${esc(nome)}" value="${esc(o.valor)}"${o.valor === valor ? ' checked' : ''}${o.desligada ? ' disabled' : ''}${aoMudar ? ` onchange="${esc(aoMudar)}"` : ''}><b>${esc(o.nome)}</b>${o.fim ? `<span class="n-fim">${esc(o.fim)}</span>` : ''}${o.detalhe ? `<small>${esc(o.detalhe)}</small>` : ''}</label>`).join('')}</div></fieldset>`;
  /* varias:true marca quantas quiser, e só aí o canto vira pílula; valor passa a ser uma lista */
  const escolhas = ({ nome, itens, valor, aoMudar, varias, rotulo } = {}) => `<div class="${junta('n-escolhas', varias && 'varias')}" role="${varias ? 'group' : 'radiogroup'}"${rotulo ? ` aria-label="${esc(rotulo)}"` : ''}>${itens.map(([v, t]) => `<label class="n-escolha"><input type="${varias ? 'checkbox' : 'radio'}" name="${esc(nome)}" value="${esc(v)}"${(varias ? (valor || []).map(String).includes(String(v)) : String(v) === String(valor)) ? ' checked' : ''}${aoMudar ? ` onchange="${esc(aoMudar)}"` : ''}>${esc(t)}</label>`).join('')}</div>`;
  /* erro num campo: mostra, liga por aria e leva o foco. Sem texto, limpa. */
  const erroNoCampo = (id, texto, focar = true) => { const c = document.getElementById(id), e = document.getElementById(`${id}-er`); if (e) e.textContent = texto || '';
    if (c) { texto ? c.setAttribute('aria-invalid', 'true') : c.removeAttribute('aria-invalid'); if (texto && focar) c.focus(); } return !texto; };

  /* ---------- as etapas de uma solicitação ----------
     etapas: [{ nome, situacao:'feito'|'agora'|'falta'|'parou', pessoa, texto }] */
  const caminho = (etapas, rotulo) => `<ol class="n-caminho" aria-label="${esc(rotulo || 'Etapas da solicitação')}">${etapas.map(e => `<li class="${e.situacao}"${e.situacao === 'agora' ? ' aria-current="step"' : ''}><span class="n-etapa"><b title="${esc(e.nome)}">${esc(e.nome)}</b><span class="sr">${{ feito:'concluída', agora:'em andamento', falta:'ainda não começou', parou:'interrompida' }[e.situacao]}</span>${e.situacao === 'feito' ? ic('visto') : e.situacao === 'parou' ? ic('fechar') : ''}</span>${e.texto || e.pessoa ? `<div class="n-etapa-d">${e.pessoa ? pessoa(e.pessoa, e.texto || false, 'p') : `<span>${esc(e.texto)}</span>`}</div>` : ''}</li>`).join('')}</ol>`;
  /* eventos: [{ autor, texto (html), quando, fala, icone }] */
  const tempo = l => `<ol class="n-tempo">${l.map(e => `<li>${e.autor ? retrato(e.autor) : `<span class="n-marco">${ic(e.icone || 'registro')}</span>`}<div><p>${e.textoHtml || esc(e.texto)} <time datetime="${esc(e.quando)}">${esc(quando(e.quando))}</time></p>${e.fala ? `<div class="fala">${esc(e.fala)}</div>` : ''}</div></li>`).join('')}</ol>`;

  /* ---------- o dia em riscos ----------
     Um risco a cada quarto de hora. eventos: [{ inicio, fim, titulo, href }]; de/ate em horas */
  const diaRiscos = ({ eventos = [], de = 8, ate = 18, agora = new Date() } = {}) => {
    const h = d => d.getHours() + d.getMinutes() / 60, evs = eventos.map(e => ({ ...e, i:data(e.inicio), f:data(e.fim) })).filter(e => e.i).sort((a, b) => a.i - b.i)
      .map(e => { const a = h(e.i), b = e.f && e.f > e.i ? (e.f.getDate() !== e.i.getDate() ? 24 : h(e.f)) : a + 1; return { ...e, a, b }; });
    evs.forEach(e => { de = Math.min(de, Math.floor(e.a)); ate = Math.max(ate, Math.min(24, Math.ceil(e.b))); });
    const n = (ate - de) * 4, q = v => Math.max(0, Math.min(n, Math.round((v - de) * 4))), hj = h(agora), x = v => (v - de) / (ate - de) * 100, dentro = hj >= de && hj <= ate;
    evs.forEach(e => { e.x = Math.min(q(e.a), n - 1); e.y = Math.max(q(e.b), e.x + 1); });
    const passo = ate - de > 12 ? 3 : 2, marcas = []; for (let k = de; k <= ate; k += passo) marcas.push(k);
    return `<div class="n-dia"><div class="n-dia-g" style="--n:${n}" role="list" aria-label="Compromissos de hoje">${Array.from({ length:n }, (_, k) => { const e = evs.find(e => k >= e.x && k < e.y);
        return `<i class="${junta(e && 'on', e && k === e.x && 'abre', e && e.a <= hj && e.b > hj && 'vivo', de + k / 4 < hj - .2 && 'ido')}" style="grid-column:${k + 1}" aria-hidden="true"></i>`; }).join('')}
      ${evs.map(e => `<a role="listitem" class="n-dia-ev" href="${esc(e.href || '#/agenda')}" style="grid-column:${e.x + 1}/${e.y + 1}" data-dica="${esc(hora(e.i) + ' ' + e.titulo)}" aria-label="${esc(`${hora(e.i)}${e.f ? ' às ' + hora(e.f) : ''}, ${e.titulo}`)}"></a>`).join('')}
      ${dentro ? `<span class="${junta('n-dia-agora', x(hj) > 88 && 'fim')}" style="left:${x(hj).toFixed(2)}%" aria-hidden="true"><span>${esc(hora(agora))}</span></span>` : ''}</div>
      <div class="n-dia-hs" aria-hidden="true">${marcas.map(k => `<span style="left:${x(k)}%">${k} h</span>`).join('')}</div></div>`; };

  /* ============================================================
     Comportamento
     ============================================================ */
  const doc = raiz.document;
  /* ao abrir, o navegador foca o primeiro botão que acha: se for o (i) do título, a dica abre sozinha. O foco vai ao que vem depois dele */
  function focoNaJanela(d) {
    if (!doc.activeElement?.matches?.('.n-info')) return;
    const l = [...d.querySelectorAll('input:not([type=hidden]),select,textarea,button:not(.n-info),a[href],[tabindex="0"]')].find(e => !e.disabled && e.offsetParent !== null);
    if (l) l.focus({ preventScroll:true }); else { d.tabIndex = -1; d.focus({ preventScroll:true }); }
  }
  /* <dialog> nativo. O navegador prende o foco e o devolve ao fechar. */
  function camada(classe, conteudo, { persistente, rotulo, aoFechar } = {}) {
    const d = doc.createElement('dialog'); d.className = classe; d.innerHTML = conteudo;
    const t = d.querySelector('h1,h2,h3'); if (rotulo) d.setAttribute('aria-label', rotulo); else if (t) { t.id ||= 'n-t-' + Math.random().toString(36).slice(2, 8); d.setAttribute('aria-labelledby', t.id); }
    d.addEventListener('close', () => { d.remove(); aoFechar?.(d.returnValue); });
    d.addEventListener('cancel', e => { if (persistente) e.preventDefault(); });
    let baixou = false; d.addEventListener('pointerdown', e => { baixou = e.target === d; });
    d.addEventListener('click', e => { if (e.target.closest?.('[data-fecha]')) return d.close(e.target.closest('[data-fecha]').dataset.fecha);
      if (e.target === d && baixou && !persistente) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); } });
    doc.body.append(d); d.showModal(); focoNaJanela(d); return d;
  }
  const janela = (conteudo, op = {}) => camada(junta('n-janela', op.tamanho), conteudo, op);
  const folha = ({ titulo, subtitulo, corpoHtml, peHtml, larga, ...op } = {}) => camada(junta('n-folha', larga && 'larga'),
    `<div class="n-folha-topo"><div><h2>${esc(titulo)}</h2>${subtitulo ? `<p class="n-ajuda">${esc(subtitulo)}</p>` : ''}</div><button type="button" class="n-bic" data-fecha="" aria-label="Fechar">${ic('fechar')}</button></div>
     <div class="n-folha-corpo">${corpoHtml || ''}</div>${peHtml ? `<div class="n-folha-pe">${peHtml}</div>` : ''}`, op);
  /* pergunta e espera. confirma:true usa o Synapse; perigo:true, o vermelho */
  const perguntar = ({ titulo, texto, textoHtml, botao = 'Confirmar', cancelar = 'Cancelar', confirma, perigo, campoTexto, obrigatorio } = {}) => new Promise(ok => {
    const d = janela(`<h3>${esc(titulo)}</h3>${textoHtml || texto ? `<p>${textoHtml || esc(texto)}</p>` : ''}${campoTexto ? `<div style="margin-top:20px">${campo({ id:'n-perg', rotulo:campoTexto, linhas:3, opcional:!obrigatorio })}</div>` : ''}
      <div class="n-acoes"><button type="button" class="btn" data-fecha="">${esc(cancelar)}</button><button type="button" class="${junta('btn', confirma ? 'confirma' : perigo ? 'perigo solid' : 'solid')}" id="n-perg-ok">${esc(botao)}</button></div>`,
      { tamanho:'pequena', aoFechar:v => ok(v === 'sim' ? (campoTexto ? { texto:d.valorDigitado } : true) : false) });
    d.querySelector('#n-perg-ok').onclick = () => { const c = d.querySelector('#n-perg'); if (c && obrigatorio && c.value.trim().length < 3) return erroNoCampo('n-perg', 'Escreva o motivo: a pessoa vai ler.'); d.valorDigitado = c?.value.trim(); d.close('sim'); }; });

  /* menu preso a um botão. itens: [{ texto, icone, detalhe, fazer|href, perigo, marcado } | '-' | { titulo }
     | { eu:pessoa, detalhe, seloHtml } | { linha:'Aparência', opcoes:[[valor, rótulo]], valor, aoMudar }] */
  function menu(bt, itens, { rotulo = 'Ações' } = {}) {
    const antigo = doc.getElementById('n-menu-aberto'); if (antigo) { const mesmo = antigo._bt === bt; antigo.hidePopover(); if (mesmo) return; }
    const m = doc.createElement('div'); m.id = 'n-menu-aberto'; m.className = 'n-menu'; m.popover = 'auto'; m._bt = bt; m.setAttribute('role', 'menu'); m.setAttribute('aria-label', rotulo);
    m.innerHTML = itens.map((i, n) => i === '-' ? '<hr>' : i.eu ? `<div class="n-menu-eu">${retrato(i.eu)}<span><b>${esc(i.eu.nome)}</b><small>${esc(i.detalhe)}</small></span>${i.seloHtml || ''}</div>`
      : i.linha ? `<div class="n-menu-linha" role="group" aria-label="${esc(i.linha)}"><span>${esc(i.linha)}</span><span class="n-recorte">${i.opcoes.map(([v, t]) => `<button type="button" role="menuitemradio" aria-checked="${v === i.valor}" aria-pressed="${v === i.valor}" tabindex="-1" data-linha="${n}" data-v="${esc(v)}">${esc(t)}</button>`).join('')}</span></div>`
      : i.titulo ? `<p class="tit">${esc(i.titulo)}</p>` : `<${i.href ? `a href="${esc(i.href)}"${i.fora ? ' target="_blank" rel="noopener"' : ''}` : 'button type="button"'} role="${i.marcado != null ? 'menuitemradio' : 'menuitem'}"${i.marcado != null ? ` aria-checked="${!!i.marcado}"` : ''} tabindex="-1" data-n="${n}" class="${i.perigo ? 'perigo' : ''}">${i.imagem ? `<img src="${esc(i.imagem)}" width="20" height="20" alt="">` : i.icone ? ic(i.icone) : ''}<span>${esc(i.texto)}${i.detalhe ? `<small>${esc(i.detalhe)}</small>` : ''}</span>${i.marcado ? `<span class="atalho">${ic('visto', 'p')}</span>` : i.atalho ? `<span class="atalho">${esc(i.atalho)}</span>` : ''}</${i.href ? 'a' : 'button'}>`).join('');
    /* dentro de uma janela aberta, o menu precisa nascer nela para ficar por cima e ser alcançado */
    (bt.closest('dialog') || doc.body).append(m); m.showPopover(); bt.setAttribute('aria-expanded', 'true');
    const r = bt.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight, V = raiz.innerWidth, H = raiz.innerHeight;
    m.style.left = Math.max(8, Math.min(r.left + w > V - 8 ? r.right - w : r.left, V - w - 8)) + 'px';
    m.style.top = (r.bottom + h + 6 > H && r.top - h - 6 > 0 ? r.top - h - 6 : Math.min(r.bottom + 6, H - h - 8)) + 'px';
    const els = [...m.querySelectorAll('[role^=menuitem]')]; (els.find(e => e.getAttribute('aria-checked') === 'true' && e.dataset.n) || els[0])?.focus({ preventScroll:true });
    let digitado = '', limpa;
    m.addEventListener('keydown', e => { const i = els.indexOf(doc.activeElement), vai = n => { e.preventDefault(); els[(n + els.length) % els.length]?.focus(); };
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') vai(i + 1); else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') vai(i - 1); else if (e.key === 'Home') vai(0); else if (e.key === 'End') vai(els.length - 1); else if (e.key === 'Tab') m.hidePopover();
      else if (e.key.length === 1 && e.key !== ' ') { digitado += e.key.toLowerCase(); clearTimeout(limpa); limpa = setTimeout(() => digitado = '', 600); els.find(x => x.textContent.trim().toLowerCase().startsWith(digitado))?.focus(); } });
    m.addEventListener('click', e => { const l = e.target.closest('[data-linha]'); if (l) { l.parentNode.querySelectorAll('button').forEach(b => { b.setAttribute('aria-checked', b === l); b.setAttribute('aria-pressed', b === l); }); return itens[+l.dataset.linha].aoMudar(l.dataset.v); }
      const el = e.target.closest('[data-n]'); if (!el) return; const it = itens[+el.dataset.n]; m.hidePopover(); it.fazer?.(); });
    m.addEventListener('toggle', e => { if (e.newState === 'closed') { bt.setAttribute('aria-expanded', 'false'); const devolver = m.contains(doc.activeElement) || doc.activeElement === doc.body; m.remove(); if (devolver) bt.focus({ preventScroll:true }); } });
    return m;
  }

  /* dica: qualquer elemento com data-dica. Aparece com o mouse e com o foco. */
  let dicaEl, dicaT, dicaFixa;
  const tirarDica = () => { clearTimeout(dicaT); dicaEl?.remove(); dicaEl = null; dicaFixa?.setAttribute('aria-expanded', 'false'); dicaFixa = null; doc.querySelector('.n-info[aria-describedby="n-dica"]')?.removeAttribute('aria-describedby'); };
  function porDica(el, espera) { tirarDica(); dicaT = setTimeout(() => { if (!el.isConnected) return; dicaEl = doc.createElement('div'); dicaEl.className = 'n-dica'; dicaEl.id = 'n-dica'; if (el.matches('.n-info')) el.setAttribute('aria-describedby', 'n-dica'); dicaEl.setAttribute('role', 'tooltip'); dicaEl.textContent = el.dataset.dica; dicaEl.popover = 'manual'; (el.closest('dialog') || doc.body).append(dicaEl); dicaEl.showPopover?.();
    const r = el.getBoundingClientRect(), d = dicaEl.getBoundingClientRect(), lado = el.dataset.dicaLado === 'direita';
    dicaEl.style.left = (lado ? r.right + 10 : Math.max(8, Math.min(r.left + r.width / 2 - d.width / 2, raiz.innerWidth - d.width - 8))) + 'px';
    dicaEl.style.top = (lado ? r.top + r.height / 2 - d.height / 2 : r.top - d.height - 8 > 0 ? r.top - d.height - 8 : r.bottom + 8) + 'px'; }, espera); }
  if (doc) {
    doc.addEventListener('pointerover', e => { if (e.pointerType === 'touch' || dicaFixa) return; const el = e.target.closest?.('[data-dica]'); if (el) porDica(el, el.matches('.n-info') ? 120 : 350); });
    doc.addEventListener('pointerout', e => { if (!dicaFixa && e.target.closest?.('[data-dica]')) tirarDica(); });
    doc.addEventListener('focusin', e => { const el = e.target.closest?.('[data-dica]'); if (el === dicaFixa && el) return; if (el && el.matches(':focus-visible')) porDica(el, 0); else tirarDica(); });
    doc.addEventListener('pointerdown', e => { if (!e.target.closest?.('.n-info')) tirarDica(); }); doc.addEventListener('scroll', tirarDica, { passive:true, capture:true });
    doc.addEventListener('keydown', e => { if (e.key !== 'Escape' || !dicaEl) return; if (dicaFixa || doc.activeElement?.matches('.n-info')) { e.preventDefault(); e.stopPropagation(); } tirarDica(); }, true);
    /* o (i) fica aberto ao clicar ou tocar, e fecha com outro clique, Esc ou a rolagem. Dentro de um rótulo ou de um cartão que se abre, não aciona o que está em volta. */
    doc.addEventListener('click', e => { const el = e.target.closest?.('.n-info'); if (!el) return; e.preventDefault(); e.stopPropagation(); if (dicaFixa === el) return tirarDica(); porDica(el, 0); dicaFixa = el; el.setAttribute('aria-expanded', 'true'); }, true);
  }

  /* recado que passa. acao: { rotulo, fazer } */
  function recado(texto, { erro, acao, tempo:t } = {}) {
    let c = doc.getElementById('toast'); if (!c) { c = doc.createElement('div'); c.id = 'toast'; doc.body.append(c); }
    if (!c.hasAttribute('role')) { c.setAttribute('role', 'status'); c.setAttribute('aria-live', 'polite'); }
    /* por cima de uma janela aberta: vira popover, que vai para a camada do topo */
    if (doc.querySelector('dialog[open]') && c.showPopover) { c.popover = 'manual'; try { c.hidePopover(); } catch (_) {} c.showPopover(); }
    const r = doc.createElement('div'); r.className = junta('toast', erro && 'err'); const s = doc.createElement('span'); s.textContent = texto; r.append(s);
    if (acao) { const b = doc.createElement('button'); b.type = 'button'; b.className = 'toast-acao'; b.textContent = acao.rotulo; b.onclick = () => { r.remove(); (acao.fazer || acao.fn)(); }; r.append(b); }
    c.append(r); let fim = setTimeout(() => r.remove(), t || (acao || erro ? 8000 : 4500)); r.onpointerenter = () => clearTimeout(fim); r.onpointerleave = () => { fim = setTimeout(() => r.remove(), 2500); }; return r;
  }
  /* botão que trabalha: trava, mostra que está indo e volta */
  const ocupado = async (bt, fn) => { if (!bt) return fn(); bt.setAttribute('aria-busy', 'true'); try { return await fn(); } finally { bt.removeAttribute('aria-busy'); } };

  /* ---------- tema e texto ---------- */
  const TEMA = 'nd.tema', TEXTO = 'nd.texto', BASE = 'nd.base', escuroDoSistema = () => raiz.matchMedia?.('(prefers-color-scheme: dark)').matches;
  const lido = k => { try { return raiz.localStorage.getItem(k); } catch (_) { return null; } }, grava = (k, v) => { try { v ? raiz.localStorage.setItem(k, v) : raiz.localStorage.removeItem(k); } catch (_) {} };
  /* data-tema-fixo no <html>: sistema de um tema só, como a mesa do Broadcast */
  const temaEscolhido = () => doc.documentElement.dataset.temaFixo || lido(TEMA) || 'claro';
  const aplicarTema = () => { const t = temaEscolhido(); const r = doc.documentElement; r.dataset.tema = t === 'sistema' ? (escuroDoSistema() ? 'escuro' : 'claro') : t; const x = lido(TEXTO); x ? r.dataset.texto = x : delete r.dataset.texto; const b = lido(BASE); b ? r.dataset.base = b : delete r.dataset.base; };
  const tema = t => { grava(TEMA, t); aplicarTema(); doc.dispatchEvent(new CustomEvent('nro:tema', { detail:t })); };
  const texto = t => { grava(TEXTO, t === 'archivo' ? t : null); aplicarTema(); };
  const base = b => { grava(BASE, b === 'medula' ? b : null); aplicarTema(); };
  if (doc) { aplicarTema(); raiz.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', aplicarTema); raiz.addEventListener?.('storage', e => { if ([TEMA, TEXTO, BASE].includes(e.key)) aplicarTema(); }); }

  raiz.UI = Object.assign(raiz.UI || {}, { esc, ic, info, estado, quadro, tomDe, iniciais, retrato, pessoa, pessoas, data, hora, dataCurta, quando, prazo, horas, cab, secao, widget, item, lista, vazio, nota, metricas, partes, riscos, feito, pares, indice, esqueleto, secoes, recorte, campo, opcoes, escolhas, erroNoCampo, caminho, tempo, dia:diaRiscos });
  raiz.NRO = Object.assign(raiz.NRO || {}, { janela, folha, focoNaJanela, perguntar, menu, recado, ocupado, tema, texto, base, temaEscolhido, aplicarTema });
})(typeof window !== 'undefined' ? window : globalThis);
