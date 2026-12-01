"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { TrackingResponse, TrackingView } from "@/lib/order-types";
import { isFinal, statusLabel, timelineFor } from "@/lib/order-status";
import { formatCents } from "@/lib/money";

const POLL_MS = 15000;

export function TrackingClient({ code }: { code: string }) {
  const [order, setOrder] = useState<TrackingView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // Consulta el estado y se vuelve a consultar cada 15 s hasta que el pedido quede entregado o cancelado.
  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const controller = new AbortController();

    async function load() {
      try {
        const res = await fetch(`/api/orders/${encodeURIComponent(code)}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (cancelled) return;
        if (res.status === 404) {
          setNotFound(true);
          return;
        }
        if (!res.ok) throw new Error("No pudimos actualizar tu pedido. Reintentando…");

        const data = (await res.json()) as TrackingResponse;
        if (cancelled) return;
        setOrder(data.order);
        setError(null);
        if (!isFinal(data.order.status)) timer = setTimeout(load, POLL_MS);
      } catch (err) {
        if (cancelled || (err instanceof DOMException && err.name === "AbortError")) return;
        setError(err instanceof Error ? err.message : "Error inesperado");
        timer = setTimeout(load, POLL_MS);
      }
    }

    load();
    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(timer);
    };
  }, [code, attempt]);

  if (notFound) {
    return (
      <div className="py-16 text-center">
        <h2 className="text-xl font-semibold">No encontramos este pedido</h2>
        <p className="mt-2 text-white/60">Revisa que el código esté completo.</p>
        <Link href="/menu" className="mt-6 inline-block font-semibold text-orange-400 underline">
          Ir al menú
        </Link>
      </div>
    );
  }

  if (!order) {
    if (error) {
      return (
        <div className="py-16 text-center">
          <p className="text-white/70">{error}</p>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setAttempt((n) => n + 1);
            }}
            className="mt-4 rounded-full bg-orange-500 px-5 py-2 font-semibold text-white"
          >
            Reintentar
          </button>
        </div>
      );
    }
    return <p className="py-16 text-center text-white/60" aria-busy="true">Cargando tu pedido…</p>;
  }

  const steps = timelineFor(order.type);
  const currentIndex = steps.findIndex((s) => s.status === order.status);
  const cancelled = order.status === "cancelled";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <section className="rounded-2xl border border-white/10 bg-white/5 p-6">
        <p className="text-sm text-white/50">Código de seguimiento</p>
        <p className="break-all font-mono text-sm">{order.trackingCode}</p>
        <p className="mt-4 text-sm text-white/60">
          {order.customerName} · {order.type === "delivery" ? "Domicilio" : "Recoger en local"}
          {order.coloniaName && ` · ${order.coloniaName}`}
        </p>
      </section>

      {cancelled ? (
        <p role="status" className="rounded-2xl border border-red-400/40 bg-red-500/10 p-6 text-red-200">
          Tu pedido fue cancelado. Si tienes dudas, escríbenos por WhatsApp.
        </p>
      ) : (
        <section className="rounded-2xl border border-white/10 bg-white/5 p-6">
          <h2 className="text-lg font-semibold">Estado: {statusLabel(order.status, order.type)}</h2>
          <ol className="mt-6 space-y-4">
            {steps.map((step, i) => {
              const done = i <= currentIndex;
              return (
                <li key={step.status} className="flex items-center gap-3">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                      done ? "bg-orange-500 text-white" : "bg-white/10 text-white/40"
                    }`}
                  >
                    {i + 1}
                  </span>
                  <span className={done ? "text-white" : "text-white/40"}>{step.label}</span>
                </li>
              );
            })}
          </ol>
          {order.type === "delivery" && order.etaMinutes && (
            <p className="mt-6 text-sm text-white/60">
              Tiempo estimado de entrega: {order.etaMinutes.min} a {order.etaMinutes.max} min
            </p>
          )}
        </section>
      )}

      <section className="rounded-2xl border border-white/10 bg-white/5 p-6">
        <h2 className="mb-3 text-lg font-semibold">Tu pedido</h2>
        <ul className="space-y-2 text-sm">
          {order.items.map((item, i) => (
            <li key={i}>
              <span className="font-medium">
                {item.quantity} × {item.name}
              </span>
              {item.labels.length > 0 && <span className="text-white/50"> · {item.labels.join(" · ")}</span>}
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-1 border-t border-white/10 pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-white/60">Productos</dt>
            <dd>{formatCents(order.subtotalCents)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-white/60">Envío</dt>
            <dd>{order.type === "delivery" ? formatCents(order.deliveryFeeCents) : "Sin envío"}</dd>
          </div>
          <div className="flex justify-between text-base font-bold">
            <dt>Total</dt>
            <dd className="text-orange-400">{formatCents(order.totalCents)}</dd>
          </div>
        </dl>
      </section>

      {!isFinal(order.status) && (
        <p className="text-center text-xs text-white/40">Esta página se actualiza sola.</p>
      )}
    </div>
  );
}
