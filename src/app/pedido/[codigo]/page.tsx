import { Suspense } from "react";
import type { Metadata } from "next";
import { TrackingClient } from "@/components/tracking/TrackingClient";

export const metadata: Metadata = {
  title: "Seguimiento de pedido",
  robots: { index: false, follow: false },
};

export default function PedidoPage({ params }: { params: Promise<{ codigo: string }> }) {
  return (
    <>
      <h1 className="mb-8 text-3xl font-black">Seguimiento de tu pedido</h1>
      {/* Leer el parámetro dentro de Suspense permite que Next muestre el shell mientras llega el código */}
      <Suspense fallback={<p className="py-16 text-center text-white/60">Cargando tu pedido…</p>}>
        <TrackingPage params={params} />
      </Suspense>
    </>
  );
}

async function TrackingPage({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = await params;
  return <TrackingClient code={codigo} />;
}
