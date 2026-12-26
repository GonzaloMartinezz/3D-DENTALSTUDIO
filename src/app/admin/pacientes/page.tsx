import { requerirAdmin } from '@/lib/auth';
import { limpiarBusqueda } from '@/lib/constants';
import { RESUMEN_VACIO, type ResumenPanel } from '@/lib/resumen';
import PatientsManager, { type PacienteFila } from '@/components/admin/PatientsManager';
import Buscador from '@/components/admin/Buscador';
import { createAdminClient } from '@/lib/supabase/admin';
import { CabeceraWeb, cuando, pastillaW, TituloMovil } from '@/components/admin/ui';

const POR_PAGINA = 15;

export default async function PacientesPage({ searchParams }: { searchParams: Promise<{ q?: string; p?: string; nuevo?: string }> }) {
  const { supabase } = await requerirAdmin();
  const sp = await searchParams;
  const q = limpiarBusqueda(sp.q ?? '');
  const pagina = Math.max(1, parseInt(sp.p ?? '1', 10) || 1);

  let consulta = supabase
    .from('perfiles')
    .select('*, estudios(archivos:estudio_archivos(tamano_bytes))', { count: 'exact' })
    .eq('rol', 'paciente')
    .order('nombre_completo')
    .range((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA - 1);
  if (q) consulta = consulta.or(`nombre_completo.ilike.%${q}%,dni.ilike.%${q}%`);

  const [lista, resumenRes] = await Promise.all([consulta.returns<PacienteFila[]>(), supabase.rpc('admin_resumen')]);
  const r: ResumenPanel = { ...RESUMEN_VACIO, ...(resumenRes.data ?? {}) };
  const pacientes = lista.data ?? [];

  // Último ingreso de cada paciente listado (dato de la cuenta, solo visible para el admin)
  let accesos: Record<string, string> = {};
  try {
    const admin = createAdminClient();
    const datos = await Promise.all(pacientes.map((p) => admin.auth.admin.getUserById(p.id)));
    accesos = Object.fromEntries(datos.flatMap((d, i) => (d.data.user?.last_sign_in_at ? [[pacientes[i].id, cuando(d.data.user.last_sign_in_at)]] : [])));
  } catch {
    // Sin la clave de servidor la lista se muestra igual, sin esa columna
  }

  return (
    <>
      <div className="lg:hidden"><TituloMovil titulo="Pacientes" sub="Estudios y almacenamiento por usuario" chip={`${r.pacientes} activos`} /></div>
      <CabeceraWeb titulo="Directorio de Pacientes" sub="Administrá accesos, cantidad de estudios y almacenamiento utilizado por cada paciente.">
        <Buscador valor={q} placeholder="Buscar por nombre o DNI..." />
        <span className={pastillaW}>{r.pacientes} activos</span>
      </CabeceraWeb>
      <PatientsManager key={sp.nuevo ?? ''} abrirNuevo={sp.nuevo === '1'} accesos={accesos} pacientes={pacientes} total={lista.count ?? 0} pagina={pagina} porPagina={POR_PAGINA} q={q} />
    </>
  );
}
