import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { BUCKET_ESTUDIOS } from '@/lib/constants';
import { fechaVencimiento } from '@/lib/retencion';

export const maxDuration = 60;

// La ejecuta Vercel una vez por día (ver vercel.json). Borra para siempre los estudios vencidos.
// Sin CRON_SECRET configurado no hace nada. Con ?simular=1 solo cuenta, sin borrar.
export async function GET(request: Request) {
  const secreto = process.env.CRON_SECRET;
  const recibido = Buffer.from(request.headers.get('authorization') ?? '');
  const esperado = Buffer.from(`Bearer ${secreto}`);
  // Comparación en tiempo constante para no filtrar la clave por los tiempos de respuesta
  if (!secreto || recibido.length !== esperado.length || !timingSafeEqual(recibido, esperado)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  const simular = new URL(request.url).searchParams.get('simular') === '1';

  const admin = createAdminClient();
  // Ningún estudio vence antes de 85 días: acota la consulta y la fecha exacta se revisa abajo
  const corte = new Date(Date.now() - 85 * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await admin
    .from('estudios')
    .select('id, creado_en, archivos:estudio_archivos(path)')
    .lt('creado_en', corte)
    .order('creado_en')
    .limit(200);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const vencidos = (data ?? []).filter((e) => fechaVencimiento(e.creado_en) < new Date());
  if (simular) return NextResponse.json({ simulacion: true, vencidos: vencidos.length });

  let borrados = 0;
  const fallidos: string[] = [];
  for (const estudio of vencidos) {
    const rutas = estudio.archivos.map((a) => a.path);
    // Primero los archivos; si fallan, el registro queda para reintentar al día siguiente
    if (rutas.length) {
      const { error: errorArchivos } = await admin.storage.from(BUCKET_ESTUDIOS).remove(rutas);
      if (errorArchivos) { fallidos.push(estudio.id); continue; }
    }
    const { error: errorEstudio } = await admin.from('estudios').delete().eq('id', estudio.id);
    if (errorEstudio) fallidos.push(estudio.id);
    else borrados++;
  }
  return NextResponse.json({ borrados, fallidos: fallidos.length }, { status: fallidos.length ? 500 : 200 });
}
