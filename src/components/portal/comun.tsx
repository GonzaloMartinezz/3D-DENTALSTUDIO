'use client';

import { useCallback, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { Box, FileText, Scan } from 'lucide-react';
import { cambiarPassword, cerrarSesion } from '@/services/authService';
import { esDicom, sePuedeVer } from '@/lib/constants';
import type { Estudio, EstudioArchivo } from '@/types';

// Lógica y piezas que comparten el portal de celular y el de computadora

// La pantalla abierta va en la dirección (#...), así el botón "atrás" vuelve como se espera
const suscribir = (aviso: () => void) => { window.addEventListener('hashchange', aviso); return () => window.removeEventListener('hashchange', aviso); };
const leerHash = () => window.location.hash.slice(1);
export const ir = (vista: string) => { window.location.hash = vista; };

export const fecha = (valor: string | Date) => {
  const [a, m, d] = new Date(valor).toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }).split('-').map(Number);
  return `${d} ${['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'][m - 1]} ${a}`;
};

export const conPuntos = (dni: string) => (/^\d+$/.test(dni) ? Number(dni).toLocaleString('es-AR') : dni);

/** "ZIP · 18.4 MB" a partir de los archivos del estudio. */
export const resumen = (estudio: Estudio) => {
  const formatos = [...new Set(estudio.archivos.map((a) => (a.nombre.includes('.') ? a.nombre.split('.').pop()!.toUpperCase() : 'DICOM')))].join(' / ');
  const bytes = estudio.archivos.reduce((suma, a) => suma + (a.tamano_bytes ?? 0), 0);
  const peso = bytes >= 1024 ** 3 ? `${(bytes / 1024 ** 3).toFixed(2)} GB` : `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return [formatos, bytes > 0 ? peso : ''].filter(Boolean).join(' · ');
};

export const imagenes = (estudio: Estudio) => estudio.archivos.filter((a) => esDicom(a.nombre));
export const visible = (estudio: Estudio) => estudio.archivos.find((a) => sePuedeVer(a.nombre));

function Muela({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden className={className}>
      <path d="M12 5.5C10.5 4 8.8 3 7 3.4 4.6 4 3.6 6.2 4 9c.3 2 1.2 3 1.6 4.8.5 2.6.8 7.2 2.6 7.2 1.7 0 1.4-5.5 3.8-5.5s2.1 5.5 3.8 5.5c1.8 0 2.1-4.6 2.6-7.2.4-1.8 1.3-2.8 1.6-4.8.4-2.8-.6-5-3-5.6C15.2 3 13.5 4 12 5.5Z" />
    </svg>
  );
}

export function Icono({ tipo, className }: { tipo: string; className?: string }) {
  if (/tomograf|cbct/i.test(tipo)) return <Scan aria-hidden className={className} />;
  if (/escaneo|intraoral/i.test(tipo)) return <Box aria-hidden className={className} />;
  if (/radiograf|panor/i.test(tipo)) return <Muela className={className} />;
  return <FileText aria-hidden className={className} />;
}

export function usePortal(estudios: Estudio[]) {
  const router = useRouter();
  const vista = useSyncExternalStore(suscribir, leerHash, () => '');
  const estudio = estudios.find((e) => `estudio-${e.id}` === vista);
  const enPerfil = vista === 'perfil';

  const [visor, setVisor] = useState<{ titulo: string; archivos: EstudioArchivo[] } | null>(null);
  const cerrarVisor = useCallback(() => setVisor(null), []);
  const [descargando, setDescargando] = useState('');
  const [elegir, setElegir] = useState('');
  const [error, setError] = useState('');
  const [nueva, setNueva] = useState('');
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);

  const descargar = async (archivo: EstudioArchivo) => {
    setDescargando(archivo.id);
    setError('');
    try {
      const res = await fetch(`/api/archivos/${archivo.id}/descarga`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'No se pudo descargar');
      window.location.assign(json.url); // la URL firmada fuerza la descarga y expira en 60 s
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo descargar');
    } finally {
      setDescargando('');
    }
  };

  // Con un solo archivo descarga directo; con varios, muestra la lista
  const pedirDescarga = (e: Estudio) => (e.archivos.length === 1 ? descargar(e.archivos[0]) : setElegir((v) => (v ? '' : e.id)));

  const salir = async () => {
    await cerrarSesion();
    router.replace('/login');
    router.refresh();
  };

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await cambiarPassword(nueva);
    setAviso(error ? { ok: false, texto: error.message } : { ok: true, texto: 'Contraseña actualizada.' });
    if (!error) setNueva('');
  };

  return { estudio, enPerfil, visor, setVisor, cerrarVisor, descargando, elegir, error, descargar, pedirDescarga, salir, guardar, nueva, setNueva, aviso };
}

// Los cuatro botones están siempre, tenga o no el paciente ese estudio cargado
const CATEGORIAS = [
  { nombre: 'Tomografía 3D CBCT', patron: /tomograf|cbct/i },
  { nombre: 'Escaneo Intraoral 3D', patron: /escaneo|intraoral/i },
  { nombre: 'Radiografía Panorámica', patron: /radiograf|panor/i },
  { nombre: 'Plan de Tratamiento', patron: /plan|alineador/i },
];

// El cuarto botón se llama distinto en cada diseño
export const botonesDe = (estudios: Estudio[], plan: string) => {
  const categoria = (e: Estudio) => CATEGORIAS.findIndex((c) => c.patron.test(e.tipo_estudio));
  return [
    ...CATEGORIAS.flatMap<{ nombre: string; estudio: Estudio | null }>((c, i) => {
      const propios = estudios.filter((e) => categoria(e) === i);
      return propios.length ? propios.map((estudio) => ({ nombre: estudio.tipo_estudio, estudio })) : [{ nombre: i === 3 ? plan : c.nombre, estudio: null }];
    }),
    ...estudios.filter((e) => categoria(e) === -1).map((estudio) => ({ nombre: estudio.tipo_estudio, estudio })),
  ];
};

const VISTOS = 'estudios-vistos';
const leerVistos = () => { try { return localStorage.getItem(VISTOS) ?? ''; } catch { return ''; } };
const sinSuscripcion = () => () => {};
export const marcarVisto = (id: string) => {
  const ids = leerVistos().split(',').filter(Boolean);
  if (ids.includes(id)) return;
  try { localStorage.setItem(VISTOS, [...ids, id].join(',')); } catch { /* sin almacenamiento: sigue el aviso */ }
};

/** Estudios listos que el paciente todavía no abrió. */
export function useSinVer(estudios: Estudio[]) {
  // null en el servidor: el aviso aparece recién en el dispositivo
  const vistos = useSyncExternalStore(sinSuscripcion, leerVistos, () => null);
  const sinVer = (e: Estudio) => vistos !== null && e.estado === 'Completado' && !vistos.split(',').includes(e.id);
  return { sinVer, pendientes: estudios.filter(sinVer).length };
}
