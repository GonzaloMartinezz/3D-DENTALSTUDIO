'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Copy, KeyRound, Send, UserPlus } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import Paginacion from '@/components/Paginacion';
import Modal from '@/components/admin/Modal';
import Buscador from '@/components/admin/Buscador';
import { BarraEspacio, botonW, btnPrimario, btnSecundario, campo, celdaW, chipM, conPuntos, encabezadoW, etiqueta, formatearBytes, tarjetaM, tarjetaW } from '@/components/admin/ui';
import type { Perfil } from '@/types';

export type PacienteFila = Perfil & { estudios: { archivos: { tamano_bytes: number | null }[] }[] };

const bytesDe = (p: PacienteFila) => p.estudios.flatMap((e) => e.archivos).reduce((acc, a) => acc + (a.tamano_bytes ?? 0), 0);
interface Credencial { nombre: string; dni: string; password: string }

export default function PatientsManager({ abrirNuevo = false, accesos = {}, pacientes, total, pagina, porPagina, q }: { abrirNuevo?: boolean; accesos?: Record<string, string>; pacientes: PacienteFila[]; total: number; pagina: number; porPagina: number; q: string }) {
  const router = useRouter();
  const [modal, setModal] = useState<'nuevo' | null>(abrirNuevo ? 'nuevo' : null);
  const mayor = Math.max(1, ...pacientes.map(bytesDe));
  const [editando, setEditando] = useState<PacienteFila | null>(null);
  const [credencial, setCredencial] = useState<Credencial | null>(null);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const cerrar = () => { setModal(null); setEditando(null); setError(''); if (abrirNuevo) router.replace('/admin/pacientes'); };

  const crear = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setEnviando(true);
    setError('');
    const res = await fetch('/api/admin/pacientes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dni: f.get('dni'),
        nombre_completo: f.get('nombre'),
        email_contacto: f.get('email'),
        telefono: f.get('telefono'),
      }),
    });
    const json = await res.json();
    setEnviando(false);
    if (!res.ok) return setError(json.error ?? 'No se pudo crear el paciente');
    cerrar();
    setCredencial({ nombre: json.paciente.nombre_completo, dni: json.paciente.dni, password: json.password });
    router.refresh();
  };

  const guardar = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editando) return;
    const f = new FormData(e.currentTarget);
    setEnviando(true);
    setError('');
    const { error } = await createClient()
      .from('perfiles')
      .update({
        nombre_completo: String(f.get('nombre')).trim(),
        email_contacto: String(f.get('email')).trim() || null,
        telefono: String(f.get('telefono')).trim() || null,
      })
      .eq('id', editando.id);
    setEnviando(false);
    if (error) return setError('No se pudo guardar: ' + error.message);
    cerrar();
    router.refresh();
  };

  const nuevaClave = async (p: PacienteFila) => {
    if (!window.confirm(`¿Restablecer la contraseña de ${p.nombre_completo}? Volverá a ser su DNI.`)) return;
    const res = await fetch(`/api/admin/pacientes/${p.id}/password`, { method: 'POST' });
    const json = await res.json();
    if (!res.ok) return window.alert(json.error ?? 'No se pudo restablecer la contraseña');
    setCredencial({ nombre: p.nombre_completo, dni: p.dni, password: json.password });
  };

  const copiar = () => credencial && navigator.clipboard.writeText(`3D Dental Studio\nUsuario (DNI): ${credencial.dni}\nContraseña: ${credencial.password}`);

  return (
    <>
      <div className="space-y-3 lg:hidden">
        <Buscador valor={q} placeholder="Buscar por nombre o DNI…" />
        {pacientes.length === 0 && <p className={`${tarjetaM} p-6 text-center text-sm text-[#48636b]`}>{q ? 'Sin resultados. Probá con otro nombre o DNI.' : 'Todavía no hay pacientes. Tocá "Nuevo" para registrar al primero.'}</p>}
        <ul className="escalonado space-y-3">
          {pacientes.map((p) => (
            <li key={p.id} className={`${tarjetaM} p-4`}>
              <div className="flex items-start justify-between gap-2">
                <button onClick={() => { setError(''); setEditando(p); }} aria-label={`Editar ${p.nombre_completo}`} className="min-w-0 text-left">
                  <span className="block truncate text-lg font-bold leading-tight">{p.nombre_completo}</span>
                  <span className="block font-mono text-sm text-[#48636b]">DNI {Number(p.dni) ? Number(p.dni).toLocaleString('es-AR') : p.dni}</span>
                </button>
                <span className={chipM}>{p.estudios.length} {p.estudios.length === 1 ? 'estudio' : 'estudios'}</span>
              </div>
              <div className="mt-3 flex items-end gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between text-sm"><span className="text-[#48636b]">Almacenamiento</span><span className="font-mono font-bold">{formatearBytes(bytesDe(p))}</span></div>
                  <div aria-hidden className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[#dcf0f4]"><div className="h-full rounded-full bg-[linear-gradient(90deg,#003642,#4cd6f5)]" style={{ width: `${(bytesDe(p) / mayor) * 100}%` }} /></div>
                </div>
                <Link href={`/admin/portal?dni=${p.dni}`} aria-label={`Enviar estudio a ${p.nombre_completo}`} className="flex h-11 items-center rounded-full bg-[#003642] px-5 text-sm font-bold text-white active:scale-95">Enviar</Link>
              </div>
            </li>
          ))}
        </ul>
        <Paginacion pagina={pagina} total={total} porPagina={porPagina} />
      </div>

      <div className={`hidden min-h-96 p-8 lg:block ${tarjetaW}`}>
        {pacientes.length === 0 ? (
          <p className="py-10 text-center text-[#48636b]">{q ? 'Sin resultados. Probá con otro nombre o DNI.' : 'Todavía no hay pacientes. Se crean solos al enviar el primer estudio.'}</p>
        ) : (
          <table className="w-full">
            <thead className="border-b border-[#dbe9ec]">
              <tr><th className={encabezadoW}>Paciente</th><th className={encabezadoW}>DNI</th><th className={encabezadoW}>Estudios</th><th className={encabezadoW}>Almacenamiento</th><th className={encabezadoW}>Último acceso</th><th className={`${encabezadoW} !text-right`}>Acciones</th></tr>
            </thead>
            <tbody className="divide-y divide-[#eaf2f4]">
              {pacientes.map((p) => (
                <tr key={p.id}>
                  <td className={celdaW}>
                    <button onClick={() => { setError(''); setEditando(p); }} title="Editar datos" className="text-left">
                      <span className="block text-lg font-bold hover:underline">{p.nombre_completo}</span>
                      <span className="block text-sm text-[#48636b]">{p.email_contacto ?? p.telefono ?? 'Sin contacto'}</span>
                    </button>
                  </td>
                  <td className={`${celdaW} font-mono text-[15px] font-bold`}>{conPuntos(p.dni)}</td>
                  <td className={celdaW}><span className="whitespace-nowrap rounded-full border border-[#b5dfe8] bg-[#e3f6fa] px-4 py-2 text-[15px] font-bold text-[#00647a]">{p.estudios.length} {p.estudios.length === 1 ? 'estudio' : 'estudios'}</span></td>
                  <td className={celdaW}><BarraEspacio bytes={bytesDe(p)} mayor={mayor} /></td>
                  <td className={`${celdaW} whitespace-nowrap text-[15px] text-[#48636b]`}>{accesos[p.id] ?? 'Sin ingresos'}</td>
                  <td className={celdaW}>
                    <div className="flex items-center justify-end gap-2.5">
                      <Link href={`/admin/portal?dni=${p.dni}`} aria-label={`Enviar estudio a ${p.nombre_completo}`} className={botonW}><Send className="h-4 w-4" aria-hidden /> Enviar</Link>
                      <button onClick={() => nuevaClave(p)} title="Restablecer contraseña al DNI" aria-label={`Restablecer contraseña de ${p.nombre_completo}`} className="flex h-11 w-11 items-center justify-center rounded-full border border-[#cfe3e8] text-[#00647a] hover:bg-[#e3f6fa]"><KeyRound className="h-4 w-4" aria-hidden /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <button onClick={() => { setError(''); setModal('nuevo'); }} className="mt-4 inline-flex items-center gap-2 py-2 font-bold text-[#00647a] hover:underline"><UserPlus className="h-4 w-4" aria-hidden /> Nuevo paciente sin estudio</button>
        <Paginacion pagina={pagina} total={total} porPagina={porPagina} />
      </div>

      {modal === 'nuevo' && (
        <Modal titulo="Nuevo paciente" onClose={cerrar}>
          <form onSubmit={crear} className="space-y-3">
            <div><label className={etiqueta} htmlFor="np-nombre">Nombre completo</label><input id="np-nombre" name="nombre" required className={campo} autoFocus /></div>
            <div><label className={etiqueta} htmlFor="np-dni">DNI (será su usuario)</label><input id="np-dni" name="dni" required inputMode="numeric" className={campo} placeholder="12345678" /></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className={etiqueta} htmlFor="np-email">Email (opcional)</label><input id="np-email" name="email" type="email" className={campo} /></div>
              <div><label className={etiqueta} htmlFor="np-tel">Teléfono (opcional)</label><input id="np-tel" name="telefono" className={campo} /></div>
            </div>
            {error && <p role="alert" className="text-sm font-bold text-red-600">{error}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={cerrar} className={btnSecundario}>Cancelar</button>
              <button type="submit" disabled={enviando} className={btnPrimario}>{enviando ? 'Creando…' : 'Crear cuenta'}</button>
            </div>
          </form>
        </Modal>
      )}

      {editando && (
        <Modal titulo="Editar paciente" onClose={cerrar}>
          <form onSubmit={guardar} className="space-y-3">
            <p className="text-xs text-brand-dark/50">DNI {editando.dni} (no se puede cambiar porque es su usuario de acceso).</p>
            <div><label className={etiqueta} htmlFor="ep-nombre">Nombre completo</label><input id="ep-nombre" name="nombre" required defaultValue={editando.nombre_completo} className={campo} /></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className={etiqueta} htmlFor="ep-email">Email</label><input id="ep-email" name="email" type="email" defaultValue={editando.email_contacto ?? ''} className={campo} /></div>
              <div><label className={etiqueta} htmlFor="ep-tel">Teléfono</label><input id="ep-tel" name="telefono" defaultValue={editando.telefono ?? ''} className={campo} /></div>
            </div>
            {error && <p role="alert" className="text-sm font-bold text-red-600">{error}</p>}
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button type="button" onClick={() => { const p = editando; cerrar(); void nuevaClave(p); }} className={`${btnSecundario} lg:hidden`}><KeyRound className="h-4 w-4" /> Restablecer clave</button>
              <button type="button" onClick={cerrar} className={btnSecundario}>Cancelar</button>
              <button type="submit" disabled={enviando} className={btnPrimario}>{enviando ? 'Guardando…' : 'Guardar cambios'}</button>
            </div>
          </form>
        </Modal>
      )}

      {credencial && (
        <Modal titulo="Datos de acceso" onClose={() => setCredencial(null)}>
          <div className="space-y-2 rounded-xl bg-brand-blue-light p-4 text-sm" role="status">
            <p className="font-bold text-brand-blue-dark">{credencial.nombre}</p>
            <p>Usuario (DNI): <strong>{credencial.dni}</strong></p>
            <p>Contraseña (su DNI): <strong className="font-mono">{credencial.password}</strong></p>
          </div>
          <p className="mt-3 text-xs text-brand-dark/60">El paciente ingresa con su DNI como usuario y contraseña.</p>
          <div className="mt-4 flex justify-end gap-2">
            <button onClick={copiar} className={btnSecundario}><Copy className="h-4 w-4" /> Copiar datos</button>
            <button onClick={() => setCredencial(null)} className={btnPrimario}>Listo</button>
          </div>
        </Modal>
      )}
    </>
  );
}
