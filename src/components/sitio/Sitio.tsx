import Image from 'next/image';
import Link from 'next/link';
import { Figtree } from 'next/font/google';
import { REDES } from '@/lib/redes';

export const figtree = Figtree({ subsets: ['latin'] });

const enlace = 'rounded-full px-3 py-3 text-base font-semibold text-neutral-700 transition-colors hover:bg-[#1EC0E0]/15 hover:text-neutral-950';

export function Encabezado() {
  return (
    <header className={`${figtree.className} flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b-2 border-[#1EC0E0] bg-white px-4 py-2 sm:px-10`}>
      <Link href="/" aria-label="Inicio">
        <Image src="/logo-studio-dental.webp" alt="Studio Dental Carcara y Martinez" width={2000} height={1300} priority sizes="96px" className="h-10 w-auto sm:h-12" />
      </Link>
      <nav aria-label="Principal" className="flex items-center gap-1">
        <Link href="/" className={enlace}>Inicio</Link>
        <Link href="/preguntas" className={enlace}>Preguntas</Link>
        <Link href="/contacto" className={enlace}>Contacto</Link>
      </nav>
    </header>
  );
}

export function Pie() {
  return (
    <footer id="redes" className={`${figtree.className} flex w-full flex-col items-center justify-between gap-3 bg-white px-4 py-4 text-sm text-neutral-600 sm:flex-row sm:px-10`}>
      <span className="text-xs">Rondeau 827 · San Miguel de Tucumán</span>
      <ul aria-label="Redes sociales" className="flex flex-wrap justify-center gap-2">
        {REDES.map(({ nombre, url }) => (
          <li key={nombre}>
            {url ? (
              <a href={url} target="_blank" rel="noopener noreferrer" className="block rounded-full bg-neutral-950 px-4 py-2 font-semibold text-white hover:bg-[#0B4A6F]">{nombre}</a>
            ) : (
              <span className="block rounded-full border border-neutral-300 px-4 py-2 text-neutral-600">{nombre} · Muy pronto</span>
            )}
          </li>
        ))}
      </ul>
    </footer>
  );
}
