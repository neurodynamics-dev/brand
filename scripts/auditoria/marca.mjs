#!/usr/bin/env node
/* ============================================================
   marca.mjs · o que sai da marca, lido no código

   Lê CSS, JS, HTML e TSX e aponta o que é mecânico: cor, letra, raio,
   efeito, ícone, estilo solto e texto. Não substitui o olho: o que pede
   julgamento está em .claude/skills/nro-revisar-interface.

   Uso, da raiz do brand, com os repositórios lado a lado:
     node scripts/auditoria/marca.mjs --app membro
     node scripts/auditoria/marca.mjs --app membro --base ultima   só falha no que é novo
     node scripts/auditoria/marca.mjs --app membro css/cofre.css mod-cofre.js
     node scripts/auditoria/marca.mjs --regras                     a lista de regras
   Opções: --json (relatório inteiro), --resumo (só a contagem), --regra M03,M11,
           --raiz <pasta do repositório>, --max <n> por regra (padrão 12).
   Sai 1 quando há desvio que impede ou que se corrige. Sugestão não derruba.

   Exceção: na mesma linha, um comentário "auditar: ok, <motivo>".
   Sem motivo, não vale.
   ============================================================ */
import { readFileSync, statSync, readdirSync, existsSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { AQUI, argumentos, lista, sair, json, lerApp, lerBase, chave, contar, cabecalhoDoRelatorio, br, plural, terminar, ROTULO, GRAVIDADES } from './comum/base.mjs';
import { lerFolha, lerAtributo, lerTokens, resolverVar, separar, sujeito, classesDe } from './comum/css.mjs';
import { lerArquivo, VALOR, TAG } from './comum/texto.mjs';

const CFG = json(join(AQUI, 'regras.json'));
const re = Object.fromEntries(Object.entries(CFG.seletores).map(([k, v]) => [k, new RegExp(v, 'i')]));

/* codigo: [grupo, gravidade, o que é, como corrigir] */
export const REGRAS = {
  M00: ['Biblioteca', 'corrigir', 'exceção sem motivo', 'escreva o porquê: "auditar: ok, <motivo>"'],
  M01: ['Cor', 'corrigir', 'cor escrita à mão', 'use um papel da biblioteca: --tinta, --linha, --fundo, --erro'],
  M02: ['Letra', 'impede', 'letra menor que 12 px', 'o menor tamanho é --t-nota (12 px); se não cabe, corte texto, não a letra'],
  M03: ['Letra', 'corrigir', 'tamanho de letra fora da escala', 'use --t-nota, --t-menor, --t-base, --t-guia ou --t-1 a --t-4'],
  M04: ['Forma', 'corrigir', 'raio fora da lista', 'use --raio (4 px) no controle, --raio-camada (6 px) no que flutua e 0 em foto'],
  M05: ['Forma', 'impede', 'gradiente', 'fundo chapado; separe com espaço ou com uma linha de 1 px'],
  M06: ['Forma', 'impede', 'vidro ou desfoque', 'superfície cheia: --folha ou --camada'],
  M07: ['Forma', 'corrigir', 'sombra em repouso', 'tire; só o que flutua (janela, menu, recado, cartão arrastado) usa --sombra'],
  M08: ['Letra', 'corrigir', 'caixa alta por estilo', 'frase normal: só a primeira letra maiúscula'],
  M09: ['Cor', 'impede', 'Synapse fora do ato que confirma', 'use tinta; Synapse é só do .btn.confirma: aprovar, conceder, assinar, concluir'],
  M10: ['Letra', 'impede', 'NRO Serif fora de título humano', 'use --f-titulo ou --f-texto; a serifa vem pronta em .n-cab.humano, .n-humano, .n-feito e .n-vazio'],
  M11: ['Biblioteca', 'corrigir', 'ícone copiado à mão', 'chame pelo nome: UI.ic(\'lixo\') no portal, <Ic n="lixo"/> no Projects; falta um? peça na biblioteca'],
  M12: ['Biblioteca', 'corrigir', 'classe da biblioteca redefinida na tela', 'use uma variante do bloco; se falta, proponha na biblioteca'],
  M13: ['Biblioteca', 'corrigir', 'estilo solto em style=""', 'classe da biblioteca; para um valor que só se sabe na hora, style="--v:…"'],
  M14: ['Texto', 'impede', 'emoji', 'tire; ícone da biblioteca ou só a palavra'],
  M15: ['Texto', 'corrigir', 'ponto médio como separador', 'vírgula, quebra de linha ou elementos separados'],
  M16: ['Texto', 'corrigir', 'travessão como separador', 'vírgula, dois-pontos ou duas frases'],
  M17: ['Texto', 'corrigir', 'palavra fora do vocabulário', 'veja a palavra certa ao lado'],
  M18: ['Letra', 'corrigir', 'fonte escrita à mão', 'use --f-titulo, --f-texto ou --f-codigo'],
  M19: ['Forma', 'sugestao', 'texto centralizado', 'alinhe à esquerda'],
  M20: ['Forma', 'sugestao', 'movimento longo', 'de 120 a 220 ms: --rapido ou --medio'],
  M21: ['Letra', 'sugestao', 'Plex Mono fora de código e protocolo', 'use --f-texto; número de tabela pede font-variant-numeric: tabular-nums'],
};

const COR_NOME = /\b(?:white|black|red|green|blue|gr[ae]y|silver|yellow|orange|purple|pink|brown|navy|teal|cyan|magenta|lime|maroon|olive|gold|beige|ivory|whitesmoke|gainsboro|lightgr[ae]y|darkgr[ae]y|dimgr[ae]y|crimson|tomato)\b/gi;
const COR_LITERAL = /#[0-9a-f]{8}\b|#[0-9a-f]{6}\b|#[0-9a-f]{3,4}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\((?:[^()]|\([^()]*\))*\)/gi;
const PROP_COR = /color|background|border|outline|shadow|fill|stroke|decoration|caret|accent|^--/;
const PROP_VISUAL = /^(color|background|background-color|border|border-(?:color|radius|width|style|top|right|bottom|left)|border-(?:top|bottom)-(?:left|right)-radius|box-shadow|font|font-(?:size|family|weight|style)|letter-spacing|line-height|text-transform|padding|padding-\w+|height|min-height|opacity|outline|filter|backdrop-filter|--.*)$/;
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{2712}\u{2714}-\u{27BF}\u{2B50}\u{2B55}\u{231A}\u{231B}\u{23E9}-\u{23FA}]\u{FE0F}?/gu;
const SEPARA = new RegExp(`(?:[\\p{L}\\p{N}\\p{P}%${VALOR}]${TAG}*[ \\n]+${TAG}*—(?=${TAG}*[ \\n]+${TAG}*[\\p{L}\\p{N}\\p{P}${VALOR}]))|(?:\\p{L}${TAG}*[ \\n]+${TAG}*–(?=${TAG}*[ \\n]+${TAG}*\\p{L}))`, 'gu');
const VOCAB = CFG.vocabulario.map(v => ({ ...v, re: new RegExp(v.re, 'giu') }));

/* ---------------- arquivos ---------------- */
const casa = (padrao, caminho) => {
  const p = '^' + padrao.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*') + '(/|$)';
  return new RegExp(p).test(caminho);
};
function arquivosDoApp(app, alvos) {
  const { incluir, ignorar } = app.estatico, achados = [];
  const fora = c => ignorar.some(i => c.split('/').includes(i) || casa(i, c));
  const andar = c => {
    const f = join(app.repo, c), st = statSync(f);
    if (st.isDirectory()) { for (const n of readdirSync(f).sort()) { const x = c ? `${c}/${n}` : n; if (!fora(x)) andar(x); } }
    else if (/\.(css|js|mjs|ts|tsx|jsx|html)$/.test(c) && !/\.(test|spec|d)\.\w+$|\.min\.js$/.test(c)) achados.push(c);
  };
  if (alvos.length) {
    for (const a of alvos) {
      const f = [resolve(a), join(app.repo, a)].find(existsSync);
      if (!f) sair(`não achei ${a}`);
      const rel = relative(app.repo, f).split(sep).join('/');
      if (rel.startsWith('..')) sair(`${a} não é do app ${app.id}`);
      andar(rel);
    }
    return [...new Set(achados)];
  }
  for (const n of readdirSync(app.repo).sort()) if (!fora(n) && incluir.some(i => casa(i, n))) andar(n);
  for (const i of incluir) if (i.includes('/') && existsSync(join(app.repo, i))) andar(i);
  return [...new Set(achados)];
}
const lerSeExiste = (app, l = []) => l.map(f => join(app.repo, f)).filter(existsSync).map(f => readFileSync(f, 'utf8'));

/* As classes de base de uma biblioteca: .btn conta; o .solid de .btn.solid e o
   .nm de .item .nm, não. */
function classesDeBase(folhas) {
  const r = new Set();
  for (const f of folhas) for (const regra of lerFolha(f)) for (const s of separar(regra.seletor)) {
    const c = classesDe(s);
    if (c.length === 1 && c[0].length > 1 && sujeito(s) === s && s.startsWith('.')) r.add(c[0]);
  }
  for (const estado of ['on', 'open', 'ativo', 'ativa', 'sel', 'hidden', 'sr', 'dim', 'row']) r.delete(estado);
  return r;
}

/* ---------------- a auditoria ---------------- */
export function auditarMarca(app, { alvos = [], regras = null } = {}) {
  const achados = [], usos = { Cor: 0, Letra: 0, Forma: 0, Biblioteca: 0, Texto: 0 }, excecoes = { com: 0, sem: 0 };
  const tokens = lerTokens(lerSeExiste(app, app.tokens));
  const daBiblioteca = classesDeBase([...lerSeExiste(app, app.biblioteca), ...lerSeExiste(app, app.bibliotecaAntiga)]);
  const synapse = CFG.synapse.toLowerCase();
  const arquivos = arquivosDoApp(app, alvos);

  for (const nome of arquivos) {
    const bruto = readFileSync(join(app.repo, nome), 'utf8'), linhas = bruto.split('\n');
    const comeco = [0]; for (const l of linhas) comeco.push(comeco.at(-1) + l.length + 1);
    const linhaDe = pos => { let a = 0, b = comeco.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (comeco[m] <= pos) a = m; else b = m - 1; } return a; };
    const peca = app.estatico.pecas.some(p => casa(p, nome));
    const deTokens = (app.estatico.tokens || []).some(t => casa(t, nome)), deIcones = app.estatico.icones.includes(nome);
    linhas.forEach((l, n) => {
      if (!/auditar:\s*ok/.test(l)) return;
      if (/auditar:\s*ok\s*[,:]\s*\p{L}[^*]{3,}/u.test(l)) excecoes.com++;
      else { excecoes.sem++; achados.push({ regra: 'M00', arquivo: nome, linha: n + 1, trecho: l.trim().slice(0, 120), id: 'M00' }); }
    });
    const apontar = (regra, pos, trecho, detalhe) => {
      if (regras && !regras.includes(regra)) return;
      const n = linhaDe(pos);
      if (/auditar:\s*ok\s*[,:]\s*\p{L}/u.test(linhas[n])) return;
      const t = trecho.replace(/\uE000+/g, '…').replace(/\uE001+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140);
      achados.push({ regra, arquivo: nome, linha: n + 1, trecho: t, ...(detalhe ? { detalhe } : {}) });
    };

    const { folhas, estilos, textos, tags, literais } = lerArquivo(nome, bruto);
    const declarar = (d, sel, emAtributo) => {
      const onde = emAtributo ? `style="${d.prop}:${d.valor}"` : `${sel.replace(/\s+/g, ' ').slice(-60)}{${d.prop}:${d.valor}}`;
      const v = d.valor.replace(/!important/, '').trim(), real = resolverVar(v, tokens);
      const define = d.prop.startsWith('--');

      /* cor */
      if (!peca && !deTokens && PROP_COR.test(d.prop)) {
        const literaisDeCor = [...v.replace(/url\([^)]*\)/g, '').matchAll(COR_LITERAL)].map(m => m[0]).filter(c => !/^\w+\(\s*(?:var\(|from\b|\uE000)/.test(c));
        const nomes = define ? [] : [...v.replace(/var\([^)]*\)|url\([^)]*\)|["'][^"']*["']/g, '').matchAll(COR_NOME)].map(m => m[0]);
        const ha = literaisDeCor.length + nomes.length;
        if (ha || /var\(|currentcolor|transparent/i.test(v)) usos.Cor++;
        if (ha) apontar('M01', d.pos, onde, [...literaisDeCor, ...nomes].join(', '));
        if (!define && real.toLowerCase().includes(synapse) && !re.synapse.test(sel) && !/mask/.test(d.prop)) apontar('M09', d.pos, onde);
      }
      if (peca) return;
      if (deTokens && define) return;

      /* letra */
      if (d.prop === 'font-size' || (d.prop === 'font' && !/^(inherit|initial|unset|\uE000)/.test(v))) {
        usos.Letra++;
        const tam = d.prop === 'font' ? (v.match(/(?:^|\s)((?:clamp|calc|min|max|var)\((?:[^()]|\([^()]*\))*\)|[\d.]+(?:px|rem|em|%|pt|vw|vh))(?=\s*(?:\/|\s))/) || [])[1] : v;
        if (tam) letra(d, onde, tam);
      }
      if (d.prop === 'font-family' || d.prop === 'font') {
        if (d.prop === 'font-family') usos.Letra++;
        if (!/^@font-face/.test(sel) && /(['"]?)(Archivo|Instrument|IBM Plex|NRO |Inter\b|Helvetica|Arial|Georgia|Times|Courier|Menlo|system-ui|-apple-system)/.test(v)) apontar('M18', d.pos, onde);
        if (/NRO Serif|Instrument Serif/.test(real) && !/^@font-face/.test(sel) && !re.serifa.test(sel)) apontar('M10', d.pos, onde);
        if (/IBM Plex Mono|monospace/.test(real) && !/^@font-face/.test(sel) && !re.codigo.test(sel)) apontar('M21', d.pos, onde);
      }
      if (d.prop === 'text-transform') { usos.Letra++; if (/uppercase/.test(v) && !new RegExp(CFG.caixaAlta, 'i').test(sel)) apontar('M08', d.pos, onde); }

      /* forma */
      if (/radius$/.test(d.prop)) {
        usos.Forma++;
        const ruins = separar(real.replace(/\//g, ' '), ' ').filter(x => !CFG.raios.includes(x.replace(/^0(px|%)?$/, '0')) && !/^(inherit|initial|unset|100%)$|var\(|calc\(|\uE000/.test(x));
        if (ruins.length) apontar('M04', d.pos, onde, real === v ? undefined : `vale ${real}`);
      }
      if (/gradient\(/.test(v)) { usos.Forma++; apontar('M05', d.pos, onde); }
      if (/backdrop-filter$/.test(d.prop) && real !== 'none') { usos.Forma++; apontar('M06', d.pos, onde); }
      else if (d.prop === 'filter' && /blur\(/.test(real)) { usos.Forma++; apontar('M06', d.pos, onde); }
      if (/^(box-shadow|text-shadow)$/.test(d.prop) || d.prop === 'filter' && /drop-shadow/.test(v)) {
        usos.Forma++;
        /* sem desfoque é linha ou barra, não sombra */
        const eleva = real !== 'none' && separar(real).some(s => { const n = s.replace(/\w+\((?:[^()]|\([^()]*\))*\)|#\w+/g, '').match(/-?[\d.]+(?=px|\b)/g) || []; return !/^inset/.test(s.trim()) && (+n[2] || !n.length && /var\(/.test(s)); });
        if (eleva && !re.flutua.test(sel) && !re.estado.test(sel)) apontar('M07', d.pos, onde);
      }
      if (d.prop === 'text-align' && v === 'center') { usos.Forma++; apontar('M19', d.pos, onde); }
      if (/^(transition|animation)(-duration)?$/.test(d.prop) && real !== 'none') {
        usos.Forma++;
        const longas = [...real.matchAll(/(?:^|[\s,])([\d.]+)(ms|s)\b/g)].map(m => +m[1] * (m[2] === 's' ? 1000 : 1));
        if (!/infinite/.test(real) && Math.max(0, ...separar(real).map(t => { const m = t.match(/(?:^|\s)([\d.]+)(ms|s)\b/); return m ? +m[1] * (m[2] === 's' ? 1000 : 1) : 0; })) > CFG.movimento.maximo && longas.length) apontar('M20', d.pos, onde);
      }
    };
    const letra = (d, onde, tam) => {
      const r = resolverVar(tam, tokens).trim(), porToken = /^var\(/.test(tam);
      const px = r.match(/^([\d.]+)(px|rem|pt)$/), menor = r.match(/^clamp\(\s*([\d.]+)(px|rem)/), rel = r.match(/^([\d.]+)(em|%)$/);
      const valor = m => +m[1] * ({ px: 1, rem: 16, pt: 4 / 3 })[m[2]];
      if (px) { const n = valor(px); if (n && n < CFG.minimo) apontar('M02', d.pos, onde, porToken ? `vale ${r}` : undefined); else if (n && !CFG.escala.includes(n)) apontar('M03', d.pos, onde, porToken ? `vale ${r}` : undefined); }
      else if (menor) { if (valor(menor) < CFG.minimo) apontar('M02', d.pos, onde); else if (!porToken) apontar('M03', d.pos, onde); }
      else if (rel) { if (+rel[1] !== (rel[2] === 'em' ? 1 : 100)) apontar('M03', d.pos, onde, 'tamanho relativo: muda com o que está em volta'); }
    };

    for (const f of folhas) for (const r of lerFolha(f.texto, f.pos)) {
      for (const d of r.decls) declarar(d, r.seletor, false);
      if (peca) continue;
      const visuais = r.decls.filter(d => PROP_VISUAL.test(d.prop));
      const suj = separar(r.seletor).map(s => classesDe(sujeito(s))[0]).find(c => daBiblioteca.has(c));
      usos.Biblioteca++;
      if (suj && visuais.length && !r.seletor.startsWith('@')) apontar('M12', r.ini + (f.texto.slice(r.ini - f.pos).match(/^\s*/)[0].length), `${r.seletor.replace(/\s+/g, ' ').slice(0, 90)}{${visuais.map(d => d.prop).join(', ')}}`, `.${suj} é da biblioteca`);
    }

    for (const e of estilos) {
      const decls = e.tsx
        ? [...e.texto.matchAll(/(?:^|,)\s*(?:\[?['"]?(--[\w-]+)['"]?(?:\s+as\s+\w+)?\]?|([a-zA-Z]+))\s*:\s*((?:[^,'"`()]|'[^']*'|"[^"]*"|`[^`]*`|\((?:[^()]|\([^()]*\))*\))+)/g)].map(m => {
          const val = m[3].trim(), fixo = /^(['"]).*\1$/.test(val) || /^-?[\d.]+$/.test(val);
          const prop = m[1] || m[2].replace(/[A-Z]/g, c => '-' + c.toLowerCase());
          return { prop, fixo, valor: /^-?[\d.]+$/.test(val) && !/weight|opacity|index|flex|line-height|order/.test(prop) ? `${val}px` : val.replace(/^(['"])(.*)\1$/, '$2'), pos: e.pos };
        })
        : lerAtributo(e.texto, e.pos).map(d => ({ ...d, fixo: !d.valor.includes(VALOR) }));
      for (const d of decls) if (d.fixo) declarar(d, 'style', true);
      if (peca) continue;
      usos.Biblioteca++;
      const fixas = decls.filter(d => d.fixo && !d.prop.startsWith('--'));
      if (fixas.length) apontar('M13', e.pos, `style="${fixas.map(d => `${d.prop}:${d.valor}`).join(';')}"`);
    }

    /* cor numa string solta: el.style.color = '#…', fill="#…" num svg */
    if (!peca && !deIcones) for (const l of literais) {
      for (const m of l.texto.matchAll(/(?<![&\w#/])#[0-9a-f]{6}(?:[0-9a-f]{2})?\b|(?<=(?:fill|stroke|color)\s*[=:]\s*["']?)#[0-9a-f]{3,4}\b/gi)) {
        if (estilos.some(e => l.pos + m.index >= e.pos && l.pos + m.index < e.pos + e.texto.length) || folhas.some(f => l.pos + m.index >= f.pos && l.pos + m.index < f.pos + f.texto.length)) continue;
        usos.Cor++;
        apontar('M01', l.pos + m.index, l.texto.slice(Math.max(0, m.index - 30), m.index + 24), m[0]);
        if (m[0].toLowerCase().startsWith(synapse)) apontar('M09', l.pos + m.index, l.texto.slice(Math.max(0, m.index - 30), m.index + 24));
      }
    }

    /* ícone copiado: um <svg> quadrado e pequeno, fora do arquivo de ícones */
    if (!deIcones && !peca) for (const t of tags) {
      const m = t.texto.match(/^<svg\b[^>]*viewBox\s*=\s*["']0 0 (\d+) (\d+)["']/i);
      if (!m) continue;
      usos.Biblioteca++;
      if (m[1] === m[2] && +m[1] <= 32) apontar('M11', t.pos, bruto.slice(t.pos, t.pos + 220).replace(/\s(?:fill|stroke[\w-]*|xmlns|width|height|aria-hidden)=(?:"[^"]*"|\{[^}]*\})/g, ''));
    }

    /* texto de interface */
    for (const t of textos) {
      if (/^\s*(?:console|error:)/.test(t.texto)) continue;
      usos.Texto++;
      const perto = i => t.texto.slice(Math.max(0, i - 36), i + 36);
      for (const m of t.texto.matchAll(EMOJI)) apontar('M14', t.pos + m.index, perto(m.index), m[0]);
      for (const m of t.texto.matchAll(/·|&middot;/g)) apontar('M15', t.pos + m.index, perto(m.index));
      for (const m of t.texto.matchAll(SEPARA)) apontar('M16', t.pos + m.index + m[0].length - 1, perto(m.index + m[0].length));
      if (/^\s+[—–]\s+$/.test(t.texto)) apontar('M16', t.pos, `"${t.texto}"`);
      const semTag = t.texto.replaceAll(TAG, ' ');
      for (const v of VOCAB) for (const m of semTag.matchAll(v.re)) apontar('M17', t.pos + m.index, perto(m.index), `"${m[0]}": use ${v.use}`);
    }
  }

  const visto = new Set(), unicos = achados.filter(a => { const k = `${a.regra}|${a.arquivo}|${a.linha}|${a.trecho}`; if (visto.has(k)) return false; visto.add(k); return true; });
  unicos.sort((a, b) => a.regra.localeCompare(b.regra) || a.arquivo.localeCompare(b.arquivo) || a.linha - b.linha);
  return { arquivos, achados: unicos, usos, excecoes };
}

/** O relatório: contagens, notas e as chaves que servem de linha de base. */
export function resumirMarca(app, r) {
  const porRegra = {}, porArquivo = {}, chaves = {};
  for (const a of r.achados) {
    contar(porRegra, a.regra);
    contar(porArquivo[a.arquivo] ??= {}, a.regra);
    contar(chaves, chave(a.regra, a.trecho));
  }
  const notas = {};
  for (const g of Object.keys(r.usos)) {
    const fora = r.achados.filter(a => REGRAS[a.regra][0] === g && REGRAS[a.regra][1] !== 'sugestao').length;
    notas[g] = { nota: nota(fora, r.usos[g]), fora, usos: r.usos[g] };
  }
  return { ...cabecalhoDoRelatorio('marca', app), arquivos: r.arquivos.length, total: r.achados.length, excecoes: r.excecoes, notas, porRegra, porArquivo, chaves };
}
const nota = (fora, usos) => (usos ? Math.max(0, Math.round(100 * (1 - Math.min(fora, usos) / usos)) / 10) : 10);

/** O que passou da linha de base. Trecho que só mudou de arquivo não conta. */
export function novosDeMarca(achados, base) {
  if (!base) return achados;
  const grupos = new Map();
  for (const a of achados) { const k = chave(a.regra, a.trecho); (grupos.get(k) || grupos.set(k, []).get(k)).push(a); }
  const novos = [];
  for (const [k, l] of grupos) {
    const sobra = l.length - (base.chaves[k] || 0);
    if (sobra <= 0) continue;
    /* entre iguais, aponta primeiro no arquivo em que a regra aumentou */
    const cresceu = a => (achados.filter(x => x.arquivo === a.arquivo && x.regra === a.regra).length - (base.porArquivo[a.arquivo]?.[a.regra] || 0));
    novos.push(...(l.length === sobra ? l : [...l].sort((a, b) => cresceu(b) - cresceu(a)).slice(0, sobra)));
  }
  return novos.sort((a, b) => a.regra.localeCompare(b.regra) || a.arquivo.localeCompare(b.arquivo) || a.linha - b.linha);
}

/* ---------------- na linha de comando ---------------- */
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split(sep).join('/').split('/').pop())) {
  const op = argumentos(process.argv.slice(2), ['app', 'base', 'raiz', 'regra', 'max']);
  if (op.regras) {
    for (const [k, [g, grav, o, como]] of Object.entries(REGRAS)) console.log(`${k}  ${ROTULO[grav].padEnd(9)} ${g.padEnd(11)} ${o}\n     ${como}`);
    process.exit(0);
  }
  const app = lerApp(op.app, op.raiz), regras = op.regra ? lista(op.regra) : null;
  const r = auditarMarca(app, { alvos: op._, regras });
  const base = lerBase(op.base, app.id, 'marca'), novos = novosDeMarca(r.achados, base), rel = resumirMarca(app, r);
  const falhas = novos.filter(a => REGRAS[a.regra][1] !== 'sugestao');
  if (op.json) console.log(JSON.stringify({ ...rel, ...(base ? { novos: novos.length } : {}), achados: base ? novos : r.achados }, null, 1));
  else {
    const max = +(op.max || 12);
    if (!op.resumo) for (const k of Object.keys(REGRAS)) {
      const l = novos.filter(a => a.regra === k);
      if (!l.length) continue;
      const [, grav, o, como] = REGRAS[k];
      console.log(`\n${k}  ${o} (${ROTULO[grav]}), ${br(l.length)}\n    ${como}`);
      for (const a of l.slice(0, max)) console.log(`    ${a.arquivo}:${a.linha}  ${a.trecho.slice(0, 110)}${a.detalhe ? `  [${a.detalhe}]` : ''}`);
      if (l.length > max) console.log(`    e mais ${br(l.length - max)} (--max ${l.length}, ou --regra ${k})`);
    }
    console.log(`\n${app.nome}: ${plural(rel.arquivos, 'arquivo', 'arquivos')}, ${plural(rel.total, 'desvio', 'desvios')}, ${plural(r.excecoes.com, 'exceção com motivo', 'exceções com motivo')}`);
    if (op.resumo) for (const [k, n] of Object.entries(rel.porRegra).sort((a, b) => b[1] - a[1])) console.log(`  ${k}  ${br(n).padStart(6)}  ${REGRAS[k][2]}`);
    if (!regras) console.log('  ' + Object.entries(rel.notas).map(([g, n]) => `${g} ${br(n.nota, 1)}`).join('   '));
    for (const g of GRAVIDADES) { const n = novos.filter(a => REGRAS[a.regra][1] === g).length; if (n) console.log(`  ${ROTULO[g].padEnd(9)} ${br(n).padStart(6)}${base ? (n === 1 ? ' novo' : ' novos') : ''}`); }
    if (base) console.log(falhas.length ? `\nFALHOU: ${plural(falhas.length, 'desvio novo', 'desvios novos')} além da linha de base de ${base.em.slice(0, 10)}.` : `\nPassou: nada novo além da linha de base de ${base.em.slice(0, 10)}.`);
  }
  terminar(falhas.length);
}
