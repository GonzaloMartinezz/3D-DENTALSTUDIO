'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BellRing, Building2, ListChecks, LogOut, Plus, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { Config } from '@/lib/config';
import { titulo } from '@/components/movil/Base';
import { botonW, btnSecundario, CabeceraWeb } from '@/components/admin/ui';

export interface EventoActividad { id: number; accion: string; entidad: string; creado_en: string; usuario: { nombre_completo: string } | null }

const ACCIONES: Record<string, string> = { INSERT: 'Alta', UPDATE: 'Cambio', DELETE: 'Baja' };
const ENTIDADES: Record<string, string> = { estudios: 'estudio', estudio_archivos: 'archivo', perfiles: 'perfil', configuracion: 'configuración' };

export default function ConfigForm({ config, actividad }: { config: Config; actividad: EventoActividad[] }) {
  const router = useRouter();
  const [cfg, setCfg] = useState<Config>(config);
  const [tipoNuevo, setTipoNuevo] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null);

  const [clave, setClave] = useState('');
  const [mensajeClave, setMensajeClave] = useState<{ ok: boolean; texto: string } | null>(null);

  const agregarTipo = () => {
    const t = tipoNuevo.trim();
    if (!t || cfg.tipos_estudio.some((x) => x.toLowerCase() === t.toLowerCase())) return setTipoNuevo('');
    setCfg({ ...cfg, tipos_estudio: [...cfg.tipos_estudio, t] });
    setTipoNuevo('');
  };

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    // Sin espacios de más, vacíos ni repetidos
    const tiposLimpios = cfg.tipos_estudio.map((x) => x.trim()).filter((x, i, todos) => x && todos.findIndex((y) => y.trim().toLowerCase() === x.toLowerCase()) === i);
    if (tiposLimpios.length === 0) return setMensaje({ ok: false, texto: 'Dejá al menos un tipo de estudio.' });
    setGuardando(true);
    setMensaje(null);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const datos: Config = { ...cfg, tipos_estudio: tiposLimpios };
    setCfg(datos);
    const filas = (Object.keys(datos) as (keyof Config)[]).map((k) => ({ clave: k, valor: datos[k], actualizado_en: new Date().toISOString(), actualizado_por: user?.id ?? null }));
    const { error } = await supabase.from('configuracion').upsert(filas, { onConflict: 'clave' });
    setGuardando(false);
    if (error) return setMensaje({ ok: false, texto: 'No se pudo guardar: ' + error.message });
    setMensaje({ ok: true, texto: 'Configuración guardada.' });
    router.refresh();
  };

  const cambiarClave = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await createClient().auth.updateUser({ password: clave });
    if (error) return setMensajeClave({ ok: false, texto: error.message });
    setClave('');
    setMensajeClave({ ok: true, texto: 'Contraseña actualizada.' });
  };

  const cerrarEnTodos = async () => {
    if (!window.confirm('Se cerrará tu sesión en todos los dispositivos, incluido este. ¿Continuar?')) return;
    await createClient().auth.signOut({ scope: 'global' });
    router.replace('/login');
    router.refresh();
  };

  const salir = async () => {
    await createClient().auth.signOut();
    router.replace('/login');
    router.refresh();
  };

  const entrada = 'h-12 w-full rounded-full border border-[#b5dfe8] bg-[#f4fbfc] px-4 text-base text-[#0b1f26] focus:border-[#005d70] focus:outline-none focus:ring-2 focus:ring-[#4cd6f5] lg:h-14 lg:px-5';
  const bloque = 'rounded-2xl border border-[#cfe3e8] bg-white p-5 shadow-sm lg:rounded-[20px] lg:p-8';
  const plegable = 'rounded-2xl border border-[#cfe3e8] bg-white px-5 lg:px-8';
  const resumenPlegable = 'cursor-pointer py-4 text-sm font-bold text-[#00475a]';
  const encabezado = `${titulo.className} mb-4 flex items-center gap-3 text-base font-semibold lg:text-2xl`;
  const avisos = [
    { k: 'aviso_email', corto: 'Enviar aviso por correo', nombre: 'Aviso por correo electrónico', detalle: 'Enviar el correo con el enlace al terminar un envío.' },
    { k: 'aviso_whatsapp', corto: 'Enviar aviso por WhatsApp', nombre: 'Aviso por WhatsApp', detalle: 'Dejar listo el mensaje cuando el estudio está disponible.' },
    { k: 'confirmar_descarga', corto: '', nombre: 'Confirmación de descarga', detalle: 'Registrar en el resumen cuando el paciente descarga.' },
  ] as const;

  return (
    <div className="mx-auto max-w-xl space-y-4 lg:max-w-none lg:space-y-7">
      <CabeceraWeb titulo="Configuración del Estudio" sub="Preferencias generales de la clínica y notificaciones de envío DICOM.">
        {mensaje && <p role="status" className={`font-bold ${mensaje.ok ? 'text-green-700' : 'text-red-700'}`}>{mensaje.texto}</p>}
        <button type="submit" form="form-config" disabled={guardando} className={`${botonW} !h-14 !px-8`}>{guardando ? 'Guardando…' : 'Guardar cambios'}</button>
      </CabeceraWeb>

      <form id="form-config" onSubmit={guardar} className="space-y-4 lg:space-y-6">
        <div className="space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8 lg:space-y-0">
          <section className={bloque}>
            <h2 className={encabezado}><Building2 className="hidden h-6 w-6 text-[#00647a] lg:block" aria-hidden /> Datos de la clínica</h2>
            <label className="block text-sm font-bold">Nombre visible en el portal<input value={cfg.nombre_clinica} onChange={(e) => setCfg({ ...cfg, nombre_clinica: e.target.value })} required maxLength={60} className={`mt-1.5 font-normal ${entrada}`} /></label>
            <label className="mt-3 block text-sm font-bold lg:mt-5">Dirección<input value={cfg.direccion} onChange={(e) => setCfg({ ...cfg, direccion: e.target.value })} required maxLength={80} className={`mt-1.5 font-normal ${entrada}`} /></label>
            <label className="mt-5 hidden text-sm font-bold lg:block">Correo de contacto<input type="email" value={cfg.email_contacto} onChange={(e) => setCfg({ ...cfg, email_contacto: e.target.value })} maxLength={80} placeholder="Se incluye en el aviso al paciente" className={`mt-1.5 font-normal ${entrada}`} /></label>
          </section>

          <section className={bloque}>
            <h2 className={encabezado}><BellRing className="hidden h-6 w-6 text-[#00647a] lg:block" aria-hidden /> Notificaciones</h2>
            <div className="lg:space-y-4">
              {avisos.map((a) => (
                <label key={a.k} className={`min-h-12 cursor-pointer items-center justify-between gap-3 lg:rounded-2xl lg:border lg:border-[#dbe9ec] lg:p-5 ${a.corto ? 'flex' : 'hidden lg:flex'}`}>
                  <span>
                    <span className="text-sm font-medium lg:hidden">{a.corto}</span>
                    <span className="hidden text-base font-bold lg:block">{a.nombre}</span>
                    <span className="hidden text-[15px] text-[#48636b] lg:block">{a.detalle}</span>
                  </span>
                  <input type="checkbox" checked={cfg[a.k]} onChange={(e) => setCfg({ ...cfg, [a.k]: e.target.checked })} className="h-6 w-6 shrink-0 accent-[#005d55]" />
                </label>
              ))}
            </div>
            <p className="mt-2 text-xs text-[#48636b]">El correo sale solo al terminar un envío (si el paciente tiene correo). El WhatsApp se manda con un botón.</p>
          </section>
        </div>

        <section className={bloque}>
          <h2 className={encabezado}><ListChecks className="hidden h-6 w-6 text-[#00647a] lg:block" aria-hidden /> Tipos de estudio</h2>
          <p className="-mt-2 mb-3 text-sm text-[#48636b]">Son las opciones que aparecen al enviar y los botones que ve el paciente. Tocá un nombre para cambiarlo.</p>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 lg:gap-3">
            {cfg.tipos_estudio.map((tipo, n) => (
              <li key={n} className="flex items-center gap-1">
                <input value={tipo} maxLength={60} aria-label={`Nombre del tipo de estudio ${n + 1}`} onChange={(e) => setCfg({ ...cfg, tipos_estudio: cfg.tipos_estudio.map((x, k) => (k === n ? e.target.value : x)) })} className={entrada} />
                <button type="button" onClick={() => setCfg({ ...cfg, tipos_estudio: cfg.tipos_estudio.filter((_, k) => k !== n) })} aria-label={`Quitar ${tipo}`} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#48636b] hover:bg-red-50 hover:text-red-700"><X className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex gap-2 border-t border-[#dbe9ec] pt-4">
            <input value={tipoNuevo} onChange={(e) => setTipoNuevo(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); agregarTipo(); } }} placeholder="Nuevo tipo de estudio…" maxLength={60} aria-label="Nuevo tipo de estudio" className={entrada} />
            <button type="button" onClick={agregarTipo} className={`${botonW} !h-12 shrink-0 lg:!h-14`}><Plus className="h-4 w-4" aria-hidden /> Agregar</button>
          </div>
          <p className="mt-2 text-xs text-[#48636b]">Tocá “Guardar cambios” para que quede. Los estudios ya enviados conservan el nombre con el que salieron.</p>
        </section>

        <details className={plegable}>
          <summary className={resumenPlegable}>Más opciones del portal y los estudios</summary>
          <div className="space-y-3 pb-5">
            <label className="block text-sm font-bold">Teléfono de contacto<input value={cfg.telefono_contacto} onChange={(e) => setCfg({ ...cfg, telefono_contacto: e.target.value })} maxLength={40} className={`mt-1 font-normal ${entrada}`} /></label>
            <label className="block text-sm font-bold">Mensaje del portal<textarea value={cfg.mensaje_portal} onChange={(e) => setCfg({ ...cfg, mensaje_portal: e.target.value })} maxLength={240} rows={3} className="mt-1 w-full rounded-2xl border border-[#b5dfe8] bg-[#f4fbfc] p-4 text-base font-normal focus:outline-none focus:ring-2 focus:ring-[#4cd6f5]" /></label>
            <label className="flex min-h-12 items-center justify-between gap-3 text-sm font-medium">Publicar al enviar
              <input type="checkbox" checked={cfg.publicar_por_defecto} onChange={(e) => setCfg({ ...cfg, publicar_por_defecto: e.target.checked })} className="h-5 w-5 accent-[#005d70]" />
            </label>
          </div>
        </details>

        <button type="submit" disabled={guardando} className="boton-vivo flex min-h-14 w-full lg:hidden items-center justify-center gap-2 rounded-2xl bg-[linear-gradient(120deg,#003642,#005d70)] text-base font-bold text-white shadow-lg disabled:opacity-50">{guardando ? 'Guardando…' : 'Guardar cambios'}</button>
        {mensaje && <p role="status" className={`text-center text-sm font-bold lg:hidden ${mensaje.ok ? 'text-green-700' : 'text-red-700'}`}>{mensaje.texto}</p>}
      </form>

      <details className={plegable}>
        <summary className={resumenPlegable}>Mi cuenta y actividad</summary>
        <div className="space-y-4 pb-5">
          <form onSubmit={cambiarClave} className="space-y-2">
            <input type="password" aria-label="Nueva contraseña" minLength={10} required autoComplete="new-password" value={clave} onChange={(e) => setClave(e.target.value)} className={entrada} placeholder="Nueva contraseña (mínimo 10)" />
            <button type="submit" className={btnSecundario}>Cambiar contraseña</button>
            {mensajeClave && <p role="status" className={`text-sm font-bold ${mensajeClave.ok ? 'text-green-700' : 'text-red-700'}`}>{mensajeClave.texto}</p>}
          </form>
          <ul className="divide-y divide-[#e3eef1]">
            {actividad.map((a) => (
              <li key={a.id} className="flex justify-between gap-3 py-2 text-sm">
                <span>{ACCIONES[a.accion] ?? a.accion} de {ENTIDADES[a.entidad] ?? a.entidad}</span>
                <time className="whitespace-nowrap text-xs text-[#48636b]" dateTime={a.creado_en}>{new Date(a.creado_en).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })}</time>
              </li>
            ))}
          </ul>
          <Link href="/admin/actividad" className="block text-sm font-bold text-[#00647a] underline">Ver historial completo</Link>
          <button type="button" onClick={cerrarEnTodos} className="text-sm font-bold text-red-700 underline">Cerrar sesión en todos los dispositivos</button>
        </div>
      </details>

      <button type="button" onClick={salir} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-[#cfe3e8] bg-white text-sm font-bold text-red-700"><LogOut className="h-4 w-4" aria-hidden /> Cerrar sesión</button>
    </div>
  );
}
