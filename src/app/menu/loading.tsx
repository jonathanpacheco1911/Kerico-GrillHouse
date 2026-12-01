export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Cargando menú">
      <div className="mb-8 h-9 w-40 animate-pulse rounded bg-white/10" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-56 animate-pulse rounded-2xl bg-white/5" />
        ))}
      </div>
    </div>
  );
}
