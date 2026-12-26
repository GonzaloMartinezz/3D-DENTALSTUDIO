import type { Metadata } from 'next';
import { Encabezado, Pie, figtree } from '@/components/sitio/Sitio';

export const metadata: Metadata = { title: 'Preguntas frecuentes | Studio Dental' };

const PREGUNTAS = [
  [
    "¿Cómo ingreso a ver mis estudios?",
    "En Inicio, escribí tu DNI como usuario y también como contraseña."
  ],
  [
    "Olvidé mi contraseña. ¿Qué hago?",
    "Pedí en recepción que la restablezcan: vuelve a ser tu DNI."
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
  ]
];

export default function PreguntasPage() {
  return (
    <div className={`${figtree.className} flex min-h-screen w-full flex-col bg-neutral-950 text-white`}>
      <Encabezado />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10">
        <h1 className="text-3xl font-semibold sm:text-4xl">Preguntas frecuentes</h1>
        <div className="mt-6 space-y-3">
          {PREGUNTAS.map(([pregunta, respuesta]) => (
            <details key={pregunta} className="group rounded-2xl border border-white/10 bg-neutral-900 px-5 py-4 open:border-[#1EC0E0]">
              <summary className="cursor-pointer list-none font-semibold marker:hidden">{pregunta}</summary>
              <p className="mt-3 text-sm leading-relaxed text-white/70">{respuesta}</p>
            </details>
          ))}
        </div>
      </main>
      <Pie />
    </div>
  );
}
