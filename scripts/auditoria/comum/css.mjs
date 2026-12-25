/* ============================================================
   css.mjs · um leitor de CSS pequeno, sem dependência

   Não valida: separa regras, seletores e declarações, com a posição de
   cada uma no arquivo. Serve para folhas, <style> e atributos style.
   ============================================================ */

/** Apaga os comentários sem mudar a posição de nada. */
export const semComentariosCSS = s => s.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));

/** Lê uma folha. `desloca` soma à posição (quando o CSS está dentro de outro arquivo). */
export function lerFolha(bruto, desloca = 0) {
  const s = semComentariosCSS(bruto), regras = [], pilha = [];
  let i = 0, ini = 0;
  const pular = q => { for (i++; i < s.length && s[i] !== q; i++) if (s[i] === '\\') i++; };
  while (i < s.length) {
    const c = s[i];
    if (c === '"' || c === "'") pular(c);
    else if (c === '(') { let n = 1; for (i++; i < s.length && n; i++) { if (s[i] === '(') n++; else if (s[i] === ')') n--; else if (s[i] === '"' || s[i] === "'") pular(s[i]); } i--; }
    else if (c === '{') {
      const cab = s.slice(ini, i).trim();
      const p = pilha.at(-1);
      if (cab.startsWith('@')) pilha.push({ em: [...(p?.em || []), cab], seletor: /^@(font-face|page|property)/.test(cab) ? cab : p?.seletor || '', decls: [], ini: ini + desloca, folha: /^@(font-face|page|property)/.test(cab) });
      else {
        /* seletor aninhado (&:hover) herda o de fora */
        const sel = p?.seletor && !p.folha ? `${p.seletor} ${cab}`.replace(/ &/g, '') : cab;
        pilha.push({ em: p?.em || [], seletor: sel, decls: [], ini: ini + desloca });
      }
      ini = i + 1;
    } else if (c === ';' || c === '}') {
      const p = pilha.at(-1);
      if (p) { const d = declaracao(s, ini, i, desloca); if (d) p.decls.push(d); }
      if (c === '}' && p) { pilha.pop(); if (p.decls.length) regras.push(p); }
      ini = i + 1;
    }
    i++;
  }
  return regras.sort((a, b) => a.ini - b.ini);
}

function declaracao(s, de, ate, desloca) {
  const t = s.slice(de, ate), k = t.indexOf(':');
  if (k < 0) return null;
  const prop = t.slice(0, k).trim(), valor = t.slice(k + 1).trim();
  if (!/^-{0,2}[a-zA-Z][\w-]*$/.test(prop) || !valor) return null;
  return { prop: prop.startsWith('--') ? prop : prop.toLowerCase(), valor, pos: de + desloca + t.search(/\S/) };
}

/** As declarações de um atributo style="". */
export function lerAtributo(texto, desloca = 0) {
  const r = [];
  let ini = 0, prof = 0;
  for (let i = 0; i <= texto.length; i++) {
    if (texto[i] === '(') prof++; else if (texto[i] === ')') prof--;
    if (i === texto.length || (texto[i] === ';' && prof <= 0)) { const d = declaracao(texto, ini, i, desloca); if (d) r.push(d); ini = i + 1; }
  }
  return r;
}

/** Separa por vírgula fora de parênteses. */
export function separar(v, por = ',') {
  const r = []; let prof = 0, atual = '';
  for (const c of v) {
    if (c === '(') prof++; else if (c === ')') prof--;
    if (!prof && (por === ' ' ? /\s/.test(c) : c === por)) { if (atual.trim()) r.push(atual.trim()); atual = ''; } else atual += c;
  }
  if (atual.trim()) r.push(atual.trim());
  return r;
}

/** Os valores das variáveis de uma ou mais folhas. A primeira folha que define um nome vence. */
export function lerTokens(folhas) {
  const t = new Map();
  for (const f of folhas) {
    const daFolha = new Map();
    for (const r of lerFolha(f)) {
      if (r.em.some(e => e.startsWith('@media'))) continue;
      for (const d of r.decls) if (d.prop.startsWith('--') && !daFolha.has(d.prop)) daFolha.set(d.prop, d.valor);
    }
    for (const [k, v] of daFolha) if (!t.has(k)) t.set(k, v);
  }
  return t;
}
/** Troca var(--x) pelo valor, até o fim (ou até não saber mais). */
export function resolverVar(valor, tokens, prof = 0) {
  if (prof > 12 || !valor.includes('var(')) return valor;
  const novo = valor.replace(/var\(\s*(--[\w-]+)\s*(?:,((?:[^()]|\([^()]*\))*))?\)/g, (m, n, resto) => tokens.get(n) ?? (resto !== undefined ? resto.trim() : m));
  return novo === valor ? valor : resolverVar(novo, tokens, prof + 1);
}

/** O último pedaço do seletor: o elemento que a regra pinta. */
export const sujeito = sel => {
  let prof = 0, corte = 0;
  for (let i = 0; i < sel.length; i++) {
    const c = sel[i];
    if (c === '(' || c === '[') prof++; else if (c === ')' || c === ']') prof--;
    else if (!prof && /[\s>+~]/.test(c)) corte = i + 1;
  }
  return sel.slice(corte);
};
/** As classes de um pedaço de seletor, na ordem, sem as de dentro de :not(), :has() e :where(). */
export const classesDe = pedaco => [...pedaco.replace(/\((?:[^()]|\([^()]*\))*\)/g, '').matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map(m => m[1]);
