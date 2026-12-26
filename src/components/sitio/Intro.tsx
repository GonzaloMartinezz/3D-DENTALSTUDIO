'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { texto } from '@/components/movil/Base';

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
    <button type="button" onClick={saltar} aria-label="Saltar la presentación" className={`${texto.className} intro fixed inset-0 z-[200] flex cursor-pointer flex-col items-center justify-center overflow-hidden bg-white text-black`}>
      <span aria-hidden className="flex flex-col items-start text-[clamp(4rem,20vw,10rem)] font-semibold leading-[0.92] tracking-[-0.045em]">
        <span className="intro-arriba">3D</span>
        <span className="intro-izquierda">dental</span>
        <span className="flex items-baseline">
          <span className="intro-abajo">studio</span>
          <span className="intro-signo ml-[0.1em] h-[0.24em] w-[0.24em] bg-[#1EC0E0]" />
        </span>
      </span>
    </button>
  );
}
