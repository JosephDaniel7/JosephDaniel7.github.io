// Clasificador de emociones que funciona dentro del navegador.
// El texto no se envía a ningún sitio: solo se descargan el modelo y el motor que lo ejecuta.

export const EMOCIONES = ['alegría', 'tristeza', 'ira', 'miedo', 'disgusto', 'neutral'];

const RUTA = new URL('./', import.meta.url);
const MAX_TOKENS = 128;
const [DESCONOCIDO, INICIO, FIN] = [3, 4, 5];

// Los mismos pasos que usa el tokenizador de BERT: limpiar, quitar tildes, minúsculas y separar signos.
const SIGNOS = /[\p{P}$+<=>^`|~]/gu;
const IDEOGRAMAS = /[\u4E00-\u9FFF\u3400-\u4DBF\u{20000}-\u{2A6DF}\uF900-\uFAFF]/gu;

function separar(texto) {
  return texto
    .replace(/\s/gu, ' ')
    .replace(/[\p{Cc}\p{Cf}\p{Co}\u0000\uFFFD]/gu, '')
    .replace(IDEOGRAMAS, ' $& ')
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .toLowerCase()
    .replace(SIGNOS, ' $& ')
    .split(' ')
    .filter(Boolean);
}

export function crearTokenizador(vocabulario) {
  const numero = new Map(vocabulario.map((trozo, i) => [trozo, i]));
  return (texto) => {
    const ids = [];
    for (const palabra of separar(texto)) {
      const letras = [...palabra];
      const trozos = [];
      let desde = 0;
      while (desde < letras.length && letras.length <= 100) {
        let hasta = letras.length;
        let id;
        for (; hasta > desde; hasta -= 1) {
          id = numero.get((desde ? '##' : '') + letras.slice(desde, hasta).join(''));
          if (id !== undefined) break;
        }
        if (id === undefined) break;
        trozos.push(id);
        desde = hasta;
      }
      ids.push(...(desde === letras.length ? trozos : [DESCONOCIDO]));
    }
    return [INICIO, ...ids.slice(0, MAX_TOKENS - 2), FIN];
  };
}

async function descargar(nombre, avisar) {
  const respuesta = await fetch(new URL(nombre, RUTA));
  if (!respuesta.ok) throw new Error(`No se pudo descargar ${nombre} (${respuesta.status})`);
  const contar = new TransformStream({
    transform(trozo, salida) { avisar(trozo.byteLength); salida.enqueue(trozo); },
  });
  const cuerpo = respuesta.body.pipeThrough(contar);
  const plano = nombre.endsWith('.gz') ? cuerpo.pipeThrough(new DecompressionStream('gzip')) : cuerpo;
  return new Uint8Array(await new Response(plano).arrayBuffer());
}

let preparado;

/** Descarga y prepara el modelo una sola vez. `progreso` recibe los bytes que van llegando. */
export function preparar(progreso = () => {}) {
  preparado ??= (async () => {
    let bytes = 0;
    const avisar = (n) => { bytes += n; progreso(bytes); };
    const [ort, motor, modelo, vocabulario] = await Promise.all([
      import('./ort.wasm.min.mjs'),
      descargar('motor.wasm.gz', avisar),
      descargar('modelo.onnx.gz', avisar),
      descargar('vocabulario.txt', avisar),
    ]);
    ort.env.wasm.wasmBinary = motor;
    ort.env.wasm.wasmPaths = RUTA.href;
    ort.env.wasm.numThreads = 1;
    const sesion = await ort.InferenceSession.create(modelo, { executionProviders: ['wasm'] });
    const tokenizar = crearTokenizador(new TextDecoder().decode(vocabulario).split('\n'));
    return { ort, sesion, tokenizar };
  })().catch((error) => { preparado = undefined; throw error; });
  return preparado;
}

/** Devuelve la probabilidad de cada emoción, en el orden de EMOCIONES. */
export async function analizar(texto, progreso) {
  const { ort, sesion, tokenizar } = await preparar(progreso);
  const ids = tokenizar(texto);
  const tensor = (valores) => new ort.Tensor('int64', BigInt64Array.from(valores, BigInt), [1, ids.length]);
  const { logits } = await sesion.run({
    input_ids: tensor(ids),
    attention_mask: tensor(ids.map(() => 1)),
    token_type_ids: tensor(ids.map(() => 0)),
  });
  const maximo = Math.max(...logits.data);
  const pesos = Array.from(logits.data, (v) => Math.exp(v - maximo));
  const suma = pesos.reduce((a, b) => a + b, 0);
  return pesos.map((p) => p / suma);
}
