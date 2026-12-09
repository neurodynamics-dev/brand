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
const form = document.querySelector('form.access');
if (form) {
  form.addEventListener('submit', e => {
    e.preventDefault();
    form.querySelector('.proof').textContent = 'Esta é uma prévia do login.';
  });
  const senha = form.querySelector('#senha');
  form.querySelector('.password button').addEventListener('click', e => {
    senha.type = senha.type === 'password' ? 'text' : 'password';
    e.currentTarget.textContent = senha.type === 'password' ? 'Mostrar' : 'Ocultar';
  });
  const film = document.querySelector('.film');
  const controle = film.querySelector('.motion');
  const manchas = [...form.querySelectorAll('.manchas > i')];
  function iluminar(video, tempo = 0) {
    if (!manchas.length) return;
    let cores = tonsJanela.poster;
    if (video) {
      const formato = /^data:video\/webm|\.webm(?:$|[?#])/.test(video.currentSrc) ? 'webm' : 'mp4';
      const quadros = tonsJanela[formato];
      cores = quadros[Math.min(quadros.length - 1, Math.floor(tempo * 25 + .00001))];
    }
    const fase = 2 * Math.PI * tempo / (video?.duration || 1);
    manchas.forEach((mancha, i) => {
      const angulo = fase + i * 2;
      mancha.style.backgroundColor = '#' + cores.slice(i * 6, i * 6 + 6);
      mancha.style.transform = `translate(${17 * Math.sin(angulo)}%, ${12 * Math.cos(angulo)}%) rotate(${14 * Math.sin(angulo)}deg) scale(${1 + .14 * Math.cos(angulo)})`;
    });
  }
  iluminar(null);
  const media = matchMedia('(min-width: 761px) and (prefers-reduced-motion: no-preference)');
  let visivel = false;
  let pausado = false;
  function atualizar() {
    let video = film.querySelector('video');
    if (!media.matches || navigator.connection?.saveData) {
      video?.pause(); video?.remove(); iluminar(null);
      controle.hidden = true; controle.textContent = 'Pausar vídeo'; pausado = false;
      return;
    }
    if (!visivel || document.hidden || pausado) { video?.pause(); return; }
    if (!video) {
      video = document.createElement('video');
      video.muted = true; video.loop = true; video.playsInline = true; video.preload = 'none';
      video.setAttribute('aria-hidden', 'true');
      for (const ext of ['webm', 'mp4']) {
        const source = document.createElement('source');
        source.src = 'media/' + film.dataset.clip + '.' + ext;
        source.type = 'video/' + ext; video.append(source);
      }
      if (manchas.length) {
        const desenhar = tempo => { if (video.isConnected && visivel && !document.hidden) iluminar(video, tempo); };
        const quadro = () => desenhar(video.currentTime);
        video.addEventListener('loadeddata', quadro);
        video.addEventListener('seeked', quadro);
        if (video.requestVideoFrameCallback) {
          let pedido;
          const proximo = (_, frame) => {
            if (video.paused || !video.isConnected || !visivel || document.hidden) return;
            desenhar(frame?.mediaTime ?? video.currentTime);
            pedido = video.requestVideoFrameCallback(proximo);
          };
          video.addEventListener('playing', proximo);
          video.addEventListener('pause', () => video.cancelVideoFrameCallback(pedido));
        } else {
          video.addEventListener('timeupdate', quadro);
        }
      }
      film.append(video);
    }
    video.play().then(() => { if (video.isConnected) controle.hidden = false; })
      .catch(error => { if (error.name !== 'AbortError') { video.remove(); iluminar(null); controle.hidden = true; } });
  }
  controle.addEventListener('click', () => {
    pausado = !pausado;
    controle.textContent = pausado ? 'Reproduzir vídeo' : 'Pausar vídeo';
    atualizar();
  });
  new IntersectionObserver(([entry]) => { visivel = entry.isIntersecting; atualizar(); }).observe(film);
  media.addEventListener('change', atualizar);
  navigator.connection?.addEventListener('change', atualizar);
  document.addEventListener('visibilitychange', atualizar);
}
