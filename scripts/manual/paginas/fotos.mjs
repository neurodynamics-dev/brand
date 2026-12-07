import { pagina, sec, lista, bloco, esc, SOMA } from '../layout.mjs';

/* O banco de imagens, para ver no navegador. Junta as duas origens na hora:
   as fotos aprovadas no SOMA (função pública fotos_banco_publico, a mesma do
   scripts/fotos.mjs) e as imagens geradas pela NeuroDynamics, em
   downloads/banco/index.json. Nada da lista fica gravado na página. */
const URL_SOMA = 'https://rxzmkyjttzzpwtodqkve.supabase.co';
const CHAVE = 'sb_publishable_MJFR-aaQqTS1BthxYJG2kg_5XGhs9wg';   // a publicável, a mesma do site

const CSS = `<style>
.fb-filtros{display:flex;flex-wrap:wrap;gap:var(--s3);align-items:flex-end;margin:var(--s5) 0 var(--s4)}
.fb-filtros .busca{flex:1 1 220px;max-width:340px}
.fb-grupo{display:flex;gap:6px;flex-wrap:wrap}
.fb-total{margin-left:auto;font-size:var(--fs-xs);color:var(--dim)}
.fb-grade{columns:4 260px;column-gap:var(--s4)}
.fb-foto{break-inside:avoid;margin:0 0 var(--s4);border:1px solid var(--line);border-radius:var(--r);overflow:hidden;background:var(--card)}
.fb-foto button.ver{display:block;width:100%;padding:0;border:0;background:var(--void);cursor:zoom-in}
.fb-foto img{display:block;width:100%;height:auto}
.fb-foto .info{display:flex;flex-direction:column;gap:6px;padding:var(--s3) var(--s4) var(--s4)}
.fb-foto .d{font-size:var(--fs-sm);color:var(--ink);line-height:1.4}
.fb-foto .m{font-size:var(--fs-xs);color:var(--muted)}
.fb-foto .tags{display:flex;flex-wrap:wrap;gap:4px}
.fb-foto .tags span{font-size:11px;padding:1px 7px;border:1px solid var(--line);border-radius:var(--r-pill);color:var(--muted)}
.fb-foto .acoes{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}
.fb-orig{display:inline-block;font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--syn-tx)}
.fb-msg{color:var(--muted);font-size:var(--fs-sm)}
.fb-caixa{position:fixed;inset:0;margin:auto;border:0;padding:0;background:transparent;width:fit-content;height:fit-content;max-width:min(96vw,1600px);max-height:94vh;overflow:visible}
.fb-caixa::backdrop{background:rgba(0,10,8,.86)}
.fb-caixa img{display:block;max-width:min(96vw,1600px);max-height:84vh;width:auto;height:auto;border-radius:var(--r-md)}
.fb-caixa p{margin:10px 2px 0;color:#E3EFEC;font-size:var(--fs-sm)}
.fb-caixa .fechar{position:absolute;top:8px;right:8px}
</style>`;

const SCRIPT = `<script>
(function(){
  var URL_SOMA = ${JSON.stringify(URL_SOMA)}, CHAVE = ${JSON.stringify(CHAVE)};
  var BANCOS = { unsplash:'Unsplash', pexels:'Pexels', link:'link', neurodynamics:'NeuroDynamics' };
  var grade = document.getElementById('fb-grade'), msg = document.getElementById('fb-msg'), total = document.getElementById('fb-total');
  var busca = document.getElementById('fb-busca'), temasEl = document.getElementById('fb-temas');
  var estado = { origem:'todas', tema:'', q:'' }, fotos = [];
  var esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var norm = function(s){ return String(s || '').normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase(); };
  function largura(url, w){
    try { var u = new URL(url);
      if (u.hostname === 'brand.neurodynamics.dev') return u.pathname;   /* as geradas moram neste site */
      if (u.hostname === 'images.unsplash.com'){ ['auto','fit','q','w','fm'].forEach(function(k){ u.searchParams.delete(k); }); u.searchParams.set('fm','jpg'); u.searchParams.set('fit','max'); u.searchParams.set('q','80'); u.searchParams.set('w', String(w)); }
      else if (u.hostname === 'images.pexels.com'){ u.searchParams.set('auto','compress'); u.searchParams.set('cs','tinysrgb'); u.searchParams.set('w', String(w)); }
      return u.toString(); } catch(e){ return url; }
  }
  var credito = function(f){ return f.banco === 'neurodynamics' ? 'NeuroDynamics (gerada com IA)' : (f.autor ? f.autor + ' / ' + (BANCOS[f.banco] || f.banco) : (BANCOS[f.banco] || 'Foto do banco')); };
  function carta(f, i){
    var gerada = f.banco === 'neurodynamics';
    return '<figure class="fb-foto" data-i="' + i + '"><button class="ver" type="button" aria-label="Ampliar: ' + esc(f.descricao) + '"><img src="' + esc(largura(f.imagem, 640)) + '" alt="' + esc(f.descricao) + '" loading="lazy"' + (f.largura ? ' width="' + f.largura + '" height="' + f.altura + '"' : '') + '></button>'
      + '<figcaption class="info"><span class="fb-orig">' + (gerada ? 'Gerada' : 'SOMA') + '</span><span class="d">' + esc(f.descricao) + '</span>'
      + '<span class="m">' + esc(f.tema_nome || '') + (f.familia ? ', família ' + esc(f.familia) : '') + '. ' + esc(credito(f)) + '</span>'
      + (f.tags && f.tags.length ? '<span class="tags">' + f.tags.map(function(t){ return '<span>' + esc(t) + '</span>'; }).join('') + '</span>' : '')
      + '<span class="acoes"><a class="btn ghost mini" href="' + esc(largura(f.imagem, 2400)) + '" target="_blank" rel="noopener" download>Baixar</a>'
      + '<button class="btn ghost mini" type="button" data-link="' + esc(largura(f.imagem, 2400)) + '">Copiar link</button>'
      + (f.pagina && !gerada ? '<a class="btn ghost mini" href="' + esc(f.pagina) + '" target="_blank" rel="noopener">Página</a>' : '') + '</span></figcaption></figure>';
  }
  function filtrar(){
    var termos = norm(estado.q).split(/\\s+/).filter(Boolean);
    var vis = fotos.filter(function(f){
      if (estado.origem === 'soma' && f.banco === 'neurodynamics') return false;
      if (estado.origem === 'geradas' && f.banco !== 'neurodynamics') return false;
      if (estado.tema && f.tema !== estado.tema) return false;
      var txt = norm([f.descricao, f.autor, f.tema_nome].concat(f.tags || []).join(' '));
      return termos.every(function(t){ return txt.indexOf(t) >= 0; });
    });
    grade.innerHTML = vis.map(function(f){ return carta(f, fotos.indexOf(f)); }).join('');
    total.textContent = vis.length + (vis.length === 1 ? ' imagem' : ' imagens');
    msg.hidden = vis.length > 0; if (!vis.length) msg.textContent = 'Nenhuma imagem com esse filtro.';
  }
  function chips(){
    var temas = {}; fotos.forEach(function(f){ if (f.tema) temas[f.tema] = f.tema_nome || f.tema; });
    temasEl.innerHTML = '<button type="button" class="chip" data-tema="" aria-pressed="true">Todos os temas</button>' + Object.keys(temas).sort(function(a, b){ return temas[a].localeCompare(temas[b]); })
      .map(function(k){ return '<button type="button" class="chip" data-tema="' + esc(k) + '" aria-pressed="false">' + esc(temas[k]) + '</button>'; }).join('');
  }
  document.addEventListener('click', function(e){
    var o = e.target.closest('[data-origem]'), t = e.target.closest('[data-tema]'), l = e.target.closest('[data-link]'), v = e.target.closest('.fb-foto .ver');
    if (o){ estado.origem = o.dataset.origem; document.querySelectorAll('[data-origem]').forEach(function(b){ b.setAttribute('aria-pressed', String(b === o)); }); filtrar(); }
    if (t){ estado.tema = t.dataset.tema; document.querySelectorAll('[data-tema]').forEach(function(b){ b.setAttribute('aria-pressed', String(b === t)); }); filtrar(); }
    if (l){ navigator.clipboard && navigator.clipboard.writeText(l.dataset.link).then(function(){ var a = l.textContent; l.textContent = 'Copiado'; setTimeout(function(){ l.textContent = a; }, 1400); }); }
    if (v){ var f = fotos[+v.closest('.fb-foto').dataset.i], cx = document.getElementById('fb-caixa');
      cx.querySelector('img').src = largura(f.imagem, 1800); cx.querySelector('img').alt = f.descricao;
      cx.querySelector('p').textContent = f.descricao + '. ' + credito(f); cx.showModal(); }
  });
  document.getElementById('fb-caixa').addEventListener('click', function(e){ if (e.target === this || e.target.closest('.fechar')) this.close(); });
  busca.addEventListener('input', function(){ estado.q = busca.value; filtrar(); });
  var soma = fetch(URL_SOMA + '/rest/v1/rpc/fotos_banco_publico', { method:'POST', headers:{ apikey:CHAVE, Authorization:'Bearer ' + CHAVE, 'Content-Type':'application/json' }, body:JSON.stringify({ p_tags:null, p_tema:null }) })
    .then(function(r){ return r.json(); }).then(function(r){ return (r && r.fotos || []).filter(function(f){ return f.imagem; }); }).catch(function(){ return null; });
  var geradas = fetch('/downloads/banco/index.json').then(function(r){ return r.json(); }).then(function(d){ return d.fotos || []; }).catch(function(){ return null; });
  Promise.all([soma, geradas]).then(function(r){
    var ja = {}; (r[1] || []).forEach(function(f){ ja[f.imagem] = 1; });
    fotos = (r[0] || []).filter(function(f){ return !ja[f.imagem]; }).concat(r[1] || []);   /* as geradas que já estão no SOMA aparecem uma vez */
    var avisos = []; if (!r[0]) avisos.push('as fotos do SOMA não carregaram'); if (!r[1]) avisos.push('as imagens geradas não carregaram');
    document.getElementById('fb-aviso').textContent = avisos.length ? 'Atenção: ' + avisos.join(' e ') + '. Recarregue a página em instantes.' : '';
    chips(); filtrar();
  });
})();
</script>`;

export default function () {
  const corpo = CSS
    + `<div class="fb-filtros"><div class="fld busca"><label for="fb-busca">Buscar</label><input id="fb-busca" type="search" placeholder="EEG, órtese, laboratório" autocomplete="off"></div>
      <div class="fb-grupo" role="group" aria-label="Origem"><button type="button" class="chip" data-origem="todas" aria-pressed="true">Todas</button><button type="button" class="chip" data-origem="soma" aria-pressed="false">Do SOMA</button><button type="button" class="chip" data-origem="geradas" aria-pressed="false">Geradas</button></div>
      <span class="fb-total" id="fb-total" aria-live="polite"></span></div>
      <div class="fb-grupo" id="fb-temas" role="group" aria-label="Tema"></div>
      <p class="fb-msg" id="fb-aviso" role="status"></p>
      <div class="fb-grade" id="fb-grade" style="margin-top:var(--s4)"></div>
      <p class="fb-msg" id="fb-msg">Carregando o banco…</p>
      <dialog class="fb-caixa" id="fb-caixa"><button class="btn ghost mini fechar" type="button">Fechar</button><img alt=""><p></p></dialog>`
    + sec('origens', 'De onde vêm as imagens', lista([
      `<b>Do SOMA</b>: fotos do Unsplash e do Pexels que a gestão do Studio aprovou, uma de cada vez, em <a href="${SOMA}/#/marca/fotos">Marca, Galeria de fotos</a>. Foto nova entra pelo banco de imagens do SOMA.`,
      '<b>Geradas</b>: conceitos de design da NeuroDynamics (o módulo ND-01 e as peças, a família NS-4, órteses, telas do app e pessoas usando os dispositivos), feitos com IA e sem pacientes reais. Moram neste site, em <code>downloads/banco/</code>. Use como conceito, nunca como produto à venda.',
      'Crédito: "Foto: Nome / Unsplash" para as do SOMA; "NeuroDynamics (gerada com IA)" para as geradas.']))
    + sec('ler', 'Para scripts e para o Claude', `<p>A mesma lista, sem abrir esta página:</p>`
      + bloco(`curl -s https://brand.neurodynamics.dev/downloads/banco/index.json`)
      + bloco(`curl -s -X POST "${URL_SOMA}/rest/v1/rpc/fotos_banco_publico" \\\n  -H "apikey: ${CHAVE}" -H "Authorization: Bearer ${CHAVE}" \\\n  -H "Content-Type: application/json" -d '{"p_tags":null,"p_tema":null}'`)
      + `<p>No repositório, <code>node scripts/fotos.mjs</code> junta as duas e baixa as imagens com os créditos.</p>`)
    + SCRIPT;
  return pagina({ rota: '/fotos', titulo: 'Banco de imagens', descricao: 'As fotos aprovadas no SOMA e as imagens geradas pela NeuroDynamics, juntas, com busca, tema e crédito.', eyebrow: 'Fotos', corpo });
}
