'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Download, Eye, EyeOff, FilePlus, Pencil, Trash2, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { BUCKET_ESTUDIOS } from '@/lib/constants';
import Paginacion, { useParamsUrl } from '@/components/Paginacion';
import Modal from '@/components/admin/Modal';
import Buscador from '@/components/admin/Buscador';
import { btnIcono, btnPrimario, btnSecundario, CabeceraWeb, campo, celdaW, conPuntos, cuando, diaCorto, encabezadoW, EstadoEstudio, etiqueta, formatearBytes, pastillaW, tarjetaM, tarjetaW } from '@/components/admin/ui';
import type { EstudioArchivo, EstudioConPaciente as EstudioBase } from '@/types';

type EstudioConPaciente = EstudioBase & { descargas?: { usuario_id: string }[] };

export default function StudiesManager({
  estudios, total, pagina, porPagina, q, estado, tipos, filtroTipo, totalGeneral = 0,
}: { estudios: EstudioConPaciente[]; total: number; pagina: number; porPagina: number; q: string; estado: string; tipos: string[]; filtroTipo: string; totalGeneral?: number }) {
  const router = useRouter();
  const setParams = useParamsUrl();
  const [error, setError] = useState('');
  const [editando, setEditando] = useState<EstudioConPaciente | null>(null);
  const [tipo, setTipo] = useState('');
  const [fecha, setFecha] = useState('');
  const [notas, setNotas] = useState('');
  const [abierto, setAbierto] = useState('');

  const abrirEdicion = (e: EstudioConPaciente) => {
    setError('');
    setEditando(e);
    setTipo(e.tipo_estudio);
    setFecha(e.fecha_estudio.slice(0, 10));
    setNotas(e.notas ?? '');
  };

  const guardar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!editando) return;
    const { error } = await createClient()
      .from('estudios')
      .update({ tipo_estudio: tipo, fecha_estudio: new Date(`${fecha}T12:00:00`).toISOString(), notas: notas.trim() || null })
      .eq('id', editando.id);
    if (error) return setError('No se pudo guardar: ' + error.message);
    setEditando(null);
    router.refresh();
  };

  const quitarArchivo = async (archivo: EstudioArchivo) => {
    if (!window.confirm(`¿Quitar "${archivo.nombre}" de este estudio?`)) return;
    const supabase = createClient();
    const { error: e1 } = await supabase.storage.from(BUCKET_ESTUDIOS).remove([archivo.path]);
    if (e1) return setError('No se pudo borrar el archivo: ' + e1.message);
    const { error: e2 } = await supabase.from('estudio_archivos').delete().eq('id', archivo.id);
    if (e2) return setError('No se pudo quitar el registro: ' + e2.message);
    setEditando(null);
    router.refresh();
  };

  const alternarPublicacion = async (e: EstudioConPaciente) => {
    setError('');
    const nuevo = e.estado === 'Completado' ? 'Procesando' : 'Completado';
    const { error } = await createClient().from('estudios').update({ estado: nuevo }).eq('id', e.id);
    if (error) setError('No se pudo cambiar el estado: ' + error.message);
    router.refresh();
  };

  const descargar = async (a: EstudioArchivo) => {
    setError('');
    const { data, error } = await createClient().storage.from(BUCKET_ESTUDIOS).createSignedUrl(a.path, 60, { download: a.nombre });
    if (error || !data) return setError('No se pudo generar la descarga.');
    window.location.assign(data.signedUrl);
  };

  const eliminar = async (e: EstudioConPaciente) => {
    if (!window.confirm(`¿Eliminar definitivamente "${e.tipo_estudio}" de ${e.paciente?.nombre_completo}? Se borran también sus archivos y no se puede deshacer.`)) return;
    setError('');
    const supabase = createClient();
    if (e.archivos.length) {
      const { error: errStorage } = await supabase.storage.from(BUCKET_ESTUDIOS).remove(e.archivos.map((a) => a.path));
      if (errStorage) return setError('No se pudieron borrar los archivos: ' + errStorage.message);
    }
    const { error: errDb } = await supabase.from('estudios').delete().eq('id', e.id);
    if (errDb) setError('No se pudo borrar el registro: ' + errDb.message);
    router.refresh();
  };

  const acciones = (e: EstudioConPaciente) => (
    <div className="flex items-center justify-end gap-1">
      <button onClick={() => alternarPublicacion(e)} title={e.estado === 'Completado' ? 'Ocultar al paciente' : 'Publicar al paciente'} aria-label={e.estado === 'Completado' ? 'Ocultar al paciente' : 'Publicar al paciente'} className={btnIcono}>
        {e.estado === 'Completado' ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
      <Link href={`/admin/portal?estudio=${e.id}`} title="Agregar archivos" aria-label="Agregar archivos" className={btnIcono}><FilePlus className="h-4 w-4" /></Link>
      <button onClick={() => abrirEdicion(e)} title="Editar" aria-label="Editar estudio" className={btnIcono}><Pencil className="h-4 w-4" /></button>
      <button onClick={() => eliminar(e)} title="Eliminar" aria-label="Eliminar estudio" className={`${btnIcono} hover:!text-red-600`}><Trash2 className="h-4 w-4" /></button>
    </div>
  );

  return (
    <>
      <div className="space-y-3 lg:hidden">
        <div role="group" aria-label="Filtrar por tipo" className="-mx-5 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none]">
          {[['', 'Todos'], ['tomograf', 'Tomografía 3D'], ['intraoral', 'Intraoral'], ['radiograf', 'Radiografía']].map(([valor, nombre]) => (
            <button key={nombre} onClick={() => setParams({ tipo: valor || null, p: null })} aria-pressed={filtroTipo === valor}
              className={`h-11 shrink-0 rounded-full border px-4 text-sm font-bold ${filtroTipo === valor ? 'border-[#003642] bg-[#003642] text-white' : 'border-[#b5dfe8] bg-[#e3f6fa] text-[#00475a]'}`}>{nombre}</button>
          ))}
        </div>
        <Buscador valor={q} placeholder="Buscar paciente o DNI…" />
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{error}</p>}
        {estudios.length === 0 && <p className={`${tarjetaM} p-6 text-center text-sm text-[#48636b]`}>No hay estudios para mostrar.</p>}
        <ul className="escalonado space-y-3">
          {estudios.map((e) => (
            <li key={e.id} className={tarjetaM}>
              <button onClick={() => setAbierto((id) => (id === e.id ? '' : e.id))} aria-expanded={abierto === e.id} className="flex w-full items-center justify-between gap-3 p-4 text-left">
                <span className="min-w-0">
                  <span className="block truncate text-base font-bold">{e.tipo_estudio}</span>
                  <span className="block truncate text-xs text-[#48636b]">{e.paciente?.nombre_completo ?? '—'} · {formatearBytes(e.archivos.reduce((acc, a) => acc + (a.tamano_bytes ?? 0), 0))} · {diaCorto(e.creado_en)}</span>
                </span>
                <EstadoEstudio estado={e.estado} pacienteId={e.paciente_id} descargas={e.descargas} />
              </button>
              {abierto === e.id && <div className="border-t border-[#e3eef1] px-3 py-2">{acciones(e)}</div>}
            </li>
          ))}
        </ul>
        <Paginacion pagina={pagina} total={total} porPagina={porPagina} />
      </div>

      <div className="hidden space-y-7 lg:block">
        <CabeceraWeb titulo="Catálogo de Estudios DICOM" sub="Historial completo de tomografías, escaneos intraorales y radiografías enviadas.">
          <div role="group" aria-label="Filtrar por tipo" className="flex flex-wrap gap-3">
            {[['', `Todos (${totalGeneral})`], ['tomograf', 'Tomografía 3D'], ['intraoral', 'Escaneo Intraoral'], ['radiograf', 'Radiografía']].map(([valor, nombre]) => (
              <button key={valor} onClick={() => setParams({ tipo: valor || null, estado: null, p: null })} aria-pressed={filtroTipo === valor}
                className={`h-12 rounded-full border px-5 text-[15px] font-bold ${filtroTipo === valor ? 'border-[#003642] bg-[#003642] text-white' : 'border-[#b5dfe8] bg-[#e3f6fa] text-[#00475a] hover:bg-[#d3f0f6]'}`}>{nombre}</button>
            ))}
          </div>
        </CabeceraWeb>

        <div className={`min-h-96 p-8 ${tarjetaW}`}>
          <div className="mb-2 flex items-center justify-between gap-3">
            <Buscador valor={q} placeholder="Buscar paciente, DNI o tipo..." />
            {estado !== 'todos' && <button onClick={() => setParams({ estado: null, p: null })} className={pastillaW}>{estado === 'sin_publicar' ? 'Solo sin publicar' : 'Solo publicados'} <X className="h-4 w-4" aria-label="Quitar filtro" /></button>}
          </div>
          {error && !editando && <p role="alert" className="my-3 rounded-xl bg-red-50 p-3 font-medium text-red-700">{error}</p>}
          {estudios.length === 0 ? (
            <p className="py-10 text-center text-[#48636b]">No hay estudios para mostrar.</p>
          ) : (
            <table className="w-full">
              <thead className="border-b border-[#dbe9ec]">
                <tr><th className={encabezadoW}>Estudio</th><th className={encabezadoW}>Paciente</th><th className={encabezadoW}>Peso</th><th className={encabezadoW}>Fecha de envío</th><th className={encabezadoW}>Estado</th><th className={`${encabezadoW} !text-right`}>Acción</th></tr>
              </thead>
              <tbody className="divide-y divide-[#eaf2f4]">
                {estudios.map((e) => (
                  <tr key={e.id}>
                    <td className={`${celdaW} text-base font-bold`}>{e.tipo_estudio}</td>
                    <td className={`${celdaW} text-[#48636b]`}>{e.paciente?.nombre_completo ?? '—'} · <span className="font-mono text-[15px] font-bold">{conPuntos(e.paciente?.dni ?? '')}</span></td>
                    <td className={`${celdaW} whitespace-nowrap font-mono text-[15px] font-bold`}>{formatearBytes(e.archivos.reduce((acc, a) => acc + (a.tamano_bytes ?? 0), 0))}</td>
                    <td className={`${celdaW} whitespace-nowrap text-[15px] text-[#48636b]`}>{cuando(e.creado_en)}</td>
                    <td className={celdaW}><EstadoEstudio estado={e.estado} pacienteId={e.paciente_id} descargas={e.descargas} /></td>
                    <td className={`${celdaW} text-right`}><button onClick={() => abrirEdicion(e)} aria-label={`Ver detalle de ${e.tipo_estudio} de ${e.paciente?.nombre_completo}`} className="whitespace-nowrap py-2 font-bold text-[#00647a] hover:underline">Ver detalle</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <Paginacion pagina={pagina} total={total} porPagina={porPagina} />
        </div>
      </div>

      {editando && (
        <Modal titulo="Detalle del estudio" onClose={() => setEditando(null)}>
          <form onSubmit={guardar} className="space-y-3">
            <p className="text-sm text-brand-dark/60">Paciente: <strong>{editando.paciente?.nombre_completo}</strong></p>
            <div className="hidden flex-wrap gap-2 lg:flex">
              <button type="button" onClick={() => { const e = editando; setEditando(null); void alternarPublicacion(e); }} className={btnSecundario}>
                {editando.estado === 'Completado' ? <><EyeOff className="h-4 w-4" /> Ocultar al paciente</> : <><Eye className="h-4 w-4" /> Publicar</>}
              </button>
              <Link href={`/admin/portal?estudio=${editando.id}`} className={btnSecundario}><FilePlus className="h-4 w-4" /> Agregar archivos</Link>
              <button type="button" onClick={() => { const e = editando; setEditando(null); void eliminar(e); }} className={`${btnSecundario} !text-red-700`}><Trash2 className="h-4 w-4" /> Eliminar</button>
            </div>
            <div>
              <label className={etiqueta} htmlFor="e-tipo">Tipo de estudio</label>
              <select id="e-tipo" value={tipo} onChange={(ev) => setTipo(ev.target.value)} className={campo}>
                {[...new Set([tipo, ...tipos])].map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div><label className={etiqueta} htmlFor="e-fecha">Fecha del estudio</label><input id="e-fecha" type="date" value={fecha} onChange={(ev) => setFecha(ev.target.value)} className={campo} /></div>
            <div><label className={etiqueta} htmlFor="e-notas">Nota para el paciente</label><input id="e-notas" value={notas} maxLength={200} onChange={(ev) => setNotas(ev.target.value)} className={campo} /></div>

            <div>
              <span className={etiqueta}>Archivos</span>
              <ul className="space-y-1.5">
                {editando.archivos.map((a) => (
                  <li key={a.id} className="flex items-center gap-2 rounded-lg bg-brand-beige/30 px-3 py-2 text-sm">
                    <span className="min-w-0 flex-1 break-all">{a.nombre}</span>
                    <button type="button" onClick={() => descargar(a)} aria-label={`Descargar ${a.nombre}`} className={btnIcono}><Download className="h-4 w-4" /></button>
                    <button type="button" onClick={() => quitarArchivo(a)} aria-label={`Quitar ${a.nombre}`} className={`${btnIcono} hover:!text-red-600`}><Trash2 className="h-4 w-4" /></button>
                  </li>
                ))}
              </ul>
            </div>
            {error && <p role="alert" className="text-sm font-bold text-red-600">{error}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditando(null)} className={btnSecundario}>Cancelar</button>
              <button type="submit" className={btnPrimario}>Guardar cambios</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
