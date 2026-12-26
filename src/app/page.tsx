import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import Intro from '@/components/sitio/Intro';
import Marco, { boton, jost } from '@/components/sitio/Marco';
import { Logo, texto } from '@/components/movil/Base';

export default function Portada() {
  return (
    <>
      <Intro />

      {/* Celular */}
      <div className={`${texto.className} relative flex h-dvh w-full flex-col items-center overflow-hidden bg-[linear-gradient(180deg,#003440_0%,#005d70_55%,#4ad5f5_100%)] px-5 pb-[max(2rem,env(safe-area-inset-bottom))] text-white [@media(max-height:700px)]:pb-4 lg:hidden`}>
        <div className="flex flex-1 items-center justify-center">
          <Logo className="text-[84px] [@media(max-height:700px)]:text-[64px]" />
        </div>
        <div className="aparece w-full text-center">
          <h1 className={`${jost.className} text-balance text-[30px] font-bold leading-tight`}>Tus estudios ya están acá</h1>
          <p className="mx-auto mt-2 max-w-[20rem] text-[15px] leading-relaxed">Ingresá para ver y descargar tus radiografías y tomografías.</p>
          <Link href="/login" className="boton-vivo mt-6 flex h-14 w-full items-center justify-center gap-3 rounded-full bg-[#003542] text-base font-bold text-white shadow-xl shadow-[#003542]/30 [@media(max-height:700px)]:mt-4">
            Iniciar sesión <ArrowRight className="h-5 w-5" aria-hidden />
          </Link>
          <p className="mt-3 text-[13px] font-bold text-[#002a33]">Tu usuario y tu contraseña son tu DNI</p>
        </div>
      </div>

      {/* Computadora */}
      <div className="hidden w-full lg:block">
        <Marco logoPortada>
          <p className="self-start rounded-full bg-[#007a91]/10 px-4 py-1.5 text-[13px] font-bold uppercase tracking-wide text-[#006477]">Portal de pacientes</p>
          <h1 className={`${jost.className} mt-5 text-[52px] font-bold leading-[1.08] tracking-tight`}>
            Tus estudios<br /><span className="text-[#007a91]">ya están acá</span>
          </h1>
          <p className="mt-4 max-w-[24rem] text-[17px] leading-relaxed text-neutral-700">Ingresá para ver y descargar tus radiografías y tomografías, desde la computadora o el celular.</p>
          <Link href="/login" className={`mt-8 flex items-center gap-3 self-start rounded-full px-10 py-4 ${boton}`}>
            Iniciar sesión <ArrowRight className="h-5 w-5" aria-hidden />
          </Link>
          <p className="mt-4 text-sm text-neutral-600">Tu usuario y tu contraseña son tu número de DNI.</p>
        </Marco>
      </div>
    </>
  );
}
