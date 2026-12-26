import { Instrument_Sans, JetBrains_Mono, Jost } from 'next/font/google';

// Piezas comunes del diseño de celular
export const texto = Instrument_Sans({ subsets: ['latin'] });
export const titulo = Jost({ subsets: ['latin'] });
export const mono = JetBrains_Mono({ subsets: ['latin'] });

export function Logo({ className, marca = 'text-[0.345em]' }: { className: string; marca?: string }) {
  return (
    <div role="img" aria-label="Studio Dental Carcara y Martinez" className={`marca ${texto.className} flex w-max flex-col leading-[1.04] tracking-[-0.01em] text-white ${className}`}>
      <span>studio</span>
      <span>dental</span>
      <span className="mt-[0.25em] flex items-center">
        <span className="h-[0.07em] flex-1 bg-white" />
        <span className="h-[0.27em] w-[0.27em] bg-[#4cd6f5]" />
      </span>
      <span className={`mt-[0.3em] font-bold leading-none tracking-[-0.03em] ${marca}`}>Carcara&amp;Martinez</span>
    </div>
  );
}

/** La rayita turquesa de las hojas que suben desde abajo. */
export const Manija = () => <span aria-hidden className="mx-auto block h-1 w-10 shrink-0 rounded-full bg-[#06b6d4]" />;
