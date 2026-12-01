"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useCart } from "@/components/providers/CartProvider";
import {
  buildOrderRequest,
  deliveryFeeFor,
  MAX_NAME_LENGTH,
  MAX_REFERENCE_LENGTH,
  validateCheckout,
  type CheckoutErrors,
  type CheckoutForm,
} from "@/lib/checkout";
import type { ColoniaView, ColoniasResponse } from "@/lib/colonia-types";
import type { CreateOrderResponse } from "@/lib/order-types";
import { formatCents } from "@/lib/money";
import { buildOrderMessage, buildWhatsAppUrl } from "@/lib/whatsapp";
import { restaurant } from "@/lib/data/seed";

const inputClass =
  "w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-white placeholder:text-white/30 focus:border-orange-400 focus:outline-none aria-[invalid=true]:border-red-400";

export function CheckoutClient() {
  const { lines, subtotalCents, clear } = useCart();

  const [form, setForm] = useState<CheckoutForm>({
    type: "delivery",
    customerName: "",
    coloniaId: null,
    reference: "",
  });
  const [colonias, setColonias] = useState<ColoniaView[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<CreateOrderResponse | null>(null);

  // Cargar las colonias con su tarifa. Se vuelve a intentar al pulsar "Reintentar".
  useEffect(() => {
    const controller = new AbortController();

    fetch("/api/colonias", { signal: controller.signal, cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error("No pudimos cargar las colonias. Intenta de nuevo.");
        return (await res.json()) as ColoniasResponse;
      })
      .then((data) => setColonias(data.colonias))
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setLoadError(err instanceof Error ? err.message : "Error inesperado");
      });

    return () => controller.abort();
  }, [attempt]);

  function retryColonias() {
    setLoadError(null);
    setColonias(null);
    setAttempt((n) => n + 1);
  }

  function update<K extends keyof CheckoutForm>(key: K, value: CheckoutForm[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);

    const found = validateCheckout(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildOrderRequest(form, lines)),
      });
      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setSubmitError(data?.error ?? "No se pudo crear el pedido. Intenta de nuevo.");
        return;
      }

      setResult(data as CreateOrderResponse);
      clear();
    } catch {
      setSubmitError("Sin conexión. Revisa tu internet e intenta de nuevo.");
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <section className="mx-auto max-w-lg rounded-2xl border border-white/10 bg-white/5 p-8 text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-orange-400">Pedido recibido</p>
        <h2 className="mt-2 text-2xl font-bold">¡Gracias, {form.customerName.trim()}!</h2>
        <p className="mt-4 text-white/70">Tu código de seguimiento es:</p>
        <p className="mt-1 break-all rounded-lg bg-black/40 px-4 py-3 font-mono text-sm text-white">
          {result.trackingCode}
        </p>
        <p className="mt-4 text-white/70">
          Total: <span className="font-bold text-orange-400">{formatCents(result.totalCents)}</span>
        </p>
        <p className="mt-2 text-sm text-white/50">Guarda este código para dar seguimiento a tu pedido.</p>
        <a
          href={buildWhatsAppUrl(
            restaurant.whatsappNumber,
            buildOrderMessage({
              trackingCode: result.trackingCode,
              customerName: form.customerName.trim(),
              type: form.type,
              coloniaName: colonias?.find((c) => c.id === form.coloniaId)?.name ?? null,
              totalCents: result.totalCents,
              trackingUrl: `${window.location.origin}/pedido/${result.trackingCode}`,
            }),
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-block rounded-full bg-emerald-600 px-6 py-2 font-semibold text-white hover:bg-emerald-500"
        >
          Enviar pedido por WhatsApp
        </a>
        <Link
          href="/menu"
          className="mt-3 inline-block rounded-full border border-white/20 px-6 py-2 font-semibold text-white hover:bg-white/5"
        >
          Volver al menú
        </Link>
      </section>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="py-20 text-center">
        <p className="text-white/70">Tu carrito está vacío, no hay nada que confirmar.</p>
        <Link href="/menu" className="mt-4 inline-block font-semibold text-orange-400 underline">
          Ver el menú
        </Link>
      </div>
    );
  }

  const deliveryFee = deliveryFeeFor(form, colonias ?? []);
  const estimatedTotal = subtotalCents + deliveryFee;
  const isDelivery = form.type === "delivery";

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-8 lg:grid-cols-[1fr_320px]">
      <div className="space-y-6">
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-white/80">¿Cómo lo quieres?</legend>
          <div className="grid grid-cols-2 gap-3">
            {(["delivery", "pickup"] as const).map((type) => (
              <label
                key={type}
                className="cursor-pointer rounded-xl border border-white/15 px-4 py-3 text-center text-sm has-[:checked]:border-orange-400 has-[:checked]:bg-orange-500/10"
              >
                <input
                  type="radio"
                  name="type"
                  value={type}
                  checked={form.type === type}
                  onChange={() => update("type", type)}
                  className="sr-only"
                />
                {type === "delivery" ? "Domicilio" : "Recoger en local"}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="customerName" className="mb-1 block text-sm font-medium text-white/80">
            Nombre
          </label>
          <input
            id="customerName"
            className={inputClass}
            value={form.customerName}
            maxLength={MAX_NAME_LENGTH}
            aria-invalid={Boolean(errors.customerName)}
            onChange={(e) => update("customerName", e.target.value)}
            placeholder="Como te llamamos"
          />
          {errors.customerName && <p className="mt-1 text-xs text-red-300">{errors.customerName}</p>}
        </div>

        {isDelivery && (
          <>
            <div>
              <label htmlFor="colonia" className="mb-1 block text-sm font-medium text-white/80">
                Colonia
              </label>
              {loadError ? (
                <div className="rounded-xl border border-red-400/40 p-4 text-sm">
                  <p className="text-red-200">{loadError}</p>
                  <button type="button" onClick={retryColonias} className="mt-2 font-semibold text-orange-300 underline">
                    Reintentar
                  </button>
                </div>
              ) : (
                <select
                  id="colonia"
                  className={inputClass}
                  value={form.coloniaId ?? ""}
                  disabled={!colonias}
                  aria-invalid={Boolean(errors.coloniaId)}
                  onChange={(e) => update("coloniaId", e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="">{colonias ? "Selecciona tu colonia" : "Cargando colonias…"}</option>
                  {colonias?.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} · {c.zoneLabel} · envío {formatCents(c.feeCents)}
                    </option>
                  ))}
                </select>
              )}
              {errors.coloniaId && <p className="mt-1 text-xs text-red-300">{errors.coloniaId}</p>}
            </div>

            <div>
              <label htmlFor="reference" className="mb-1 block text-sm font-medium text-white/80">
                Referencias para llegar
              </label>
              <textarea
                id="reference"
                rows={3}
                className={inputClass}
                value={form.reference}
                maxLength={MAX_REFERENCE_LENGTH}
                aria-invalid={Boolean(errors.reference)}
                onChange={(e) => update("reference", e.target.value)}
                placeholder="Casa verde, portón negro, frente a la pulpería"
              />
              {errors.reference && <p className="mt-1 text-xs text-red-300">{errors.reference}</p>}
            </div>
          </>
        )}

        <p className="text-xs text-white/50">
          Pago en efectivo al recibir tu pedido. Horario de atención: 6:00 p. m. a 10:00 p. m.
        </p>
      </div>

      <aside className="h-fit rounded-2xl border border-white/10 bg-white/5 p-6">
        <h2 className="text-lg font-semibold">Resumen</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-white/60">Productos</dt>
            <dd>{formatCents(subtotalCents)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-white/60">Envío</dt>
            <dd>{isDelivery ? (form.coloniaId ? formatCents(deliveryFee) : "—") : "Sin envío"}</dd>
          </div>
          <div className="flex justify-between border-t border-white/10 pt-2 text-base font-bold">
            <dt>Total estimado</dt>
            <dd className="text-orange-400">{formatCents(estimatedTotal)}</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-white/40">
          El total final se confirma en el servidor al enviar el pedido.
        </p>

        {submitError && (
          <p role="alert" className="mt-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-200">
            {submitError}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="mt-6 w-full rounded-full bg-orange-500 py-3 font-semibold text-white hover:bg-orange-400 disabled:opacity-60"
        >
          {submitting ? "Enviando pedido…" : "Confirmar pedido"}
        </button>
      </aside>
    </form>
  );
}
