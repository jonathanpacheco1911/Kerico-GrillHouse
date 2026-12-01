export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Cargando carrito" className="space-y-3">
      {Array.from({ length: 2 }).map((_, i) => (
        <div key={i} className="h-28 animate-pulse rounded-2xl bg-white/5" />
      ))}
    </div>
  );
}
