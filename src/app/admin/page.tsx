import Link from 'next/link';
import { CalendarDays, CloudDownload, FileBox, Send, TrendingUp, Users } from 'lucide-react';
import { requerirAdmin } from '@/lib/auth';
import { limpiarBusqueda } from '@/lib/constants';
import { nombreMes, RESUMEN_VACIO, type ResumenPanel } from '@/lib/resumen';
import Buscador from '@/components/admin/Buscador';
import ResumenMovil, { type FilaReciente } from '@/components/admin/ResumenMovil';
import { titulo } from '@/components/movil/Base';
import { BarraEspacio, botonW, CabeceraWeb, celdaW, conPuntos, cuando, encabezadoW, EstadoEstudio, pastillaW, tarjetaW } from '@/components/admin/ui';

interface FilaPaciente { id: string; dni: string; nombre_completo: string; email_contacto: string | null; estudios: { archivos: { tamano_bytes: number | null }[] }[] }

const bytesDe = (p: FilaPaciente) => p.estudios.flatMap((e) => e.archivos).reduce((acc, a) => acc + (a.tamano_bytes ?? 0), 0);
const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export default async function AdminResumen({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { supabase } = await requerirAdmin();
  const q = limpiarBusqueda((await searchParams).q ?? '');

  let pacientes = supabase
    .from('perfiles')
    .select('id, dni, nombre_completo, email_contacto, estudios(archivos:estudio_archivos(tamano_bytes))')
    .eq('rol', 'paciente')
    .order('creado_en', { ascending: false })
    .limit(5);
  if (q) pacientes = pacientes.or(`nombre_completo.ilike.%${q}%,dni.ilike.%${q}%`);

  const [resumenRes, recientes, lista, publicados] = await Promise.all([
    supabase.rpc('admin_resumen'),
    supabase
      .from('estudios')
      .select('id, paciente_id, tipo_estudio, estado, fecha_estudio, creado_en, paciente:perfiles(nombre_completo), descargas(usuario_id)')
      .order('creado_en', { ascending: false })
      .limit(5)
      .returns<FilaReciente[]>(),
    pacientes.returns<FilaPaciente[]>(),
    supabase
      .from('estudios')
      .select('paciente_id, descargas(usuario_id)')
      .eq('estado', 'Completado')
      .limit(1000)
      .returns<{ paciente_id: string; descargas: { usuario_id: string }[] }[]>(),
  ]);

  const r: ResumenPanel = { ...RESUMEN_VACIO, ...(resumenRes.data ?? {}) };
  const meses = r.pacientes_por_mes;
  const maximo = Math.max(1, ...meses.map((m) => m.total));
  const [previo, actual] = [meses.at(-2)?.total ?? 0, meses.at(-1)?.total ?? 0];
  const variacion = previo ? Math.round(((actual - previo) / previo) * 100) : null;
  const disponibles = publicados.data ?? [];
  // Porcentaje de estudios publicados que el propio paciente ya abrió o bajó
  const acceso = disponibles.length ? Math.round((disponibles.filter((e) => e.descargas.some((d) => d.usuario_id === e.paciente_id)).length / disponibles.length) * 100) : null;
  const filas = lista.data ?? [];
  const mayor = Math.max(1, ...filas.map(bytesDe));
  const hoy = new Date();
  const mesActual = hoy.toLocaleDateString('es-AR', { month: 'long', timeZone: 'America/Argentina/Tucuman' });

  const cifras = [
    { nombre: 'Pacientes', valor: r.pacientes, detalle: `+${r.pacientes_mes} nuevos este mes`, icono: Users },
    { nombre: 'Estudios', valor: r.estudios, detalle: `${r.estudios_mes} enviados este mes`, icono: FileBox },
    { nombre: 'Descargas del mes', valor: r.descargas_mes, detalle: acceso === null ? 'Sin estudios publicados' : `${acceso}% tasa de acceso`, icono: CloudDownload },
  ];

  return (
    <>
      <div className="lg:hidden"><ResumenMovil r={r} recientes={recientes.data ?? []} /></div>

      <div className="hidden space-y-7 lg:block">
        <CabeceraWeb titulo="Resumen del Estudio" sub="Actividad clínica, crecimiento mensual de pacientes y últimos envíos DICOM.">
          <span className={pastillaW}><CalendarDays className="h-4 w-4" aria-hidden /> {mayuscula(mesActual)} {hoy.getFullYear()}</span>
        </CabeceraWeb>

        {r.estudios_sin_publicar > 0 && (
          <Link href="/admin/estudios?estado=sin_publicar" className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3 text-amber-900 hover:bg-amber-100">
            <span><strong>{r.estudios_sin_publicar} estudio(s) sin publicar.</strong> Los pacientes todavía no los ven.</span>
            <span className="whitespace-nowrap font-bold underline">Revisar</span>
          </Link>
        )}

        <ul className="escalonado grid grid-cols-3 gap-6">
          {cifras.map(({ nombre, valor, detalle, icono: I }) => (
            <li key={nombre} className={`${tarjetaW} flex items-center justify-between gap-4 border-t-2 border-t-[#007a93] p-7`}>
              <div className="min-w-0">
                <p className="text-sm font-bold uppercase tracking-wide text-[#36525b]">{nombre}</p>
                <p className={`${titulo.className} mt-1 text-5xl font-semibold text-[#0b1f26]`}>{valor}</p>
                <p className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#b5dfe8] bg-[#e3f6fa] px-4 py-2 text-sm font-bold text-[#00475a]"><TrendingUp className="h-4 w-4" aria-hidden /> {detalle}</p>
              </div>
              <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#003642,#007a93)] text-[#4cd6f5]"><I className="h-9 w-9" aria-hidden /></span>
            </li>
          ))}
        </ul>

        <div className="grid grid-cols-[1.45fr_1fr] gap-6">
          <section className={`${tarjetaW} flex flex-col p-8`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className={`${titulo.className} text-2xl font-semibold`}>Pacientes nuevos por mes</h2>
                <p className="text-[#48636b]">Altas registradas en los últimos 6 meses</p>
              </div>
              {variacion !== null && <span className={pastillaW}>{variacion > 0 ? '+' : ''}{variacion}% vs. mes anterior</span>}
            </div>
            <ul className="mt-8 flex min-h-80 flex-1 items-stretch justify-between gap-4 border-b border-[#dbe9ec] pb-4" aria-label="Pacientes nuevos en los últimos 6 meses">
              {meses.map((m, i) => (
                <li key={m.mes} className="flex w-20 flex-col items-center justify-end gap-2">
                  <span className="font-mono text-base font-bold">{m.total}</span>
                  <span aria-hidden className="w-full rounded-t-[32px] bg-[linear-gradient(180deg,#4cd6f5,#06b6d4_35%,#003642)]" style={{ height: `${Math.max(4, (m.total / maximo) * 62)}%` }} />
                  <span className={`text-base font-bold ${i === meses.length - 1 ? 'text-[#0b1f26]' : 'text-[#48636b]'}`}>{mayuscula(nombreMes(m.mes))}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className={`${tarjetaW} p-8`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className={`${titulo.className} text-2xl font-semibold`}>Últimos 5 estudios enviados</h2>
                <p className="text-[#48636b]">Actividad reciente del portal DICOM</p>
              </div>
              <Link href="/admin/portal" className="whitespace-nowrap py-2 font-bold text-[#00647a] hover:underline">Enviar nuevo</Link>
            </div>
            {(recientes.data ?? []).length === 0 ? (
              <p className="mt-6 text-[#48636b]">Todavía no enviaste ningún estudio.</p>
            ) : (
              <ul className="mt-4 divide-y divide-[#e3eef1]">
                {recientes.data!.map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-3 py-4">
                    <div className="min-w-0">
                      <p className="truncate text-lg font-bold">{e.tipo_estudio}</p>
                      <p className="truncate text-[#48636b]">{e.paciente?.nombre_completo ?? '—'} · {cuando(e.creado_en)}</p>
                    </div>
                    <EstadoEstudio estado={e.estado} pacienteId={e.paciente_id} descargas={e.descargas} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section className={`${tarjetaW} p-8`}>
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className={`${titulo.className} text-2xl font-semibold`}>Pacientes registrados</h2>
              <p className="text-[#48636b]">Conteo de estudios y espacio de almacenamiento utilizado por cada paciente.</p>
            </div>
            <Buscador valor={q} placeholder="Buscar por nombre o DNI..." />
          </div>
          {filas.length === 0 ? (
            <p className="mt-6 text-[#48636b]">{q ? 'Sin resultados.' : 'Todavía no hay pacientes.'}</p>
          ) : (
            <table className="mt-4 w-full">
              <thead className="border-b border-[#dbe9ec]">
                <tr><th className={encabezadoW}>Paciente</th><th className={encabezadoW}>DNI</th><th className={encabezadoW}>Estudios</th><th className={encabezadoW}>Almacenamiento</th><th className={`${encabezadoW} !text-right`}>Acción</th></tr>
              </thead>
              <tbody className="divide-y divide-[#eaf2f4]">
                {filas.map((p) => (
                  <tr key={p.id}>
                    <td className={celdaW}><p className="text-lg font-bold">{p.nombre_completo}</p><p className="text-sm text-[#48636b]">{p.email_contacto ?? 'Sin correo'}</p></td>
                    <td className={`${celdaW} font-mono text-[15px] font-bold`}>{conPuntos(p.dni)}</td>
                    <td className={celdaW}><span className="whitespace-nowrap rounded-full border border-[#cdeaf1] bg-[#e3f6fa] px-4 py-2 text-[15px] font-bold text-[#00647a]">{p.estudios.length} {p.estudios.length === 1 ? 'estudio' : 'estudios'}</span></td>
                    <td className={celdaW}><BarraEspacio bytes={bytesDe(p)} mayor={mayor} /></td>
                    <td className={`${celdaW} text-right`}><Link href={`/admin/portal?dni=${p.dni}`} className={botonW}><Send className="h-4 w-4" aria-hidden /> Enviar estudio</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <Link href="/admin/pacientes" className="mt-4 inline-block py-2 font-bold text-[#00647a] hover:underline">Ver todos los pacientes</Link>
        </section>
      </div>
    </>
  );
}
