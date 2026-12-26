'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Figtree } from 'next/font/google';
import { iniciarSesion } from '@/services/authService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Eye, EyeOff, Lock, User } from 'lucide-react';

const figtree = Figtree({ subsets: ['latin'] });

function LoginForm() {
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

    const { error } = await iniciarSesion(identificador, password);
    if (error) {
      setError('DNI o contraseña incorrectos.');
      setCargando(false);
      return;
    }
    router.replace('/paciente'); // /paciente deriva a /admin si el usuario es administrador
    router.refresh();
  };

  const campo = 'h-14 rounded-xl border-0 bg-white pl-12 text-base font-medium text-neutral-900 focus-visible:ring-2 focus-visible:ring-[#1EC0E0]';

  return (
    <div className={`${figtree.className} flex min-h-screen w-full flex-col bg-white text-neutral-900`}>
      <header className="flex items-center justify-between gap-4 px-5 py-4 sm:px-10">
        <Image src="/logo-studio-dental.webp" alt="Studio Dental Carcara y Martinez" width={2000} height={1300} priority className="h-16 w-auto sm:h-20" />
        <Link href="/" className="rounded-full border border-neutral-300 px-4 py-2 text-sm font-semibold transition-colors hover:border-neutral-900">
          ← Inicio
        </Link>
      </header>

      <main className="relative flex flex-1 items-center overflow-hidden bg-neutral-950 px-5 py-10 text-white sm:px-10">
        <div aria-hidden className="absolute -right-24 -top-24 h-72 w-72 bg-[#1EC0E0]/90 lg:h-[26rem] lg:w-[26rem]" />
        <div aria-hidden className="absolute bottom-10 left-0 hidden h-px w-1/2 bg-white/25 lg:block" />

        <div className="relative mx-auto grid w-full max-w-5xl grid-cols-1 items-center gap-10 lg:grid-cols-2">
          <div className="hidden lg:block">
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#1EC0E0]">Entrega digital</p>
            <h1 className="mt-4 text-6xl font-light leading-[1.05] tracking-tight">Tus estudios,<br />siempre a mano.</h1>
            <p className="mt-5 max-w-sm text-lg text-white/70">Mirá y descargá tus radiografías y tomografías desde el celular o la computadora.</p>
          </div>

          <form onSubmit={handleLogin} className="w-full max-w-md justify-self-center rounded-3xl border border-white/10 bg-neutral-900 p-6 shadow-2xl sm:p-8">
            <h2 className="text-2xl font-semibold">Portal de pacientes</h2>
            <p className="mb-6 mt-1 text-sm text-white/60">Ingresá con tu DNI y tu contraseña.</p>

            {error && <p role="alert" className="mb-4 rounded-xl bg-red-500/15 px-4 py-3 text-sm font-semibold text-red-300">{error}</p>}

            <div className="space-y-3">
              <div className="relative">
                <User aria-hidden className="absolute left-4 top-[1.125rem] z-10 h-5 w-5 text-neutral-400" />
                <Input required aria-label="DNI" autoComplete="username" autoCapitalize="none" placeholder="DNI" value={identificador} onChange={(e) => setIdentificador(e.target.value)} className={campo} />
              </div>
              <div className="relative">
                <Lock aria-hidden className="absolute left-4 top-[1.125rem] z-10 h-5 w-5 text-neutral-400" />
                <Input required aria-label="Contraseña" type={verPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Contraseña" value={password} onChange={(e) => setPassword(e.target.value)} className={campo + ' pr-12'} />
                <button type="button" onClick={() => setVerPassword((v) => !v)} aria-label={verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} className="absolute right-2 top-2 flex h-10 w-10 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100">
                  {verPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <Button type="submit" disabled={cargando} className="mt-5 h-14 w-full rounded-xl bg-[#1EC0E0] text-base font-bold text-neutral-950 hover:bg-white">
              {cargando ? 'Ingresando…' : 'Ingresar'}
            </Button>

            <p className="mt-4 text-center text-xs text-white/50">¿Olvidaste tu contraseña? Pedí una nueva en recepción.</p>
          </form>
        </div>
      </main>

      <footer className="flex flex-col items-center justify-between gap-1 px-5 py-4 text-xs text-neutral-500 sm:flex-row sm:px-10">
        <span>Rondeau 827 · San Miguel de Tucumán</span>
        <span>Studio Dental · Carcara &amp; Martinez</span>
      </footer>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
