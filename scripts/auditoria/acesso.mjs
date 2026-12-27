#!/usr/bin/env node
/* ============================================================
   acesso.mjs · acessibilidade, medida na tela aberta (WCAG 2.2 AA)

   Abre cada rota em Papel e Noite, em 1440 e 390 px, com os dados de
   demonstração, e roda o axe-core. Depois confere o que o axe não vê:
   janela que prende e devolve o foco, ordem e marca do foco, tamanho do
   alvo, zoom, texto a 200%, 320 px e menos movimento.

   Uso, da raiz do brand:
     node scripts/auditoria/acesso.mjs --app membro
     node scripts/auditoria/acesso.mjs --app membro --todas        todas as telas, e não só as principais
     node scripts/auditoria/acesso.mjs --app membro --rotas /,/agenda --tema noite
     node scripts/auditoria/acesso.mjs --app projects --base ultima
   Opções: --json, --url http://localhost:8765 (um servidor no ar), --raiz <pasta>,
           --largura celular, --paginas 3 (ao mesmo tempo),
           --capturas <pasta> (uma imagem por tela).
   Sai 1 quando há falha que impede ou que se corrige.
   ============================================================ */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { argumentos, lista, sair, lerApp, lerBase, cabecalhoDoRelatorio, contar, br, plural, terminar, ROTULO } from './comum/base.mjs';
import { abrirNavegador, subir, abrirRota, abrirCamada, assentar, emParalelo, axe, axePt, contrasteNosPontos } from './comum/navegador.mjs';
import * as pagina from './comum/na-pagina.mjs';

/* codigo: [grupo, gravidade, o que é, como corrigir] */
export const VERIFICACOES = {
  A00: ['Funciona', 'impede', 'a tela não abriu ou deu erro', 'veja o erro do console na lista'],
  A01: ['Contraste', 'impede', 'texto com pouco contraste', 'use --tinta, --tinta-2 ou --tinta-3: passam em todos os fundos da biblioteca'],
  A15: ['Contraste', 'impede', 'texto que some sobre a pintura ou a luz', 'suba --pintura-texto (1 ou 2) ou clareie a letra; em .luz use os tons dela'],
  A02: ['Nome e papel', 'impede', 'elemento sem nome ou com papel errado', 'rótulo à vista no campo, aria-label no botão que é só ícone'],
  A03: ['Teclado', 'impede', 'janela não recebe ou não prende o foco', 'use NRO.janela(): o <dialog> do navegador cuida disso'],
  A04: ['Teclado', 'corrigir', 'janela não fecha com Esc ou não devolve o foco', 'use NRO.janela() e abra a partir do botão'],
  A05: ['Teclado', 'impede', 'foco sem marca visível', 'não tire o outline; a biblioteca já desenha 2 px em tinta'],
  A06: ['Teclado', 'corrigir', 'foco em algo escondido ou coberto', 'tire da ordem o que não se vê (hidden ou inert)'],
  A07: ['Teclado', 'sugestao', 'foco volta para trás na tela', 'ponha o HTML na ordem em que se lê'],
  A08: ['Toque', 'corrigir', 'alvo menor que 44 px no celular', 'aumente a área, não o desenho: padding ou min-height: var(--alvo)'],
  A09: ['Toque', 'sugestao', 'alvo menor que 32 px no computador', 'use o tamanho padrão do bloco'],
  A10: ['Ampliar', 'impede', 'a página não deixa ampliar', 'tire user-scalable=no e maximum-scale da meta viewport'],
  A11: ['Ampliar', 'corrigir', 'texto cortado a 200%', 'min-height no lugar de height, e deixe quebrar a linha'],
  A12: ['Ampliar', 'corrigir', 'a página rola de lado', 'deixe quebrar; tabela larga rola dentro de .n-rola'],
  A13: ['Movimento', 'corrigir', 'movimento com "menos movimento" ligado', 'ponha a animação em @media (prefers-reduced-motion:no-preference)'],
  A14: ['Nome e papel', 'corrigir', 'o título da aba não diz a tela', 'troque document.title a cada rota: "Cofre | SOMA"'],
};
/* o nome não repete o que está escrito: atrapalha quem comanda por voz, não impede o uso */
const MAIS_LEVE = new Set(['label-content-name-mismatch']);
const DO_AXE = { minor: 'sugestao', moderate: 'corrigir', serious: 'impede', critical: 'impede' };
const AXE_OPCOES = { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'], resultTypes: ['violations'], rules: { 'target-size': { enabled: true }, 'meta-viewport': { enabled: false } } };

/** As telas a abrir: as pedidas, todas (--todas) ou as principais, que cabem em um minuto. */
export function rotasDe(app, { todas: tudo, rotas } = {}) {
  const todas = app.rotas.rotas;
  if (rotas?.length) return rotas.map(r => todas.find(x => x.rota === r) || { rota: r });
  return tudo ? todas : todas.filter(r => r.principal);
}

export async function auditarAcesso(app, op = {}) {
  const rotas = rotasDe(app, op), { temas, larguras } = app.rotas, axeJs = axe(), pt = axePt();
  const vistas = Object.entries(larguras).filter(([k]) => !op.largura || k === op.largura).flatMap(([vista, [w, h]]) => Object.keys(temas).filter(t => !op.tema || t === op.tema).map(tema => ({ vista, w, h, tema })));
  /* sem --todas, o celular fica no primeiro tema: cabe em um minuto, e o contraste do segundo é conferido no computador */
  if (!op.todas && !op.tema && !op.largura) for (let i = vistas.length; i--;) if (vistas[i].w < 700 && vistas[i].tema !== Object.keys(temas)[0]) vistas.splice(i, 1);
  const vivo = await subir(app, { url: op.url }), nav = await abrirNavegador();
  let semDesenho = 0; const achados = [], telas = [], titulos = new Map(), logins = new Set(), primeiroTema = Object.keys(temas).find(t => !op.tema || t === op.tema);
  /* o que a tela tem licença para fazer, com o motivo na ficha: sai da conta e fica escrito no relatório */
  const licenca = new Map(app.rotas.rotas.map(r => [r.rota, r.aceitos || {}])), aceitos = new Map();
  const por = (codigo, onde, x = {}) => {
    const motivo = licenca.get(onde.rota)?.[codigo];
    if (typeof motivo === 'string' && motivo.trim()) return void aceitos.set(`${codigo}|${onde.rota}`, { codigo, rota: onde.rota, motivo });
    achados.push({ codigo, gravidade: x.gravidade || VERIFICACOES[codigo][1], rota: onde.rota, vista: onde.vista, tema: onde.tema, regra: x.regra || null, alvo: x.alvo || null, n: x.n || 1, detalhe: x.detalhe || null });
  };

  const medir = async ({ rota, vista, w, h, tema }) => {
    const onde = { rota, vista, tema }, celular = w < 700;
    let ctx;
    try {
      const a = await abrirRota(nav, app, vivo, { rota, tema: temas[tema], largura: w, altura: h, toque: celular }); ctx = a.ctx;
      const { p, erros } = a;
      await assentar(p); await p.evaluate(pagina.instalar);
      let s = await p.evaluate(pagina.saude);
      /* vazia pode ser só a primeira resposta do servidor que ainda não chegou */
      if (!s.quebrou && s.texto < 20) { await p.waitForFunction(() => document.body.innerText.trim().length >= 20, null, { timeout: 5000 }).catch(() => {}); await assentar(p); s = await p.evaluate(pagina.saude); }
      if (op.capturas) await p.screenshot({ path: join(op.capturas, `${app.id}-${vista}-${tema}-${rota.replace(/\W+/g, '_')}.png`) });
      if (s.quebrou || s.texto < 20) por('A00', onde, { detalhe: s.quebrou ? s.h1 : 'a tela ficou vazia' });
      if (s.login) logins.add(rota);
      for (const e of new Set(erros)) por('A00', onde, { gravidade: 'corrigir', detalhe: `console: ${e}` });
      if (s.zoomPreso) por('A10', onde, { alvo: 'meta viewport', detalhe: s.zoomPreso });
      if (vista === Object.keys(larguras)[0] && tema === primeiroTema && !s.quebrou) (titulos.get(s.titulo) || titulos.set(s.titulo, []).get(s.titulo)).push(rota);

      await p.evaluate(axeJs); await p.evaluate(`axe.configure({ locale: ${pt} })`);
      const v = await p.evaluate(o => axe.run(document, o).then(r => r.violations.map(v => ({ regra: v.id, impacto: v.impact, ajuda: v.help, nos: v.nodes.map(n => ({ alvo: n.target.flat().join(' '), cor: n.any[0]?.data?.fgColor, fundo: n.any[0]?.data?.bgColor, razao: n.any[0]?.data?.contrastRatio })) }))), AXE_OPCOES);
      for (const x of v) {
        const codigo = x.regra === 'color-contrast' ? 'A01' : x.regra === 'target-size' ? 'A08' : 'A02', pares = {};
        if (codigo === 'A01') for (const n of x.nos) contar(pares, `${n.cor} em ${n.fundo} (${br(n.razao || 0, 2)})`);
        const maior = Object.entries(pares).sort((a, b) => b[1] - a[1])[0];
        por(codigo, onde, { regra: x.regra, gravidade: codigo === 'A08' || MAIS_LEVE.has(x.regra) ? 'corrigir' : DO_AXE[x.impacto], n: x.nos.length, alvo: x.nos[0].alvo.slice(0, 110), detalhe: codigo === 'A01' ? `${maior[0]}${Object.keys(pares).length > 1 ? `, e mais ${Object.keys(pares).length - 1} pares` : ''}` : x.ajuda });
      }

      /* sobre pintura e luz o axe não sabe dizer: mede os pontos da imagem */
      const px = await contrasteNosPontos(p, { passos: (app.rotas.girar?.[rota] && await p.evaluate(app.rotas.girar[rota]).catch(() => [])) || [], instantes: +(op.instantes || 3) }), gp = {}; semDesenho += px.semDesenho;
      for (const x of px.piores) (gp[x.alvo] ??= []).push(x);
      for (const [alvo, l] of Object.entries(gp)) por('A15', onde, { alvo, n: l.length, detalhe: `"${l[0].texto}" em ${l[0].bloco}: ${br(l[0].razao, 2)} para ${br(l[0].minimo, 1)}, sobre ${l[0].fundo}` });

      const lado = await p.evaluate(pagina.rolagemLateral);
      if (lado) por('A12', onde, { alvo: lado.alvo, detalhe: `passa ${lado.sobra} px em ${w} px` });
      if (tema === primeiroTema) {
        const t = await p.evaluate(pagina.alvos, celular ? { minimo: 44, linha: 24 } : { minimo: 32, linha: 24 }), grupos = {};
        for (const x of t) (grupos[x.alvo] ??= []).push(x);
        for (const [alvo, l] of Object.entries(grupos)) por(celular ? 'A08' : 'A09', onde, { regra: celular ? 'alvo-44' : 'alvo-32', alvo, n: l.length, detalhe: `${l[0].w} x ${l[0].h} px${l[0].texto ? `, "${l[0].texto}"` : ''}` });
        for (const x of await p.evaluate(pagina.movimento)) por('A13', onde, { alvo: x.alvo, n: x.n });
      }
      if (!celular) {
        /* o foco: do começo do conteúdo em diante; o menu é conferido uma vez, na primeira rota */
        const doComeco = rota === rotas[0].rota;
        await p.evaluate(pagina.guardarRepouso);
        await p.evaluate(c => { if (c) { document.activeElement?.blur(); return; } const m = document.querySelector('main,#main') || document.body; const t = m.getAttribute('tabindex'); m.tabIndex = -1; m.focus({ preventScroll: true }); if (t === null) m.addEventListener('blur', () => m.removeAttribute('tabindex'), { once: true }); }, doComeco);
        let antes = null, vazios = 0; const sem = {}, ruim = {}, saltos = [];
        for (let i = 0; i < (doComeco ? 70 : 35); i++) {
          await p.keyboard.press('Tab');
          let f = await p.evaluate(pagina.emFoco);
          /* com a máquina ocupada a tela atrasa: o que parece errado é olhado de novo */
          if (f && !f.repetiu && (f.escondido || f.fora || f.coberto || !f.marcou)) { await p.waitForTimeout(250); f = await p.evaluate(pagina.emFoco, true); }
          /* saiu da página e voltou ao começo: não é salto */
          if (!f) { antes = null; if (++vazios > 1) break; continue; }
          if (f.repetiu) break;
          if (f.escondido || f.fora || f.coberto) contar(ruim, `${f.alvo}|${f.escondido ? 'escondido' : f.fora ? 'fora da tela' : 'coberto'}|${f.texto}`);
          else if (!f.marcou) contar(sem, `${f.alvo}|${f.texto}`);
          if (antes && !antes.menu && !f.menu && f.topo + f.alt < antes.topo - 60 && f.esq <= antes.esq + 40) saltos.push(`de "${antes.texto || antes.alvo}" para "${f.texto || f.alvo}"`);
          antes = f;
        }
        for (const [k, n] of Object.entries(sem)) { const [alvo, t] = k.split('|'); por('A05', onde, { alvo, n, detalhe: t && `"${t}"` }); }
        for (const [k, n] of Object.entries(ruim)) { const [alvo, como, t] = k.split('|'); por('A06', onde, { alvo, n, detalhe: `${como}${t ? `, "${t}"` : ''}` }); }
        if (saltos.length) por('A07', onde, { n: saltos.length, detalhe: saltos[0] });
      }
      if (tema === primeiroTema) {
        if (celular) {
          await p.setViewportSize({ width: 320, height: 640 }); await p.waitForTimeout(200);
          const l = await p.evaluate(pagina.rolagemLateral);
          if (l && !lado) por('A12', onde, { regra: '320 px', alvo: l.alvo, detalhe: `passa ${l.sobra} px em 320 px` });
        } else {
          const d = await p.evaluate(pagina.dobrarTexto), g = {};
          for (const x of d.cortes) (g[x.alvo] ??= []).push(x);
          for (const [alvo, l] of Object.entries(g)) por('A11', onde, { alvo, n: l.length, detalhe: `${l[0].como}, "${l[0].texto}"` });
          if (d.rolagem > 2) por('A12', onde, { regra: '200%', alvo: 'página', detalhe: `com o texto a 200%, passa ${d.rolagem} px` });
        }
      }
      telas.push({ ...onde, h1: s.h1 });
    } catch (e) { por('A00', onde, { detalhe: String(e).split('\n')[0].slice(0, 160) }); telas.push({ ...onde, h1: null }); }
    finally { await ctx?.close(); op.aoMedir?.(telas.length, rotas.length * vistas.length); }
  };
  /* a primeira sozinha: enche a memória com as fontes antes de abrir várias */
  const fila = vistas.flatMap(v => rotas.map(r => ({ ...v, rota: r.rota })));
  if (fila.length) await medir(fila.shift());
  await emParalelo(fila, +(op.paginas || 3), medir);

  /* a mesma entrada em quase toda rota: o banco de mentira não deu sessão, e o resto da medida não vale */
  if (rotas.length > 1 && logins.size > rotas.length * .7) por('A00', { rota: [...logins][0], vista: 'todas', tema: 'todos' }, { n: logins.size, detalhe: `só o login, em ${logins.size} de ${rotas.length} telas: falta a sessão em ${app.preparar || 'preparar, no app.json'}` });
  for (const [t, l] of titulos) if (l.length > 1) por('A14', { rota: l[0], vista: 'todas', tema: 'todos' }, { n: l.length, alvo: 'title', detalhe: `"${t}" em ${l.length} telas` });
  /* busca, menus e janelas: em cada tema e largura */
  const janelas = (app.rotas.janelas || []).filter(j => !op.rotas?.length || op.rotas.includes(j.rota)), abertas = [];
  const vezes = janelas.flatMap(j => vistas.map(v => ({ j, v }))), motivos = new Map(janelas.map(j => [j, []]));
  await emParalelo(vezes, +(op.paginas || 3), async ({ j, v }) => { motivos.get(j).push(await conferirCamada(nav, app, vivo, j, { ...v, valor: temas[v.tema], primeiro: v.tema === primeiroTema }, por, axeJs, pt, op)); });
  for (const [j, l] of motivos) { const motivo = l.find(Boolean); abertas.push({ nome: j.nome, rota: j.rota, conferida: !motivo, ...(motivo ? { motivo } : {}) }); }
  await nav.close(); vivo.fechar();
  return { achados, telas, janelas: abertas, semDesenho, aceitos: [...aceitos.values()] };
}

/** Abre a camada pelo teclado e confere: recebe o foco, prende, fecha com Esc e devolve. Devolve o motivo quando não abriu. */
async function conferirCamada(nav, app, vivo, j, v, por, axeJs, pt, op) {
  const onde = { rota: j.rota, vista: v.vista, tema: `${v.tema}, ${j.nome}` }, celular = v.w < 700, D = '[data-aud-janela]';
  const { p, ctx, erros } = await abrirRota(nav, app, vivo, { rota: j.rota, tema: v.valor, largura: v.w, altura: v.h, toque: celular });
  try {
    await assentar(p); await p.evaluate(pagina.instalar);
    const d = await abrirCamada(p, j); if (!d.abriu) return `${d.motivo} (${v.vista})`;
    if (op.capturas) await p.screenshot({ path: join(op.capturas, `${app.id}-${v.vista}-${v.tema}-${j.nome.replace(/\W+/g, '_')}.png`) });
    for (const e of new Set(erros)) por('A00', onde, { gravidade: 'corrigir', detalhe: `console: ${e}` });
    if (!d.dentro) por('A03', onde, { alvo: d.alvo, detalhe: `ao abrir, o foco fica em ${d.foco}` });
    if (!d.nome) por('A02', onde, { gravidade: 'corrigir', regra: 'janela-sem-nome', alvo: d.alvo, detalhe: 'sem aria-label nem aria-labelledby' });
    await p.evaluate(axeJs); await p.evaluate(`axe.configure({ locale: ${pt} })`);
    const r = await p.evaluate(([o, D]) => axe.run(D, o).then(r => r.violations.map(v => ({ regra: v.id, impacto: v.impact, n: v.nodes.length, alvo: v.nodes[0].target.flat().join(' '), ajuda: v.help, cor: v.nodes[0].any[0]?.data }))), [AXE_OPCOES, D]);
    for (const x of r) por(x.regra === 'color-contrast' ? 'A01' : x.regra === 'target-size' ? 'A08' : 'A02', onde, { regra: x.regra, gravidade: x.regra === 'target-size' || MAIS_LEVE.has(x.regra) ? 'corrigir' : DO_AXE[x.impacto], n: x.n, alvo: x.alvo.slice(0, 110), detalhe: x.cor?.fgColor ? `${x.cor.fgColor} em ${x.cor.bgColor} (${br(x.cor.contrastRatio, 2)})` : x.ajuda });
    if (v.primeiro) {
      const g = {}; for (const x of await p.evaluate(pagina.alvos, { minimo: celular ? 44 : 32, linha: 24, dentro: D })) (g[x.alvo] ??= []).push(x);
      for (const [alvo, l] of Object.entries(g)) por(celular ? 'A08' : 'A09', onde, { regra: celular ? 'alvo-44' : 'alvo-32', alvo, n: l.length, detalhe: `${l[0].w} x ${l[0].h} px${l[0].texto ? `, "${l[0].texto}"` : ''}` });
      if (!celular) {
        /* num menu o Tab fecha e devolve o foco: quem anda são as setas */
        const menu = await p.evaluate(D => document.querySelector(D).matches('[role=menu]'), D);
        let fugiu = null;
        for (let i = 0; i < (menu ? 14 : 40) && !fugiu; i++) {
          await p.keyboard.press(menu ? (i < 10 ? 'ArrowDown' : 'ArrowUp') : i < 30 ? 'Tab' : 'Shift+Tab');
          fugiu = await p.evaluate(D => { const a = document.activeElement, d = document.querySelector(D); return !d || !a || a === document.body || d.contains(a) || a.closest('#n-menu-aberto') ? null : __aud.nome(a); }, D);
        }
        if (fugiu) por('A03', onde, { alvo: d.alvo, detalhe: `o foco sai da camada e vai para ${fugiu}` });
        await p.keyboard.press('Escape'); await p.waitForTimeout(400);
        const fim = await p.evaluate(([b, D]) => { const d = document.querySelector(D); return { aberta: !!d && __aud.visivel(d), voltou: document.activeElement === b, foco: __aud.nome(document.activeElement) }; }, [d.dono, D]);
        if (fim.aberta) por('A04', onde, { alvo: d.alvo, detalhe: 'Esc não fecha' });
        else if (!fim.voltou) por('A04', onde, { alvo: d.alvo, detalhe: `ao fechar, o foco vai para ${fim.foco}, e não para o botão que abriu` });
        else {
          await abrirCamada(p, j); const t = await p.evaluate(pagina.dobrarTexto, D), c = {};
          for (const x of t.cortes) (c[x.alvo] ??= []).push(x);
          for (const [alvo, l] of Object.entries(c)) por('A11', onde, { alvo, n: l.length, detalhe: `${l[0].como}, "${l[0].texto}"` });
        }
      }
    }
    return null;
  } catch (e) { return String(e).split('\n')[0].slice(0, 120); }
  finally { await ctx.close(); }
}

/* ---------------- relatório ---------------- */
const chaveDe = a => [a.codigo, a.regra || '', a.rota, a.vista, a.tema].join('|');
export function resumirAcesso(app, r) {
  const chaves = {}, porCodigo = {}, grupos = {};
  for (const a of r.achados) { contar(chaves, chaveDe(a), a.n); contar(porCodigo, a.codigo, a.n); }
  const total = r.telas.length;
  for (const g of new Set(Object.values(VERIFICACOES).map(v => v[0]))) {
    /* a tela falha no grupo se tiver um desvio que não seja sugestão */
    const ruins = new Set(r.achados.filter(a => VERIFICACOES[a.codigo][0] === g && a.gravidade !== 'sugestao').flatMap(a => a.codigo === 'A14' ? Array.from({ length: a.n }, (_, i) => `t${i}`) : [`${a.rota}|${a.vista}|${a.tema}`]));
    /* o que só se mede num tema ou numa largura se compara com as telas em que foi medido */
    const so = { Toque: t => t.vista === 'celular' && t.tema === r.telas[0]?.tema, Ampliar: t => t.tema === r.telas[0]?.tema, Movimento: t => t.tema === r.telas[0]?.tema }[g] || (() => true);
    const medidas = r.telas.filter(so).length, fora = [...ruins].filter(k => !k.includes(', ')).length; /* as camadas entram na lista, não na nota da tela */
    grupos[g] = { nota: medidas ? Math.max(0, Math.round(100 * (1 - Math.min(fora, medidas) / medidas)) / 10) : 10, fora: Math.min(fora, medidas), usos: medidas };
  }
  return { ...cabecalhoDoRelatorio('acesso', app), telas: total, ...(r.semDesenho ? { pinturasSemDesenho: r.semDesenho } : {}), ...(r.aceitos?.length ? { aceitos: r.aceitos } : {}), janelas: r.janelas.map(({ nome, conferida, motivo }) => ({ nome, conferida, ...(motivo ? { motivo } : {}) })), notas: grupos, porCodigo, chaves };
}
/** Junta por código, regra e alvo: em quantas telas aparece e um exemplo. */
export function agrupar(achados) {
  const m = new Map();
  for (const a of achados) {
    const k = [a.codigo, a.regra || '', a.gravidade, /^A0[12]$|A14/.test(a.codigo) ? '' : /^A0[34]$/.test(a.codigo) ? a.detalhe : a.alvo || a.detalhe].join('|');
    const x = m.get(k) || m.set(k, { codigo: a.codigo, regra: a.regra, gravidade: a.gravidade, alvo: a.alvo, detalhe: a.detalhe, n: 0, telas: new Set(), rotas: new Set() }).get(k);
    x.n += a.n; x.telas.add(`${a.rota}|${a.vista}|${a.tema}`); x.rotas.add(a.rota);
  }
  return [...m.values()].map(x => ({ ...x, telas: x.telas.size, rotas: [...x.rotas] })).sort((a, b) => b.telas - a.telas || b.n - a.n);
}
export function novosDeAcesso(achados, base) {
  if (!base) return achados;
  const soma = {}; for (const a of achados) contar(soma, chaveDe(a), a.n);
  return achados.filter(a => soma[chaveDe(a)] > (base.chaves[chaveDe(a)] || 0));
}

if (process.argv[1]?.endsWith('acesso.mjs')) {
  const op = argumentos(process.argv.slice(2), ['app', 'base', 'raiz', 'rotas', 'tema', 'largura', 'url', 'paginas', 'capturas', 'max', 'instantes']);
  if (op.verificacoes) { for (const [k, [g, grav, o, como]] of Object.entries(VERIFICACOES)) console.log(`${k}  ${ROTULO[grav].padEnd(9)} ${g.padEnd(13)} ${o}\n     ${como}`); process.exit(0); }
  const app = lerApp(op.app, op.raiz), base = lerBase(op.base, app.id, 'acesso');
  if (op.capturas) mkdirSync(op.capturas, { recursive: true });
  const r = await auditarAcesso(app, { ...op, rotas: lista(op.rotas), aoMedir: (n, t) => { if (!op.json && (n % 20 === 0 || n === t)) console.error(`  ${n} de ${t} telas`); } });
  const rel = resumirAcesso(app, r), novos = novosDeAcesso(r.achados, base), falhas = novos.filter(a => a.gravidade !== 'sugestao');
  if (op.json) console.log(JSON.stringify({ ...rel, achados: novos }, null, 1));
  else {
    const g = agrupar(novos), max = +(op.max || 8);
    for (const k of Object.keys(VERIFICACOES)) {
      const l = g.filter(x => x.codigo === k); if (!l.length) continue;
      console.log(`\n${k}  ${VERIFICACOES[k][2]} (${ROTULO[VERIFICACOES[k][1]]})\n    ${VERIFICACOES[k][3]}`);
      for (const x of l.slice(0, max)) console.log(`    ${plural(x.telas, 'tela', 'telas')}, ${br(x.n)}x  ${x.regra && !/^alvo/.test(x.regra) ? `[${x.regra}] ` : ''}${x.alvo || ''}${x.detalhe ? `  ${x.detalhe}` : ''}  (${x.rotas.slice(0, 3).join(' ')}${x.rotas.length > 3 ? '…' : ''})`);
      if (l.length > max) console.log(`    e mais ${br(l.length - max)} (--max ${l.length})`);
    }
    for (const j of rel.janelas) if (!j.conferida) console.log(`\n    janela "${j.nome}" não conferida: ${j.motivo}`);
    for (const x of rel.aceitos || []) console.log(`\n    aceito em ${x.rota}: ${x.codigo}, ${VERIFICACOES[x.codigo][2]}. Motivo: ${x.motivo}`);
    if (rel.pinturasSemDesenho) console.log(`\n    ${plural(rel.pinturasSemDesenho, 'pintura não desenhou', 'pinturas não desenharam')} em 8 s: o texto foi medido sobre o degradê do CSS`);
    console.log(`\n${app.nome}: ${plural(rel.telas, 'tela medida', 'telas medidas')}, ${plural(rel.janelas.filter(j => j.conferida).length, 'janela', 'janelas')}`);
    console.log('  ' + Object.entries(rel.notas).map(([n, x]) => `${n} ${br(x.nota, 1)}`).join('   '));
    console.log(falhas.length ? `  ${plural(falhas.length, 'falha', 'falhas')}${base ? ' além da linha de base' : ''}` : `  nada ${base ? 'novo ' : ''}que impeça ou peça correção`);
  }
  terminar(falhas.length);
}
