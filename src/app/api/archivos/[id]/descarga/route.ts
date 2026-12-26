import { NextResponse } from 'next/server';
import { getSesion } from '@/lib/auth';
import { getConfig } from '@/lib/config';
import { BUCKET_ESTUDIOS, sePuedeVer } from '@/lib/constants';

// Devuelve una URL firmada de vida corta. La autorización la imponen RLS (tablas y storage):
// un paciente solo accede a archivos de sus estudios y solo si ya están publicados.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { supabase, user } = await getSesion();
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  const { id } = await params;
  const { data: archivo } = await supabase
    .from('estudio_archivos')
    .select('id, estudio_id, path, nombre, estudio:estudios(estado, paciente_id)')
    .eq('id', id)
    .maybeSingle<{ id: string; estudio_id: string; path: string; nombre: string; estudio: { estado: string; paciente_id: string } | null }>();

  if (!archivo) return NextResponse.json({ error: 'Archivo no encontrado' }, { status: 404 });
  if (archivo.estudio?.estado !== 'Completado') {
    return NextResponse.json({ error: 'El estudio todavía se está procesando.' }, { status: 409 });
  }

  // ?ver=1 abre imágenes y PDF en el navegador en lugar de descargarlos
  const ver = new URL(request.url).searchParams.has('ver') && sePuedeVer(archivo.nombre);

  const { data, error } = await supabase.storage
    .from(BUCKET_ESTUDIOS)
    .createSignedUrl(archivo.path, ver ? 300 : 60, ver ? undefined : { download: archivo.nombre });

  if (error || !data) return NextResponse.json({ error: 'No se pudo generar el enlace de descarga.' }, { status: 500 });

  // Solo cuentan las del propio paciente, y si la clínica tiene activada la confirmación
  if (archivo.estudio.paciente_id === user.id && (await getConfig(supabase)).confirmar_descarga) {
    await supabase.from('descargas').insert({ estudio_id: archivo.estudio_id, archivo_id: archivo.id, usuario_id: user.id });
  }

  if (ver) return NextResponse.redirect(data.signedUrl, { headers: { 'Cache-Control': 'no-store' } });

  return NextResponse.json({ url: data.signedUrl }, { headers: { 'Cache-Control': 'no-store' } });
}
