'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useDropzone } from 'react-dropzone';
import * as tus from 'tus-js-client';
import { AlertTriangle, CheckCircle2, ChevronRight, Copy, File as FileIcon, Loader2, Mail, Send, UploadCloud, UserCheck, X } from 'lucide-react';
import { comprimirCarpeta, vieneDeCarpeta } from '@/lib/comprimir';
import { createClient } from '@/lib/supabase/client';
import { SUPABASE_URL } from '@/lib/supabase/env';
import { BUCKET_ESTUDIOS, dniValido, nombreArchivoSeguro, normalizarDni } from '@/lib/constants';
import { btnPrimario, btnSecundario, CabeceraWeb, formatearBytes, pastillaW, tarjeta } from '@/components/admin/ui';
import type { Perfil } from '@/types';

const MAX_BYTES = 2 * 1024 * 1024 * 1024; // 2 GB por archivo
const SUBIDAS_SIMULTANEAS = 3;
const MAX_CARPETA = 1.5 * 1024 * 1024 * 1024; // lo que el navegador puede comprimir en memoria

type PacienteMin = Pick<Perfil, 'id' | 'dni' | 'nombre_completo' | 'email_contacto' | 'telefono'>;
type Supabase = ReturnType<typeof createClient>;

export interface EstudioExistente { id: string; paciente_id: string; paciente_nombre: string; tipo_estudio: string }
interface Credencial { nombre: string; dni: string; password: string }
interface Resultado { paciente: string; tipo: string; archivos: number; bytes: number; publicado: boolean }

const sinSuscripcion = () => () => {};

function Paso({ n, titulo, sub, hecho, className = '', children }: { n: number; titulo: string; sub?: string; hecho?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <section className={`rounded-2xl border bg-white p-4 shadow-sm lg:rounded-[20px] lg:p-8 ${hecho ? 'border-[#8fd3e3]' : 'border-[#cfe3e8]'} ${className}`}>
      <div className="mb-3 flex items-center gap-3 lg:mb-5 lg:gap-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#005d70] text-sm font-bold text-white lg:h-11 lg:w-11 lg:text-base">{n}</span>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-bold lg:text-xl">{titulo}</h2>
          {sub && <p className="hidden text-[15px] text-[#48636b] lg:block">{sub}</p>}
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${hecho ? 'bg-[#d9f4f8] text-[#00475a]' : 'bg-[#eef2f3] text-[#48636b]'}`}>{hecho ? 'Listo' : 'Pendiente'}</span>
      </div>
      {children}
    </section>
  );
}

/** En la web el nombre del campo se ve; en celular queda el texto de ayuda dentro. */
function Campo({ nombre, children }: { nombre: string; children: React.ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="sr-only lg:not-sr-only lg:mb-1.5 lg:block lg:text-[15px] lg:font-bold">{nombre}</span>
      {children}
    </label>
  );
}

export default function PortalEnvio({
  tipos,
  publicarPorDefecto,
  dniInicial = '',
  estudioExistente,
  avisoEmail = true,
  avisoWhatsapp = true,
  emailClinica = '',
  ultimos = [],
}: {
  tipos: string[];
  publicarPorDefecto: boolean;
  dniInicial?: string;
  estudioExistente?: EstudioExistente;
  avisoEmail?: boolean;
  avisoWhatsapp?: boolean;
  emailClinica?: string;
  ultimos?: { id: string; nombre: string; tipo: string; cuando: string }[];
}) {
  const router = useRouter();

  // Paso 1: paciente
  const [dni, setDni] = useState(dniInicial);
  const [paciente, setPaciente] = useState<PacienteMin | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [noEncontrado, setNoEncontrado] = useState(false);
  const [busquedaNombre, setBusquedaNombre] = useState(false);
  const [textoNombre, setTextoNombre] = useState('');
  const [sugeridos, setSugeridos] = useState<PacienteMin[]>([]);
  const [nuevo, setNuevo] = useState({ nombre: '', email: '', telefono: '' });
  const [modo, setModo] = useState<'nuevo' | 'existente'>(dniInicial ? 'existente' : 'nuevo');
  // La cabecera del celular muestra cuántos pasos están listos
  const cabecera = useSyncExternalStore(sinSuscripcion, () => document.getElementById('admin-accion'), () => null);
  const [errorPaciente, setErrorPaciente] = useState('');
  const [credencial, setCredencial] = useState<Credencial | null>(null);

  // Paso 2: estudio
  const [tipoEstudio, setTipoEstudio] = useState(tipos[0] ?? '');
  const [fecha, setFecha] = useState(() => new Date().toISOString().slice(0, 10));
  const [notas, setNotas] = useState('');
  const [publicar, setPublicar] = useState(publicarPorDefecto);
  const [derivante, setDerivante] = useState('');
  const [avisar, setAvisar] = useState(avisoEmail || avisoWhatsapp);
  const [correo, setCorreo] = useState<{ estado: 'enviando' | 'enviado' | 'sin_email' | 'sin_configurar' | 'error'; para?: string } | null>(null);

  // Paso 3: archivos y envío
  const [archivos, setArchivos] = useState<File[]>([]);
  const [preparando, setPreparando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [progreso, setProgreso] = useState(0);
  const [errorEnvio, setErrorEnvio] = useState('');
  const [resultado, setResultado] = useState<Resultado | null>(null);

  const dniNormalizado = normalizarDni(dni);

  // Búsqueda automática por DNI
  useEffect(() => {
    if (estudioExistente || paciente || !dniValido(dniNormalizado)) return;
    const t = setTimeout(async () => {
      setBuscando(true);
      const { data } = await createClient()
        .from('perfiles')
        .select('id, dni, nombre_completo, email_contacto, telefono')
        .eq('rol', 'paciente')
        .eq('dni', dniNormalizado)
        .maybeSingle<PacienteMin>();
      setBuscando(false);
      if (data) { setPaciente(data); setNoEncontrado(false); } else { setNoEncontrado(true); }
    }, 350);
    return () => clearTimeout(t);
  }, [dniNormalizado, estudioExistente, paciente]);

  // Búsqueda alternativa por nombre
  useEffect(() => {
    const q = textoNombre.replace(/[^\p{L}\p{N} ]/gu, '').trim();
    if (!busquedaNombre || q.length < 2) return;
    const t = setTimeout(async () => {
      const { data } = await createClient()
        .from('perfiles')
        .select('id, dni, nombre_completo, email_contacto, telefono')
        .eq('rol', 'paciente')
        .or(`nombre_completo.ilike.%${q}%,dni.ilike.%${q}%`)
        .order('nombre_completo')
        .limit(6);
      setSugeridos(data ?? []);
    }, 250);
    return () => clearTimeout(t);
  }, [textoNombre, busquedaNombre]);

  const cambiarDni = (valor: string) => {
    setDni(valor);
    setPaciente(null);
    setNoEncontrado(false);
    setCredencial(null);
    setErrorPaciente('');
  };

  const elegirPaciente = (p: PacienteMin) => {
    setPaciente(p);
    setDni(p.dni);
    setNoEncontrado(false);
    setBusquedaNombre(false);
    setSugeridos([]);
    setTextoNombre('');
  };

  const crearPaciente = async (): Promise<string | null> => {
    setErrorPaciente('');
    const res = await fetch('/api/admin/pacientes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dni: dniNormalizado, nombre_completo: nuevo.nombre, email_contacto: nuevo.email, telefono: nuevo.telefono }),
    });
    const json = await res.json();
    if (!res.ok) { setErrorPaciente(json.error ?? 'No se pudo crear el paciente'); return null; }
    setPaciente(json.paciente);
    setNoEncontrado(false);
    setCredencial({ nombre: json.paciente.nombre_completo, dni: json.paciente.dni, password: json.password });
    return json.paciente.id as string;
  };

  const copiarCredencial = () => {
    if (credencial) navigator.clipboard.writeText(`3D Dental Studio\nUsuario (DNI): ${credencial.dni}\nContraseña: ${credencial.password}`);
  };

  // Archivos sueltos se agregan tal cual; los de una carpeta se juntan en un .zip
  const agregar = useCallback(async (nuevos: File[]) => {
    const deCarpeta = nuevos.filter(vieneDeCarpeta);
    setArchivos((prev) => [...prev, ...nuevos.filter((f) => !vieneDeCarpeta(f))]);
    if (deCarpeta.length === 0) return;
    if (deCarpeta.reduce((acc, f) => acc + f.size, 0) > MAX_CARPETA) {
      setErrorEnvio('La carpeta pesa más de 1,5 GB. Comprimila en .zip desde Windows y subí ese archivo.');
      return;
    }
    setPreparando(true);
    try {
      const comprimido = await comprimirCarpeta(deCarpeta);
      setArchivos((prev) => [...prev, comprimido]);
    } catch {
      setErrorEnvio('No se pudo preparar la carpeta. Comprimila en .zip desde Windows y subí ese archivo.');
    } finally {
      setPreparando(false);
    }
  }, []);

  const onDrop = useCallback((aceptados: File[], rechazados: { file: File }[]) => {
    setErrorEnvio(rechazados.length ? `${rechazados.length} archivo(s) superan los 2 GB y no se agregaron. Comprimilos o dividilos.` : '');
    void agregar(aceptados);
  }, [agregar]);

  // Sin filtro de extensión: acepta cualquier archivo que exporte el software del tomógrafo
  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, multiple: true, maxSize: MAX_BYTES, disabled: enviando });

  const pacienteId = estudioExistente?.paciente_id ?? paciente?.id;
  const totalBytes = archivos.reduce((acc, f) => acc + f.size, 0);
  const puedeCrear = modo === 'nuevo' && !paciente && dniValido(dniNormalizado) && nuevo.nombre.trim().length > 2;
  const puedeEnviar = (!!pacienteId || puedeCrear) && archivos.length > 0 && !enviando && !preparando && (estudioExistente || tipoEstudio);

  const subirResumable = (supabase: Supabase, ruta: string, archivo: File, alAvanzar: (bytes: number) => void) =>
    new Promise<void>((resolve, reject) => {
      const upload = new tus.Upload(archivo, {
        endpoint: `${SUPABASE_URL}/storage/v1/upload/resumable`,
        retryDelays: [0, 3000, 5000, 10000, 20000],
        headers: { 'x-upsert': 'false' },
        uploadDataDuringCreation: true,
        removeFingerprintOnSuccess: true,
        chunkSize: 6 * 1024 * 1024, // Supabase exige 6 MB
        metadata: { bucketName: BUCKET_ESTUDIOS, objectName: ruta, contentType: archivo.type || 'application/octet-stream', cacheControl: '3600' },
        // Token fresco en cada request: soporta subidas más largas que la vida del access token
        onBeforeRequest: async (req) => {
          const { data } = await supabase.auth.getSession();
          if (data.session) req.setHeader('authorization', `Bearer ${data.session.access_token}`);
        },
        onError: reject,
        onProgress: (enviados) => alAvanzar(enviados),
        onSuccess: () => resolve(),
      });
      upload.start();
    });

  const avisarPorCorreo = async (estudioId: string) => {
    setCorreo({ estado: 'enviando' });
    try {
      const res = await fetch('/api/admin/avisar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ estudio_id: estudioId }) });
      const json = await res.json();
      setCorreo(res.ok ? { estado: json.estado, para: json.para } : { estado: 'error' });
    } catch {
      setCorreo({ estado: 'error' });
    }
  };

  const enviar = async () => {
    setEnviando(true);
    setErrorEnvio('');
    setProgreso(0);

    const idPaciente = pacienteId ?? (await crearPaciente());
    if (!idPaciente) { setEnviando(false); return; }

    const supabase = createClient();
    const rutasIntentadas: string[] = [];
    let estudioCreado: string | null = null;

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Tu sesión expiró. Volvé a iniciar sesión.');

      // 1) Estudio nuevo en "Procesando" (el paciente no ve nada hasta que todo termine bien),
      //    o el estudio existente al que se agregan archivos
      let estudioId = estudioExistente?.id ?? '';
      if (!estudioExistente) {
        const { data: estudio, error } = await supabase
          .from('estudios')
          .insert({
            paciente_id: idPaciente,
            tipo_estudio: tipoEstudio,
            estado: 'Procesando',
            notas: [derivante.trim() && `Derivado por ${derivante.trim()}`, notas.trim()].filter(Boolean).join(' · ').slice(0, 200) || null,
            fecha_estudio: new Date(`${fecha}T12:00:00`).toISOString(),
            subido_por: session.user.id,
          })
          .select('id')
          .single();
        if (error || !estudio) throw error ?? new Error('No se pudo crear el estudio');
        estudioId = estudio.id;
        estudioCreado = estudio.id;
      }

      // 2) Archivos en paralelo limitado, con progreso agregado por bytes
      const enviadosPorArchivo = new Array<number>(archivos.length).fill(0);
      const actualizar = () => setProgreso(Math.round((enviadosPorArchivo.reduce((a, b) => a + b, 0) / totalBytes) * 100));
      let siguiente = 0;

      const trabajador = async () => {
        while (siguiente < archivos.length) {
          const i = siguiente++;
          const archivo = archivos[i];
          const ruta = `${idPaciente}/${estudioId}/${crypto.randomUUID()}-${nombreArchivoSeguro(archivo.name)}`;
          rutasIntentadas.push(ruta);

          await subirResumable(supabase, ruta, archivo, (bytes) => { enviadosPorArchivo[i] = bytes; actualizar(); });
          enviadosPorArchivo[i] = archivo.size;
          actualizar();

          const { error } = await supabase.from('estudio_archivos').insert({
            estudio_id: estudioId,
            path: ruta,
            nombre: archivo.name,
            tamano_bytes: archivo.size,
            content_type: archivo.type || null,
          });
          if (error) throw error;
        }
      };
      await Promise.all(Array.from({ length: Math.min(SUBIDAS_SIMULTANEAS, archivos.length) }, trabajador));

      // 3) Publicar solo cuando todos los archivos están completos
      if (publicar && !estudioExistente) {
        const { error } = await supabase.from('estudios').update({ estado: 'Completado' }).eq('id', estudioId);
        if (error) throw error;
      }

      setProgreso(100);
      if (avisar && avisoEmail && (publicar || estudioExistente)) void avisarPorCorreo(estudioId);
      setResultado({
        paciente: estudioExistente?.paciente_nombre ?? paciente?.nombre_completo ?? nuevo.nombre,
        tipo: estudioExistente?.tipo_estudio ?? tipoEstudio,
        archivos: archivos.length,
        bytes: totalBytes,
        publicado: estudioExistente ? true : publicar,
      });
      router.refresh();
    } catch (err) {
      // Todo o nada: no dejar estudios a medias ni archivos huérfanos ocupando espacio
      if (rutasIntentadas.length > 0) {
        await supabase.storage.from(BUCKET_ESTUDIOS).remove(rutasIntentadas);
        await supabase.from('estudio_archivos').delete().in('path', rutasIntentadas);
      }
      if (estudioCreado) await supabase.from('estudios').delete().eq('id', estudioCreado);
      setErrorEnvio(err instanceof Error ? err.message : 'Error al enviar los archivos');
    } finally {
      setEnviando(false);
    }
  };

  const reiniciar = () => {
    setResultado(null);
    setCorreo(null);
    setArchivos([]);
    setNotas('');
    setDerivante('');
    setProgreso(0);
    setCredencial(null);
    setNuevo({ nombre: '', email: '', telefono: '' });
    if (!estudioExistente) { setDni(''); setPaciente(null); }
  };

  // ---------- Pantalla de éxito ----------
  if (resultado) {
    // El aviso lleva el enlace al portal, nunca los archivos: pesan demasiado y son datos de salud
    const para = encodeURIComponent(paciente?.email_contacto ?? '');
    const asunto = encodeURIComponent('Tu estudio ya está disponible');
    const cuerpo = encodeURIComponent(
      `Hola ${resultado.paciente}:\n\nTu estudio (${resultado.tipo}) ya está disponible para descargar.\n\n` +
      `Tu usuario y tu contraseña son tu número de DNI. Ingresá en:\n${typeof window === 'undefined' ? '' : window.location.origin}/login\n\n3D Dental Studio${emailClinica ? `\nConsultas: ${emailClinica}` : ''}`,
    );
    const tel = (paciente?.telefono ?? '').replace(/\D/g, '');
    const whatsapp = tel ? `https://wa.me/${tel.startsWith('54') ? tel : `549${tel.replace(/^0/, '')}`}?text=${cuerpo}` : '';
    return (
      <div className={`${tarjeta} mx-auto max-w-xl p-8 text-center`} role="status">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-700"><CheckCircle2 className="h-9 w-9" /></div>
        <h2 className="text-2xl font-black text-brand-brown">¡Estudio enviado!</h2>
        <p className="mt-2 text-sm text-brand-dark/70">
          {resultado.archivos} archivo(s) · {formatearBytes(resultado.bytes)} · {resultado.tipo}
          <br />para <strong>{resultado.paciente}</strong>
        </p>
        <p className="mt-3 text-sm font-bold">
          {resultado.publicado ? <span className="text-green-700">Ya está disponible en su cuenta para descargar.</span> : <span className="text-yellow-700">Quedó sin publicar: el paciente todavía no lo ve.</span>}
        </p>
        {credencial && (
          <p className="mt-4 rounded-xl bg-[#e3f6fa] p-3 text-sm">Cuenta creada. Usuario y contraseña: <strong>{credencial.dni}</strong>
            <button onClick={copiarCredencial} className="ml-2 inline-flex items-center gap-1 py-2 font-bold text-[#00647a] underline"><Copy className="h-3 w-3" /> Copiar</button>
          </p>
        )}
        {correo && (
          <p className={`mt-4 rounded-xl p-3 text-sm font-bold ${correo.estado === 'enviado' ? 'bg-green-50 text-green-800' : correo.estado === 'enviando' ? 'bg-[#e3f6fa] text-[#00475a]' : 'bg-amber-50 text-amber-900'}`}>
            {correo.estado === 'enviando' && 'Enviando el correo…'}
            {correo.estado === 'enviado' && `Correo enviado a ${correo.para}`}
            {correo.estado === 'sin_email' && 'El paciente no tiene correo cargado: no se le envió.'}
            {correo.estado === 'sin_configurar' && 'El correo automático todavía no está configurado. Usá los botones de abajo.'}
            {correo.estado === 'error' && 'No se pudo enviar el correo. Probá con los botones de abajo.'}
          </p>
        )}
        {resultado.publicado && avisar && (
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            {(avisoWhatsapp || !avisoEmail) && whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={btnPrimario}><Send className="h-4 w-4" /> Avisar por WhatsApp</a>}
            {avisoEmail && <a href={`mailto:${para}?subject=${asunto}&body=${cuerpo}`} className={btnPrimario}><Mail className="h-4 w-4" /> Avisar por email</a>}
            {avisoEmail && <a href={`https://mail.google.com/mail/?view=cm&fs=1&to=${para}&su=${asunto}&body=${cuerpo}`} target="_blank" rel="noopener noreferrer" className={btnSecundario}>Abrir en Gmail</a>}
          </div>
        )}
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button onClick={reiniciar} className={btnPrimario}><Send className="h-4 w-4" /> Enviar otro estudio</button>
          <Link href="/admin/estudios" className={btnSecundario}>Ver en Estudios</Link>
        </div>
      </div>
    );
  }

  const pacienteListo = !!pacienteId || puedeCrear;
  const listos = [pacienteListo, archivos.length > 0].filter(Boolean).length;
  const dniClave = paciente?.dni ?? (dniValido(dniNormalizado) ? dniNormalizado : '');
  const nombreVista = estudioExistente?.paciente_nombre ?? paciente?.nombre_completo ?? nuevo.nombre.trim();
  const entrada = 'h-12 w-full rounded-full border border-[#b5dfe8] bg-[#f4fbfc] px-4 text-base text-[#0b1f26] placeholder:text-[#5d7981] focus:border-[#005d70] focus:outline-none focus:ring-2 focus:ring-[#4cd6f5] lg:h-14 lg:px-5';
  const opcion = (activa: boolean) => `h-11 rounded-full text-sm font-bold transition-colors lg:h-12 lg:text-[15px] ${activa ? 'bg-[#003642] text-white' : 'text-[#00475a]'}`;
  const corto = (x: string) => x.replace(/\s*\(.*\)/, '').replace('Escaneo ', '').replace('Radiografía ', '').replace(' / Diagnóstico', '');
  const pasos = [['Paciente', 'Datos del paciente', pacienteListo], ['DICOM', 'Paquete DICOM', archivos.length > 0]] as const;
  const marca = (hecho: boolean) => <span className={`rounded-full px-3 py-1 text-xs font-bold ${hecho ? 'bg-[#d9f4f8] text-[#00475a]' : 'bg-[#eef2f3] text-[#48636b]'}`}>{hecho ? 'Listo' : 'Pendiente'}</span>;

  return (
    <div className="mx-auto max-w-xl space-y-4 lg:max-w-none lg:space-y-7">
      {cabecera && createPortal(<span className="rounded-full border border-white/15 bg-white/10 px-3 py-2 text-xs font-bold text-white">{listos} de 2 listos</span>, cabecera)}
      <div className="lg:hidden">
        <h1 className="text-[26px] font-bold leading-tight text-[#0b1f26]">{estudioExistente ? 'Agregar archivos' : 'Enviar estudio en 2 pasos'}</h1>
        <p className="text-sm text-[#48636b]">Cargá el paciente y adjuntá el estudio DICOM.</p>
      </div>
      <CabeceraWeb titulo={estudioExistente ? 'Agregar Archivos al Estudio' : 'Enviar Estudio DICOM en 2 Pasos'} sub="Estación de carga clínica: registrá al paciente y adjuntá los archivos DICOM.">
        <ol className="flex items-center gap-3 rounded-full border border-[#cfe3e8] bg-white px-5 py-3 text-[15px] font-bold">
          {pasos.map(([corto_, , hecho], n) => (
            <li key={corto_} className={`flex items-center gap-3 ${hecho ? 'text-[#00647a]' : 'text-[#48636b]'}`}>{n > 0 && <ChevronRight className="h-4 w-4" aria-hidden />}{n + 1}. {corto_}</li>
          ))}
        </ol>
        <span className={pastillaW}>{listos} de 2 pasos listos</span>
      </CabeceraWeb>

      <div className="space-y-4 lg:grid lg:grid-cols-2 lg:gap-6 lg:space-y-0">
        <Paso n={1} titulo="Cargar paciente" hecho={pacienteListo}>
          {estudioExistente ? (
            <p className="rounded-2xl bg-[#e3f6fa] px-4 py-3 text-sm">Agregando archivos a <strong>{estudioExistente.tipo_estudio}</strong> de <strong>{estudioExistente.paciente_nombre}</strong>.</p>
          ) : (
            <div className="space-y-3 lg:space-y-4">
              {paciente ? (
                <div className="flex items-center gap-3 rounded-2xl bg-[#e3f6fa] px-4 py-3" role="status">
                  <UserCheck className="h-6 w-6 shrink-0 text-[#005d70]" aria-hidden />
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="truncate font-bold">{paciente.nombre_completo}</p>
                    <p className="truncate text-[#48636b]">DNI {paciente.dni}{paciente.telefono ? ` · ${paciente.telefono}` : ''}</p>
                  </div>
                  {!enviando && <button onClick={() => cambiarDni('')} className="h-11 px-2 text-sm font-bold text-[#00647a] underline">Cambiar</button>}
                </div>
              ) : (
                <>
                  <div role="group" aria-label="Tipo de paciente" className="grid grid-cols-2 gap-1 rounded-full bg-[#eef6f8] p-1">
                    <button type="button" onClick={() => setModo('nuevo')} aria-pressed={modo === 'nuevo'} className={opcion(modo === 'nuevo')}>Nuevo paciente</button>
                    <button type="button" onClick={() => { setModo('existente'); setBusquedaNombre(true); }} aria-pressed={modo === 'existente'} className={opcion(modo === 'existente')}>Buscar existente</button>
                  </div>
                  {modo === 'nuevo' ? (
                    <>
                      <Campo nombre="Nombre y apellido"><input placeholder="Nombre y apellido" autoComplete="off" value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} className={entrada} /></Campo>
                      <div className="grid grid-cols-2 gap-2 lg:gap-4">
                        <Campo nombre="DNI"><input placeholder="DNI" inputMode="numeric" autoComplete="off" value={dni} onChange={(e) => cambiarDni(e.target.value)} className={entrada} /></Campo>
                        <Campo nombre="WhatsApp"><input placeholder="Teléfono" type="tel" autoComplete="off" value={nuevo.telefono} onChange={(e) => setNuevo({ ...nuevo, telefono: e.target.value })} className={entrada} /></Campo>
                      </div>
                      <Campo nombre="Correo electrónico"><input placeholder="Email (opcional)" type="email" autoComplete="off" value={nuevo.email} onChange={(e) => setNuevo({ ...nuevo, email: e.target.value })} className={entrada} /></Campo>
                    </>
                  ) : (
                    <>
                      <input aria-label="Buscar paciente por nombre o DNI" placeholder="Nombre o DNI…" autoComplete="off" value={textoNombre} onChange={(e) => { setBusquedaNombre(true); setTextoNombre(e.target.value); }} className={entrada} />
                      {textoNombre.trim().length > 1 && (
                        <ul className="divide-y divide-[#e3eef1] overflow-hidden rounded-2xl border border-[#cfe3e8]">
                          {sugeridos.map((p) => (
                            <li key={p.id}><button type="button" onClick={() => elegirPaciente(p)} className="w-full px-4 py-3 text-left text-sm hover:bg-[#e3f6fa]"><strong>{p.nombre_completo}</strong> <span className="text-[#48636b]">· DNI {p.dni}</span></button></li>
                          ))}
                          {sugeridos.length === 0 && <li className="px-4 py-3 text-sm text-[#48636b]">Sin resultados.</li>}
                        </ul>
                      )}
                    </>
                  )}
                </>
              )}
              <div className="hidden lg:block">
                <Campo nombre="Odontólogo derivante"><input placeholder="Opcional" autoComplete="off" maxLength={60} value={derivante} onChange={(e) => setDerivante(e.target.value)} className={entrada} /></Campo>
              </div>
              {buscando && <p role="status" className="flex items-center gap-2 text-sm text-[#48636b]"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Buscando…</p>}
              {errorPaciente && <p role="alert" className="text-sm font-bold text-red-700">{errorPaciente}</p>}
            </div>
          )}
        </Paso>

        <Paso n={2} titulo="Enviar estudios DICOM" sub="Seleccioná la modalidad y adjuntá la carpeta de cortes o el archivo comprimido." hecho={archivos.length > 0}>
          <div className="lg:space-y-5">
            <div>
              {!estudioExistente && (
                <>
                  <p className="mb-2 hidden text-[15px] font-bold lg:block">Modalidad del estudio</p>
                  <div role="group" aria-label="Tipo de estudio" className="mb-3 grid grid-cols-2 gap-2 xl:grid-cols-3">
                    {tipos.map((x) => (
                      <button key={x} type="button" title={x} onClick={() => setTipoEstudio(x)} aria-pressed={tipoEstudio === x} disabled={enviando}
                        className={`min-h-11 rounded-2xl border px-3 py-2 text-sm font-bold leading-tight [overflow-wrap:anywhere] ${tipoEstudio === x ? 'border-[#003642] bg-[#003642] text-white' : 'border-[#b5dfe8] bg-[#e3f6fa] text-[#00475a]'}`}>{x}</button>
                    ))}
                  </div>
                  <div className="hidden pt-2 lg:block">
                    <Campo nombre="Región / Observaciones clínicas"><input placeholder="Ej.: maxilar superior" value={notas} onChange={(e) => setNotas(e.target.value)} maxLength={130} disabled={enviando} className={entrada} /></Campo>
                  </div>
                </>
              )}
            </div>
            <div className="flex flex-col">
              <div {...getRootProps()} className={`flex min-h-28 flex-1 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition-colors lg:min-h-56 ${isDragActive ? 'border-[#005d70] bg-[#d9f4f8]' : 'border-[#9fd3df] bg-[#f4fbfc]'} ${enviando ? 'pointer-events-none opacity-50' : ''}`}>
                <input {...getInputProps()} aria-label="Seleccionar archivos del estudio" />
                <UploadCloud className="mb-1 h-7 w-7 text-[#007a93] lg:mb-3 lg:h-12 lg:w-12" aria-hidden />
                <p className="text-sm font-bold lg:hidden">Tocar para cargar archivos .DCM o .ZIP</p>
                <p className="hidden text-base font-bold lg:block">Arrastrá o hacé clic para cargar archivos .DCM o .ZIP</p>
                <p className="text-xs text-[#48636b] lg:mt-2 lg:text-sm"><span className="hidden lg:inline">También mallas .stl / .ply. </span>Hasta 2 GB cada uno</p>
              </div>
              <label className={`mt-2 flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full text-sm font-bold text-[#00647a] focus-within:ring-2 focus-within:ring-[#4cd6f5] ${enviando || preparando ? 'pointer-events-none opacity-50' : ''}`}>
                <UploadCloud className="h-4 w-4" aria-hidden /> Elegir la carpeta del tomógrafo
                <input type="file" className="sr-only" {...{ webkitdirectory: '' }} disabled={enviando || preparando} onChange={(e) => { setErrorEnvio(''); void agregar(Array.from(e.target.files ?? [])); e.target.value = ''; }} />
              </label>
            </div>
          </div>
          {preparando && <p role="status" className="flex items-center gap-2 text-sm font-bold"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Preparando la carpeta…</p>}
          {archivos.length > 0 && (
            <ul className="mt-2 max-h-48 space-y-2 overflow-y-auto">
              {archivos.map((f, i) => (
                <li key={`${f.name}-${i}`} className="flex items-center gap-2 rounded-xl bg-[#eef6f8] py-1 pl-3 text-sm">
                  <FileIcon className="h-4 w-4 shrink-0 text-[#005d70]" aria-hidden />
                  <span className="min-w-0 flex-1 break-all">{f.name}</span>
                  <span className="whitespace-nowrap text-xs text-[#48636b]">{formatearBytes(f.size)}</span>
                  {!enviando && <button onClick={() => setArchivos((prev) => prev.filter((_, j) => j !== i))} aria-label={`Quitar ${f.name}`} className="flex h-11 w-11 items-center justify-center text-[#48636b]"><X className="h-4 w-4" /></button>}
                </li>
              ))}
            </ul>
          )}
        </Paso>

        {!estudioExistente && (
          <details className="rounded-2xl border border-[#cfe3e8] bg-white px-4 lg:col-span-2 lg:px-8">
            <summary className="cursor-pointer py-3 text-sm font-bold text-[#00475a]">Fecha del estudio y publicación</summary>
            <div className="space-y-3 pb-4">
              <label className="block text-sm font-bold">Fecha del estudio<input type="date" value={fecha} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setFecha(e.target.value)} disabled={enviando} className={`mt-1 font-normal ${entrada}`} /></label>
              <label className="block text-sm font-bold lg:hidden">Nota para el paciente<input value={notas} onChange={(e) => setNotas(e.target.value)} maxLength={130} disabled={enviando} className={`mt-1 font-normal ${entrada}`} /></label>
              <label className="flex min-h-11 items-center justify-between gap-3 text-sm">Publicar al terminar<input type="checkbox" checked={publicar} onChange={(e) => setPublicar(e.target.checked)} disabled={enviando} className="h-5 w-5 accent-[#005d70]" /></label>
            </div>
          </details>
        )}

        {/* Resumen a la derecha en la web; en celular queda solo el botón al final */}
        <aside aria-label="Resumen del envío" className="space-y-4 lg:col-span-2 lg:rounded-[20px] lg:border lg:border-[#cfe3e8] lg:bg-white lg:p-8 lg:shadow-sm">
          <div className="hidden space-y-4 lg:block">
            <div className="flex items-center justify-between border-b border-[#dbe9ec] pb-4">
              <h2 className="text-xl font-bold">Resumen del envío</h2>
              <span className="rounded-full border border-[#b5dfe8] bg-[#e3f6fa] px-3 py-1.5 text-sm font-bold text-[#00647a]">En vivo</span>
            </div>
            <div className="grid items-start gap-6 lg:grid-cols-3">
            <ul className="space-y-3">
              {pasos.map(([clave, largo, hecho], n) => (
                <li key={clave} className="flex items-center justify-between gap-3 rounded-full border border-[#dbe9ec] px-4 py-3 text-[15px] font-bold">{n + 1}. {largo} {marca(hecho)}</li>
              ))}
            </ul>
            <div className="rounded-2xl border border-[#dbe9ec] bg-[#f7fbfc] p-5 text-[15px]">
              <p className="mb-3 text-sm font-bold uppercase tracking-wide text-[#36525b]">Vista previa de acceso</p>
              <dl className="space-y-2">
                {([['Paciente', nombreVista], ['Usuario (DNI)', dniClave], ['Estudio', corto(estudioExistente?.tipo_estudio ?? tipoEstudio)]] as const).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3"><dt className="text-[#48636b]">{k}:</dt><dd className="truncate font-bold">{v || '—'}</dd></div>
                ))}
              </dl>
            </div>
            {ultimos.length > 0 && (
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-[#36525b]">Últimos envíos realizados</p>
                <ul className="divide-y divide-[#e3eef1] text-[15px]">
                  {ultimos.map((u) => (
                    <li key={u.id} className="flex justify-between gap-3 py-3"><span className="truncate font-bold">{u.nombre} · {corto(u.tipo)}</span><span className="whitespace-nowrap text-[#48636b]">{u.cuando}</span></li>
                  ))}
                </ul>
              </div>
            )}
            </div>
          </div>

          <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border border-[#cdeaf1] bg-[#f4fbfc] p-4 text-sm lg:text-[15px]">
            <input type="checkbox" checked={avisar} onChange={(e) => setAvisar(e.target.checked)} className="h-5 w-5 shrink-0 accent-[#005d70]" />
            Avisar al paciente por correo y WhatsApp al terminar
          </label>

          {(enviando || progreso > 0) && (
            <div aria-live="polite">
              <div className="mb-1 flex justify-between text-xs font-bold text-[#48636b]"><span>Transfiriendo… no cierres esta pestaña</span><span>{progreso}%</span></div>
              <div className="h-2.5 overflow-hidden rounded-full bg-[#dcf0f4]"><div role="progressbar" aria-valuenow={progreso} aria-valuemin={0} aria-valuemax={100} className="h-full bg-[linear-gradient(90deg,#003642,#4cd6f5)] transition-all duration-300" style={{ width: `${progreso}%` }} /></div>
            </div>
          )}
          {errorEnvio && <div role="alert" className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {errorEnvio}</div>}

          <div>
            <button onClick={enviar} disabled={!puedeEnviar} className="boton-vivo flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[linear-gradient(120deg,#003642,#005d70)] px-4 text-base font-bold text-white shadow-lg disabled:opacity-50 lg:min-h-16">
              {enviando ? <><Loader2 className="h-5 w-5 animate-spin" /> Enviando…</> : <><Send className="h-5 w-5" /> {pacienteId ? 'Enviar estudio' : 'Crear acceso y enviar estudio'}</>}
            </button>
            {!puedeEnviar && !enviando && <p className="mt-2 text-center text-xs text-[#48636b]">{!pacienteId && !puedeCrear ? 'Completá el nombre y el DNI del paciente, o buscalo.' : 'Agregá al menos un archivo.'}</p>}
          </div>
        </aside>
      </div>
    </div>
  );
}
