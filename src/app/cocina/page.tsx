import type { Metadata } from "next";
import { KitchenClient } from "@/components/kitchen/KitchenClient";

export const metadata: Metadata = {
  title: "Cocina · Kerico",
  robots: { index: false, follow: false },
};

export default function CocinaPage() {
  return (
    <>
      <h1 className="mb-6 text-2xl font-black">Cocina</h1>
      <KitchenClient />
    </>
  );
}
