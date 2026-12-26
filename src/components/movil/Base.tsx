import { Instrument_Sans, JetBrains_Mono, Jost } from 'next/font/google';

// Piezas comunes del diseño de celular
export const texto = Instrument_Sans({ subsets: ['latin'] });
export const titulo = Jost({ subsets: ['latin'] });
export const mono = JetBrains_Mono({ subsets: ['latin'] });

export function Logo({ className }: { className: string }) {
  return (
    <div role="img" aria-label="3D Dental Studio" className={`marca ${texto.className} flex w-max flex-col font-semibold leading-[0.92] tracking-[-0.045em] text-white ${className}`}>
      <span>3D</span>
      <span>dental</span>
      <span className="flex items-baseline">studio<span className="ml-[0.1em] h-[0.24em] w-[0.24em] bg-[#4cd6f5]" /></span>
    </div>
  );
}

/** La rayita turquesa de las hojas que suben desde abajo. */
export const Manija = () => <span aria-hidden className="mx-auto block h-1 w-10 shrink-0 rounded-full bg-[#06b6d4]" />;
