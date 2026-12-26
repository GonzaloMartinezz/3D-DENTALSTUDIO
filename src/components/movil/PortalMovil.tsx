'use client';

import { useState, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, BriefcaseMedical, Calendar, CircleCheck, CirclePlus, Clock, Download, Eye, FolderOpen, Loader2, LogOut, Maximize2, User } from 'lucide-react';
import { Logo, Manija, mono, texto, titulo } from '@/components/movil/Base';
import { Icono, conPuntos, fecha, imagenes, ir, resumen, usePortal, visible } from '@/components/portal/comun';
import { fechaVencimiento } from '@/lib/retencion';
import type { Estudio, Perfil } from '@/types';

const VisorDicom = dynamic(() => import('@/components/VisorDicom'), { ssr: false });

// Los cuatro botones están siempre, tenga o no el paciente ese estudio cargado
const CATEGORIAS = [
  { nombre: 'Tomografía 3D CBCT', patron: /tomograf|cbct/i },
  { nombre: 'Escaneo Intraoral 3D', patron: /escaneo|intraoral/i },
  { nombre: 'Radiografía Panorámica', patron: /radiograf|panor/i },
  { nombre: 'Plan de Tratamiento', patron: /plan|alineador/i },
];

const botonesDe = (estudios: Estudio[]) => {
  const categoria = (e: Estudio) => CATEGORIAS.findIndex((c) => c.patron.test(e.tipo_estudio));
  return [
    ...CATEGORIAS.flatMap<{ nombre: string; estudio: Estudio | null }>((c, i) => {
      const propios = estudios.filter((e) => categoria(e) === i);
      return propios.length ? propios.map((estudio) => ({ nombre: estudio.tipo_estudio, estudio })) : [{ nombre: c.nombre, estudio: null }];
    }),
    ...estudios.filter((e) => categoria(e) === -1).map((estudio) => ({ nombre: estudio.tipo_estudio, estudio })),
  ];
};

const VISTOS = 'estudios-vistos';
const leerVistos = () => { try { return localStorage.getItem(VISTOS) ?? ''; } catch { return ''; } };
const sinSuscripcion = () => () => {};
const marcarVisto = (id: string) => {
  const ids = leerVistos().split(',').filter(Boolean);
  if (ids.includes(id)) return;
  try { localStorage.setItem(VISTOS, [...ids, id].join(',')); } catch { /* sin almacenamiento: sigue el aviso */ }
};

const volver = 'absolute left-4 top-5 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/20 text-white';
const tarjeta = 'rounded-2xl border border-[#e3ebeb] bg-white shadow-sm';

export default function PortalMovil({ perfil, estudios, clinica }: { perfil: Perfil; estudios: Estudio[]; clinica: string }) {
  const { estudio, enPerfil, visor, setVisor, cerrarVisor, descargando, elegir, error, descargar, pedirDescarga, salir, guardar, nueva, setNueva, aviso } = usePortal(estudios);

  const [vacio, setVacio] = useState('');
  // null en el servidor: el aviso aparece recién en el teléfono
  const vistos = useSyncExternalStore(sinSuscripcion, leerVistos, () => null);
  const sinVer = (e: Estudio) => vistos !== null && e.estado === 'Completado' && !vistos.split(',').includes(e.id);
  const pendientes = estudios.filter(sinVer).length;
  const listo = estudio?.estado === 'Completado';
  const dicom = estudio ? imagenes(estudio) : [];
  const archivoVisible = estudio && visible(estudio);

  const contenidoVisor = (
    <>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#4cd6f5] text-[#003642]"><Eye className="h-5 w-5" /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[17px] font-bold">{estudio?.tipo_estudio.split(' ')[0]}</span>
        <span className="block text-xs leading-snug text-[#8fe3f7]">Tocar para abrir el visor del estudio</span>
      </span>
      <Maximize2 className="h-4 w-4 shrink-0 self-start text-[#4cd6f5]" />
    </>
  );
  const cajaVisor = 'flex w-full items-center gap-4 rounded-2xl bg-[#004a5a] p-4 text-left text-white shadow-lg';

  return (
    <div className={`${texto.className} flex h-dvh w-full flex-col overflow-hidden bg-[linear-gradient(180deg,#003642_0%,#005061_55%)] text-[#10191c]`}>
      {estudio ? (
        <header className="escalonado relative flex shrink-0 flex-col items-center pb-4 pt-7 [@media(max-height:720px)]:pt-4">
          <button onClick={() => ir('')} className={volver} aria-label="Volver a mis estudios"><ArrowLeft className="h-5 w-5" /></button>
          <Logo className="text-[34px] [@media(max-height:720px)]:text-[28px]" />
          <h1 className="mt-2 text-base font-bold text-white">Detalle de Estudio</h1>
        </header>
      ) : (
        <header className="escalonado flex shrink-0 flex-col items-center pb-3 pt-9 text-center text-white [@media(max-height:780px)]:pb-3 [@media(max-height:780px)]:pt-4">
          <Logo className="text-[47px] [@media(max-height:780px)]:text-[32px]" />
          <p className="mt-5 text-[17px] font-semibold text-[#4cd6f5] [@media(max-height:780px)]:mt-3">Bienvenido/a,</p>
          <h1 className={`${titulo.className} max-w-[90%] truncate text-2xl font-semibold`}>{perfil.nombre_completo}</h1>
          <p className={`${mono.className} mt-2 [@media(max-height:780px)]:mt-1 rounded-full border border-white/20 bg-black/25 px-3 py-1 text-xs font-bold`}>DNI {conPuntos(perfil.dni)}</p>
        </header>
      )}

      <div className="sube flex min-h-0 flex-1 flex-col rounded-t-[32px] bg-[linear-gradient(180deg,#ecefee,#eef6f6)] pt-4">
        {!estudio && <Manija />}

        <main className="min-h-0 flex-1 overflow-y-auto px-5 py-4 [@media(max-height:780px)]:py-2">
          {estudio ? (
            <div key={estudio.id} className="escalonado space-y-3">
              <div className={`${tarjeta} flex items-center gap-3 p-3`}>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#d9f4f8] text-[#005e70]"><Icono tipo={estudio.tipo_estudio} className="h-5 w-5" /></span>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-lg font-bold">{estudio.tipo_estudio}</h2>
                  <p className={`${mono.className} truncate text-[11px] text-neutral-600`}>{resumen(estudio)}</p>
                </div>
                <span className={`${mono.className} flex shrink-0 items-center gap-1 rounded-full bg-[#dde7e8] px-2 py-1 text-[11px] text-[#005e70]`}>
                  {listo ? <><CircleCheck className="h-3 w-3" /> Listo</> : 'En proceso'}
                </span>
              </div>

              <div className={`${tarjeta} space-y-3 p-4`}>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-[#e3ebeb] bg-[#f6f9f9] p-3">
                    <p className="flex items-center gap-1.5 text-xs text-neutral-600"><Calendar className="h-3.5 w-3.5 text-[#005e70]" /> Fecha</p>
                    <p className="mt-1 text-[15px] font-bold">{fecha(estudio.fecha_estudio)}</p>
                  </div>
                  <div className="rounded-xl border border-[#e3ebeb] bg-[#f6f9f9] p-3">
                    <p className="flex items-center gap-1.5 text-xs text-neutral-600"><Clock className="h-3.5 w-3.5 text-[#005e70]" /> Disponible hasta</p>
                    <p className="mt-1 text-[15px] font-bold">{fecha(fechaVencimiento(estudio.creado_en))}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-xl border border-[#e3ebeb] bg-[#f6f9f9] p-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#d9f4f8] text-[#005e70]"><BriefcaseMedical className="h-4 w-4" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-neutral-600">Centro</p>
                    <p className="truncate text-[15px] font-bold">{clinica}</p>
                  </div>
                  <span className={`${mono.className} shrink-0 rounded-full bg-[#dde7e8] px-2 py-1 text-[11px] text-[#005e70]`}>Rondeau 827</span>
                </div>
                {estudio.notas && <p className="text-sm leading-relaxed text-neutral-700">{estudio.notas}</p>}
              </div>

              {listo && dicom.length > 0 ? (
                <button onClick={() => setVisor({ titulo: estudio.tipo_estudio, archivos: dicom })} className={cajaVisor}>{contenidoVisor}</button>
              ) : listo && archivoVisible ? (
                <a href={`/api/archivos/${archivoVisible.id}/descarga?ver=1`} target="_blank" rel="noopener noreferrer" className={cajaVisor}>{contenidoVisor}</a>
              ) : !listo ? (
                <p className="rounded-2xl bg-white p-4 text-sm text-neutral-700">Tu estudio se está procesando. Vas a poder verlo y descargarlo en breve.</p>
              ) : null}

              {elegir === estudio.id && (
                <ul className="space-y-2">
                  {estudio.archivos.map((a) => (
                    <li key={a.id}>
                      <button onClick={() => descargar(a)} className={`${tarjeta} flex w-full items-center gap-3 p-3 text-left text-sm`}>
                        <Download className="h-4 w-4 shrink-0 text-[#005e70]" /><span className="flex-1 break-all">{a.nombre}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
            </div>
          ) : enPerfil ? (
            <div className="escalonado space-y-4">
              <h2 className={`${titulo.className} text-lg font-semibold`}>Mi Perfil</h2>
              <dl className={`${tarjeta} space-y-3 p-4 text-sm`}>
                {[['Nombre', perfil.nombre_completo], ['DNI', conPuntos(perfil.dni)], ['Email', perfil.email_contacto], ['Teléfono', perfil.telefono]].filter(([, v]) => v).map(([k, v]) => (
                  <div key={k as string} className="flex justify-between gap-4"><dt className="text-neutral-600">{k}</dt><dd className="break-all text-right font-bold">{v}</dd></div>
                ))}
              </dl>
              <form onSubmit={guardar} className={`${tarjeta} space-y-3 p-4`}>
                <label htmlFor="nueva-clave" className="text-sm font-bold">Cambiar contraseña</label>
                <input id="nueva-clave" type="password" required minLength={10} autoComplete="new-password" placeholder="Mínimo 10 caracteres" value={nueva} onChange={(e) => setNueva(e.target.value)} className="h-12 w-full rounded-full border border-neutral-400 bg-white px-5 text-base focus:outline-none focus:ring-2 focus:ring-[#005e70]" />
                <button type="submit" className="h-12 w-full rounded-full bg-[#005e70] text-sm font-bold text-white">Guardar</button>
                {aviso && <p role="status" className={`text-sm font-semibold ${aviso.ok ? 'text-green-700' : 'text-red-700'}`}>{aviso.texto}</p>}
              </form>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <h2 className={`${titulo.className} text-[17px] font-semibold`}>Mis Estudios</h2>
                <p className={`${mono.className} rounded-full bg-[#dde5e6] px-3 py-1 text-xs text-[#005e70]`}>{pendientes ? `${pendientes} para ver` : `${estudios.length} ${estudios.length === 1 ? 'archivo' : 'archivos'}`}</p>
              </div>
              <ul className="escalonado mt-4 grid grid-cols-2 gap-4 [@media(max-height:780px)]:mt-2 [@media(max-height:780px)]:gap-2">
                {botonesDe(estudios).map(({ nombre, estudio: e }, i) => (
                  <li key={e?.id ?? nombre}>
                    <button onClick={() => { if (!e) return setVacio(nombre); if (e.estado === 'Completado') marcarVisto(e.id); ir(`estudio-${e.id}`); }} className={`eleva flex h-full min-h-[149px] [@media(max-height:780px)]:min-h-0 [@media(max-height:780px)]:p-3 w-full flex-col justify-between rounded-2xl border p-4 text-left shadow-sm ${i === 0 ? 'border-[#4cc9e0] bg-[#f5fcfd]' : 'border-[#e3ebeb] bg-white'}`}>
                      <span className="flex items-start justify-between text-[#005e70]">
                        <span className="flex h-12 w-12 [@media(max-height:780px)]:h-9 [@media(max-height:780px)]:w-9 items-center justify-center rounded-[14px] bg-[#d9f4f8]"><Icono tipo={nombre} className="h-5 w-5" /></span>
                        {e && sinVer(e)
                          ? <span className="latido rounded-full bg-[#005e70] px-2.5 py-1 text-[11px] font-bold text-white">Para ver</span>
                          : <ArrowRight aria-hidden className="mt-4 h-4 w-4" />}
                      </span>
                      <span>
                        <span className="mt-4 [@media(max-height:780px)]:mt-2 block max-w-[8rem] text-[15px] font-semibold leading-snug">{nombre}</span>
                        {e && e.estado !== 'Completado' && <span className="block text-xs text-neutral-600">En proceso</span>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              {vacio && <p role="status" className="aparece mt-3 rounded-2xl bg-white p-3 text-center text-sm text-neutral-700">Todavía no tenés {vacio} cargado. Cuando {clinica} lo suba, lo vas a ver acá.</p>}
              <Link href="/contacto" className="mt-4 [@media(max-height:780px)]:mt-2 [@media(max-height:780px)]:h-11 flex h-[50px] items-center justify-center gap-3 rounded-full border border-[#b9cbce] bg-white text-sm font-semibold text-[#005e70]">
                <CirclePlus className="h-4 w-4" /> Solicitar nuevo estudio
              </Link>
            </>
          )}
        </main>

        <div className="shrink-0 px-5 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {estudio && listo && estudio.archivos.length > 0 && (
            <button
              onClick={() => pedirDescarga(estudio)}
              disabled={descargando !== ''}
              className={`${tarjeta} mb-3 flex h-12 w-full items-center justify-center gap-3 text-sm font-semibold text-[#005e70]`}
            >
              {descargando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Descargar estudio
            </button>
          )}
          <nav aria-label="Portal" className="rounded-full bg-white p-1.5 shadow-lg">
            <div className="flex items-center justify-between gap-1 rounded-full bg-[#0b5666] whitespace-nowrap p-2.5 text-[13px] font-semibold text-white">
              <button onClick={() => ir('')} aria-current={!enPerfil ? 'page' : undefined} className={`flex h-9 items-center gap-2 rounded-full px-4 ${!enPerfil ? 'bg-[#4cd6f5] text-[#00323d]' : ''}`}><FolderOpen className="h-4 w-4" /> Estudios</button>
              <button onClick={() => ir('perfil')} aria-current={enPerfil ? 'page' : undefined} className={`flex h-9 items-center gap-2 rounded-full px-3 ${enPerfil ? 'bg-[#4cd6f5] text-[#00323d]' : ''}`}><User className="h-4 w-4" /> Mi Perfil</button>
              <button onClick={salir} className="flex h-9 items-center gap-2 rounded-full px-3"><LogOut className="h-4 w-4" /> Salir</button>
            </div>
          </nav>
        </div>
      </div>

      {visor && <VisorDicom titulo={visor.titulo} archivos={visor.archivos} onCerrar={cerrarVisor} />}
    </div>
  );
}
