import Link from 'next/link';
import { Download, FileBox, Users } from 'lucide-react';
import { nombreMes, type ResumenPanel } from '@/lib/resumen';
import { chipM, diaCorto, EstadoEstudio, tarjetaM, TituloMovil } from '@/components/admin/ui';

export interface FilaReciente {
  id: string; paciente_id: string; tipo_estudio: string; estado: string; creado_en: string; fecha_estudio: string;
  paciente: { nombre_completo: string } | null; descargas: { usuario_id: string }[];
}

const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export default function ResumenMovil({ r, recientes }: { r: ResumenPanel; recientes: FilaReciente[] }) {
  const meses = r.pacientes_por_mes;
  const maximo = Math.max(1, ...meses.map((m) => m.total));
  const [previo, actual] = [meses.at(-2)?.total ?? 0, meses.at(-1)?.total ?? 0];
  const variacion = previo ? Math.round(((actual - previo) / previo) * 100) : null;
  const hoy = new Date();

  return (
    <div className="escalonado space-y-4">
      <TituloMovil titulo="Resumen" sub="Actividad general del estudio" chip={`${mayuscula(nombreMes(hoy.toISOString().slice(0, 7)))} ${hoy.getFullYear()}`} />

      <ul className="grid grid-cols-3 gap-2.5">
        {([[Users, r.pacientes, 'Pacientes'], [FileBox, r.estudios, 'Estudios'], [Download, r.descargas_mes, 'Descargas']] as const).map(([I, valor, nombre]) => (
          <li key={nombre} className={`${tarjetaM} p-3`}>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#003642] text-[#4cd6f5]"><I className="h-4 w-4" aria-hidden /></span>
            <p className="mt-2 text-[26px] font-bold leading-none">{valor}</p>
            <p className="mt-1 text-xs text-[#48636b]">{nombre}</p>
          </li>
        ))}
      </ul>

      <section className={`${tarjetaM} p-4`}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold">Pacientes nuevos / mes</h2>
          {variacion !== null && <span className={chipM}>{variacion > 0 ? '+' : ''}{variacion}%</span>}
        </div>
        <ul className="mt-4 flex h-36 items-end gap-2" aria-label="Pacientes nuevos en los últimos 6 meses">
          {meses.map((m, i) => (
            <li key={m.mes} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <span className="text-xs font-bold">{m.total}</span>
              <span aria-hidden className="w-full rounded-t-xl bg-[linear-gradient(180deg,#4cd6f5,#003642)]" style={{ height: `${Math.max(5, (m.total / maximo) * 68)}%` }} />
              <span className={`text-xs ${i === meses.length - 1 ? 'font-bold' : 'text-[#48636b]'}`}>{mayuscula(nombreMes(m.mes))}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className={`${tarjetaM} p-4`}>
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">Últimos 5 estudios</h2>
          <Link href="/admin/estudios" className="-my-2 py-2 text-sm font-bold text-[#00647a]">Ver todos</Link>
        </div>
        {recientes.length === 0 ? (
          <p className="mt-3 text-sm text-[#48636b]">Todavía no enviaste ningún estudio.</p>
        ) : (
          <ul className="mt-1 divide-y divide-[#e3eef1]">
            {recientes.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{e.tipo_estudio}</p>
                  <p className="truncate text-xs text-[#48636b]">{e.paciente?.nombre_completo ?? '—'} · {diaCorto(e.creado_en)}</p>
                </div>
                <EstadoEstudio estado={e.estado} pacienteId={e.paciente_id} descargas={e.descargas} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
