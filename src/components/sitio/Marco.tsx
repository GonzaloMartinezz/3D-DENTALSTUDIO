import Link from 'next/link';
import { Jost } from 'next/font/google';
import { Logo, texto } from '@/components/movil/Base';
import Escalada from '@/components/sitio/Escalada';

export const jost = Jost({ subsets: ['latin'] });
export const boton = 'bg-[#005e70] text-base font-bold text-white shadow-lg shadow-[#005e70]/30 boton-vivo hover:bg-[#00475a]';

const enlace = 'rounded-full px-3 py-3 text-[16px] font-bold text-[#007a91] hover:bg-[#007a91]/10';

// Marco de todas las páginas públicas, a pantalla completa: menú y contenido a la izquierda, la marca a la derecha.
// El fondo es solo CSS, así no hay imágenes que descargar.
// En celular, las páginas con mucho contenido ocultan la marca para entrar sin deslizar
export default function Marco({ children, sinMarcaEnCelular = false, logoGrande = false, logoPortada = false }: { children: React.ReactNode; sinMarcaEnCelular?: boolean; logoGrande?: boolean; logoPortada?: boolean }) {
  return (
    <Escalada ancho={1154} alto={660} className={`${texto.className} flex h-dvh w-full overflow-hidden text-neutral-900`}>
      <div className="relative flex w-full flex-col overflow-hidden bg-[#f9f8f6] lg:flex-row">
        <div aria-hidden className="aurora absolute inset-0 hidden bg-[radial-gradient(ellipse_50%_105%_at_86%_42%,#00576a_0%,#006a80_40%,#057b91_55%,#6cc9d9_74%,rgba(108,201,217,0)_100%)] lg:block" />

        <div className="relative z-10 flex min-h-0 flex-1 flex-col px-5 pt-3 sm:px-12 lg:w-[47%] lg:flex-none lg:pl-[5%] lg:pt-[34px]">
          <nav aria-label="Principal" className="escalonado -ml-3 flex gap-1 sm:gap-4">
            <Link href="/" className={enlace}>Inicio</Link>
            <Link href="/preguntas" className={enlace}>Preguntas</Link>
            <Link href="/contacto" className={enlace}>Contacto</Link>
          </nav>
          {/* Si la pantalla es muy chica, solo esta zona se desliza: nada queda cortado */}
          <main className="-mx-4 flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-3"><div className="escalonado my-auto flex flex-col">{children}</div></main>
          <p className="hidden pb-12 text-[12.5px] text-neutral-700 lg:block">Rondeau 827 · San Miguel de Tucumán</p>
        </div>

        <div className={`${sinMarcaEnCelular ? 'max-lg:!hidden ' : ''}relative flex h-36 shrink-0 items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_100%_80%_at_50%_62%,#00576a_0%,#057b91_52%,#6cc9d9_72%,rgba(108,201,217,0)_96%)] px-5 lg:absolute lg:left-[71%] lg:top-1/2 lg:h-auto lg:-translate-x-1/2 lg:-translate-y-1/2 lg:overflow-visible lg:bg-none lg:px-0 [@media(max-width:1023px)_and_(max-height:640px)]:hidden`}>
          <Logo className={`pt-4 text-[1.9rem] lg:pt-0 ${logoPortada ? 'lg:text-[118px]' : logoGrande ? 'lg:text-[85px]' : 'lg:text-[70px]'}`} />
        </div>
      </div>
    </Escalada>
  );
}

export function Bienvenida() {
  return (
    <h1 className={jost.className}>
      <span className="block text-2xl font-medium text-neutral-700 lg:text-[20px]">Bienvenidos a</span>
      <span className="mt-1 block whitespace-nowrap text-[clamp(1.9rem,8vw,2.6rem)] font-bold uppercase leading-tight tracking-tight lg:text-[41px]">3D Dental Studio</span>
    </h1>
  );
}
