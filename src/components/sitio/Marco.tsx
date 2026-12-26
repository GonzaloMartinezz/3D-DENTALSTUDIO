import Link from 'next/link';
import { Jost } from 'next/font/google';
import { Logo, texto } from '@/components/movil/Base';
import Escalada from '@/components/sitio/Escalada';

export const jost = Jost({ subsets: ['latin'] });
export const boton = 'bg-[#005e70] text-base font-bold text-white shadow-lg shadow-[#005e70]/30 transition-colors hover:bg-neutral-900';

const enlace = 'rounded-full px-3 py-3 text-[15px] font-semibold text-neutral-900 hover:bg-black/5';

// Marco de todas las páginas públicas: menú y contenido a la izquierda, la marca a la derecha.
// El fondo es solo CSS, así no hay imágenes que descargar.
// En celular, las páginas con mucho contenido ocultan la marca para entrar sin deslizar
export default function Marco({ children, sinMarcaEnCelular = false, logoGrande = false }: { children: React.ReactNode; sinMarcaEnCelular?: boolean; logoGrande?: boolean }) {
  return (
    <Escalada ancho={1280} alto={760} className={`${texto.className} flex h-dvh w-full overflow-hidden bg-[linear-gradient(120deg,#f8f9f8_20%,#c9edf3_60%,#8fd0dc_100%)] text-neutral-900 lg:items-center lg:justify-center`}>
      <div className="relative flex w-full flex-col overflow-hidden bg-[#f9f8f6] lg:h-[660px] lg:w-[1154px] lg:flex-none lg:flex-row lg:rounded-[32px] lg:shadow-2xl lg:shadow-[#005e70]/20">
        <div aria-hidden className="absolute inset-0 hidden bg-[radial-gradient(ellipse_50%_105%_at_86%_42%,#00576a_0%,#006a80_40%,#057b91_55%,#6cc9d9_74%,rgba(108,201,217,0)_100%)] lg:block" />

        <div className="relative z-10 flex min-h-0 flex-1 flex-col px-5 pt-3 sm:px-12 lg:w-[540px] lg:flex-none lg:pt-[34px]">
          <nav aria-label="Principal" className="-ml-3 flex gap-1 sm:gap-4">
            <Link href="/" className={enlace}>Inicio</Link>
            <Link href="/preguntas" className={enlace}>Preguntas</Link>
            <Link href="/contacto" className={enlace}>Contacto</Link>
          </nav>
          {/* Si la pantalla es muy chica, solo esta zona se desliza: nada queda cortado */}
          <main className="flex min-h-0 flex-1 flex-col overflow-y-auto py-3"><div className="my-auto flex flex-col">{children}</div></main>
          <p className="hidden pb-12 text-[12.5px] text-neutral-700 lg:block">Rondeau 827 · San Miguel de Tucumán</p>
        </div>

        <div className={`${sinMarcaEnCelular ? 'max-lg:!hidden ' : ''}relative flex h-36 shrink-0 items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_100%_80%_at_50%_62%,#00576a_0%,#057b91_52%,#6cc9d9_72%,rgba(108,201,217,0)_96%)] px-5 lg:absolute lg:left-[816px] lg:top-[332px] lg:h-auto lg:-translate-x-1/2 lg:-translate-y-1/2 lg:overflow-visible lg:bg-none lg:px-0 [@media(max-width:1023px)_and_(max-height:640px)]:hidden`}>
          <Logo className={`pt-4 text-[1.9rem] lg:pt-0 ${logoGrande ? 'lg:text-[85px]' : 'lg:text-[70px]'}`} marca="text-[0.427em]" />
        </div>
      </div>
    </Escalada>
  );
}

export function Bienvenida() {
  return (
    <h1 className={jost.className}>
      <span className="block text-2xl font-medium text-neutral-700 lg:text-[20px]">Bienvenidos a</span>
      <span className="mt-1 block whitespace-nowrap text-[clamp(1.9rem,8vw,2.6rem)] font-bold uppercase leading-tight tracking-tight lg:text-[41px]">3D Studio Dental</span>
    </h1>
  );
}
