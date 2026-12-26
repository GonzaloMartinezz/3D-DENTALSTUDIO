'use client';

import { useSyncExternalStore } from 'react';

const suscribir = (aviso: () => void) => { window.addEventListener('resize', aviso); return () => window.removeEventListener('resize', aviso); };
const medida = () => `${window.innerWidth}x${window.innerHeight}`;

/**
 * En computadora agranda o achica todo el diseño junto, para que entre en una sola
 * pantalla sin scroll y mantenga las proporciones. En celular no hace nada.
 */
export default function Escalada({ ancho, alto, className, children }: { ancho: number; alto: number; className: string; children: React.ReactNode }) {
  const [w, h] = useSyncExternalStore(suscribir, medida, () => '0x0').split('x').map(Number);
  const z = Math.min(w / ancho, h / alto);
  return (
    <div className={className} style={w >= 1024 ? { zoom: z, width: w / z, height: h / z } : undefined}>
      {children}
    </div>
  );
}
