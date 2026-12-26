import { Encabezado, Pie } from '@/components/sitio/Sitio';
import { redirect } from 'next/navigation';
import { requerirSesion } from '@/lib/auth';
import PatientStudies from '@/components/PatientStudies';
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

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#f4f8fa] font-[family-name:var(--font-geist-sans)]">
      <Encabezado />
      <div className="flex-1 px-4 py-6 sm:px-6 sm:py-10">
      <PatientStudies perfil={perfil} estudios={estudios ?? []} mensaje={config.mensaje_portal} telefono={config.telefono_contacto} clinica={config.nombre_clinica} />
    </div>
      <Pie />
    </div>
  );
}
