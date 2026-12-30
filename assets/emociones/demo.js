import { EMOCIONES, preparar, analizar } from './clasificador.js';

const BYTES = 14_234_593;
const formulario = document.querySelector('.demo');
const texto = formulario.querySelector('textarea');
const estado = formulario.querySelector('[role="status"]');
const tabla = document.querySelector('.resultado');
const indicacion = estado.textContent;
const porcentaje = (v) => `${Math.round(v * 100)}\u00A0%`;

// El avance cambia cientos de veces: se ve, pero los lectores de pantalla solo anuncian la frase.
const avance = document.createElement('span');
avance.setAttribute('aria-hidden', 'true');

let listo = false;
let turno = 0;

async function clasificar() {
  const frase = texto.value.trim();
  if (!frase) {
    texto.setAttribute('aria-invalid', 'true');
    estado.textContent = 'Escribe una frase o elige un ejemplo.';
    texto.focus();
    return;
  }
  // Si llega otra frase antes de terminar, solo se muestra el resultado de la última.
  turno += 1;
  const mio = turno;
  let descargando = true;
  texto.removeAttribute('aria-invalid');
  if (listo) estado.textContent = 'Analizando…';
  else estado.replaceChildren('Descargando el modelo… ', avance);
  try {
    await preparar((bytes) => {
      if (descargando) avance.textContent = porcentaje(Math.min(1, bytes / BYTES));
    });
    listo = true;
    if (mio !== turno) return;
    const valores = await analizar(frase);
    if (mio !== turno) return;
    const mayor = valores.indexOf(Math.max(...valores));
    tabla.querySelectorAll('tbody tr').forEach((fila, i) => {
      const celda = fila.querySelector('td');
      celda.style.setProperty('--v', valores[i]);
      celda.textContent = porcentaje(valores[i]);
      fila.classList.toggle('mayor', i === mayor);
    });
    tabla.hidden = false;
    estado.textContent = `Predomina: ${EMOCIONES[mayor]}`;
  } catch (error) {
    descargando = false;
    if (mio !== turno) return;
    console.error(error);
    avance.textContent = '';
    tabla.hidden = true;
    estado.textContent = 'No se pudo cargar el modelo. Revisa tu conexión y vuelve a intentarlo.';
  }
}

formulario.addEventListener('submit', (evento) => { evento.preventDefault(); clasificar(); });
formulario.querySelectorAll('.ejemplos button').forEach((boton) => {
  boton.addEventListener('click', () => { texto.value = boton.textContent.trim(); clasificar(); });
});
texto.addEventListener('input', () => {
  if (!texto.hasAttribute('aria-invalid')) return;
  texto.removeAttribute('aria-invalid');
  estado.textContent = indicacion;
});
formulario.hidden = false;
