/* ============================================================
   base.mjs · o que os auditores têm em comum: argumentos, a ficha
   de cada app, os pacotes, a linha de base e a saída

   A linha de base guarda quanto de cada desvio já existia. Um desvio
   é reconhecido pelo que ele é (regra e trecho), não pela linha: mudar
   um arquivo de lugar ou empurrar linhas não cria falha nova.
   ============================================================ */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { join, dirname, resolve, isAbsolute } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const AQUI = join(dirname(fileURLToPath(import.meta.url)), '..');
export const BRAND = join(AQUI, '..', '..');
export const LINHAS_DE_BASE = join(BRAND, 'sistema-visual', 'auditoria');
export const GRAVIDADES = ['impede', 'corrigir', 'sugestao'];
/* quanto cada gravidade pesa na ordem do que mais atrapalha */
export const PESO = { impede: 100, corrigir: 20, sugestao: 3 };
export const ROTULO = { impede: 'impede', corrigir: 'corrigir', sugestao: 'sugestão' };

/** `--chave valor`, `--chave=valor` e `--chave` (verdadeiro); repetir junta. */
export function argumentos(argv, comValor = []) {
  const op = { _: [] };
  const guardar = (k, v) => { op[k] = op[k] === undefined || typeof v === 'boolean' ? v : [].concat(op[k], v); };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { op._.push(a); continue; }
    const [k, ...resto] = a.slice(2).split('=');
    if (resto.length) guardar(k, resto.join('='));
    else if (comValor.includes(k)) {
      const v = argv[++i];
      if (v === undefined || v.startsWith('--')) sair(`--${k} pede um valor`);
      guardar(k, v);
    } else guardar(k, true);
  }
  return op;
}
export const lista = v => v === undefined || v === true ? [] : [].concat(v).flatMap(x => String(x).split(',')).filter(Boolean);
export function sair(msg, codigo = 2) { console.error(msg); process.exit(codigo); }

export const json = f => JSON.parse(readFileSync(f, 'utf8'));
const seExiste = (f, padrao) => (existsSync(f) ? json(f) : padrao);

export const APPS = readdirSync(join(AQUI, 'apps')).filter(n => existsSync(join(AQUI, 'apps', n, 'app.json')));
/** A ficha do app: app.json, rotas.json e orcamento.json, com a pasta do repositório resolvida. */
export function lerApp(nome, raiz) {
  if (!nome) sair(`diga qual app: --app ${APPS.join('|')}`);
  const pasta = join(AQUI, 'apps', nome);
  if (!existsSync(join(pasta, 'app.json'))) sair(`app desconhecido: ${nome}. Existem: ${APPS.join(', ')}`);
  const app = json(join(pasta, 'app.json'));
  const repo = raiz ? resolve(raiz) : resolve(BRAND, app.repositorio);
  if (!existsSync(repo)) sair(`${nome}: não achei ${repo}. Deixe os repositórios lado a lado ou use --raiz.`);
  return { ...app, id: nome, pasta, repo, rotas: seExiste(join(pasta, 'rotas.json'), null), orcamento: seExiste(join(pasta, 'orcamento.json'), null) };
}

/* ---------------- pacotes ----------------
   Primeiro os desta pasta, depois os do inventário (as mesmas versões)
   e, por fim, os do ambiente. */
const ONDE = [join(AQUI, 'package.json'), join(BRAND, 'scripts/inventario/package.json'), join(BRAND, 'scripts/package.json'), '/opt/node-tools/package.json'];
export function acharPacote(alvo) {
  for (const de of ONDE) { try { return createRequire(de).resolve(alvo); } catch { /* o próximo */ } }
  return sair(`falta o pacote ${alvo.split('/')[0]}. Rode: npm ci --prefix ${join('scripts', 'auditoria')}`);
}
export async function importarPacote(nome) {
  const m = await import(pathToFileURL(acharPacote(nome)).href);
  return m.default && !m.chromium ? { ...m.default, ...m } : m;
}

/* ---------------- linha de base ---------------- */
export const chave = (...partes) => createHash('sha1').update(partes.join('|').replace(/\s+/g, ' ').trim()).digest('hex').slice(0, 10);
export const contar = (m, k, n = 1) => { m[k] = (m[k] || 0) + n; return m; };

/** Lê a parte de um auditor numa linha de base. Aceita o arquivo do tudo.mjs, o --json de um auditor ou `ultima`. */
export function lerBase(arg, app, auditor) {
  if (!arg) return null;
  let f = arg === true || arg === 'ultima' ? ultimaBase() : isAbsolute(arg) ? arg : resolve(arg);
  if (!f || !existsSync(f)) sair(`linha de base não encontrada: ${arg}`);
  const b = json(f);
  const parte = b.apps ? b.apps[app]?.[auditor] : b.auditor === auditor ? b : null;
  if (!parte) sair(`${f} não tem ${auditor} de ${app}`);
  return parte;
}
export function ultimaBase() {
  if (!existsSync(LINHAS_DE_BASE)) return null;
  const n = readdirSync(LINHAS_DE_BASE).filter(x => /^base-\d{4}-\d{2}-\d{2}\.json$/.test(x)).sort().pop();
  return n ? join(LINHAS_DE_BASE, n) : null;
}

export function commitDe(repo) {
  try { return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: repo, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return null; }
}
/** Só a parte que muda de um relatório para outro: sem isto, dois relatórios iguais dariam diff. */
export const cabecalhoDoRelatorio = (auditor, app) => ({ auditor, app: app.id, nome: app.nome, em: new Date().toISOString(), commit: commitDe(app.repo) });

export const br = (n, casas = 0) => Number(n).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
export const plural = (n, um, varios) => `${br(n)} ${n === 1 ? um : varios}`;

/** Termina com 1 quando há falha que não estava na base. Sugestão não derruba. */
export function terminar(falhas) { process.exitCode = falhas ? 1 : 0; }
