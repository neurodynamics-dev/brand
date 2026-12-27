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
     node scripts/auditoria/marca.mjs --app membro --telas         abre as telas também
     node scripts/auditoria/marca.mjs --app membro --rotas /,/caixa  só essas telas
     node scripts/auditoria/marca.mjs --regras                     a lista de regras
   Opções: --json (relatório inteiro), --resumo (só a contagem), --regra M03,M11,
           --raiz <pasta do repositório>, --max <n> por regra (padrão 12).
   Sai 1 quando há desvio que impede ou que se corrige. Sugestão não derruba.

   O código não diz tudo: superfície dentro de superfície, linha solta na
   mesa e quantas luzes há numa tela só se veem com ela aberta. É o que
   --telas faz, com os dados de demonstração.

   Exceção: na mesma linha, um comentário "auditar: ok, <motivo>".
   Sem motivo, não vale. Em gradiente, o motivo tem de ser a luz, o brilho
   da mesa, o meio-tom ou a hachura.
   ============================================================ */
import { readFileSync, statSync, readdirSync, existsSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { contraste, lerCor, sobre } from './comum/cor.mjs';
import { NRO_ICONES } from '../../_biblioteca/icones/icones.mjs';
import { AQUI, BRAND, argumentos, lista, sair, json, lerApp, lerBase, chave, contar, cabecalhoDoRelatorio, br, plural, terminar, ROTULO, GRAVIDADES } from './comum/base.mjs';
import { lerFolha, lerAtributo, lerTokens, resolverVar, separar, sujeito, classesDe } from './comum/css.mjs';
import { lerArquivo, lerScript, VALOR, TAG } from './comum/texto.mjs';

const CFG = json(join(AQUI, 'regras.json'));
const re = Object.fromEntries(Object.entries(CFG.seletores).map(([k, v]) => [k, new RegExp(v, 'i')]));

/* codigo: [grupo, gravidade, o que é, como corrigir] */
export const REGRAS = {
  M00: ['Biblioteca', 'corrigir', 'exceção sem motivo', 'escreva o porquê: "auditar: ok, <motivo>"'],
  M01: ['Cor', 'corrigir', 'cor escrita à mão', 'use um papel da biblioteca: --tinta, --linha, --superficie, --miolo, --marca, --acento, --erro'],
  M02: ['Letra', 'impede', 'letra menor que 12 px', 'o menor é --t-nota (12 px); 11 px só na hora de um compromisso, em Plex Mono'],
  M03: ['Letra', 'corrigir', 'tamanho de letra fora da escala', 'use --t-nota, --t-menor, --t-base, --t-guia ou --t-1 a --t-4'],
  M04: ['Forma', 'corrigir', 'raio fora dos quatro da biblioteca', '--raio-g na superfície, --raio-m no miolo, --raio no item e no que se aperta, --raio-p no miúdo; 50% só em retrato, ponto e marca de estado'],
  M05: ['Forma', 'impede', 'gradiente fora da luz, do brilho da mesa e da hachura', 'use .luz ou UI.widget({ luz:true }), .hachura, ou fundo chapado'],
  M06: ['Forma', 'impede', 'vidro ou desfoque', 'plano cheio: --superficie, --miolo ou --camada'],
  M07: ['Forma', 'corrigir', 'sombra em repouso', 'tire; só o que flutua (janela, menu, recado, cartão arrastado) usa --sombra'],
  M08: ['Letra', 'corrigir', 'caixa alta por estilo', 'frase normal: só a primeira letra maiúscula'],
  M09: ['Cor', 'impede', 'Synapse fora de contador, "agora" e .confirma', 'para o que se aperta e a etapa atual, --marca; para link, hoje e item aberto, --acento'],
  M10: ['Letra', 'impede', 'NRO Serif na interface', 'use --f-titulo; a serifa é das peças da marca'],
  M11: ['Biblioteca', 'corrigir', 'ícone copiado à mão', 'chame pelo nome: UI.ic(\'lixo\'), ou <Ic n="lixo"/> com React; falta um? peça na biblioteca'],
  M35: ['Biblioteca', 'corrigir', 'ícone que não existe na biblioteca', 'o lugar fica vazio: veja o nome certo em _biblioteca/icones/icones.d.ts, ou peça o desenho na biblioteca'],
  M12: ['Biblioteca', 'corrigir', 'classe da biblioteca redefinida na tela', 'use uma variante do bloco; se falta, proponha na biblioteca'],
  M13: ['Biblioteca', 'corrigir', 'estilo solto em style=""', 'classe da biblioteca; para um valor que só se sabe na hora, style="--v:…"'],
  M14: ['Texto', 'impede', 'emoji', 'tire; ícone da biblioteca ou só a palavra'],
  M15: ['Texto', 'corrigir', 'ponto médio como separador', 'vírgula, quebra de linha ou elementos separados'],
  M16: ['Texto', 'corrigir', 'travessão como separador', 'vírgula, dois-pontos ou duas frases'],
  M17: ['Texto', 'corrigir', 'palavra fora do vocabulário', 'veja a palavra certa ao lado'],
  M18: ['Letra', 'corrigir', 'fonte escrita à mão', 'use --f-titulo, --f-texto ou --f-codigo'],
  M19: ['Forma', 'sugestao', 'texto centralizado', 'alinhe à esquerda'],
  M20: ['Forma', 'sugestao', 'movimento longo', 'de 120 a 220 ms: --rapido ou --medio'],
  M21: ['Letra', 'sugestao', 'Plex Mono fora de código, protocolo e hora', 'use --f-texto; número de tabela pede font-variant-numeric: tabular-nums'],
  M22: ['Forma', 'impede', 'desenho de pulso ou batimento', 'tire; para o que está vivo, a palavra "agora" e o ponto da biblioteca'],
  M23: ['Forma', 'corrigir', 'superfície dentro de superfície', 'dentro de uma superfície, o recorte é .miolo'],
  M24: ['Forma', 'corrigir', 'borda ou linha separando assuntos fora de uma superfície', 'cada assunto na sua .n-superficie, com --vao entre elas; linha só entre itens da mesma lista', 'tela'],
  M25: ['Forma', 'corrigir', 'mais de uma luz na tela', 'deixe a .luz na pergunta principal; as outras viram superfície comum', 'tela'],
  M26: ['Cor', 'corrigir', 'cor de família fora de .tom-*, UI.quadro e dado', 'UI.quadro(icone) já escolhe a família; fora dele, .tom-<familia> com --tf, --tt e --tc; em dado, uma propriedade --x'],
  M29: ['Cor', 'corrigir', 'cor de texto que some dentro da luz', 'clareie o tom em .luz, nos tokens da biblioteca, ou apague o fundo dele'],
  M30: ['Forma', 'corrigir', 'mais de uma pintura no mesmo bloco', 'uma UI.pintura por bloco: a segunda vira UI.partes, UI.riscos ou nada', 'tela'],
  M31: ['Texto', 'corrigir', 'pintura sem o número ou o nome escrito ao lado', 'a pintura não informa sozinha: escreva o valor no mesmo bloco', 'tela'],
  M32: ['Letra', 'corrigir', 'texto sobre a pintura sem --pintura-texto', 'no CSS do lugar, --pintura-texto:1 com texto à esquerda, ou 2 num bloco cheio de texto', 'tela'],
  M27: ['Forma', 'corrigir', 'pílula fora da escolha de várias opções', 'use --raio ou --raio-p, até metade da altura; pílula só em UI.escolhas({ varias:true })'],
  M33: ['Texto', 'corrigir', 'título com artigo, pergunta ou frase', 'o nome da coisa ou o ato: "Solicitar acesso", "Entradas e saídas"; pergunta só em NRO.perguntar'],
  M34: ['Texto', 'corrigir', 'vazio com mais de uma linha', 'uma linha ("Nenhuma atividade aberta."); o próximo passo é o botão, em acaoHtml'],
  M28: ['Forma', 'corrigir', 'rótulo acima do título: eyebrow, etiqueta em caixa ou pílula', 'tire, ou ponha a informação na linha de meta, abaixo do título, ou no fim dela'],
};

const COR_NOME = /\b(?:white|black|red|green|blue|gr[ae]y|silver|yellow|orange|purple|pink|brown|navy|teal|cyan|magenta|lime|maroon|olive|gold|beige|ivory|whitesmoke|gainsboro|lightgr[ae]y|darkgr[ae]y|dimgr[ae]y|crimson|tomato)\b/gi;
const COR_LITERAL = /#[0-9a-f]{8}\b|#[0-9a-f]{6}\b|#[0-9a-f]{3,4}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\((?:[^()]|\([^()]*\))*\)/gi;
const PROP_COR = /color|background|border|outline|shadow|fill|stroke|decoration|caret|accent|^--/;
const PROP_VISUAL = /^(color|background|background-color|border|border-(?:color|radius|width|style|top|right|bottom|left)|border-(?:top|bottom)-(?:left|right)-radius|box-shadow|font|font-(?:size|family|weight|style)|letter-spacing|line-height|text-transform|padding|padding-\w+|height|min-height|opacity|outline|filter|backdrop-filter|--.*)$/;
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{2712}\u{2714}-\u{27BF}\u{2B50}\u{2B55}\u{231A}\u{231B}\u{23E9}-\u{23FA}]\u{FE0F}?/gu;
const SEPARA = new RegExp(`(?:[\\p{L}\\p{N}\\p{P}%${VALOR}]${TAG}*[ \\n]+${TAG}*—(?=${TAG}*[ \\n]+${TAG}*[\\p{L}\\p{N}\\p{P}${VALOR}]))|(?:\\p{L}${TAG}*[ \\n]+${TAG}*–(?=${TAG}*[ \\n]+${TAG}*\\p{L}))`, 'gu');
const FAMILIA = new RegExp(`var\\(\\s*--(?:${CFG.familias.join('|')})(?:-(?:claro|medio|escuro))?\\b`);
const GRADIENTE = new RegExp(CFG.gradiente, 'i');
/* os raios vêm da biblioteca: mudou lá, muda aqui. O valor do celular também vale. */
const RAIO = new Map(CFG.raios.aceitos.map(n => [n, []])), VAR_RAIO = new RegExp(`var\\(\\s*(${CFG.raios.aceitos.join('|')})\\s*(?:,[^()]*)?\\)`, 'g');
for (const r of lerFolha(readFileSync(join(BRAND, CFG.raios.arquivo), 'utf8'))) for (const d of r.decls) RAIO.get(d.prop)?.push(d.valor);
const PULSO = /\bUI\.pulso\b|(?<![\w-])n-pulso\b|class(?:Name)?=["'][^"']*\b(?:pulso|batimento|ecg)\b/g;
const VOCAB = CFG.vocabulario.map(v => ({ ...v, re: new RegExp(v.re, 'giu') }));

/* o texto de <h1> a <h3>, o titulo: de um bloco e o titulo="" de um componente, quando estão escritos por inteiro */
const TITULO = /<h[1-3]\b[^>]*>([^<{]*[^<{\s][^<{]*)<\/h[1-3]>|\btitulo\s*[:=]\s*(?:'((?:[^'\\\n]|\\.)*)'|"([^"\n]*)"|`((?:[^`$\\\n]|\\.|\$(?!\{)|\$\{(?:[^{}`]|`[^`]*`|\{[^{}]*\})*\})*)`)/g;
const ARTIGO = /^(?:os?|as?|uma?|uns|umas)\s+(?!partir(?=\s)|\p{L}+(?:ar|er|ir)(?=\s|$))/iu, FRASE = /^(?:quem|como|quando|quantos?|quantas?|onde|qual|quais|que|por que)(?=\s)/iu;
/* erro conta o que houve, numa frase */
const ERRO = /\bnão (?:abriu|carregou|chegou|respondeu|existe|foi|pôde|deu|encontrad[oa]s?|carregad[oa]s?)(?=[\s.,]|$)|\b(?:indisponível|sem vínculo)(?=[\s.,]|$)|^(?:erro|falha|sem permissão)(?=[\s.,]|$)/iu;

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

/* o código sem comentário: um "pulso" explicado num comentário não é um pulso na tela */
const lerScriptOuHtml = (nome, s) => (nome.endsWith('.html') ? s.replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')) : lerScript(s).limpo);

/* Segue as tags de cada marcação, do texto de fora para os de dentro dos ${},
   e diz qual superfície que se pinta mora dentro de outro plano. O que a
   biblioteca já desfaz sozinha (.n-lista, .card, .n-pares) não entra. */
const SEM_FIM = /^<(?:area|br|col|embed|hr|img|input|link|meta|source|track|wbr|path|circle|rect|line|ellipse|polygon|polyline|use|stop)\b|\/>$/i;
function superficiesAninhadas(tags) {
  const r = [], pilha = []; let fimDoGrupo = -1;
  for (const t of [...tags].sort((a, b) => a.pos - b.pos)) {
    if (t.pos >= fimDoGrupo) pilha.length = 0;
    fimDoGrupo = Math.max(fimDoGrupo, t.ate ?? 0);
    const nome = t.texto.match(/^<\/?([\w-]+)/)?.[1].toLowerCase();
    if (t.texto[1] === '/') { const k = pilha.findLastIndex(x => x.nome === nome); if (k >= 0) pilha.length = k; continue; }
    const cls = (t.texto.match(/\sclass(?:Name)?\s*=\s*["']([^"']*)/)?.[1] || '').split(/\s+/);
    if (cls.some(c => CFG.superficies.pintam.includes(c))) r.push({ pos: t.pos, texto: t.texto.replace(/\s(?:id|on\w+|aria-\w+|style)="[^"]*"/g, ''), fora: pilha.findLast(x => x.plano)?.plano });
    if (!SEM_FIM.test(t.texto)) pilha.push({ nome, plano: cls.includes('solta') ? null : cls.find(c => CFG.superficies.planos.includes(c)) });
  }
  return r;
}

/* Cada cor de texto da luz contra o verde da casa e contra os fundos que a biblioteca põe por cima dele. */
export function paresNaLuz(css, cfg = CFG.paresNaLuz) {
  const l = lerFolha(css), do_ = sel => Object.fromEntries(l.filter(r => r.seletor.trim() === sel).flatMap(r => r.decls.map(d => [d.prop, d.valor])));
  const tk = { ...do_(':root'), ...do_(cfg.bloco) }, pos = Object.fromEntries(l.filter(r => r.seletor.trim() === cfg.bloco).flatMap(r => r.decls.map(d => [d.prop, d.pos]))), mapa = new Map(Object.entries(tk)), ruins = [];
  const cor = n => lerCor(resolverVar(tk[n] || '', mapa)), chao = cor(cfg.chao); if (!chao) return ruins;
  for (const t of cfg.textos) {
    const c = cor(t); if (!c) continue;
    const mal = cfg['por cima'].filter(f => !f.endsWith('-fundo') || f === `${t}-fundo`).map(f => ({ em: f || cfg.chao, razao: contraste(c, f && cor(f) ? sobre(cor(f), chao) : chao) })).filter(x => x.razao < cfg.minimo);
    if (mal.length) ruins.push({ token: t, valor: tk[t], pos: pos[t] ?? 0, mal });
  }
  return ruins;
}
/* Uma etiqueta que fecha logo antes de um h1, h2 ou h3 abrir. */
function rotulosAcimaDoTitulo(tags) {
  const l = [...tags].sort((a, b) => a.pos - b.pos), r = [];
  l.forEach((t, i) => {
    if (!/^<h[123]\b/i.test(t.texto)) return;
    let k = i - 1; while (k >= 0 && l[k].texto[1] === '/') k--;
    /* sem nada fechado entre os dois, o que veio antes é a caixa que contém o título, não um rótulo */
    if (k < 0 || k === i - 1 || l[k].ate <= t.pos) return;
    const cls = l[k].texto.match(/\sclass(?:Name)?\s*=\s*["']([^"']*)/)?.[1] || '';
    if (re.rotulo.test(cls)) r.push({ pos: l[k].pos, texto: `${l[k].texto.slice(0, 90)} antes de ${t.texto.slice(0, 40)}` });
  });
  return r;
}

/* os nomes que se pode chamar: os da biblioteca, os da camada React e os que o sistema dá aos dele (NOME, em icones.tsx) */
const camadaReact = join(BRAND, '_biblioteca/react'), daCamada = existsSync(camadaReact) ? readdirSync(camadaReact, { recursive: true }).filter(f => /(?:^|[\\/])icones\.tsx?$/.test(f)).map(f => join(camadaReact, f)) : [];
const chaves = t => [...(t.match(/\bNOMES?\b[^={]*=\s*\{([^{}]*)\}/)?.[1] || '').matchAll(/(?:^|[,\s])(['"]?)([\w-]+)\1\s*:/g)].map(m => m[2]);
const nomesDeIcone = app => new Set([...Object.keys(NRO_ICONES), ...[...daCamada, ...app.estatico.icones.map(f => join(app.repo, f)).filter(existsSync)].flatMap(f => chaves(readFileSync(f, 'utf8')))]);
const CHAMA_ICONE = /\bUI\.ic\(\s*(['"])([\w-]+)\1\s*[,)]|<Ic\b[^>]*?\sn=(?:\{\s*)?(['"])([\w-]+)\3/g;

/* ---------------- a auditoria ---------------- */
export function auditarMarca(app, { alvos = [], regras = null } = {}) {
  const achados = [], usos = { Cor: 0, Letra: 0, Forma: 0, Biblioteca: 0, Texto: 0 }, excecoes = { com: 0, sem: 0 };
  const tokens = lerTokens(lerSeExiste(app, app.tokens));
  const semRaios = new Map([...tokens].filter(([k]) => !RAIO.has(k) && k !== '--pilula'));
  const daBiblioteca = classesDeBase([...lerSeExiste(app, app.biblioteca), ...lerSeExiste(app, app.bibliotecaAntiga)]);
  const synapse = CFG.synapse.toLowerCase();
  const arquivos = arquivosDoApp(app, alvos), icones = nomesDeIcone(app);

  for (const nome of arquivos) {
    const bruto = readFileSync(join(app.repo, nome), 'utf8'), linhas = bruto.split('\n');
    const comeco = [0]; for (const l of linhas) comeco.push(comeco.at(-1) + l.length + 1);
    const linhaDe = pos => { let a = 0, b = comeco.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (comeco[m] <= pos) a = m; else b = m - 1; } return a; };
    const peca = app.estatico.pecas.some(p => casa(p, nome));
    /* TV e painel de parede: a letra cresce com a tela e não cabe na escala do computador; o mínimo (M02) continua valendo */
    const deLonge = (app.estatico.deLonge || []).some(p => casa(p, nome));
    const deTokens = (app.estatico.tokens || []).some(t => casa(t, nome)), deIcones = app.estatico.icones.includes(nome), podeDefinir = (app.estatico.defineTokens || []).some(t => casa(t, nome));
    linhas.forEach((l, n) => {
      if (!/auditar:\s*ok/.test(l)) return;
      if (/auditar:\s*ok\s*[,:]\s*\p{L}[^*]{3,}/u.test(l)) excecoes.com++;
      else { excecoes.sem++; achados.push({ regra: 'M00', arquivo: nome, linha: n + 1, trecho: l.trim().slice(0, 120), id: 'M00' }); }
    });
    const apontar = (regra, pos, trecho, detalhe) => {
      if (regras && !regras.includes(regra)) return;
      const n = linhaDe(pos);
      const motivo = linhas[n].match(/auditar:\s*ok\s*[,:]\s*(\p{L}.*)/u)?.[1];
      if (motivo && (regra !== 'M05' || GRADIENTE.test(motivo))) return;
      const t = trecho.replace(/\uE000+/g, '…').replace(/\uE001+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140);
      achados.push({ regra, arquivo: nome, linha: n + 1, trecho: t, ...(detalhe ? { detalhe } : {}) });
    };

    if (nome === CFG.paresNaLuz.arquivo) for (const x of paresNaLuz(bruto)) { usos.Cor++; apontar('M29', x.pos, `${x.token}:${x.valor}`, x.mal.map(m => `${br(m.razao, 2)} sobre ${m.em}`).join(', ')); }
    const { folhas, estilos, textos, tags, literais } = lerArquivo(nome, bruto);
    const declarar = (d, sel, emAtributo, irmas = []) => {
      const onde = emAtributo ? `style="${d.prop}:${d.valor}"` : `${sel.replace(/\s+/g, ' ').slice(-60)}{${d.prop}:${d.valor}}`;
      const v = d.valor.replace(/!important/, '').trim(), real = resolverVar(v, tokens);
      const define = d.prop.startsWith('--');

      /* cor */
      if (!peca && !deTokens && !(define && podeDefinir) && PROP_COR.test(d.prop)) {
        const literaisDeCor = [...v.replace(/url\([^)]*\)/g, '').matchAll(COR_LITERAL)].map(m => m[0]).filter(c => !/^\w+\(\s*(?:var\(|from\b|\uE000)/.test(c));
        const nomes = define ? [] : [...v.replace(/var\([^)]*\)|url\([^)]*\)|["'][^"']*["']/g, '').matchAll(COR_NOME)].map(m => m[0]);
        const ha = literaisDeCor.length + nomes.length;
        if (ha || /var\(|currentcolor|transparent/i.test(v)) usos.Cor++;
        if (ha) apontar('M01', d.pos, onde, [...literaisDeCor, ...nomes].join(', '));
        if (!define && real.toLowerCase().includes(synapse) && !re.synapse.test(sel) && !/mask/.test(d.prop)) apontar('M09', d.pos, onde);
        /* a família diz o assunto: numa propriedade --x é dado; escrita direto na regra, é enfeite */
        if (!define && FAMILIA.test(v) && !re.dado.test(sel)) apontar('M26', d.pos, onde);
      }
      if (peca) return;
      if (deTokens && define) return;

      /* letra */
      if (d.prop === 'font-size' || (d.prop === 'font' && !/^(inherit|initial|unset|\uE000)/.test(v))) {
        usos.Letra++;
        const tam = d.prop === 'font' ? (v.match(/(?:^|\s)((?:clamp|calc|min|max|var)\((?:[^()]|\([^()]*\))*\)|[\d.]+(?:px|rem|em|%|pt|vw|vh))(?=\s*(?:\/|\s))/) || [])[1] : v;
        if (tam) letra(d, onde, tam, re.hora.test(sel) && irmas.some(i => /^font/.test(i.prop) && /IBM Plex Mono|monospace/.test(resolverVar(i.valor, tokens))));
      }
      if (d.prop === 'font-family' || d.prop === 'font') {
        if (d.prop === 'font-family') usos.Letra++;
        if (!/^@font-face/.test(sel) && /(['"]?)(Archivo|Instrument|IBM Plex|NRO |Inter\b|Helvetica|Arial|Georgia|Times|Courier|Menlo|system-ui|-apple-system)/.test(v)) apontar('M18', d.pos, onde);
        if (/NRO Serif|Instrument Serif/.test(real) && !/^@font-face/.test(sel) && !re.serifa.test(sel)) apontar('M10', d.pos, onde);
        if (/IBM Plex Mono|monospace/.test(real) && !/^@font-face/.test(sel) && !re.codigo.test(sel) && !re.hora.test(sel)) apontar('M21', d.pos, onde);
      }
      if (d.prop === 'text-transform') { usos.Letra++; if (/uppercase/.test(v) && !new RegExp(CFG.caixaAlta, 'i').test(sel)) apontar('M08', d.pos, onde); }

      /* forma */
      if (/radius$/.test(d.prop)) {
        usos.Forma++;
        /* resolve os apelidos (--r, --r-chip) até chegar num nome da biblioteca, e para nele */
        const cru = resolverVar(v.replace(VAR_RAIO, 'var($1)'), semRaios), partes = separar(cru.replace(/\//g, ' '), ' ');
        const px = x => parseFloat(RAIO.get(x.match(/^var\((--[\w-]+)\)$/)?.[1])?.[0] ?? (/^[\d.]+px$/.test(x) ? x : NaN));
        const alta = parseFloat(resolverVar(irmas.find(i => i.prop === 'height')?.valor ?? irmas.find(i => i.prop === 'min-height')?.valor ?? '', tokens)), maior = Math.max(...partes.map(px).filter(n => !isNaN(n)), 0);
        const fora = separar(sel).filter(x => !re.pilula.test(x)), redondo = separar(sel).every(x => re.redondo.test(x));
        const pilula = /var\(--pilula\)/.test(cru) || maior >= 99 || alta >= 14 && maior * 2 > alta;
        if (pilula && fora.length && !redondo) apontar('M27', d.pos, onde, /var\(--pilula\)/.test(cru) || maior >= 99 ? undefined : `raio ${br(maior)} em ${br(alta)} px de altura`);
        else if (!pilula) {
          const ruins = partes.filter(x => !(/^0(px|%)?$|^(inherit|initial|unset)$|calc\(|\uE000/.test(x) || RAIO.has(x.match(/^var\((--[\w-]+)\)$/)?.[1]) || /^(50|100)%$/.test(x) && redondo || deLonge && /^[\d.]+rem$/.test(x)));
          if (ruins.length) apontar('M04', d.pos, onde, /%$/.test(ruins[0]) ? 'círculo que não é retrato, ponto nem marca de estado' : [...RAIO].find(([, l]) => l.includes(ruins[0])) ? `escreva var(${[...RAIO].find(([, l]) => l.includes(ruins[0]))[0]})` : cru === v ? undefined : `vale ${cru}`);
        }
      }
      /* linear-gradient(cor 0 0), de uma cor só, é o jeito de pintar uma barra chapada */
      const chapado = [...v.matchAll(/gradient\(((?:[^()]|\((?:[^()]|\([^()]*\))*\))*)\)/g)].every(m => separar(m[1]).length === 1), aVista = /gradient\(/.test(v);
      if (/gradient\(/.test(real) && !(define && !aVista) && !(aVista && chapado)) { usos.Forma++; if (aVista || !re.luz.test(sel)) apontar('M05', d.pos, onde, aVista ? undefined : 'o brilho é da mesa, só na casca'); }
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
    const letra = (d, onde, tam, naHora) => {
      const r = resolverVar(tam, tokens).trim(), porToken = /^var\(/.test(tam);
      const px = r.match(/^([\d.]+)(px|rem|pt)$/), menor = r.match(/^clamp\(\s*([\d.]+)(px|rem)/), rel = r.match(/^([\d.]+)(em|%)$/);
      const valor = m => +m[1] * ({ px: 1, rem: 16, pt: 4 / 3 })[m[2]];
      if (px) { const n = valor(px); if (n && n < (naHora ? CFG.minimo : CFG.minimoForaDaHora)) apontar('M02', d.pos, onde, porToken ? `vale ${r}` : undefined); else if (n && !deLonge && !CFG.escala.includes(n)) apontar('M03', d.pos, onde, porToken ? `vale ${r}` : undefined); }
      else if (menor) { if (valor(menor) < CFG.minimoForaDaHora) apontar('M02', d.pos, onde); else if (!porToken && !deLonge) apontar('M03', d.pos, onde); }
      else if (rel) { if (+rel[1] !== (rel[2] === 'em' ? 1 : 100)) apontar('M03', d.pos, onde, 'tamanho relativo: muda com o que está em volta'); }
    };

    for (const f of folhas) for (const r of lerFolha(f.texto, f.pos)) {
      for (const d of r.decls) declarar(d, r.seletor, false, r.decls);
      if (peca) continue;
      const visuais = r.decls.filter(d => PROP_VISUAL.test(d.prop));
      const suj = separar(r.seletor).map(s => classesDe(sujeito(s))[0]).find(c => daBiblioteca.has(c));
      if (classesDe(r.seletor).some(c => /^(?:n-)?(?:pulso|batimento|ecg)$/.test(c))) apontar('M22', r.ini + f.texto.slice(r.ini - f.pos).search(/\S/), r.seletor.replace(/\s+/g, ' '));
      /* o rótulo de cima do título com fundo, contorno ou canto próprio */
      if (/eyebrow|\bolho\b|kicker|sobretit/i.test(sujeito(separar(r.seletor)[0] || ''))) { const d = r.decls.find(d => /^(background(-color)?|border|border-radius)$/.test(d.prop) && !/^(none|0|0px|transparent|inherit|unset)$/.test(d.valor)); if (d) { usos.Forma++; apontar('M28', d.pos, `${r.seletor.replace(/\s+/g, ' ').slice(-60)}{${d.prop}:${d.valor}}`); } }
      /* .n-widget .x{background:var(--superficie)}: a folha dentro da folha */
      for (const parte of separar(r.seletor)) {
        const fora = classesDe(parte.slice(0, parte.length - sujeito(parte).length)).find(c => CFG.superficies.planos.includes(c)), d = r.decls.find(d => /^background(-color)?$/.test(d.prop) && /^var\(--(superficie|card)\)$/.test(d.valor));
        if (fora && d) { usos.Forma++; apontar('M23', d.pos, `${parte.replace(/\s+/g, ' ')}{${d.prop}:${d.valor}}`, `dentro de .${fora}`); break; }
      }
      usos.Biblioteca++;
      const soTamanho = /^(?:n-)?ic$/.test(suj || '') && visuais.every(d => d.prop === 'height');
      if (suj && visuais.length && !soTamanho && !r.seletor.startsWith('@')) apontar('M12', r.ini + (f.texto.slice(r.ini - f.pos).match(/^\s*/)[0].length), `${r.seletor.replace(/\s+/g, ' ').slice(0, 90)}{${visuais.map(d => d.prop).join(', ')}}`, `.${suj} é da biblioteca`);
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
      /* com o desenho vindo de uma variável não é cópia */
      if (m[1] === m[2] && +m[1] <= 32 && !/^\s*\$?\{/.test(bruto.slice(t.pos + t.texto.length))) apontar('M11', t.pos, bruto.slice(t.pos, t.pos + 220).replace(/\s(?:fill|stroke[\w-]*|xmlns|width|height|aria-hidden)=(?:"[^"]*"|\{[^}]*\})/g, ''));
    }

    if (!nome.endsWith('.css')) for (const m of lerScriptOuHtml(nome, bruto).matchAll(CHAMA_ICONE)) { usos.Biblioteca++; if (!icones.has(m[2] || m[4])) apontar('M35', m.index, m[0], m[2] || m[4]); }

    for (const x of rotulosAcimaDoTitulo(tags)) apontar('M28', x.pos, x.texto);
    if (!peca) {
      for (const m of (nome.endsWith('.css') ? '' : lerScriptOuHtml(nome, bruto)).matchAll(PULSO)) apontar('M22', m.index, bruto.slice(Math.max(0, m.index - 10), m.index + 50));
      for (const l of literais) for (const m of l.texto.matchAll(/NRO Serif|Instrument Serif/g)) if (!folhas.some(f => l.pos + m.index >= f.pos && l.pos + m.index < f.pos + f.texto.length) && !estilos.some(e => l.pos + m.index >= e.pos && l.pos + m.index < e.pos + e.texto.length)) apontar('M10', l.pos + m.index, l.texto.slice(Math.max(0, m.index - 30), m.index + 30));
      for (const x of superficiesAninhadas(tags)) { usos.Forma++; if (x.fora) apontar('M23', x.pos, x.texto, `dentro de .${x.fora}`); }
    }

    /* títulos e vazios, no que está escrito no código. No portal, testes/textos.mjs vê também o que se monta na hora */
    if (!nome.endsWith('.css') && !peca) {
      const limpo = lerScriptOuHtml(nome, bruto), livre = (app.estatico.titulosLivres || []).some(p => casa(p, nome));
      for (const m of limpo.matchAll(TITULO)) {
        const t = (m[1] ?? m[2] ?? m[3] ?? m[4]).replace(/\$\{(?:[^{}`]|`[^`]*`|\{[^{}]*\})*\}/g, '…').replace(/\s+/g, ' ').trim(); if (!/^[^\p{L}]*\p{Lu}/u.test(t) || livre || ERRO.test(t)) continue;
        usos.Texto++;
        const confirma = /(?:perguntar|confirmar)\s*\([^;]*$/.test(limpo.slice(Math.max(0, m.index - 300), m.index)) || /^[^;]{0,400}?\bbotao\s*:/.test(limpo.slice(m.index + m[0].length)), d = ARTIGO.test(t) ? 'começa com artigo' : confirma ? null : /\?$/.test(t) ? 'é uma pergunta' : FRASE.test(t) ? 'é uma frase' : null;
        if (d) apontar('M33', m.index, t.slice(0, 60), d);
      }
      for (const m of limpo.matchAll(/\bvazio\(\{[^{}]*\btitulo\s*:\s*(?:['"`]([^'"`\n]*))?[^{}]*\btexto\s*:[^{}]*/g)) if (!ERRO.test(m[1] || '')) apontar('M34', m.index, bruto.slice(m.index, m.index + 90));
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
      for (const v of VOCAB) if ((!v.apps || v.apps.includes(app.id)) && !(v.menos && new RegExp(v.menos).test(nome))) for (const m of semTag.matchAll(v.re)) apontar('M17', t.pos + m.index, perto(m.index), `"${m[0]}": use ${v.use}`);
    }
  }

  const visto = new Set(), unicos = achados.filter(a => { const k = `${a.regra}|${a.arquivo}|${a.linha}|${a.trecho}`; if (visto.has(k)) return false; visto.add(k); return true; });
  unicos.sort((a, b) => a.regra.localeCompare(b.regra) || a.arquivo.localeCompare(b.arquivo) || a.linha - b.linha);
  return { arquivos, achados: unicos, usos, excecoes };
}

/* ---------------- a tela aberta ----------------
   O que só se vê com a página montada. O navegador só é chamado aqui: ler
   o código continua sem depender dele. */
export async function auditarTelas(app, r, { rotas, todas, url, tema, aoMedir } = {}) {
  const { abrirNavegador, subir, abrirRota, abrirCamada, assentar } = await import('./comum/navegador.mjs');
  const { instalar, marcaNaTela } = await import('./comum/na-pagina.mjs');
  const { rotasDe } = await import('./acesso.mjs');
  const { temas, larguras, janelas = [] } = app.rotas, [w, h] = Object.values(larguras)[0];
  const fila = [...rotasDe(app, { todas, rotas }), ...janelas.filter(j => !rotas?.length || rotas.includes(j.rota))];
  const vivo = await subir(app, { url }), nav = await abrirNavegador(), telas = [], falhou = [];
  for (const x of fila) {
    const onde = `tela ${x.rota}${x.nome ? `, ${x.nome}` : ''}`;
    let ctx;
    try {
      const a = await abrirRota(nav, app, vivo, { rota: x.rota, tema: temas[tema] || Object.values(temas)[0], largura: w, altura: h }); ctx = a.ctx;
      await assentar(a.p); await a.p.evaluate(instalar);
      if (x.abrir) { const d = await abrirCamada(a.p, x); if (!d.abriu) throw new Error(d.motivo); }
      const l = await a.p.evaluate(marcaNaTela, { synapse: CFG.synapse, redondo: CFG.seletores.redondo, dentro: x.abrir ? '[data-aud-janela]' : null });
      for (const f of l) if (REGRAS[f.regra]) r.achados.push({ regra: f.regra, arquivo: onde, linha: 0, trecho: f.alvo, ...(f.detalhe || f.n > 1 ? { detalhe: [f.detalhe, f.n > 1 ? `${f.n} vezes` : ''].filter(Boolean).join(', ') } : {}) });
      r.usos.Forma += 3; r.usos.Cor++; r.usos.Letra++; telas.push(onde);
    } catch (e) { falhou.push(`${onde}: ${String(e.message || e).split('\n')[0].slice(0, 120)}`); }
    finally { await ctx?.close(); aoMedir?.(telas.length + falhou.length, fila.length); }
  }
  await nav.close(); vivo.fechar();
  return Object.assign(r, { telas, telasQueFalharam: falhou });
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
  return { ...cabecalhoDoRelatorio('marca', app), arquivos: r.arquivos.length, ...(r.telas ? { telas: r.telas.length, telasQueFalharam: r.telasQueFalharam } : {}), total: r.achados.length, excecoes: r.excecoes, notas, porRegra, porArquivo, chaves };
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
  const op = argumentos(process.argv.slice(2), ['app', 'base', 'raiz', 'regra', 'max', 'rotas', 'url', 'tema']);
  if (op.regras) {
    for (const [k, [g, grav, o, como]] of Object.entries(REGRAS)) console.log(`${k}  ${ROTULO[grav].padEnd(9)} ${g.padEnd(11)} ${o}\n     ${como}`);
    process.exit(0);
  }
  const app = lerApp(op.app, op.raiz), regras = op.regra ? lista(op.regra) : null;
  const r = auditarMarca(app, { alvos: op._, regras });
  if (op.telas || op.rotas) { await auditarTelas(app, r, { rotas: op.rotas && lista(op.rotas), todas: op.todas, url: op.url, tema: op.tema }); if (regras) r.achados = r.achados.filter(a => regras.includes(a.regra)); }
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
      for (const a of l.slice(0, max)) console.log(`    ${a.arquivo}${a.linha ? `:${a.linha}` : ''}  ${a.trecho.slice(0, 110)}${a.detalhe ? `  [${a.detalhe}]` : ''}`);
      if (l.length > max) console.log(`    e mais ${br(l.length - max)} (--max ${l.length}, ou --regra ${k})`);
    }
    console.log(`\n${app.nome}: ${plural(rel.arquivos, 'arquivo', 'arquivos')}${r.telas ? ` e ${plural(r.telas.length, 'tela aberta', 'telas abertas')}` : ''}, ${plural(rel.total, 'desvio', 'desvios')}, ${plural(r.excecoes.com, 'exceção com motivo', 'exceções com motivo')}`);
    for (const f of r.telasQueFalharam || []) console.log(`  não abriu: ${f}`);
    if (op.resumo) for (const [k, n] of Object.entries(rel.porRegra).sort((a, b) => b[1] - a[1])) console.log(`  ${k}  ${br(n).padStart(6)}  ${REGRAS[k][2]}`);
    if (!regras) console.log('  ' + Object.entries(rel.notas).map(([g, n]) => `${g} ${br(n.nota, 1)}`).join('   '));
    for (const g of GRAVIDADES) { const n = novos.filter(a => REGRAS[a.regra][1] === g).length; if (n) console.log(`  ${ROTULO[g].padEnd(9)} ${br(n).padStart(6)}${base ? (n === 1 ? ' novo' : ' novos') : ''}`); }
    if (base) console.log(falhas.length ? `\nFALHOU: ${plural(falhas.length, 'desvio novo', 'desvios novos')} além da linha de base de ${base.em.slice(0, 10)}.` : `\nPassou: nada novo além da linha de base de ${base.em.slice(0, 10)}.`);
  }
  terminar(falhas.length);
}
