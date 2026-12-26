import { createClient } from '@/lib/supabase/client';
import { identificadorAEmail } from '@/lib/constants';

/** Inicia sesión con DNI (pacientes) o email (administradores). */
export async function iniciarSesion(identificador: string, password: string) {
  const supabase = createClient();
  return supabase.auth.signInWithPassword({ email: identificadorAEmail(identificador), password });
}

export async function cerrarSesion() {
  const supabase = createClient();
  return supabase.auth.signOut();
}
