'use client';

import { Suspense, useId, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import Marco, { Bienvenida, boton } from '@/components/sitio/Marco';
import { Logo, Manija, texto, titulo } from '@/components/movil/Base';
import { iniciarSesion } from '@/services/authService';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, User } from 'lucide-react';
import { normalizarDni } from '@/lib/constants';

function LoginForm({ movil = false }: { movil?: boolean }) {
  const id = useId(); // el formulario está dos veces (celular y computadora)
  const router = useRouter();
  const sinPerfil = useSearchParams().get('error') === 'sin-perfil';
  const [identificador, setIdentificador] = useState('');
  const [password, setPassword] = useState('');
  const [cargando, setCargando] = useState(false);
  const [verPassword, setVerPassword] = useState(false);
  const [error, setError] = useState(sinPerfil ? 'Tu cuenta no tiene un perfil asociado. Contactá a la clínica.' : '');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setCargando(true);
    setError('');

    // La contraseña es el DNI: se acepta también escrito con puntos
    const clave = normalizarDni(password) === normalizarDni(identificador) ? normalizarDni(password) : password;
    const { error } = await iniciarSesion(identificador, clave);
    if (error) {
      setError('DNI o contraseña incorrectos.');
      setCargando(false);
      return;
    }
    router.replace('/paciente'); // /paciente deriva a /admin si el usuario es administrador
    router.refresh();
  };

  const campo = `w-full rounded-full border bg-white text-neutral-900 focus:outline-none focus:ring-2 focus:ring-[#005e70] ${movil ? 'h-[52px] border-[#6f797c] pl-11 pr-5 text-base placeholder:text-[#8a9497]' : 'h-[50px] border-neutral-500 pl-12 pr-5 text-base placeholder:text-neutral-500'}`;
  const icono = `pointer-events-none absolute top-1/2 -translate-y-1/2 ${movil ? 'left-4 h-4 w-4 text-[#005e70]' : 'left-5 h-4 w-4 text-neutral-600'}`;
  const etiqueta = movil ? 'text-xs font-medium' : 'text-xs font-bold';

  return (
    <form onSubmit={handleLogin} className={`escalonado ${movil ? 'mt-1.5 w-full' : 'mt-6 w-full max-w-[384px]'}`}>
      {error && <p role="alert" className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p>}

      <label htmlFor={`${id}dni`} className={etiqueta}>Usuario (DNI)</label>
      <div className={`relative mt-1 ${movil ? 'mb-2' : 'mb-3'}`}>
        <User aria-hidden className={icono} />
        <input id={`${id}dni`} required autoComplete="username" autoCapitalize="none" placeholder="Ej. 36.482.910" value={identificador} onChange={(e) => setIdentificador(e.target.value)} className={campo} />
      </div>

      <label htmlFor={`${id}clave`} className={etiqueta}>Contraseña</label>
      <div className="relative mt-1">
        <Lock aria-hidden className={icono} />
        <input id={`${id}clave`} required type={verPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Tu número de DNI" value={password} onChange={(e) => setPassword(e.target.value)} className={campo + ' pr-16'} />
        <button type="button" onClick={() => setVerPassword((v) => !v)} aria-label={verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-neutral-700 hover:bg-neutral-100">
          {verPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
        </button>
      </div>

      <button type="submit" disabled={cargando} className={`flex w-full items-center justify-center gap-3 rounded-full disabled:opacity-60 ${boton} ${movil ? 'mt-6 h-[52px] !text-sm' : 'mt-4 h-[53px]'}`}>
        {cargando ? 'Ingresando…' : <>Ingresar <ArrowRight className="h-5 w-5" aria-hidden /></>}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <>
      {/* Celular */}
      <div className={`${texto.className} flex h-dvh w-full flex-col overflow-hidden bg-[linear-gradient(180deg,#003642_0%,#005e70_70%)] text-neutral-900 lg:hidden`}>
        <div className="relative flex min-h-0 flex-1 items-center justify-center pt-12">
          <Link href="/" aria-label="Volver al inicio" className="absolute left-5 top-6 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/20 text-white">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <Logo className="text-[58px] [@media(max-height:800px)]:text-[40px] [@media(max-height:620px)]:hidden" />
        </div>
        <div className="sube max-h-full shrink-0 overflow-y-auto rounded-t-[32px] bg-[linear-gradient(180deg,#ecefee,#eef6f6)] px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 shadow-[0_-12px_32px_rgba(0,30,40,0.25)]">
          <Manija />
          <h1 className={`${titulo.className} mt-1 text-2xl font-semibold`}>Iniciar Sesión</h1>
          <Suspense>
            <LoginForm movil />
          </Suspense>
          <p className="mt-[68px] border-t border-neutral-300 pt-3 text-center text-sm text-neutral-600 [@media(max-height:800px)]:mt-6">Rondeau 827 · San Miguel de Tucumán</p>
        </div>
      </div>

      {/* Computadora */}
      <div className="hidden w-full lg:block">
        <Marco logoGrande>
          <Bienvenida />
          <Suspense>
            <LoginForm />
          </Suspense>
        </Marco>
      </div>
    </>
  );
}
