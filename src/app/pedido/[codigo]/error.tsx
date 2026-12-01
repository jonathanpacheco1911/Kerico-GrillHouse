"use client";

import { useEffect } from "react";

export default function PedidoError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error("Error en /pedido", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <h2 className="text-xl font-semibold">No pudimos mostrar tu pedido</h2>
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
