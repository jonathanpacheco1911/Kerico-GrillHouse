import Link from "next/link";

export default function HomePage() {
  return (
    <section className="py-16 text-center">
      <p className="text-sm font-semibold uppercase tracking-widest text-orange-400">Servicio a domicilio</p>
      <h1 className="mt-3 text-4xl font-black sm:text-5xl">Sabor que te hace volver</h1>
      <p className="mx-auto mt-4 max-w-xl text-white/70">
        Tacos, tortas, nachos y platos a la parrilla, hechos al momento con ingredientes frescos.
      </p>
      <p className="mt-2 text-sm text-white/50">Horario: 6:00 p. m. a 10:00 p. m.</p>
      <Link
        href="/menu"
        className="mt-8 inline-block rounded-full bg-orange-500 px-8 py-3 font-semibold text-white hover:bg-orange-400"
      >
        Ver menú
      </Link>
    </section>
  );
}
