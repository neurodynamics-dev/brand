#!/usr/bin/env node
/* ============================================================
   preparar-sistema.mjs · instala a biblioteca, as skills e os auditores
   num sistema que ainda não os tem

     node scripts/preparar-sistema.mjs ../docs --nome Docs
     node scripts/preparar-sistema.mjs ../broadcast-software --id broadcast --nome Broadcast --ui src/nro-ui
     node scripts/preparar-sistema.mjs ../docs --check    só confere (sai 1)

   Diga o repositório ou a pasta do sistema: com o Vite em docs/web, ele é
   achado sozinho; .claude e .github ficam na raiz do repositório. Opções,
   quando a escolha automática não serve:
     --id docs             o nome em --app (padrão: o do repositório)
     --ui public/ui        onde mora a biblioteca (com Vite, public/ui; sem, ui). Fora de public/,
                           como src/nro-ui, ela entra no pacote do Vite por import: para quem só
                           serve o que o build gera, como o celular do Broadcast
     --servir dist         a pasta que vai ao ar (com Vite, dist; sem, a própria)
     --react src/nro       onde mora a camada React (só se o package.json tem react)

   Nada que já existe é trocado, menos as cópias da biblioteca e das skills.
   Rodar de novo atualiza essas cópias. O passo a passo está em
   scripts/auditoria/LEIAME.md, "Sistema novo".
   ============================================================ */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { acharPasta, APPS, AQUI, BRAND, json, raizDoRepositorio, sair } from './auditoria/comum/base.mjs';

const MODELO = join(AQUI, 'apps/_exemplo'), args = process.argv.slice(2), checar = args.includes('--check'), op = {}; let dita;
for (let i = 0; i < args.length; i++) { if (args[i] === '--check') continue; if (args[i].startsWith('--')) op[args[i].slice(2)] = args[++i]; else dita ??= args[i]; }
if (!dita) sair('diga a pasta: node scripts/preparar-sistema.mjs ../docs --nome Docs');
const sobra = Object.keys(op).find(k => !['nome', 'id', 'ui', 'servir', 'react'].includes(k) || !op[k]); if (sobra) sair(`opção desconhecida ou sem valor: --${sobra}`);
const pedida = [resolve(dita), resolve(BRAND, dita)].find(existsSync); if (!pedida) sair(`não achei ${resolve(dita)}`);
if (pedida === BRAND) sair('o brand é a origem; diga outro repositório, ou uma pasta dele');

/* ---------------- o que ele é ---------------- */
const listar = d => readdirSync(d, { withFileTypes: true }), temVite = d => listar(d).some(x => /^vite\.config\./.test(x.name));
const temPagina = d => listar(d).some(x => /\.html$/.test(x.name));
const dentro = temVite(pedida) || temPagina(pedida) ? [] : listar(pedida).filter(x => x.isDirectory() && !/^\.|^node_modules$/.test(x.name)).map(x => join(pedida, x.name)).filter(temVite);
if (dentro.length > 1) sair(`há mais de um sistema em ${dita}: ${dentro.map(d => basename(d)).join(', ')}. Diga qual: ${dita}/${basename(dentro[0])}`);
const repo = dentro[0] || pedida, git = raizDoRepositorio(repo), noBrand = git === BRAND, vite = temVite(repo);
if (dentro.length && git === repo) sair(`${dita} não é um repositório git. Rode git init nele antes: .claude e .github vão para a raiz, e o app está em ${basename(repo)}/`);
/* no brand, a pasta; fora, a partir do nome do repositório, onde quer que ele esteja clonado */
const repositorio = (noBrand ? relative(BRAND, repo) : join('..', basename(git), relative(git, repo))).split('\\').join('/');

const fichaDe = n => json(join(AQUI, 'apps', n, 'app.json')), eDele = f => { const d = acharPasta(f.repositorio); return f.repositorio !== '.' && (d === repo || d === git && !noBrand && f.biblioteca?.[0]?.startsWith(`${relative(git, repo)}/`)); };
const jaTem = APPS.find(n => eDele(fichaDe(n))), ficha = jaTem && fichaDe(jaTem);
const id = jaTem || op.id || basename(noBrand ? repo : git).toLowerCase().replace(/[^\w-]/g, '-');
if (!jaTem && APPS.includes(id)) sair(`${id} já é a ficha de ${fichaDe(id).repositorio}. Escolha outro com --id`);
const ui = ficha ? relative(repo, join(acharPasta(ficha.repositorio), dirname(ficha.biblioteca[0]))) : op.ui || (vite ? 'public/ui' : 'ui'), noAr = ui.replace(/^public\//, '/'), noPacote = vite && !ui.startsWith('public/');

/* o código que já existe diz como o endereço funciona, se há banco e que telas há */
const PULAR = /^(node_modules|dist[\w-]*|build|vendor|\..*|ui|ds|docs|scripts|db|supabase|mock|testes?|tests?|e2e)$/, fontes = [], folhas = [];
(function andar(d) { for (const x of listar(d)) if (x.isDirectory()) { if (!PULAR.test(x.name) || /\/src$/.test(d)) andar(join(d, x.name)); } else if (/\.css$/.test(x.name)) folhas.push(relative(repo, join(d, x.name))); else if (/\.(m?js|jsx|tsx?|html)$/.test(x.name) && !/\.(test|spec|d)\.|\.min\./.test(x.name)) fontes.push(readFileSync(join(d, x.name), 'utf8')); })(repo);
const codigo = fontes.join('\n'), vazia = !vite && !temPagina(repo) && !existsSync(join(repo, 'package.json')) && !existsSync(join(repo, 'src'));
const lerSe = f => { try { return readFileSync(join(repo, f), 'utf8'); } catch { return ''; } }, pacote = JSON.parse(lerSe('package.json') || '{}'), conf = vite ? lerSe(listar(repo).find(x => /^vite\.config\./.test(x.name)).name) : '';
const react = ficha ? ficha.react : (pacote.dependencies?.react || pacote.devDependencies?.react) && (op.react || 'src/nro');
/* Vite com páginas no lugar do index.html (controle.html, estudio.html): as que este build monta */
const paginas = vite && !existsSync(join(repo, 'index.html')) ? listar(repo).map(x => x.name).filter(n => /\.html$/.test(n) && conf.includes(n)) : [];
const porHash = !paginas.length && (vazia || /createHashHistory|createHashRouter|HashRouter/.test(codigo) || !/createBrowserHistory|createBrowserRouter|BrowserRouter|createRouter\(|pushState/.test(codigo) && /location\.hash|onhashchange|['"`]hashchange/.test(codigo));
/* o build com o banco falso, se o vite.config tem um: outDir: mode === 'teste' ? 'dist-teste' : 'dist' */
const [, modo, saida] = conf.match(/outDir\s*:\s*mode\s*===\s*['"]([\w-]+)['"]\s*\?\s*['"]([\w./-]+)['"]/) || [], assets = conf.match(/assetsDir\s*:\s*['"]([\w-]+)['"]/)?.[1] || 'assets';
/* o servidor de mentira do próprio sistema ("mock": "node mock/server.mjs") e os caminhos que o Vite manda para ele */
const servidor = !modo && pacote.scripts?.mock?.match(/^node\s+([\w./-]+)$/)?.[1], paraEle = [...(conf.match(/proxy\s*:\s*\{([\s\S]*)/)?.[1] || '').matchAll(/['"]\/([\w-]+)['"]\s*:/g)].map(m => m[1]);
const temBanco = vazia || /supabase/i.test(codigo);
const soltas = vite ? paginas.map(n => `/${n}`) : listar(repo).filter(x => /\.html$/.test(x.name) && x.name !== 'index.html').map(x => `/${x.name}`);
/* as rotas: path do roteador; com #, o menu da casa ({ r: 'quadro', rot: 'Quadro' }) e os #/links que levam a ele. Sem menu, todos os links */
const menu = [...codigo.matchAll(/\br\s*:\s*'([\w-]*)'\s*,\s*rot\s*:/g)].map(m => m[1]), links = [...codigo.matchAll(/['"`]#(\/[\w/-]*)['"`]/g)].map(m => m[1]);
const ditas = porHash ? [...menu.map(r => `/${r}`), ...links.filter(l => !menu.length || menu.includes(l.split('/')[1]))] : [...codigo.matchAll(/\bpath\s*[:=]\s*\{?\s*(['"`])(\/[^'"`\s*]*)\1/g)].map(m => m[2]);
const achadas = [...new Set(paginas.length ? soltas : ['/', ...ditas.map(r => r.replace(/(.)\/$/, '$1')), ...soltas])], comValor = achadas.filter(r => /[$:{]/.test(r)), rotas = achadas.filter(r => !comValor.includes(r));
/* há quem seja só escuro, como o controle do Broadcast: a página diz no color-scheme */
const soEscuro = [...paginas, 'index.html'].some(f => /<meta[^>]*name="color-scheme"[^>]*content="dark"/.test(lerSe(f)));
const antiga = ['public/ds', 'ds'].find(d => existsSync(join(repo, d, 'tokens.css')));

/* a assinatura do sistema, se a marca já tem uma (broadcast usa a do Broadcaster); senão, o símbolo e o nome */
const nome = ficha?.nome || op.nome || id.replace(/^./, c => c.toUpperCase()), marcas = listar(join(BRAND, '_biblioteca/marca')).map(x => x.name).filter(n => n.endsWith('.svg')).map(n => n.slice(0, -4));
const assinatura = marcas.find(m => m === id || m.startsWith(id.split('-')[0]));
const [, larg, alt] = readFileSync(join(BRAND, '_biblioteca/marca', `${assinatura || 'simbolo'}.svg`), 'utf8').match(/viewBox="[\d.-]+ [\d.-]+ ([\d.]+) ([\d.]+)"/) || [0, 1, 1];
const v = {
  id, nome, repositorio, ui, noAr, servir: ficha?.servir || op.servir || saida || (vite ? 'dist' : '.'), modulos: vite ? `${assets}/*.js` : '*.js', servidor, caminhos: paraEle.join('|') || 'api|ws', git: basename(git), daRaiz: `../${basename(git)}`,
  assinatura: `<img src="${ui}/marca/${assinatura || 'simbolo'}.svg" alt="${assinatura ? `NeuroDynamics ${nome}` : ''}" width="${Math.round(22 * larg / alt)}" height="22">${assinatura ? '' : `<span>${nome}</span>`}`,
};
const preencher = f => readFileSync(join(MODELO, f), 'utf8').replace(/\{(id|nome|repositorio|ui|servir|modulos|assinatura|git|daRaiz|servidor|caminhos)\}/g, (_, k) => v[k]);

const TEMA_ESCURO = `/* o sistema é só escuro: a página já nasce assim, e data-tema-fixo diz à biblioteca que não há escolha */
Object.assign(document.documentElement.dataset, { tema: 'escuro', temaFixo: 'escuro' });
`;
const feito = [], falta = [], perto = f => relative(join(BRAND, '..'), f);
const criar = (alvo, conteudo) => { if (existsSync(alvo)) return; if (checar) { falta.push(perto(alvo)); return; } mkdirSync(dirname(alvo), { recursive: true }); writeFileSync(alvo, conteudo); feito.push(perto(alvo)); };
/* um item por linha quando cabe: a ficha é para ser lida e editada */
const emTexto = o => JSON.stringify(o, null, 1).replace(/\[\n\s+((?:"[^"]*"|-?\d+)(?:,\n\s+(?:"[^"]*"|-?\d+))*)\n\s+\]/g, (_, l) => `[${l.replace(/,\n\s+/g, ', ')}]`).replace(/\{\n\s+("rota": "[^"]*"(?:,\n\s+"principal": true)?)\n\s+\}/g, (_, l) => `{ ${l.replace(/\n\s+/g, ' ')} }`) + '\n';

/* ---------------- a ficha, no brand ---------------- */
const app = JSON.parse(preencher('app.json')), telas = JSON.parse(preencher('rotas.json'));
if (!porHash) app.enderecos = 'caminho';
if (modo) { app.montar = `npx vite build --mode ${modo}`; delete app.preparar; app['//preparar'] = `O banco falso já entra no build, com --mode ${modo}: servir é ${v.servir}, e montar diz como refazer.`; }
else if (!temBanco && !servidor) { delete app.preparar; app['//preparar'] = 'Não achei Supabase no código. Se as telas pedirem conta ou dados, aponte aqui um módulo que os finja: modelo em apps/_exemplo/preparar.mjs.'; }
if (vite) app.estatico.incluir = [paginas.length ? '*.html' : 'index.html', 'src', 'public'];
if (react) { app['//react'] = 'Onde fica a cópia de _biblioteca/react. Quem escreve ali é o distribuir-biblioteca.mjs.'; app.react = react; }
if (antiga) { app['//bibliotecaAntiga'] = 'O sistema de design de antes. Tire daqui, de tokens e de ignorar quando a última tela deixar de usá-lo.'; app.bibliotecaAntiga = ['neuro.css', 'casca.css', 'select.css'].map(f => `${antiga}/${f}`).filter(f => existsSync(join(repo, f))); app.tokens.push(`${antiga}/tokens.css`); app.estatico.ignorar.push(antiga); }
telas.rotas = rotas.map((r, i) => ({ rota: r, ...(i < 12 ? { principal: true } : {}) }));
if (soEscuro) telas.temas = { noite: 'escuro' };
if (vazia) telas.rotas.push({ rota: '/arquivo', principal: true });
if (comValor.length) telas['//comValor'] = `Achadas no código e fora da lista por pedirem um valor. Acrescente em rotas uma de cada, com um que exista: ${comValor.join(' ')}`;
criar(join(AQUI, 'apps', id, 'app.json'), emTexto(app)); criar(join(AQUI, 'apps', id, 'rotas.json'), emTexto(telas)); criar(join(AQUI, 'apps', id, 'orcamento.json'), preencher('orcamento.json'));

/* ---------------- no sistema ---------------- */
const finge = ficha ? ficha.preparar === 'testes/preparar.mjs' : app.preparar;
if (finge) criar(join(repo, 'testes/preparar.mjs'), preencher(servidor ? 'preparar-servidor.mjs' : 'preparar.mjs'));
if (!noPacote && (!ficha || ficha.abertura === 'sistema')) criar(join(repo, vite ? 'public/tema.js' : 'tema.js'), soEscuro ? TEMA_ESCURO : preencher('tema.js'));
/* as folhas de antes passam a valer menos que a biblioteca, na ordem em que o index.html as chama */
const deAntes = antiga ? [...new Set([...lerSe('index.html').matchAll(/<link\b[^>]*href="\/?(ds\/[\w-]+\.css)"/g)].map(m => m[1]))] : [], raizWeb = vite ? '/' : '';
if (deAntes.length) criar(join(repo, dirname(antiga), 'antigo.css'), preencher('antigo.css').replace('{importes}', () => deAntes.map(f => `@import url('${raizWeb}${f}') layer(antigo);`).join('\n')));
/* pasta sem tela nenhuma ganha uma casca com duas, que já passa nos auditores */
if (vazia) for (const f of ['index.html', 'estilo.css', 'app.js']) criar(join(repo, f), preencher(f));
/* o que mora no brand usa as skills e o fluxo daqui */
if (!noBrand && !existsSync(join(git, '.github/workflows/testes.yml'))) criar(join(git, '.github/workflows/interface.yml'), preencher('interface.yml'));

/* ---------------- as cópias ---------------- */
let fora = falta.length;
const rodar = (f, alvo) => { try { execFileSync(process.execPath, [join(BRAND, 'scripts', f), alvo, ...(checar ? ['--check'] : [])], { stdio: 'inherit' }); } catch { fora++; } };
if (existsSync(join(AQUI, 'apps', id, 'app.json'))) rodar('distribuir-biblioteca.mjs', ficha ? acharPasta(ficha.repositorio) : repo); else console.log(`  ${repositorio}: sem a biblioteca`);
if (!noBrand) rodar('levar-skills.mjs', git);

if (feito.length) console.log(`criado:\n  ${feito.join('\n  ')}`);
if (falta.length) console.log(`falta:\n  ${falta.join('\n  ')}`);
if (checar) process.exit(fora ? 1 : 0);
if (fora) sair('parou: veja o erro acima');
if (jaTem) process.exit(0);
const reset = folhas.filter(f => /(?:^|[};,\/])\s*\*\s*(?:,[^{]*)?\{[^}]*(?:margin|padding)\s*:\s*0/.test(lerSe(f)));
const doSistema = folhas.filter(f => !/antigo\.css$/.test(f)), montar = vite && (app.montar || 'npm run build');
/* os scripts de entrada, como as páginas os chamam: /src/controle/main.tsx */
const entradas = noPacote ? [...new Set((paginas.length ? paginas : ['index.html']).flatMap(f => [...lerSe(f).matchAll(/<script\b[^>]*type="module"[^>]*src="\/?([^"]+)"/g)].map(m => m[1])))] : [], relativo = (de, para) => relative(dirname(de), para).split('\\').join('/').replace(/^(?!\.)/, './');
const passos = [
  noPacote && (soEscuro ? `Na etiqueta <html>${paginas.length ? ` de ${paginas.join(' e ')}` : ''}, o tema único:
       <html lang="pt-BR" data-tema="escuro" data-tema-fixo="escuro">` : `No <head>${paginas.length ? ` de ${paginas.join(' e ')}` : ''}, antes de tudo, o tema, escrito na página (quem só serve o build não serve public/):
       <script>try { document.documentElement.dataset.tema = localStorage.getItem('nd.tema') || 'claro' } catch {}</script>`),
  noPacote && `Nas primeiras linhas de cada entrada (${entradas.join(', ') || 'main.tsx'}), antes dos outros imports:
       import '${'@@'}/nro-ui.css';
       import '${'@@'}/nro-ui.js';`.replaceAll('@@', entradas[0] ? relativo(entradas[0], ui) : ui),
  !vazia && !noPacote && `Ligue a biblioteca no <head>${paginas.length ? ` de ${paginas.join(' e ')}` : ''}, ${deAntes.length ? 'no lugar das folhas de ds/ e do script de tema de antes' : 'antes das folhas e do código do sistema'}:
       <script src="${raizWeb}tema.js"></script>
       <link rel="stylesheet" href="${noAr}/nro-ui.css">${deAntes.length ? `
       <link rel="stylesheet" href="${raizWeb}antigo.css">` : ''}
       <script src="${noAr}/nro-ui.js" defer></script>`,
  !vazia && doSistema.length && `Ponha em @layer telas { } o CSS do sistema, para a biblioteca valer: ${doSistema.slice(0, 4).join(', ')}${/tailwindcss/.test(JSON.stringify(pacote)) ? '. Só as regras soltas: @import, @theme, @custom-variant e os @layer que já existem ficam como estão' : ''}`,
  !vazia && reset.length && `Apague o * { margin:0; padding:0 } de ${reset.join(', ')}: na camada telas ele zera o espaço dos blocos, e a biblioteca já traz o dela`,
  react && `Troque os componentes de antes pelos de ${react}`,
  `Confira apps/${id}/rotas.json: ${telas.rotas.length} telas${comValor.length ? `, e ${comValor.length} que pedem um valor` : ''}, endereço por ${porHash ? '#' : 'caminho'}`,
  finge && !vazia && `Complete testes/preparar.mjs${servidor ? `, que sobe ${servidor}: em LOCAL, a sessão` : ' com a conta e os dados inventados'}. Sem isso, só se vê o login`,
  `${vite ? `${montar}, em ${repositorio}\n     ` : ''}npm ci --prefix scripts/auditoria
     node scripts/auditoria/tudo.mjs --app ${id} --capturas /tmp/telas --sair sistema-visual/auditoria/base-${id}-${new Date().toISOString().slice(0, 10)}`,
].filter(Boolean);
console.log(`\nAgora:\n${passos.map((p, i) => `  ${i + 1}. ${p}`).join('\n')}`);
