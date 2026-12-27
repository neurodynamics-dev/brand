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
import { join, dirname, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const AQUI = join(dirname(fileURLToPath(import.meta.url)), '..');
export const BRAND = resolve(AQUI, '..', '..');
export const LINHAS_DE_BASE = join(BRAND, 'sistema-visual', 'auditoria');
export const GRAVIDADES = ['impede', 'corrigir', 'sugestao'];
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

/* o que começa com _ é modelo, não sistema */
export const APPS = readdirSync(join(AQUI, 'apps')).filter(n => !n.startsWith('_') && existsSync(join(AQUI, 'apps', n, 'app.json')));
/** Onde está a pasta de uma ficha. `../docs/web` vale também com o docs um nível abaixo ou acima (../organizacao/docs/web). */
export function acharPasta(rel) {
  const certa = resolve(BRAND, rel); if (existsSync(certa) || !rel.startsWith('../')) return certa;
  const lado = join(BRAND, '..'), resto = rel.slice(3), dirs = d => { try { return readdirSync(d, { withFileTypes: true }).filter(x => x.isDirectory() && !x.name.startsWith('.')).map(x => join(d, x.name)); } catch { return []; } };
  return [...dirs(lado).filter(d => d !== BRAND), join(lado, '..')].map(d => join(d, resto)).find(existsSync) || certa;
}
/** A raiz do repositório em que uma pasta está: é lá que ficam .claude e .github. Sem git, a própria pasta. */
export function raizDoRepositorio(pasta) {
  if (!relative(BRAND, pasta).startsWith('..')) return BRAND;
  for (let d = pasta; ; d = dirname(d)) { if (existsSync(join(d, '.git'))) return d; if (dirname(d) === d) return pasta; }
}
/** Os sistemas que recebem a biblioteca: { id, repo, raiz, pasta, react }, com a pasta em que ela mora em cada um e, se houver, a da camada React. */
export const sistemas = () => APPS.map(id => ({ id, ...json(join(AQUI, 'apps', id, 'app.json')) })).filter(a => a.repositorio !== '.' && a.biblioteca?.[0]?.endsWith('/nro-ui.css'))
  .map(a => { const repo = acharPasta(a.repositorio); return { id: a.id, repo, raiz: raizDoRepositorio(repo), pasta: dirname(a.biblioteca[0]), react: a.react }; });
/** A ficha do app: app.json, rotas.json e orcamento.json, com a pasta do repositório resolvida. */
export function lerApp(nome, raiz) {
  if (!nome) sair(`diga qual app: --app ${APPS.join('|')}`);
  const pasta = join(AQUI, 'apps', nome);
  if (!existsSync(join(pasta, 'app.json'))) sair(`app desconhecido: ${nome}. Existem: ${APPS.join(', ')}. Sistema novo: node scripts/preparar-sistema.mjs ../pasta`);
  const app = json(join(pasta, 'app.json'));
  const repo = raiz ? resolve(raiz) : acharPasta(app.repositorio);
  if (!existsSync(repo)) sair(`${nome}: não achei ${repo}. Deixe os repositórios lado a lado ou use --raiz.`);
  /* a camada React é cópia da biblioteca, como public/ui: não conta como código do sistema */
  if (app.react) app.estatico.ignorar = [...app.estatico.ignorar, app.react];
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

/** Lê a parte de um auditor numa linha de base. Aceita o arquivo do tudo.mjs, o --json de um auditor ou `ultima`,
    a mais recente que tem aquele sistema. Sistema sem nenhuma: null, e tudo o que se achar conta. */
export function lerBase(arg, app, auditor) {
  if (!arg) return null;
  if (arg === true || arg === 'ultima') {
    const f = ultimaBase(app, auditor); if (!f) console.error(`${app} ainda não tem linha de base de ${auditor}: tudo conta`);
    return f && json(f).apps[app][auditor];
  }
  const f = resolve(arg); if (!existsSync(f)) sair(`linha de base não encontrada: ${arg}`);
  const b = json(f), parte = b.apps ? b.apps[app]?.[auditor] : b.auditor === auditor ? b : null;
  if (!parte) sair(`${f} não tem ${auditor} de ${app}`);
  return parte;
}
/** base-AAAA-MM-DD.json, de todos, ou base-<sistema>-AAAA-MM-DD.json, de um só. */
export function ultimaBase(app, auditor) {
  if (!existsSync(LINHAS_DE_BASE)) return null;
  const l = readdirSync(LINHAS_DE_BASE).map(n => [n.match(/^base-(?:([\w-]+)-)?(\d{4}-\d{2}-\d{2})\.json$/), n]).filter(([m]) => m && (!m[1] || m[1] === app)).sort(([a], [b]) => b[2].localeCompare(a[2]) || (b[1] ? 1 : 0) - (a[1] ? 1 : 0));
  return l.map(([, n]) => join(LINHAS_DE_BASE, n)).find(f => json(f).apps?.[app]?.[auditor]) || null;
}

export function commitDe(repo) {
  const git = (...a) => execFileSync('git', a, { cwd: repo, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  try { return git('rev-parse', '--short', 'HEAD') + (git('status', '--porcelain', '-uno') ? ' com mudanças' : ''); } catch { return null; }
}
/** Só a parte que muda de um relatório para outro: sem isto, dois relatórios iguais dariam diff. */
export const cabecalhoDoRelatorio = (auditor, app) => ({ auditor, app: app.id, nome: app.nome, em: new Date().toISOString(), commit: commitDe(app.repo) });

export const br = (n, casas = 0) => Number(n).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
export const plural = (n, um, varios) => `${br(n)} ${n === 1 ? um : varios}`;

/** Termina com 1 quando há falha que não estava na base. Sugestão não derruba. */
export function terminar(falhas) { process.exitCode = falhas ? 1 : 0; }
