'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowDown, ArrowLeft, ArrowRight, BriefcaseMedical, Calendar, CalendarCheck, ChevronLeft, ChevronRight, CircleCheck, Clock, Download, FilePen, Files, FolderOpen, IdCard, KeyRound, Loader2, LogOut, Mail, MapPin, Phone, ScanSearch, User } from 'lucide-react';
import { Logo, Manija, mono, texto, titulo } from '@/components/movil/Base';
import Escalada from '@/components/sitio/Escalada';
import { Icono, botonesDe, conPuntos, fecha, imagenes, ir, marcarVisto, resumen, usePortal, useSinVer, visible } from '@/components/portal/comun';
import { fechaVencimiento } from '@/lib/retencion';
import type { Estudio, Perfil } from '@/types';

const VisorDicom = dynamic(() => import('@/components/VisorDicom'), { ssr: false });

const POR_PAGINA = 4;
const tarjeta = 'rounded-[28px] border border-[#dfe9ea] bg-white shadow-lg shadow-[#003642]/5';
const celda = 'rounded-2xl border border-[#e0eaec] bg-[#f7fafb] p-4';
const pastilla = `${mono.className} rounded-full bg-[#e6eef0] px-4 py-1.5 text-xs text-[#005e70]`;
const boton = 'flex h-[50px] items-center justify-center gap-3 rounded-full border border-[#b9cbce] bg-white px-7 text-sm font-semibold text-[#005e70] hover:bg-[#eef6f7]';
const volver = 'absolute right-0 top-1/2 flex h-11 -translate-y-1/2 items-center gap-3 rounded-full border border-white/25 bg-white/10 px-6 text-sm font-semibold hover:bg-white/20';

function Dato({ icono: I, nombre, valor, chico }: { icono: typeof Calendar; nombre: string; valor: string; chico?: boolean }) {
  return (
    <div className={celda}>
      <p className="flex items-center gap-2 text-[13px] text-neutral-600"><I aria-hidden className="h-4 w-4 text-[#005e70]" /> {nombre}</p>
      <p className={`mt-1 truncate pl-0.5 ${chico ? `${mono.className} text-sm` : 'text-base font-bold'}`}>{valor}</p>
    </div>
  );
}

export default function PortalEscritorio({ perfil, estudios, clinica, sede = 'Rondeau 827' }: { perfil: Perfil; estudios: Estudio[]; clinica: string; sede?: string }) {
  const p = usePortal(estudios);
  const { estudio, enPerfil } = p;
  const [pagina, setPagina] = useState(0);
  const [clave, setClave] = useState(false);
  const [vacio, setVacio] = useState('');
  const { sinVer, pendientes } = useSinVer(estudios);
  const botones = botonesDe(estudios, 'Plan de Tratamiento');
  const paginas = Math.ceil(botones.length / POR_PAGINA);
  const listo = estudio?.estado === 'Completado';
  const ancho = enPerfil ? 'w-[1024px]' : estudio ? 'w-[896px]' : 'w-[1092px]';

  return (
    <>
      <Escalada ancho={1280} alto={800} className={`${texto.className} flex h-dvh w-full flex-col overflow-hidden bg-[linear-gradient(180deg,#003642_0%,#004452_30%)] text-[#10191c]`}>
        <header key={estudio?.id ?? (enPerfil ? 'perfil' : 'lista')} className={`aparece relative mx-auto flex shrink-0 items-center justify-center text-center text-white ${ancho} ${estudio || enPerfil ? 'h-[127px]' : 'h-[154px]'}`}>
          <div className="absolute left-0 top-1/2 -translate-y-1/2">
            <Logo className={estudio || enPerfil ? 'text-[33px]' : 'text-[36px]'} />
          </div>
          {estudio ? (
            <>
              <h1 className={`${titulo.className} text-[22px] font-semibold`}>Detalle de Estudio</h1>
              <button onClick={() => ir('')} className={volver}><ArrowLeft className="h-4 w-4" /> Volver</button>
            </>
          ) : enPerfil ? (
            <>
              <div>
                <h1 className={`${titulo.className} text-[32px] font-semibold leading-tight`}>Mi Perfil</h1>
                <p className="text-sm text-[#4cd6f5]">{perfil.nombre_completo} · Paciente activo</p>
              </div>
              <button onClick={() => ir('')} className={volver}><ArrowLeft className="h-4 w-4" /> Estudios</button>
            </>
          ) : (
            <div>
              <p className="text-lg font-semibold text-[#4cd6f5]">Bienvenido/a,</p>
              <h1 className={`${titulo.className} text-[33px] font-semibold leading-tight`}>{perfil.nombre_completo}</h1>
            </div>
          )}
        </header>

        <div className="sube flex min-h-0 flex-1 flex-col rounded-t-[40px] bg-[linear-gradient(180deg,#f0f2f1,#eff5f5)]">
          <main className="flex min-h-0 flex-1 flex-col items-center justify-center">
            <div className={ancho}>
              <Manija />

              {estudio ? (
                <div key={estudio.id} className="escalonado mt-5 space-y-5">
                  <div className={`${tarjeta} flex items-center gap-4 p-6`}>
                    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#d9f4f8] text-[#005e70]"><Icono tipo={estudio.tipo_estudio} className="h-6 w-6" /></span>
                    <div className="min-w-0 flex-1">
                      <h2 className={`${titulo.className} truncate text-[22px] font-semibold`}>{estudio.tipo_estudio}</h2>
                      <p className={`${mono.className} text-[13px] text-neutral-700`}>{resumen(estudio)}</p>
                    </div>
                    <span className="flex items-center gap-2 rounded-full bg-[#e6eef0] px-4 py-2 text-[13px] text-[#005e70]">
                      <CircleCheck className="h-4 w-4" /> {listo ? 'Disponible' : 'En proceso'}
                    </span>
                  </div>

                  <div className="grid grid-cols-[1fr_360px] gap-5">
                    <div className={`${tarjeta} space-y-4 p-6`}>
                      <div className="grid grid-cols-2 gap-4">
                        <Dato icono={Calendar} nombre="Fecha" valor={fecha(estudio.fecha_estudio)} />
                        <Dato icono={Clock} nombre="Disponible hasta" valor={fecha(fechaVencimiento(estudio.creado_en))} />
                        <Dato icono={BriefcaseMedical} nombre="Centro" valor={clinica} />
                        <Dato icono={MapPin} nombre="Sede" valor={sede} />
                      </div>
                      {estudio.notas && (
                        <div className={celda}>
                          <p className="text-[13px] font-semibold uppercase text-[#005e70]">Observaciones clínicas</p>
                          <p className="mt-1 line-clamp-4 text-sm leading-relaxed text-neutral-700">{estudio.notas}</p>
                        </div>
                      )}
                    </div>

                    <div className={`${tarjeta} flex flex-col p-6`}>
                      <div className="flex items-center justify-between">
                        <h3 className="text-base font-bold">Archivo del Estudio</h3>
                        <span className={pastilla}>Original</span>
                      </div>
                      <dl className={`${celda} mt-4 space-y-3 text-sm`}>
                        {[['Paciente', perfil.nombre_completo], ['DNI', conPuntos(perfil.dni)], ['Archivos', String(estudio.archivos.length)]].map(([k, v]) => (
                          <div key={k} className="flex justify-between gap-3"><dt className="text-[13px] text-neutral-600">{k}</dt><dd className="truncate">{v}</dd></div>
                        ))}
                      </dl>

                      <div className="mt-auto space-y-3 pt-4">
                        {!listo ? (
                          <p className="text-sm text-neutral-700">Tu estudio se está procesando. Vas a poder descargarlo en breve.</p>
                        ) : (
                          <>
                            {imagenes(estudio).length > 0 ? (
                              <button onClick={() => p.setVisor({ titulo: estudio.tipo_estudio, archivos: imagenes(estudio) })} className={`${boton} w-full`}><ScanSearch className="h-4 w-4" /> Ver imágenes</button>
                            ) : visible(estudio) ? (
                              <a href={`/api/archivos/${visible(estudio)!.id}/descarga?ver=1`} target="_blank" rel="noopener noreferrer" className={`${boton} w-full`}><ScanSearch className="h-4 w-4" /> Ver estudio</a>
                            ) : null}

                            {p.elegir === estudio.id && (
                              <ul className="max-h-24 space-y-1 overflow-y-auto">
                                {estudio.archivos.map((a) => (
                                  <li key={a.id}><button onClick={() => p.descargar(a)} className="flex w-full items-center gap-2 rounded-lg border border-[#e0eaec] p-2 text-left text-xs hover:bg-[#f7fafb]"><Download className="h-3 w-3 shrink-0" /><span className="break-all">{a.nombre}</span></button></li>
                                ))}
                              </ul>
                            )}

                            <button onClick={() => p.pedirDescarga(estudio)} disabled={p.descargando !== ''} className="flex w-full items-center gap-4 rounded-2xl bg-[#003642] px-5 py-5 text-left text-white shadow-lg shadow-[#003642]/30 hover:bg-[#004a5a]">
                              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#4cd6f5] text-[#003642]">{p.descargando ? <Loader2 className="h-5 w-5 animate-spin" /> : <Download className="h-5 w-5" />}</span>
                              <span className="flex-1">
                                <span className={`${titulo.className} block whitespace-nowrap text-base font-semibold`}>Descargar estudio</span>
                                <span className="block text-[13px] text-[#4cd6f5]">Archivo completo</span>
                              </span>
                              <ArrowDown className="h-4 w-4 text-[#4cd6f5]" />
                            </button>
                          </>
                        )}
                        {p.error && <p role="alert" className="text-sm font-semibold text-red-700">{p.error}</p>}
                      </div>
                    </div>
                  </div>
                </div>
              ) : enPerfil ? (
                <div className="escalonado mt-6">
                  <div className="flex items-center justify-between">
                    <h2 className={`${titulo.className} text-[22px] font-semibold`}>Datos del Paciente</h2>
                    <div className="flex gap-3">
                      <button onClick={() => setClave((v) => !v)} aria-expanded={clave} className={boton}><KeyRound className="h-4 w-4" /> Cambiar contraseña</button>
                      <Link href="/contacto" className={boton}><FilePen className="h-4 w-4" /> Solicitar actualización de datos</Link>
                    </div>
                  </div>

                  {clave && (
                    <form onSubmit={p.guardar} className="mt-3 flex items-center justify-end gap-3">
                      {p.aviso && <p role="status" className={`text-sm font-semibold ${p.aviso.ok ? 'text-green-700' : 'text-red-700'}`}>{p.aviso.texto}</p>}
                      <input type="password" aria-label="Nueva contraseña" required minLength={10} autoComplete="new-password" placeholder="Nueva contraseña (mínimo 10)" value={p.nueva} onChange={(e) => p.setNueva(e.target.value)} className="h-[46px] w-80 rounded-full border border-neutral-400 bg-white px-5 text-sm focus:outline-none focus:ring-2 focus:ring-[#005e70]" />
                      <button type="submit" className="h-[46px] rounded-full bg-[#005e70] px-7 text-sm font-bold text-white">Guardar</button>
                    </form>
                  )}

                  <div className="mt-4 grid grid-cols-[1fr_414px] gap-5">
                    <div className={`${tarjeta} p-6`}>
                      <div className="flex items-center gap-3">
                        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#d9f4f8] text-[#005e70]"><User className="h-5 w-5" /></span>
                        <div className="min-w-0">
                          <p className="text-[13px] text-neutral-600">Nombre completo</p>
                          <p className="truncate text-lg font-bold">{perfil.nombre_completo}</p>
                        </div>
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-4">
                        <Dato chico icono={IdCard} nombre="DNI" valor={conPuntos(perfil.dni)} />
                        <Dato chico icono={CalendarCheck} nombre="Paciente desde" valor={perfil.creado_en ? fecha(perfil.creado_en) : '—'} />
                        <Dato chico icono={Phone} nombre="Teléfono" valor={perfil.telefono || 'Sin cargar'} />
                        <Dato chico icono={Mail} nombre="Email" valor={perfil.email_contacto || 'Sin cargar'} />
                      </div>
                    </div>
                    <div className={`${tarjeta} p-6`}>
                      <div className="flex items-center justify-between">
                        <h3 className="text-base font-bold">Atención</h3>
                        <span className="rounded-full bg-[#e6eef0] px-4 py-1.5 text-[13px] text-[#005e70]">Activo</span>
                      </div>
                      <dl className="mt-4 space-y-4">
                        {([[BriefcaseMedical, 'Centro', clinica], [Files, 'Estudios', String(estudios.length)], [MapPin, 'Sede', sede]] as const).map(([I, k, v]) => (
                          <div key={k} className={`${celda} flex items-center justify-between gap-3`}>
                            <dt className="flex items-center gap-2 text-[13px] text-neutral-600"><I aria-hidden className="h-4 w-4 text-[#005e70]" /> {k}</dt>
                            <dd className="truncate text-sm">{v}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="escalonado mt-8">
                  <div className="flex items-end justify-between">
                    <div>
                      <h2 className={`${titulo.className} text-[32px] font-semibold leading-tight`}>Mis Estudios</h2>
                      <p className="text-sm text-neutral-600">Seleccioná un estudio para ver el detalle o descargar el archivo completo.</p>
                    </div>
                    <p className={pastilla}>{pendientes ? `${pendientes} para ver` : `${estudios.length} ${estudios.length === 1 ? 'archivo' : 'archivos'}`}</p>
                  </div>

                  <ul key={pagina} className="escalonado mt-6 grid grid-cols-4 gap-5">
                    {botones.slice(pagina * POR_PAGINA, (pagina + 1) * POR_PAGINA).map(({ nombre, estudio: e }) => (
                      <li key={e?.id ?? nombre}>
                        <button onClick={() => { if (!e) return setVacio(nombre); if (e.estado === 'Completado') marcarVisto(e.id); ir(`estudio-${e.id}`); }} className={`${tarjeta} eleva flex h-[203px] w-full flex-col justify-between p-6 text-left hover:border-[#4cc9e0]`}>
                          <span className="flex w-full items-center justify-between gap-2">
                            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#d9f4f8] text-[#005e70]"><Icono tipo={nombre} className="h-6 w-6" /></span>
                            {e && sinVer(e)
                              ? <span className="latido rounded-full bg-[#005e70] px-3 py-1.5 text-xs font-bold text-white">Para ver</span>
                              : <span className={`${mono.className} truncate rounded-full bg-[#eaf1f2] px-3 py-1.5 text-xs text-[#005e70]`}>{!e ? 'Sin cargar' : e.estado === 'Completado' ? resumen(e) : 'En proceso'}</span>}
                          </span>
                          <span className="w-full">
                            <span className="line-clamp-2 text-lg font-semibold leading-snug">{nombre}</span>
                            <span className="mt-1 flex items-center justify-between text-sm text-neutral-600">{e ? fecha(e.fecha_estudio) : 'Todavía no disponible'} <ArrowRight aria-hidden className="h-4 w-4 text-[#005e70]" /></span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  {vacio && <p role="status" className="aparece mt-4 text-center text-sm text-neutral-700">Todavía no tenés {vacio} cargado. Cuando {clinica} lo suba, lo vas a ver acá.</p>}

                  {paginas > 1 && (
                    <nav aria-label="Más estudios" className="mt-6 flex items-center justify-center gap-4">
                      <button onClick={() => setPagina((n) => n - 1)} disabled={pagina === 0} aria-label="Estudios anteriores" className="flex h-11 w-11 items-center justify-center rounded-full bg-[#005e70] text-white disabled:bg-neutral-300"><ChevronLeft className="h-5 w-5" /></button>
                      <span aria-live="polite" className="text-sm font-bold">{pagina + 1} de {paginas}</span>
                      <button onClick={() => setPagina((n) => n + 1)} disabled={pagina === paginas - 1} aria-label="Ver más estudios" className="flex h-11 w-11 items-center justify-center rounded-full bg-[#005e70] text-white disabled:bg-neutral-300"><ChevronRight className="h-5 w-5" /></button>
                    </nav>
                  )}
                </div>
              )}
            </div>
          </main>

          <div className="flex shrink-0 justify-center bg-[#f9f8f6] py-4">
            <nav aria-label="Portal" className="rounded-full bg-white p-1 shadow-xl">
              <div className="flex items-center gap-10 rounded-full bg-[#0b5a69] p-1.5 text-[13px] font-semibold text-white">
                <button onClick={() => ir('')} aria-current={!enPerfil ? 'page' : undefined} className={`flex h-8 w-[140px] items-center justify-center gap-2 rounded-full ${!enPerfil ? 'bg-[#4cd6f5] text-[#00323d]' : ''}`}><FolderOpen className="h-4 w-4" /> Estudios</button>
                <button onClick={() => ir('perfil')} aria-current={enPerfil ? 'page' : undefined} className={`flex h-8 w-[140px] items-center justify-center gap-2 rounded-full ${enPerfil ? 'bg-[#4cd6f5] text-[#00323d]' : ''}`}><User className="h-4 w-4" /> Mi Perfil</button>
                <button onClick={p.salir} className="flex h-8 w-[100px] items-center justify-center gap-2 rounded-full"><LogOut className="h-4 w-4" /> Salir</button>
              </div>
            </nav>
          </div>
        </div>
      </Escalada>

      {p.visor && <VisorDicom titulo={p.visor.titulo} archivos={p.visor.archivos} onCerrar={p.cerrarVisor} />}
    </>
  );
}
