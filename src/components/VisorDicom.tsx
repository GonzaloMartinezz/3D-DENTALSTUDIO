'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2, Minus, Plus, RotateCcw, RotateCw, X } from 'lucide-react';
import { unzip } from 'fflate';
import { decodificar, dibujar, leerDicom, type Corte, type Imagen } from '@/lib/dicom';

export interface ArchivoVisor { id: string; nombre: string }

const descomprimir = (bytes: Uint8Array) =>
  new Promise<Uint8Array[]>((resolve, reject) =>
    unzip(bytes, (error, contenido) => (error ? reject(new Error('No se pudo abrir el .zip')) : resolve(Object.values(contenido)))),
  );

async function bajar(archivo: ArchivoVisor, signal: AbortSignal) {
  const res = await fetch(`/api/archivos/${archivo.id}/descarga`, { signal });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error ?? 'No se pudo abrir el archivo');
  const datos = await fetch(json.url, { signal });
  if (!datos.ok) throw new Error('No se pudo abrir el archivo');
  return new Uint8Array(await datos.arrayBuffer());
}

const boton = 'flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/25';
const limitar = (v: number) => Math.min(12, Math.max(1, v));

export default function VisorDicom({ archivos, titulo, onCerrar }: { archivos: ArchivoVisor[]; titulo: string; onCerrar: () => void }) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const punteros = useRef(new Map<number, { x: number; y: number }>());

  const [cortes, setCortes] = useState<Corte[]>([]);
  const [indice, setIndice] = useState(0);
  const [imagen, setImagen] = useState<Imagen | null>(null);
  const [estado, setEstado] = useState('Abriendo estudio…');
  const [error, setError] = useState('');
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [giro, setGiro] = useState(0);
  const [brillo, setBrillo] = useState(0);
  const [contraste, setContraste] = useState(1);

  useEffect(() => {
    const control = new AbortController();
    (async () => {
      try {
        const lista: Corte[] = [];
        for (const [i, archivo] of archivos.entries()) {
          setEstado(`Descargando ${i + 1} de ${archivos.length}…`);
          const bytes = await bajar(archivo, control.signal);
          const partes = /\.zip$/i.test(archivo.nombre) ? await descomprimir(bytes) : [bytes];
          for (const parte of partes) lista.push(...leerDicom(parte));
        }
        if (control.signal.aborted) return;
        if (lista.length === 0) throw new Error('No se encontraron imágenes DICOM en este estudio.');
        lista.sort((a, b) => a.orden - b.orden);
        setCortes(lista);
        setIndice(Math.floor(lista.length / 2));
        setEstado('');
      } catch (e) {
        if (!control.signal.aborted) setError(e instanceof Error ? e.message : 'No se pudo abrir el estudio');
      }
    })();
    return () => control.abort();
  }, [archivos]);

  useEffect(() => {
    if (!cortes[indice]) return;
    let vigente = true;
    decodificar(cortes[indice])
      .then((img) => { if (vigente) { setImagen(img); setError(''); } })
      .catch((e) => { if (vigente) setError(e instanceof Error ? e.message : 'No se pudo mostrar la imagen'); });
    return () => { vigente = false; };
  }, [cortes, indice]);

  useEffect(() => {
    if (imagen && lienzo.current) dibujar(lienzo.current, imagen, brillo, contraste);
  }, [imagen, brillo, contraste]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar();
    };
    const desborde = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', tecla);
    return () => {
      document.body.style.overflow = desborde;
      window.removeEventListener('keydown', tecla);
    };
  }, [onCerrar]);

  const restablecer = () => { setZoom(1); setPos({ x: 0, y: 0 }); setGiro(0); setBrillo(0); setContraste(1); };

  // Un dedo (o el mouse) mueve la imagen; dos dedos la agrandan
  const mover = (e: React.PointerEvent) => {
    const previo = punteros.current.get(e.pointerId);
    if (!previo) return;
    const actual = { x: e.clientX, y: e.clientY };
    const otro = [...punteros.current.entries()].find(([id]) => id !== e.pointerId)?.[1];
    punteros.current.set(e.pointerId, actual);
    if (otro) {
      const antes = Math.hypot(previo.x - otro.x, previo.y - otro.y);
      const ahora = Math.hypot(actual.x - otro.x, actual.y - otro.y);
      if (antes > 0) setZoom((z) => limitar(z * (ahora / antes)));
    } else {
      setPos((p) => ({ x: p.x + actual.x - previo.x, y: p.y + actual.y - previo.y }));
    }
  };
  const soltar = (e: React.PointerEvent) => punteros.current.delete(e.pointerId);

  return (
    <div role="dialog" aria-modal="true" aria-label={`Visor: ${titulo}`} className="fixed inset-0 z-[100] flex flex-col bg-black text-white font-[family-name:var(--font-geist-sans)]">
      <header className="flex items-center justify-between gap-3 px-4 py-3">
        <p className="truncate text-sm font-bold">{titulo}</p>
        <button onClick={onCerrar} className={boton} aria-label="Cerrar visor"><X className="h-5 w-5" /></button>
      </header>

      <div
        className="relative min-h-0 flex-1 touch-none select-none overflow-hidden cursor-grab active:cursor-grabbing"
        onWheel={(e) => setZoom((z) => limitar(z * (e.deltaY < 0 ? 1.15 : 1 / 1.15)))}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); punteros.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); }}
        onPointerMove={mover}
        onPointerUp={soltar}
        onPointerCancel={soltar}
        onDoubleClick={() => { setZoom((z) => (z > 1 ? 1 : 2.5)); setPos({ x: 0, y: 0 }); }}
      >
        <canvas
          ref={lienzo}
          className="absolute inset-0 h-full w-full object-contain"
          style={{ transform: `translate(${pos.x}px, ${pos.y}px) scale(${zoom}) rotate(${giro}deg)`, imageRendering: zoom > 4 ? 'pixelated' : 'auto', visibility: imagen && !error ? 'visible' : 'hidden' }}
        />
        {(error || estado) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-8 text-center" role="status">
            {!error && <Loader2 className="h-8 w-8 animate-spin" />}
            <p className="text-sm">{error || estado}</p>
          </div>
        )}
      </div>

      <footer className="space-y-3 px-4 pb-5 pt-3">
        {cortes.length > 1 && (
          <label className="flex items-center gap-3 text-xs">
            <span className="w-24 shrink-0">Corte {indice + 1}/{cortes.length}</span>
            <input type="range" min={0} max={cortes.length - 1} value={indice} onChange={(e) => setIndice(Number(e.target.value))} className="w-full accent-[#1EC0E0]" />
          </label>
        )}
        <div className="grid gap-2 text-xs sm:grid-cols-2">
          <label className="flex items-center gap-3"><span className="w-24 shrink-0">Brillo</span><input type="range" min={-0.5} max={0.5} step={0.01} value={brillo} onChange={(e) => setBrillo(Number(e.target.value))} className="w-full accent-[#1EC0E0]" /></label>
          <label className="flex items-center gap-3"><span className="w-24 shrink-0">Contraste</span><input type="range" min={0.3} max={4} step={0.05} value={contraste} onChange={(e) => setContraste(Number(e.target.value))} className="w-full accent-[#1EC0E0]" /></label>
        </div>
        <div className="flex items-center justify-center gap-3">
          <button onClick={() => setZoom((z) => limitar(z / 1.4))} className={boton} aria-label="Achicar"><Minus className="h-5 w-5" /></button>
          <span className="w-14 text-center text-xs">{Math.round(zoom * 100)}%</span>
          <button onClick={() => setZoom((z) => limitar(z * 1.4))} className={boton} aria-label="Agrandar"><Plus className="h-5 w-5" /></button>
          <button onClick={() => setGiro((g) => g + 90)} className={boton} aria-label="Girar"><RotateCw className="h-5 w-5" /></button>
          <button onClick={restablecer} className={boton} aria-label="Restablecer"><RotateCcw className="h-5 w-5" /></button>
        </div>
      </footer>
    </div>
  );
}
