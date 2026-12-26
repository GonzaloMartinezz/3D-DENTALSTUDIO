import type { Metadata } from 'next';
import Marco, { jost } from '@/components/sitio/Marco';
import Preguntas from '@/components/sitio/Preguntas';

export const metadata: Metadata = { title: 'Preguntas frecuentes | 3D Dental Studio' };

export default function PreguntasPage() {
  return (
    <Marco sinMarcaEnCelular>
      <h1 className={`${jost.className} text-2xl font-bold uppercase tracking-tight sm:text-3xl`}>Preguntas frecuentes</h1>
      <Preguntas />
    </Marco>
  );
}
