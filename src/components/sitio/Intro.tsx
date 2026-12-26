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
    const t = setTimeout(saltar, 3700);
    return () => clearTimeout(t);
  }, [visible]);

  if (!visible) return null;

  return (
    <button type="button" onClick={saltar} aria-label="Saltar la presentación" className={`${texto.className} intro fixed inset-0 z-[200] flex cursor-pointer flex-col items-center justify-center overflow-hidden text-white`}>
      <span aria-hidden className="intro-luz absolute inset-0" />
      <span aria-hidden className="intro-texto relative flex flex-col items-start text-[clamp(4rem,20vw,10rem)] font-semibold leading-[0.92] tracking-[-0.045em]">
        <span className="intro-caja"><span className="intro-palabra">3D</span></span>
        <span className="intro-caja"><span className="intro-palabra [animation-delay:0.7s]">dental</span></span>
        <span className="flex items-baseline">
          <span className="intro-caja"><span className="intro-palabra [animation-delay:1.2s]">studio</span></span>
          <span className="intro-punto ml-[0.1em] h-[0.24em] w-[0.24em] bg-[#4cd6f5]" />
        </span>
      </span>
      <span aria-hidden className="intro-brillo absolute inset-y-0 left-0 w-1/2" />
    </button>
  );
}
