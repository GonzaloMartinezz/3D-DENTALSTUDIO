import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { apiRequerirAdmin } from '@/lib/auth';
import { getConfig } from '@/lib/config';

// Avisa por correo que el estudio está disponible. Sale desde la cuenta de Gmail de la clínica
// (GMAIL_USER + GMAIL_APP_PASSWORD en el servidor). Lleva el enlace, nunca los archivos.
export async function POST(request: Request) {
  const { error, sesion } = await apiRequerirAdmin();
  if (error) return error;

  const body = await request.json().catch(() => null);
  const id = String(body?.estudio_id ?? '');
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Estudio inválido.' }, { status: 400 });

  // El destinatario se lee de la base, no de lo que mande el navegador
  const { data: estudio } = await sesion.supabase
    .from('estudios')
    .select('tipo_estudio, estado, paciente:perfiles(nombre_completo, email_contacto)')
    .eq('id', id)
    .maybeSingle<{ tipo_estudio: string; estado: string; paciente: { nombre_completo: string; email_contacto: string | null } | null }>();
  if (!estudio?.paciente || estudio.estado !== 'Completado') return NextResponse.json({ error: 'El estudio no está disponible.' }, { status: 409 });

  const para = estudio.paciente.email_contacto;
  if (!para) return NextResponse.json({ estado: 'sin_email' });

  const usuario = process.env.GMAIL_USER;
  const clave = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, '');
  if (!usuario || !clave) return NextResponse.json({ estado: 'sin_configurar' });

  const config = await getConfig(sesion.supabase);
  try {
    await nodemailer.createTransport({ service: 'gmail', auth: { user: usuario, pass: clave } }).sendMail({
      from: { name: config.nombre_clinica, address: usuario },
      to: para,
      replyTo: config.email_contacto || usuario,
      subject: 'Tu estudio ya está disponible',
      text: `Hola ${estudio.paciente.nombre_completo}:\n\nTu estudio (${estudio.tipo_estudio}) ya está disponible para ver y descargar.\n\nTu usuario y tu contraseña son tu número de DNI. Ingresá en:\n${new URL(request.url).origin}/login\n\n${config.nombre_clinica}\n${config.direccion}`,
    });
  } catch (e) {
    console.error('No se pudo enviar el aviso', e instanceof Error ? e.message : e);
    return NextResponse.json({ error: 'No se pudo enviar el correo.' }, { status: 502 });
  }
  return NextResponse.json({ estado: 'enviado', para });
}
