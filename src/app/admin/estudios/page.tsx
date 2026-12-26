import { requerirAdmin } from '@/lib/auth';
import { getConfig } from '@/lib/config';
import { limpiarBusqueda } from '@/lib/constants';
import StudiesManager from '@/components/admin/StudiesManager';
import { TituloMovil } from '@/components/admin/ui';
import type { EstudioConPaciente } from '@/types';

const POR_PAGINA = 20;

export default async function EstudiosPage({ searchParams }: { searchParams: Promise<{ q?: string; p?: string; estado?: string; tipo?: string }> }) {
  const { supabase } = await requerirAdmin();
  const sp = await searchParams;
  const q = limpiarBusqueda(sp.q ?? '');
  const pagina = Math.max(1, parseInt(sp.p ?? '1', 10) || 1);
  const estado = sp.estado === 'publicados' || sp.estado === 'sin_publicar' ? sp.estado : 'todos';
  const tipo = ['tomograf', 'intraoral', 'radiograf'].find((t) => t === sp.tipo) ?? '';
  const [config, archivos, todos] = await Promise.all([
    getConfig(supabase),
    supabase.from('estudio_archivos').select('id', { count: 'exact', head: true }),
    supabase.from('estudios').select('id', { count: 'exact', head: true }),
  ]);

  // Con búsqueda, primero se resuelven los pacientes que coinciden por nombre o DNI
  let filtro = '';
  if (q) {
    const { data } = await supabase
      .from('perfiles').select('id').eq('rol', 'paciente')
      .or(`nombre_completo.ilike.%${q}%,dni.ilike.%${q}%`).limit(200);
    const ids = (data ?? []).map((p) => p.id);
    filtro = ids.length ? `paciente_id.in.(${ids.join(',')}),tipo_estudio.ilike.%${q}%` : `tipo_estudio.ilike.%${q}%`;
  }

  let consulta = supabase
    .from('estudios')
    .select('*, paciente:perfiles(dni, nombre_completo), archivos:estudio_archivos(*), descargas(usuario_id)', { count: 'exact' })
    .order('creado_en', { ascending: false })
    .range((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA - 1);
  if (tipo) consulta = consulta.ilike('tipo_estudio', `%${tipo}%`);
  if (filtro) consulta = consulta.or(filtro);
  if (estado === 'publicados') consulta = consulta.eq('estado', 'Completado');
  if (estado === 'sin_publicar') consulta = consulta.neq('estado', 'Completado');

  const { data, count } = await consulta.returns<(EstudioConPaciente & { descargas: { usuario_id: string }[] })[]>();

  return (
    <>
      <div className="lg:hidden"><TituloMovil titulo="Estudios DICOM" sub={`${archivos.count ?? 0} archivos enviados`} /></div>
      <StudiesManager filtroTipo={tipo} totalGeneral={todos.count ?? 0} estudios={data ?? []} total={count ?? 0} pagina={pagina} porPagina={POR_PAGINA} q={q} estado={estado} tipos={config.tipos_estudio} />
    </>
  );
}
