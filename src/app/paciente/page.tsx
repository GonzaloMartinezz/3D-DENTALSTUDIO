import { redirect } from 'next/navigation';
import { requerirSesion } from '@/lib/auth';
import PortalMovil from '@/components/movil/PortalMovil';
import PortalEscritorio from '@/components/portal/PortalEscritorio';
import { getConfig } from '@/lib/config';
import type { Estudio } from '@/types';

export default async function PacientePage() {
  const { supabase, perfil } = await requerirSesion();
  if (perfil.rol === 'admin') redirect('/admin');

  const config = await getConfig(supabase);

  // RLS garantiza que solo se devuelven los estudios de este paciente
  const { data: estudios } = await supabase
    .from('estudios')
    .select('*, archivos:estudio_archivos(*)')
    .order('fecha_estudio', { ascending: false })
    .returns<Estudio[]>();

  const datos = { perfil, estudios: estudios ?? [], clinica: config.nombre_clinica, sede: config.direccion, tipos: config.tipos_estudio };

  return (
    <>
      <div className="w-full lg:hidden">
        <PortalMovil {...datos} />
      </div>
      <div className="hidden w-full lg:block">
        <PortalEscritorio {...datos} />
      </div>
    </>
  );
}
