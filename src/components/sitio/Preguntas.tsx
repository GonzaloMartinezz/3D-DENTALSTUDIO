'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

const PREGUNTAS = [
  [
    "¿Cómo ingreso a ver mis estudios?",
    "Tocá Iniciar Sesión en la portada y escribí tu DNI como usuario y también como contraseña."
  ],
  [
    "No puedo entrar. ¿Qué hago?",
    "Revisá que el DNI esté bien escrito como usuario y contraseña. Si sigue sin entrar, pedí ayuda en recepción."
  ],
  [
    "¿Cómo descargo mi estudio?",
    "Al ingresar, buscá el estudio y tocá el botón con el nombre del archivo. Funciona en el celular y en la computadora."
  ],
  [
    "¿Puedo ver las imágenes sin descargarlas?",
    "Sí. En los estudios DICOM aparece el botón \"Ver imágenes\", para agrandarlas y ajustar brillo y contraste."
  ],
  [
    "¿Con qué abro un archivo DICOM descargado?",
    "Con un programa o aplicación de visor DICOM. Si es un archivo .zip, primero descomprimilo."
  ],
  [
    "¿Puedo enviárselo a mi odontólogo?",
    "Sí. Descargalo y compartilo con el profesional que elijas."
  ],
  [
    "¿Por cuánto tiempo está disponible mi estudio?",
    "Tres meses desde que se sube. Descargalo y guardalo antes, porque después se borra del portal."
  ],
  [
    "No aparece mi estudio",
    "Puede que todavía se esté procesando. Si pasa el tiempo y no lo ves, consultá en la clínica."
  ],
  [
    "¿Tengo que registrarme?",
    "No. La clínica crea tu acceso: tu usuario y tu contraseña son tu número de DNI."
  ],
  [
    "¿Puedo entrar desde el celular?",
    "Sí. Funciona en el celular, la tablet y la computadora."
  ]
];

const POR_PAGINA = 5;
const flecha = 'flex h-12 w-12 items-center justify-center rounded-full bg-[#005e70] text-white hover:bg-neutral-900 disabled:bg-neutral-300';

export default function Preguntas() {
  const [pagina, setPagina] = useState(0);
  const total = Math.ceil(PREGUNTAS.length / POR_PAGINA);

  return (
    <div className="mt-4 w-full max-w-xl">
      <div className="escalonado space-y-2" key={pagina}>
        {PREGUNTAS.slice(pagina * POR_PAGINA, (pagina + 1) * POR_PAGINA).map(([pregunta, respuesta]) => (
          <details key={pregunta} name="pregunta" className="group rounded-3xl border border-neutral-300 bg-white px-5 py-3 open:border-[#005e70]">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-bold marker:hidden [&::-webkit-details-marker]:hidden">
              {pregunta}
              <ChevronDown aria-hidden className="h-5 w-5 shrink-0 text-[#005e70] group-open:rotate-180" />
            </summary>
            <p className="mt-2 text-sm leading-relaxed text-neutral-700">{respuesta}</p>
          </details>
        ))}
      </div>

      <nav aria-label="Más preguntas" className="mt-4 flex items-center justify-center gap-4">
        <button type="button" onClick={() => setPagina((n) => n - 1)} disabled={pagina === 0} aria-label="Preguntas anteriores" className={flecha}>
          <ChevronUp className="h-6 w-6" />
        </button>
        <span aria-live="polite" className="text-sm font-bold text-neutral-700">{pagina + 1} de {total}</span>
        <button type="button" onClick={() => setPagina((n) => n + 1)} disabled={pagina === total - 1} aria-label="Ver más preguntas" className={flecha}>
          <ChevronDown className="h-6 w-6" />
        </button>
      </nav>
    </div>
  );
}
