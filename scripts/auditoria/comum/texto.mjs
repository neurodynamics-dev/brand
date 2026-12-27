/* ============================================================
   texto.mjs · acha, dentro de JS, TSX e HTML, o que vira tela:
   marcação em template, textos, atributos e estilos em linha

   É um leitor léxico, não um compilador: sabe onde começa e termina
   cada texto, comentário e template, e isso basta para o auditor. Tudo
   que ele devolve mantém a posição original no arquivo.
   ============================================================ */

/* o lugar de um ${valor} e o de uma tag, com o mesmo comprimento de antes */
export const VALOR = '\uE000', TAG = '\uE001';
const encher = (t, c) => t.replace(/[^\n]/g, c);

/** Os textos de um arquivo JS ou TSX: [{ tipo:'texto'|'template', ini, texto }] e o código sem comentário. */
export function lerScript(s) {
  const partes = [], limpo = s.split('');
  const apagar = (de, ate) => { for (let k = de; k < ate; k++) if (limpo[k] !== '\n') limpo[k] = ' '; };
  let i = 0;
  /* o que veio antes diz se "/" abre uma expressão regular ou divide */
  const abreRegex = () => {
    let k = i - 1;
    while (k >= 0 && /\s/.test(limpo[k])) k--;
    if (k < 0) return true;
    if (s[i + 1] === '>' || limpo[k] === '<') return false; /* fim de tag em TSX */
    if (/[(,=:[!&|?{};+\-*%~^>]/.test(limpo[k])) return true;
    const m = s.slice(Math.max(0, k - 11), k + 1).match(/(?:^|[^\w$.])(return|typeof|case|in|of|delete|void|throw|new|else|do|await)$/);
    return !!m;
  };
  const codigo = fecha => {
    let prof = 0;
    for (; i < s.length; i++) {
      const c = s[i], d = s[i + 1];
      if (c === '/' && d === '/') { const f = s.indexOf('\n', i); const a = f < 0 ? s.length : f; apagar(i, a); i = a - 1; }
      else if (c === '/' && d === '*') { const f = s.indexOf('*/', i + 2); const a = f < 0 ? s.length : f + 2; apagar(i, a); i = a - 1; }
      else if (c === '/' && abreRegex()) {
        let classe = false;
        for (i++; i < s.length && s[i] !== '\n'; i++) { if (s[i] === '\\') i++; else if (s[i] === '[') classe = true; else if (s[i] === ']') classe = false; else if (s[i] === '/' && !classe) break; }
      } else if (c === '"' || c === "'") {
        const ini = i + 1;
        for (i++; i < s.length && s[i] !== c && s[i] !== '\n'; i++) if (s[i] === '\\') i++;
        partes.push({ tipo: 'texto', ini, texto: s.slice(ini, i) });
      } else if (c === '`') template();
      else if (c === '{') prof++;
      else if (c === '}') { if (fecha && !prof) return; prof--; }
    }
  };
  const template = () => {
    const ini = ++i; let t = '';
    for (; i < s.length && s[i] !== '`'; i++) {
      if (s[i] === '\\') { t += s.slice(i, i + 2); i++; }
      else if (s[i] === '$' && s[i + 1] === '{') { const de = i; i += 2; codigo(true); t += encher(s.slice(de, i + 1), VALOR); }
      else t += s[i];
    }
    partes.push({ tipo: 'template', ini, texto: t });
  };
  codigo(false);
  return { partes: partes.sort((a, b) => a.ini - b.ini), limpo: limpo.join('') };
}

const TEM_TAG = /<\/?[a-zA-Z][^<>]*>|<[a-zA-Z][\w-]*\s/;
const NOMES = 'title|placeholder|aria-label|aria-description|alt|data-dica|data-titulo|label';
const NAO_E_TEXTO = /^[\s\d\W_]*$/u;
/* endereço, seletor, classe, nome de campo, SQL de seleção: não é frase */
const PARECE_CODIGO = t => /^[\w\-./#:?=&%@$*+,()[\]{}|\\^~<>"'!;\uE000]+$/.test(t) && !/^[A-ZÀ-Ú][a-zà-ú]+[.!?:…]?$/.test(t);

/** Uma marcação: os textos que aparecem, os atributos e os style="", com a posição de cada um. */
export function lerMarcacao(html, desloca = 0) {
  const s = html.replace(/<!--[\s\S]*?-->/g, m => encher(m, ' '));
  const estilos = [], folhas = [], textos = [], tags = [];
  const semBloco = s.replace(/<(style|script)\b([^>]*)>([\s\S]*?)<\/\1>/gi, (m, nome, at, corpo, pos) => {
    if (nome.toLowerCase() === 'style') folhas.push({ texto: corpo, pos: pos + m.indexOf(corpo) + desloca });
    return `<${nome}${at}>${encher(corpo, ' ')}</${nome}>`;
  });
  const corrido = semBloco.replace(/<\/?[a-zA-Z](?:[^<>"']|"[^"]*"|'[^']*')*>?/g, (m, pos) => {
    tags.push({ pos: pos + desloca, texto: m, ate: desloca + html.length });
    for (const a of m.matchAll(/\sstyle\s*=\s*("([^"]*)"|'([^']*)')/g)) { const v = a[2] ?? a[3]; estilos.push({ pos: pos + desloca + a.index + a[0].length - v.length - 1, texto: v }); }
    for (const a of m.matchAll(new RegExp(`\\s(${NOMES})\\s*=\\s*("([^"]*)"|'([^']*)')`, 'g'))) { const v = a[3] ?? a[4]; if (v && !NAO_E_TEXTO.test(v)) textos.push({ pos: pos + desloca + a.index + a[0].length - v.length - 1, texto: v, onde: a[1] }); }
    return encher(m, TAG);
  });
  /* tag de bloco separa frases; a de linha (b, a, span) continua a mesma */
  let de = 0;
  const fechar = ate => { const t = corrido.slice(de, ate); if (/[·—–]/.test(t) || !NAO_E_TEXTO.test(t.replace(/[\uE000\uE001]/g, ''))) textos.push({ pos: de + desloca, texto: t, onde: 'texto' }); };
  for (const g of tags) if (!/^<\/?(b|strong|i|em|a|span|small|code|kbd|abbr|time|mark|sup|sub|u|svg|path|circle|rect|line|polyline|polygon|g)\b/i.test(g.texto)) { fechar(g.pos - desloca); de = g.pos - desloca + g.texto.length; }
  fechar(corrido.length);
  return { textos, estilos, folhas, tags };
}

/** O texto entre tags do TSX, que não é string: <b>Assim</b>. */
function textosDoTSX(limpo) {
  const r = [];
  for (const m of limpo.matchAll(/>([^<>{}]*[A-Za-zÀ-ú·—–][^<>{}]*)(?=[<{])|\}([^<>{}`'"=;]*[A-Za-zÀ-ú·—–][^<>{}`'"=;]*)(?=<\/|<[a-zA-Z]|\{)/g)) {
    const t = m[1] ?? m[2];
    if (/=>|===|&&|\|\||[;=]|\breturn\b|\bconst\b|\(\)|^\s*[,)\]]|\?\s*$|^\s*[:?]/.test(t) || NAO_E_TEXTO.test(t) && !/[·—–]/.test(t)) continue;
    r.push({ pos: m.index + 1, texto: t, onde: 'texto' });
  }
  return r;
}

/** Tudo o que o auditor lê num arquivo. */
export function lerArquivo(nome, s) {
  const ext = nome.match(/\.(\w+)$/)[1].toLowerCase();
  if (ext === 'css') return { folhas: [{ pos: 0, texto: s }], estilos: [], textos: [], tags: [], literais: [] };
  if (ext === 'html') {
    const m = { literais: [], ...lerMarcacao(s) }, scripts = [];
    for (const x of s.matchAll(/<script\b(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/gi)) if (!/type\s*=\s*["'](?:application|text\/template)/.test(x[1])) scripts.push({ pos: x.index + x[0].indexOf('>') + 1, texto: x[2] });
    for (const x of scripts) { const j = doScript(x.texto, x.pos, false); for (const k of ['folhas', 'estilos', 'textos', 'tags', 'literais']) m[k].push(...j[k]); }
    return m;
  }
  return doScript(s, 0, ext === 'tsx' || ext === 'jsx');
}

function doScript(s, desloca, tsx) {
  const { partes, limpo } = lerScript(s);
  const r = { folhas: [], estilos: [], textos: [], tags: [], literais: [] };
  for (const p of partes) {
    const pos = p.ini + desloca;
    r.literais.push({ pos, texto: p.texto });
    if (TEM_TAG.test(p.texto)) { const m = lerMarcacao(p.texto, pos); for (const k of ['folhas', 'estilos', 'textos', 'tags']) r[k].push(...m[k]); }
    else if (/[{;]\s*[\w-]+\s*:[^;{}]+[;}]/.test(p.texto) && /\{/.test(p.texto) && p.tipo === 'template') r.folhas.push({ pos, texto: p.texto });
    else if (p.texto.trim() && (/[·—–]/.test(p.texto) || !NAO_E_TEXTO.test(p.texto) && !PARECE_CODIGO(p.texto))) r.textos.push({ pos, texto: p.texto, onde: 'string' });
  }
  if (tsx) {
    /* em TSX a string de atributo já veio acima; falta o texto solto e as tags */
    const semTexto = limpo.split('');
    for (const p of partes) for (let k = p.ini; k < p.ini + p.texto.length; k++) if (semTexto[k] !== '\n') semTexto[k] = VALOR;
    r.textos.push(...textosDoTSX(semTexto.join('')).map(t => ({ ...t, pos: t.pos + desloca })));
    for (const m of limpo.matchAll(/<svg\b[^>]*>/g)) r.tags.push({ pos: m.index + desloca, texto: m[0] });
    for (const m of limpo.matchAll(/\bstyle=\{\{([\s\S]*?)\}(?:\s*as\s+[\w.<>, ]+)?\s*\}/g)) r.estilos.push({ pos: m.index + desloca + 8, tsx: true, texto: m[1] });
  }
  return r;
}
