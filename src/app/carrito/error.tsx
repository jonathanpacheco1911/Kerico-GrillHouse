"use client";

import { useEffect } from "react";

export default function CarritoError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error("Error en /carrito", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <h2 className="text-xl font-semibold">No pudimos mostrar tu carrito</h2>
      <p className="mt-2 text-white/60">Tu carrito sigue guardado en este navegador.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-6 rounded-full bg-orange-500 px-5 py-2 font-semibold text-white"
      >
        Reintentar
      </button>
    </div>
  );
}
