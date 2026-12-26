'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { figtree } from '@/components/sitio/Sitio';

const CLAVE = 'intro-vista';
const avisos = new Set<() => void>();
const suscribir = (aviso: () => void) => { avisos.add(aviso); return () => { avisos.delete(aviso); }; };
const pendiente = () => !sessionStorage.getItem(CLAVE);
const saltar = () => { sessionStorage.setItem(CLAVE, '1'); avisos.forEach((aviso) => aviso()); };

// Se muestra una sola vez por visita, se saltea con un toque y respeta "reducir movimiento"
export default function Intro() {
  const visible = useSyncExternalStore(suscribir, pendiente, () => true);

  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(saltar, 2600);
    return () => clearTimeout(t);
  }, [visible]);

  if (!visible) return null;

  return (
    <button type="button" onClick={saltar} aria-label="Saltar la presentación" className={`${figtree.className} intro fixed inset-0 z-[200] flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-white text-black`}>
      <span aria-hidden className="flex flex-col items-stretch leading-[0.95]">
        <span className="intro-arriba text-[clamp(3.5rem,17vw,9rem)] tracking-tight">3D studio</span>
        <span className="intro-abajo text-[clamp(3.5rem,17vw,9rem)] tracking-tight">dental</span>
        <span className="intro-linea mt-4 flex items-center">
          <span className="h-[3px] flex-1 bg-black" />
          <span className="h-6 w-6 bg-[#1EC0E0] sm:h-9 sm:w-9" />
        </span>
        <span className="mt-2 flex justify-center text-[clamp(1.4rem,6.5vw,3.4rem)] font-bold">
          <span className="intro-izquierda">Carcara</span>
          <span className="intro-signo">&amp;</span>
          <span className="intro-derecha">Martinez</span>
        </span>
      </span>
    </button>
  );
}
