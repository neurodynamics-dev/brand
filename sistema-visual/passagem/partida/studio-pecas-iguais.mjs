/* As peças do criador não mudam quando a tela muda. Compara, byte a byte, o que o Studio exporta
   em duas pastas: todo modelo, leiaute, tema, tamanho e opção de estilo, com e sem foto.
   Antes: git worktree add ../studio-antes <commit>, e nas duas pastas: npx vite build --mode teste
   Uso, na pasta do Studio: node <este arquivo> ../studio-antes .
   A pasta de antes busca as letras no Google Fonts: precisa de rede. */
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [antes, depois] = process.argv.slice(2).map(d => resolve(d));
if (!antes || !depois){ console.error('Uso: node pecas-iguais.mjs <pasta de antes> <pasta de depois>'); process.exit(2); }
const { chromium } = createRequire(depois + '/package.json')('playwright');
const nav = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});

async function gerar(dir, porta){
  const { servir } = await import(pathToFileURL(dir + '/testes/servir.mjs').href), srv = await servir(porta), base = `http://127.0.0.1:${porta}/`;
  const p = await nav.newPage({ viewport: { width: 1440, height: 900 }, ignoreHTTPSErrors: !!process.env.HTTPS_PROXY }), erros = [];
  p.on('pageerror', e => erros.push(e.message));
  await p.route('**/*', r => { const u = r.request().url(); return u.startsWith(base) || /^(data|blob):|^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u) ? r.continue() : r.abort(); });
  await p.addInitScript(() => { window.__teste = {}; });
  await p.goto(base + '#/criar/livre'); await p.waitForSelector('#cr-cv');
  const r = await p.evaluate(async () => {
    await Promise.all([crCarregarMarcas(), crFontes()]); await document.fonts.ready;
    /* sem a letra, tudo sairia em Arial nas duas e a prova não valeria */
    for (const f of ['Archivo', 'Instrument Sans']) if (![...document.fonts].some(x => x.family.replace(/["']/g, '') === f && x.status === 'loaded')) throw new Error('a letra não carregou: ' + f);
    const hex = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join('');
    const texto = t => hex(new TextEncoder().encode(t));
    const saida = {};
    /* uma foto desenhada aqui, igual nas duas rodadas */
    const foto = document.createElement('canvas'); foto.width = 900; foto.height = 1200;
    const x = foto.getContext('2d'); for (let i = 0; i < 24; i++){ x.fillStyle = `hsl(${i * 15},45%,${30 + i * 2}%)`; x.fillRect(0, i * 50, 900 - i * 9, 50); }
    const img = await crCarregaImg(foto.toDataURL('image/png'));
    criador.imgs = { a:{ img, origem:'upload', credito:'Lucas Andrade / Unsplash' }, b:{ img, origem:'upload', credito:'' } };
    const comFotos = peca => { peca.laminas.forEach(l => (CR_LAYOUTS[l.layout].fotos || []).forEach(([k, , modos], n) => {
      const modo = modos.find(m => m !== 'nenhuma'); if (modo) l.fotos[k] = { ref: n ? 'b' : 'a', modo, x:40, y:60, zoom:1.2 }; })); return peca; };
    const guarda = async (nome, peca, i, k) => { const a = await crArquivo(peca, i, k);
      saida['peça ' + nome] = `${a.w}x${a.h}.${a.ext} ${await hex(await a.blob.arrayBuffer())}`; };
    for (const m of Object.keys(CR_MODELOS)){
      const seco = crPecaNova(m), cheio = comFotos(crPecaNova(m));
      for (let i = 0; i < seco.laminas.length; i++) await guarda(`${m} ${i + 1}, sem foto`, seco, i, i ? .5 : 4 / 3);
      await guarda(`${m} 1, com foto`, cheio, 0, .75);
    }
    const exemplo = { olho:'Olho', titulo:'Um título com *destaque*\nem duas linhas', sub:'O apoio da peça', corpo:'Um parágrafo que explica o ponto da lâmina.',
      itens:'Primeiro: o que fazer\nSegundo: o que vem depois', valor:'42', autor:'Beatriz Lacerda', cargo:'Engenheira', data:'2026-10-02', hora:'14h', local:'LABBIO',
      cta:'Saiba mais', veiculo:'Jornal', tipo:'video', parceiro:'Parceiro', site:'neurodynamics.dev', revista:'Periódico', autores:'Andrade, L.', ano:'2026', doi:'10.0/x', selo:'Novo' };
    const uma = (layout, tamanho, estilo, comFoto) => { const p = crPecaNova('livre', tamanho); p.tamanho = tamanho; Object.assign(p.estilo, estilo);
      p.laminas = [crL(layout, { ...exemplo }, {}), crL('texto', { ...exemplo }, {})]; return comFoto ? comFotos(p) : p; };
    for (const l of Object.keys(CR_LAYOUTS)) for (const f of [false, true]) await guarda(`leiaute ${l}${f ? ', com foto' : ''}`, uma(l, 'feed', {}, f), 0, .5);
    for (const t of Object.keys(CR_TEMAS)) for (const l of ['faixa', 'lista', 'capa']) await guarda(`tema ${t}, ${l}`, uma(l, 'feed', { tema:t }, l === 'capa'), 0, .4);
    for (const t of Object.keys(CR_TAMANHOS)) await guarda(`tamanho ${t}`, uma('capa', t, {}, true), 0, .5);
    const opcoes = [...Object.keys(CR_ACENTOS).map(v => ({ acento:v })), { acentoLivre:'#AA3377' }, ...Object.keys(CR_DECORACOES).map(v => ({ decoracao:v })),
      ...Object.keys(CR_DESTAQUES).map(v => ({ destaque:v })), ...Object.keys(CR_FILTROS).map(v => ({ filtro:v })), { grade:true }, { cortes:true }, { alinhar:'centro' }, { escala:1.3 }, { caixaAlta:true },
      ...['topo', 'topo-centro', 'rodape', 'nenhum'].map(v => ({ logo:v })), { logoTam:1.6 }, { labbio:true }, { rodape:'@neurodynamics' }, { contador:false }, { escurecer:20 },
      { formatoArquivo:'png' }, { formatoArquivo:'jpg' }];
    for (const o of opcoes) await guarda('estilo ' + JSON.stringify(o), uma('capa', 'feed', o, 'filtro' in o || 'escurecer' in o), 0, .4);
    for (const b of Object.keys(CR_BARRAS)) await guarda('barra ' + b, uma('barra', 'video', { barra:b }), 0, .5);
    criador.titulo = 'Uma peça: teste'; criador.peca = crPecaNova('dicas');
    saida['nome do arquivo'] = crNomeArquivo(1, { w:1440, h:1800, ext:'png' });
    saida['contrato da importação'] = await texto(crREADME());
    return saida;
  });
  await p.close(); srv.close();
  return { r, erros };
}
const [a, b] = await Promise.all([gerar(antes, 8691), gerar(depois, 8692)]);
await nav.close();
const nomes = [...new Set([...Object.keys(a.r), ...Object.keys(b.r)])], mudou = nomes.filter(n => a.r[n] !== b.r[n]);
mudou.forEach(n => console.log(`FALHA  ${n}: ${a.r[n] || 'não existia'} → ${b.r[n] || 'sumiu'}`));
[...a.erros, ...b.erros].forEach(e => console.log('ERRO  ' + e));
console.log(`${nomes.length - mudou.length} de ${nomes.length} saídas iguais.`);
process.exit(mudou.length || a.erros.length || b.erros.length || nomes.length < 100 ? 1 : 0);
