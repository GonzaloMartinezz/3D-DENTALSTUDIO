import type { ReactNode } from 'react';
import { titulo as letraTitulo } from '@/components/movil/Base';

// Sistema visual del panel: superficies claras con los colores de la web (beige / marrón / azul suave).
export const tarjeta = 'bg-white rounded-2xl border border-brand-brown/10 shadow-sm';
export const campo =
  'w-full rounded-xl border border-brand-brown/20 bg-white px-4 py-3 text-sm text-brand-dark placeholder:text-brand-dark/40 focus:outline-none focus:border-brand-brown focus:ring-2 focus:ring-brand-brown/15 disabled:bg-brand-beige/20 disabled:text-brand-dark/50';
export const etiqueta = 'block text-xs font-bold text-brand-dark/60 uppercase tracking-wider mb-1.5';
export const btnPrimario =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-brand-brown px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50';
export const btnSecundario =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-brand-brown/20 bg-white px-4 py-2.5 text-sm font-bold text-brand-brown transition-colors hover:bg-brand-beige/40 disabled:opacity-50';
export const btnIcono =
  'inline-flex h-9 w-9 items-center justify-center rounded-lg text-brand-dark/50 transition-colors hover:bg-brand-beige/50 hover:text-brand-brown';

export function PageHeader({ titulo, descripcion, acciones }: { titulo: string; descripcion?: string; acciones?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-brand-brown font-heading tracking-wide">{titulo}</h1>
        {descripcion && <p className="mt-1 text-sm text-brand-dark/60 max-w-2xl">{descripcion}</p>}
      </div>
      {acciones && <div className="flex flex-wrap gap-2">{acciones}</div>}
    </div>
  );
}

export function Stat({ etiqueta: texto, valor, detalle, icono }: { etiqueta: string; valor: ReactNode; detalle?: string; icono?: ReactNode }) {
  return (
    <div className={`${tarjeta} p-4 sm:p-5`}>
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-brand-dark/50">{texto}</span>
        {icono && <span className="text-brand-brown/60">{icono}</span>}
      </div>
      <div className="mt-2 text-3xl font-black text-brand-brown">{valor}</div>
      {detalle && <div className="mt-1 text-xs text-brand-dark/50">{detalle}</div>}
    </div>
  );
}

export function Insignia({ tono, children }: { tono: 'ok' | 'pendiente' | 'info'; children: ReactNode }) {
  const tonos = {
    ok: 'bg-green-100 text-green-800 border-green-200',
    pendiente: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    info: 'bg-brand-blue-light text-brand-blue-dark border-brand-blue',
  };
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${tonos[tono]}`}>{children}</span>;
}

export function Vacio({ icono, titulo, texto, accion }: { icono: ReactNode; titulo: string; texto?: string; accion?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-brand-beige/50 text-brand-brown/70">{icono}</div>
      <h3 className="text-lg font-bold text-brand-brown">{titulo}</h3>
      {texto && <p className="mt-1 max-w-sm text-sm text-brand-dark/60">{texto}</p>}
      {accion && <div className="mt-5">{accion}</div>}
    </div>
  );
}

export const formatearBytes = (bytes: number) => {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
};

export const formatearFecha = (iso: string) => new Date(iso).toLocaleDateString('es-AR');

// ---------- Piezas del panel en celular ----------
export const tarjetaM = 'rounded-2xl border border-[#cfe3e8] bg-white shadow-sm';
export const chipM = 'shrink-0 rounded-full border border-[#b5dfe8] bg-[#e3f6fa] px-3 py-1.5 text-xs font-bold text-[#00475a]';

export function TituloMovil({ titulo, sub, chip }: { titulo: string; sub: string; chip?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-[26px] font-bold leading-tight text-[#0b1f26]">{titulo}</h1>
        <p className="text-sm text-[#48636b]">{sub}</p>
      </div>
      {chip && <span className={chipM}>{chip}</span>}
    </div>
  );
}

/** "Descargado" si el propio paciente ya abrió o bajó algún archivo. */
export function EstadoEstudio({ estado, pacienteId, descargas }: { estado: string; pacienteId: string; descargas?: { usuario_id: string }[] | null }) {
  const [nombre, color] = estado !== 'Completado'
    ? ['Sin publicar', 'bg-amber-100 text-amber-900']
    : descargas?.some((d) => d.usuario_id === pacienteId)
      ? ['Descargado', 'bg-[#003642] text-[#7fe3fa]']
      : ['Enviado', 'bg-[#e3f6fa] text-[#00475a]'];
  return <span className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${color}`}>{nombre}</span>;
}

export const diaCorto = (iso: string) => {
  const dia = (d: Date) => d.toLocaleDateString('es-AR', { timeZone: 'America/Argentina/Tucuman' });
  const hoy = new Date();
  if (dia(new Date(iso)) === dia(hoy)) return 'Hoy';
  if (dia(new Date(iso)) === dia(new Date(hoy.getTime() - 86_400_000))) return 'Ayer';
  return new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', timeZone: 'America/Argentina/Tucuman' });
};

// ---------- Piezas del panel en la web ----------
export const tarjetaW = 'rounded-[20px] border border-[#cfe3e8] bg-white shadow-[0_8px_24px_rgba(0,54,66,0.06)]';
export const pastillaW = 'inline-flex h-12 items-center gap-2 whitespace-nowrap rounded-full border border-[#b5dfe8] bg-[#e3f6fa] px-5 text-[15px] font-bold text-[#00475a]';
export const botonW = 'inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[linear-gradient(120deg,#003642,#005d70)] px-5 text-[15px] font-bold text-white hover:brightness-125';
export const encabezadoW = 'px-4 py-4 text-left text-sm font-bold uppercase tracking-wide text-[#36525b] first:pl-0 last:pr-0';
export const celdaW = 'px-4 py-4 align-middle first:pl-0 last:pr-0';

export function CabeceraWeb({ titulo, sub, children }: { titulo: string; sub: string; children?: ReactNode }) {
  return (
    <div className="hidden flex-wrap items-center justify-between gap-4 border-b border-[#dbe9ec] pb-7 lg:flex">
      <div className="min-w-0">
        <h1 className={`${letraTitulo.className} text-[38px] font-semibold leading-tight text-[#0b1f26]`}>{titulo}</h1>
        <p className="mt-1 max-w-3xl text-base text-[#48636b]">{sub}</p>
      </div>
      {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
    </div>
  );
}

export function BarraEspacio({ bytes, mayor }: { bytes: number; mayor: number }) {
  return (
    <div className="flex items-center gap-4">
      <div aria-hidden className="h-3 w-40 overflow-hidden rounded-full bg-[#dcebee]"><div className="h-full rounded-full bg-[linear-gradient(90deg,#003642,#4cd6f5)]" style={{ width: `${(bytes / mayor) * 100}%` }} /></div>
      <span className="whitespace-nowrap font-mono text-[15px] font-bold">{formatearBytes(bytes)}</span>
    </div>
  );
}

export const conPuntos = (dni: string) => (/^\d+$/.test(dni) ? Number(dni).toLocaleString('es-AR') : dni);

/** "Hoy, 11:20" · "Ayer, 18:10" · "24 dic, 16:05" */
export const cuando = (iso: string) =>
  `${diaCorto(iso)}, ${new Date(iso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Argentina/Tucuman' })}`;
