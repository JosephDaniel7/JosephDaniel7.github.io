const raiz = document.documentElement;

// Tema: sigue al sistema hasta que la persona elige.
const botonTema = document.querySelector('.tema');
const sistemaOscuro = matchMedia('(prefers-color-scheme: dark)');
const esOscuro = () => (raiz.dataset.tema ? raiz.dataset.tema === 'oscuro' : sistemaOscuro.matches);

function pintarTema() {
  const oscuro = esOscuro();
  botonTema.classList.toggle('oscuro', oscuro);
  botonTema.setAttribute('aria-label', oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
  if (raiz.dataset.tema) {
    const color = getComputedStyle(raiz).getPropertyValue('--fondo').trim();
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => { meta.content = color; });
  }
}

botonTema.addEventListener('click', () => {
  raiz.dataset.tema = esOscuro() ? 'claro' : 'oscuro';
  try { localStorage.setItem('tema', raiz.dataset.tema); } catch { /* sin almacenamiento, el cambio dura la visita */ }
  pintarTema();
});
sistemaOscuro.addEventListener('change', pintarTema);
botonTema.hidden = false;
pintarTema();

// Visor: amplía las capturas de una ficha. Sin JavaScript, cada enlace abre la imagen.
const visor = document.querySelector('.visor');
if (visor) {
  const capturas = [...document.querySelectorAll('a.captura')];
  const imagen = visor.querySelector('img');
  const texto = visor.querySelector('p');
  const lienzo = visor.querySelector('.visor-lienzo');
  const pasos = visor.querySelectorAll('[data-paso]');
  let actual = 0;

  const mostrar = (i) => {
    actual = (i + capturas.length) % capturas.length;
    const original = capturas[actual].querySelector('img');
    imagen.src = capturas[actual].href;
    imagen.alt = original.alt;
    imagen.classList.toggle('alta', original.height > original.width);
    texto.textContent = capturas[actual].parentElement.querySelector('figcaption').textContent;
    lienzo.scrollTo(0, 0);
  };

  capturas.forEach((captura) => captura.setAttribute('aria-haspopup', 'dialog'));
  capturas.forEach((captura, i) => captura.addEventListener('click', (evento) => {
    if (evento.metaKey || evento.ctrlKey || evento.shiftKey) return;
    evento.preventDefault();
    mostrar(i);
    visor.showModal();
  }));
  pasos.forEach((boton) => {
    boton.hidden = capturas.length < 2;
    boton.addEventListener('click', () => mostrar(actual + Number(boton.dataset.paso)));
  });
  visor.querySelector('[data-cerrar]').addEventListener('click', () => visor.close());
  visor.addEventListener('click', (evento) => { if (evento.target === visor) visor.close(); });
  visor.addEventListener('keydown', (evento) => {
    const n = { ArrowRight: 1, ArrowLeft: -1 }[evento.key];
    if (!n || evento.target === lienzo) return;
    evento.preventDefault();
    mostrar(actual + n);
  });
}
