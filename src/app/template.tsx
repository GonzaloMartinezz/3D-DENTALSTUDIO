import { ViewTransition } from 'react';

// Se vuelve a montar en cada página: ahí ocurre el efecto de cambio de una a otra
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="pagina-entra" exit="pagina-sale" default="none">
      <div className="flex w-full flex-1 flex-col">{children}</div>
    </ViewTransition>
  );
}
