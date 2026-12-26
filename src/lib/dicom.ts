import dicomParser from 'dicom-parser';

// Lectura de archivos DICOM en el navegador. La imagen nunca sale del equipo del paciente.
const SIN_COMPRIMIR = ['1.2.840.10008.1.2', '1.2.840.10008.1.2.1'];
const JPEG_BASICO = '1.2.840.10008.1.2.4.50';

export interface Corte {
  ds: dicomParser.DataSet;
  cuadro: number;
  orden: number;
  ancho: number;
  alto: number;
  sintaxis: string;
}

export interface Imagen {
  ancho: number;
  alto: number;
  /** Escala de grises con los valores reales (ya aplicados pendiente e intercepto). */
  gris?: Float32Array;
  /** Imágenes a color (o JPEG ya decodificado por el navegador). */
  color?: ImageData;
  centro: number;
  amplitud: number;
  invertida: boolean;
}

/** Devuelve los cortes de un archivo DICOM, o una lista vacía si no contiene imagen. */
export function leerDicom(bytes: Uint8Array): Corte[] {
  let ds: dicomParser.DataSet;
  try {
    ds = dicomParser.parseDicom(bytes);
  } catch {
    return [];
  }
  const alto = ds.uint16('x00280010');
  const ancho = ds.uint16('x00280011');
  if (!alto || !ancho || !ds.elements.x7fe00010) return [];
  const cuadros = ds.intString('x00280008') || 1;
  const instancia = ds.intString('x00200013') || 0;
  const sintaxis = ds.string('x00020010') || '1.2.840.10008.1.2';
  return Array.from({ length: cuadros }, (_, cuadro) => ({ ds, cuadro, orden: instancia * 10000 + cuadro, ancho, alto, sintaxis }));
}

export async function decodificar(corte: Corte): Promise<Imagen> {
  const { ds, cuadro, ancho, alto, sintaxis } = corte;
  const elemento = ds.elements.x7fe00010;
  const invertida = ds.string('x00280004') === 'MONOCHROME1';

  if (sintaxis === JPEG_BASICO && elemento.encapsulatedPixelData) {
    const trozo = elemento.basicOffsetTable?.length
      ? dicomParser.readEncapsulatedImageFrame(ds, elemento, cuadro)
      : dicomParser.readEncapsulatedPixelDataFromFragments(ds, elemento, cuadro);
    const mapa = await createImageBitmap(new Blob([new Uint8Array(trozo)], { type: 'image/jpeg' }));
    const lienzo = document.createElement('canvas');
    lienzo.width = mapa.width;
    lienzo.height = mapa.height;
    const ctx = lienzo.getContext('2d')!;
    ctx.drawImage(mapa, 0, 0);
    return { ancho: mapa.width, alto: mapa.height, color: ctx.getImageData(0, 0, mapa.width, mapa.height), centro: 128, amplitud: 256, invertida };
  }

  if (!SIN_COMPRIMIR.includes(sintaxis)) {
    throw new Error('Este DICOM usa una compresión que el visor todavía no abre. Descargalo y abrilo con un programa de visor DICOM.');
  }

  const muestras = ds.uint16('x00280002') || 1;
  const bits = ds.uint16('x00280100') || 16;
  const conSigno = ds.uint16('x00280103') === 1;
  const total = ancho * alto;
  const largo = total * muestras * (bits / 8);
  const inicio = elemento.dataOffset + cuadro * largo;
  if ((bits !== 8 && bits !== 16) || inicio + largo > ds.byteArray.length) throw new Error('El archivo DICOM está incompleto o tiene un formato no admitido.');
  // Copia alineada: los arreglos de 16 bits exigen posiciones pares
  const crudo = ds.byteArray.slice(inicio, inicio + largo);

  if (muestras === 3) {
    const color = new ImageData(ancho, alto);
    const porPlanos = ds.uint16('x00280006') === 1;
    for (let i = 0; i < total; i++) {
      for (let c = 0; c < 3; c++) color.data[i * 4 + c] = crudo[porPlanos ? c * total + i : i * 3 + c];
      color.data[i * 4 + 3] = 255;
    }
    return { ancho, alto, color, centro: 128, amplitud: 256, invertida: false };
  }

  const valores = bits === 8 ? crudo : conSigno ? new Int16Array(crudo.buffer) : new Uint16Array(crudo.buffer);
  const pendiente = ds.floatString('x00281053') || 1;
  const intercepto = ds.floatString('x00281052') || 0;
  const gris = new Float32Array(total);
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < total; i++) {
    const v = valores[i] * pendiente + intercepto;
    gris[i] = v;
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const centro = ds.floatString('x00281050', 0) ?? (min + max) / 2;
  const amplitud = ds.floatString('x00281051', 0) || Math.max(max - min, 1);
  return { ancho, alto, gris, centro, amplitud, invertida };
}

/** Dibuja la imagen aplicando brillo y contraste (en unidades de la amplitud original). */
export function dibujar(lienzo: HTMLCanvasElement, imagen: Imagen, brillo: number, contraste: number) {
  lienzo.width = imagen.ancho;
  lienzo.height = imagen.alto;
  const ctx = lienzo.getContext('2d');
  if (!ctx) return;
  if (imagen.color) {
    ctx.putImageData(imagen.color, 0, 0);
    return;
  }
  const salida = ctx.createImageData(imagen.ancho, imagen.alto);
  const amplitud = imagen.amplitud / contraste;
  const minimo = imagen.centro - brillo * imagen.amplitud - amplitud / 2;
  const gris = imagen.gris!;
  for (let i = 0; i < gris.length; i++) {
    let v = ((gris[i] - minimo) / amplitud) * 255;
    if (imagen.invertida) v = 255 - v;
    const j = i * 4;
    salida.data[j] = salida.data[j + 1] = salida.data[j + 2] = v; // Uint8ClampedArray recorta a 0-255
    salida.data[j + 3] = 255;
  }
  ctx.putImageData(salida, 0, 0);
}
