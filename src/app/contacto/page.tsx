import type { Metadata } from 'next';
import Marco, { boton, jost } from '@/components/sitio/Marco';
import { REDES } from '@/lib/redes';

export const metadata: Metadata = { title: 'Contacto | Studio Dental' };

const MAPA = 'https://www.google.com/maps/search/?api=1&query=Rondeau+827+San+Miguel+de+Tucuman';

export default function ContactoPage() {
  return (
    <Marco>
      <h1 className={`${jost.className} text-3xl font-bold uppercase tracking-tight sm:text-4xl`}>Contacto</h1>
      <p className="mt-4 text-lg text-neutral-700">Studio Dental Carcara &amp; Martinez<br />Rondeau 827 · San Miguel de Tucumán</p>
      <a href={MAPA} target="_blank" rel="noopener noreferrer" className={`mt-8 self-start rounded-full px-10 py-4 ${boton}`}>
        Cómo llegar
      </a>
      <h2 className="mt-10 text-sm font-bold">Redes sociales</h2>
      <ul className="mt-3 flex flex-wrap gap-3">
        {REDES.map(({ nombre, url }) => (
          <li key={nombre}>
            {url ? (
              <a href={url} target="_blank" rel="noopener noreferrer" className="block rounded-full border border-[#005e70] px-6 py-3 font-bold text-[#005e70] hover:bg-[#005e70] hover:text-white">{nombre}</a>
            ) : (
              <span className="block rounded-full border border-neutral-300 px-6 py-3 text-neutral-600">{nombre} · Muy pronto</span>
            )}
          </li>
        ))}
      </ul>
    </Marco>
  );
}
