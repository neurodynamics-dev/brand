const busca = document.querySelector('.busca');
if (busca) {
  const itens = [...document.querySelectorAll('.lista > *')];
  const normalizar = texto => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  busca.addEventListener('input', () => {
    for (const item of itens) item.hidden = !normalizar(item.textContent).includes(normalizar(busca.value.trim()));
    document.querySelector('#vazio').hidden = itens.some(item => !item.hidden);
  });
  document.addEventListener('keydown', e => {
    if (e.key === '/' && e.target !== busca) { e.preventDefault(); busca.focus(); }
    if (e.key === 'Escape' && e.target === busca) { busca.value = ''; busca.dispatchEvent(new Event('input')); }
  });
}
const form = document.querySelector('form');
if (form) {
  form.addEventListener('submit', e => {
    e.preventDefault();
    document.querySelector('.proof').textContent = 'Prévia visual. A autenticação será conectada após a escolha da direção.';
  });
  const senha = form.querySelector('#senha');
  form.querySelector('.password button').onclick = e => {
    senha.type = senha.type === 'password' ? 'text' : 'password';
    e.currentTarget.textContent = senha.type === 'password' ? 'Mostrar' : 'Ocultar';
  };
  const media = matchMedia('(min-width: 721px) and (prefers-reduced-motion: no-preference)');
  const film = document.querySelector('.film');
  let visible = false;
  function atualizar() {
    let video = film.querySelector('video');
    if (!media.matches || navigator.connection?.saveData) { video?.remove(); return; }
    if (!visible || document.hidden) { video?.pause(); return; }
    if (!video) {
      video = document.createElement('video');
      video.muted = true; video.loop = true; video.playsInline = true; video.preload = 'none';
      video.setAttribute('aria-hidden','true');
      for (const ext of ['webm','mp4']) {
        const source = document.createElement('source');
        source.src = 'media/' + film.dataset.clip + '.' + ext;
        source.type = 'video/' + ext; video.append(source);
      }
      film.prepend(video);
    }
    video.play().catch(() => video.remove());
  }
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; atualizar(); }).observe(film);
  media.addEventListener('change', atualizar); document.addEventListener('visibilitychange', atualizar);
}
