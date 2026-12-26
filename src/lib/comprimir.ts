import { zip, type AsyncZippable } from 'fflate';

const rutaDe = (f: File & { path?: string; relativePath?: string }) =>
  (f.webkitRelativePath || f.relativePath || f.path || f.name).replace(/^\.?\//, '');

export const vieneDeCarpeta = (f: File) => rutaDe(f).includes('/');

/** Junta los archivos de una carpeta en un solo .zip, sin trabar la pantalla. */
export async function comprimirCarpeta(archivos: File[]): Promise<File> {
  const entradas: AsyncZippable = {};
  for (const f of archivos) entradas[rutaDe(f)] = new Uint8Array(await f.arrayBuffer());
  const datos = await new Promise<Uint8Array>((resolve, reject) =>
    zip(entradas, { level: 1 }, (error, resultado) => (error ? reject(error) : resolve(resultado))),
  );
  const nombre = rutaDe(archivos[0]).split('/')[0];
  return new File([datos as Uint8Array<ArrayBuffer>], `${nombre}.zip`, { type: 'application/zip' });
}
