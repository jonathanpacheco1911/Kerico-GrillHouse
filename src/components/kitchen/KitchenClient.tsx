"use client";

import { useCallback, useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import type { KitchenListResponse, KitchenOrderView } from "@/lib/order-types";
import { actionLabel, nextActions, type OrderStatus } from "@/lib/order-status";

const TOKEN_KEY = "kerico-cocina-token";
const POLL_MS = 10000;

const COLUMNS: { status: OrderStatus; label: string }[] = [
  { status: "pending", label: "Nuevos" },
  { status: "preparing", label: "En preparación" },
  { status: "ready", label: "Listos" },
  { status: "out_for_delivery", label: "En camino" },
];

// La clave se guarda en sessionStorage: sobrevive a recargas, pero no a cerrar la pestaña.
const tokenListeners = new Set<() => void>();

function subscribeToken(callback: () => void) {
  tokenListeners.add(callback);
  return () => tokenListeners.delete(callback);
}

function readToken(): string {
  try {
    return window.sessionStorage.getItem(TOKEN_KEY) ?? "";
  } catch {
    return "";
  }
}

function writeToken(value: string) {
  try {
    if (value) window.sessionStorage.setItem(TOKEN_KEY, value);
    else window.sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // Sin almacenamiento, la clave se pedirá de nuevo al recargar.
  }
  tokenListeners.forEach((notify) => notify());
}

function getServerToken() {
  return "";
}

export function KitchenClient() {
  const token = useSyncExternalStore(subscribeToken, readToken, getServerToken);

  if (!token) return <KitchenLogin />;
  return <KitchenBoard token={token} />;
}

function KitchenLogin() {
  const [value, setValue] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (value.trim()) writeToken(value.trim());
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-sm space-y-4 py-16">
      <label htmlFor="kitchen-token" className="block text-sm font-medium text-white/80">
        Clave de cocina
      </label>
      <input
        id="kitchen-token"
        type="password"
        autoComplete="off"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-white focus:border-orange-400 focus:outline-none"
      />
      <button type="submit" className="w-full rounded-full bg-orange-500 py-2.5 font-semibold text-white">
        Entrar
      </button>
    </form>
  );
}

function KitchenBoard({ token }: { token: string }) {
  const [orders, setOrders] = useState<KitchenOrderView[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Carga la lista de pedidos activos y la vuelve a cargar cada 10 s.
  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch("/api/kitchen/orders", {
          headers: { "x-kitchen-token": token },
          cache: "no-store",
        });
        if (cancelled) return;
        if (res.status === 401) {
          writeToken("");
          return;
        }
        if (!res.ok) throw new Error("No se pudieron cargar los pedidos.");
        const data = (await res.json()) as KitchenListResponse;
        if (cancelled) return;
        setOrders(data.orders);
        setUpdatedAt(new Date());
        setError(null);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Error inesperado");
      }
    }

    load();
    const interval = setInterval(load, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [token, reloadKey]);

  const changeStatus = useCallback(
    async (order: KitchenOrderView, to: OrderStatus) => {
      if (to === "cancelled" && !window.confirm(`¿Cancelar el pedido de ${order.customerName}?`)) return;

      setBusyId(order.id);
      try {
        const res = await fetch(`/api/kitchen/orders/${order.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json", "x-kitchen-token": token },
          body: JSON.stringify({ status: to }),
        });
        if (res.status === 401) {
          writeToken("");
          return;
        }
        if (!res.ok) {
          const data = await res.json().catch(() => null);
          setError(data?.error ?? "No se pudo cambiar el estado.");
        }
      } catch {
        setError("Sin conexión. Intenta de nuevo.");
      } finally {
        setBusyId(null);
        setReloadKey((n) => n + 1);
      }
    },
    [token],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-white/50">
          {updatedAt
            ? `Actualizado ${updatedAt.toLocaleTimeString("es-SV", { hour: "2-digit", minute: "2-digit" })}`
            : "Cargando pedidos…"}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setReloadKey((n) => n + 1)}
            className="rounded-full border border-white/20 px-4 py-1.5 text-sm"
          >
            Actualizar
          </button>
          <button
            type="button"
            onClick={() => writeToken("")}
            className="rounded-full border border-white/20 px-4 py-1.5 text-sm text-white/60"
          >
            Salir
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-200">
          {error}
        </p>
      )}

      {!orders ? (
        <div className="grid gap-4 md:grid-cols-4" aria-busy="true">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl bg-white/5" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-4">
          {COLUMNS.map((column) => {
            const inColumn = orders.filter((o) => o.status === column.status);
            return (
              <section key={column.status} className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                <h2 className="mb-3 flex items-center justify-between text-sm font-semibold text-white/80">
                  {column.label}
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs">{inColumn.length}</span>
                </h2>
                <div className="space-y-3">
                  {inColumn.length === 0 && <p className="py-6 text-center text-xs text-white/30">Sin pedidos</p>}
                  {inColumn.map((order) => (
                    <OrderCard
                      key={order.id}
                      order={order}
                      busy={busyId === order.id}
                      onChange={(to) => changeStatus(order, to)}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

function OrderCard({
  order,
  busy,
  onChange,
}: {
  order: KitchenOrderView;
  busy: boolean;
  onChange: (to: OrderStatus) => void;
}) {
  const actions = nextActions(order.status, order.type);
  const time = new Date(order.createdAt).toLocaleTimeString("es-SV", { hour: "2-digit", minute: "2-digit" });

  return (
    <article className="rounded-xl border border-white/10 bg-neutral-900 p-3 text-sm">
      <header className="flex items-center justify-between">
        <span className="font-semibold">{order.customerName}</span>
        <span className="text-xs text-white/50">{time}</span>
      </header>
      <p className="mt-1 text-xs text-white/50">
        {order.type === "delivery" ? `Domicilio · ${order.coloniaName ?? ""}` : "Recoger en local"}
      </p>
      {order.reference && <p className="mt-1 text-xs text-amber-200/80">Ref: {order.reference}</p>}

      <ul className="mt-2 space-y-1">
        {order.items.map((item, i) => (
          <li key={i}>
            <span className="font-medium">
              {item.quantity} × {item.name}
            </span>
            {item.labels.length > 0 && <span className="block text-xs text-white/50">{item.labels.join(" · ")}</span>}
          </li>
        ))}
      </ul>

      <p className="mt-2 font-mono text-[10px] text-white/30">{order.trackingCode.slice(0, 8)}</p>

      {actions.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {actions.map((to) => (
            <button
              key={to}
              type="button"
              disabled={busy}
              onClick={() => onChange(to)}
              className={`rounded-full px-3 py-1 text-xs font-semibold disabled:opacity-50 ${
                to === "cancelled" ? "border border-red-400/50 text-red-300" : "bg-orange-500 text-white"
              }`}
            >
              {actionLabel(to, order.type)}
            </button>
          ))}
        </div>
      )}
    </article>
  );
}
