import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import Intro from '@/components/sitio/Intro';
import Marco, { Bienvenida, boton } from '@/components/sitio/Marco';
import { Logo, texto } from '@/components/movil/Base';

export default function Portada() {
  return (
    <>
      <Intro />

      {/* Celular */}
      <div className={`${texto.className} relative flex h-dvh w-full flex-col items-center justify-center overflow-hidden bg-[linear-gradient(180deg,#003440_0%,#005d70_52%,#4ad5f5_100%)] pb-8 lg:hidden`}>
        <Logo className="text-[58px]" />
        <Link href="/login" className="aparece boton-vivo absolute inset-x-5 bottom-[max(3rem,env(safe-area-inset-bottom))] flex h-[52px] items-center justify-center gap-3 rounded-full bg-[#003542] text-sm font-bold text-white shadow-xl shadow-[#003542]/30 [@media(max-height:700px)]:bottom-5">
          Iniciar Sesión <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>

      {/* Computadora */}
      <div className="hidden w-full lg:block">
        <Marco>
          <Bienvenida />
          <Link href="/login" className={`mt-10 self-start rounded-full px-10 py-4 ${boton}`}>
            Iniciar Sesión
          </Link>
        </Marco>
      </div>
    </>
  );
}
