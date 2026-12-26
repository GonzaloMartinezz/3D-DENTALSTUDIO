'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FileBox, LayoutDashboard, Plus, Send, Settings, UserPlus, Users } from 'lucide-react';
import { Logo, texto } from '@/components/movil/Base';

// El orden de celular (Resumen, Pacientes, Enviar…) difiere del de la web (Resumen, Enviar, Pacientes…)
const SECCIONES = [
  { href: '/admin', nombre: 'Resumen', corto: 'Resumen', icono: LayoutDashboard, exacto: true, orden: 'lg:order-1' },
  { href: '/admin/pacientes', nombre: 'Pacientes', corto: 'Pacientes', icono: Users, orden: 'lg:order-3' },
  { href: '/admin/portal', nombre: 'Enviar estudio', corto: 'Enviar', icono: Send, orden: 'lg:order-2' },
  { href: '/admin/estudios', nombre: 'Estudios', corto: 'Estudios', icono: FileBox, orden: 'lg:order-4' },
  { href: '/admin/configuracion', nombre: 'Configuración', corto: 'Config.', icono: Settings, orden: 'lg:order-5' },
];

// Botón de la cabecera en celular, según la sección
const ACCION: Record<string, { href: string; texto: string; icono: typeof Plus }> = {
  '/admin': { href: '/admin/portal', texto: 'Enviar', icono: Plus },
  '/admin/pacientes': { href: '/admin/pacientes?nuevo=1', texto: 'Nuevo', icono: UserPlus },
  '/admin/estudios': { href: '/admin/portal', texto: 'Nuevo', icono: Plus },
};

export default function AdminShell({ nombre, children }: { nombre: string; clinica: string; children: React.ReactNode }) {
  const pathname = usePathname();

  const activa = (href: string, exacto?: boolean) => (exacto ? pathname === href : pathname.startsWith(href));
  const seccion = SECCIONES.find((s) => activa(s.href, s.exacto));
  const accion = ACCION[pathname];

  return (
    <div className={`${texto.className} flex min-h-dvh w-full flex-col bg-[#002b36] text-brand-dark lg:bg-[#f4f8f9]`}>
      {/* Cabecera en celular */}
      <header className="flex items-center gap-2.5 px-4 pb-5 pt-6 text-white lg:hidden">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Logo className="shrink-0 text-[21px]" />
          <p className="min-w-0 border-l border-white/20 pl-3 text-sm leading-tight text-[#a8d5de]">Admin<br /><span className="font-bold text-white">{seccion?.nombre ?? 'Panel'}</span></p>
        </div>
        {accion ? (
          <Link href={accion.href} className="flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-[#4cd6f5] px-4 text-sm font-bold text-[#002b36] active:scale-95">
            <accion.icono className="h-4 w-4" aria-hidden /> {accion.texto}
          </Link>
        ) : (
          <div id="admin-accion" className="shrink-0" />
        )}
      </header>

      {/* Barra superior en la web: en una fila desde 1280 px; más angosta, el menú pasa abajo */}
      <header className="sticky top-0 z-30 hidden bg-[linear-gradient(100deg,#002b36,#00485a_45%,#006d82)] text-white shadow-md lg:block">
        <div className="mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-x-6 gap-y-3 px-8 py-4 2xl:px-10">
          <Link href="/admin" aria-label="3D Dental Studio, ir al resumen" className="flex shrink-0 items-center gap-4">
            <Logo className="text-[27px]" />
            <span className="border-l border-white/25 pl-4 text-sm leading-snug text-[#a8d5de]">Panel de<br />Administración</span>
          </Link>
          <nav aria-label="Secciones del panel" className="order-3 w-full xl:order-none xl:w-auto">
            <ul className="mx-auto flex w-max items-center gap-1.5 rounded-full border border-white/15 bg-white/5 p-1.5 2xl:gap-3">
              {SECCIONES.map(({ href, nombre: n, icono: Icono, exacto, orden }) => (
                <li key={href} className={orden}>
                  <Link href={href} aria-current={activa(href, exacto) ? 'page' : undefined}
                    className={`flex h-11 items-center gap-2 whitespace-nowrap rounded-full px-3.5 text-[15px] font-bold transition-colors 2xl:px-5 ${activa(href, exacto) ? 'bg-[#4cd6f5] text-[#002b36] shadow-[0_6px_18px_rgba(76,214,245,0.35)]' : 'text-white hover:bg-white/10'}`}>
                    <Icono className="h-4 w-4" aria-hidden /> {n}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          {/* En la propia pantalla de envío se recarga para empezar de cero */}
          <a href="/admin/portal" title={`Sesión de ${nombre}`} className="flex h-12 shrink-0 items-center gap-2 rounded-full bg-[#4cd6f5] px-6 text-[15px] font-bold text-[#002b36] hover:bg-[#6fe0f9]">
            <Plus className="h-4 w-4" aria-hidden /> Nuevo envío
          </a>
        </div>
      </header>

      {/* Contenido: deja lugar a la barra inferior en celulares */}
      <main className="flex-1 rounded-t-[32px] bg-[linear-gradient(180deg,#f4f9f9,#e6f5fa)] lg:rounded-none lg:bg-[linear-gradient(180deg,#f4f8f9,#eaf8fb)]">
        <div key={pathname} className="aparece mx-auto max-w-2xl space-y-5 px-5 pb-32 pt-6 sm:px-6 lg:max-w-[1680px] lg:space-y-7 lg:px-8 lg:pb-12 lg:pt-10 2xl:px-10">{children}</div>
      </main>

      <nav aria-label="Secciones del panel" className="fixed inset-x-0 bottom-0 z-30 border-t border-[#cfe3e8] bg-white px-3 pb-[calc(env(safe-area-inset-bottom)+0.6rem)] pt-2.5 lg:hidden">
        <ul className="mx-auto grid max-w-lg grid-cols-5 rounded-3xl bg-[linear-gradient(90deg,#003642,#005d70)] p-1.5">
          {SECCIONES.map(({ href, corto, icono: Icono, exacto }) => (
            <li key={href}>
              <Link href={href} aria-current={activa(href, exacto) ? 'page' : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-xs font-bold transition-colors ${activa(href, exacto) ? 'bg-[#4cd6f5] text-[#002b36]' : 'text-white'}`}>
                <Icono className="h-5 w-5" aria-hidden />
                {corto}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
