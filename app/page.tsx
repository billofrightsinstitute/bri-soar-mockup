import { Suspense } from "react";
import { fetchBriExamples } from "@/lib/api";
import { Hero } from "@/components/Hero";
import { LibraryGrid } from "@/components/LibraryGrid";

export const revalidate = 300;

export default async function HomePage() {
  const data = await fetchBriExamples();
  const examples = data.examples;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-6 sm:py-8">
      <Suspense fallback={null}>
        <Hero clips={examples} />
      </Suspense>

      <Suspense fallback={null}>
        <LibraryGrid examples={examples} />
      </Suspense>

      <footer className="border-t border-bri-line pt-6 text-center text-xs text-bri-muted">
        Videos via{" "}
        <span className="font-semibold text-bri-ink">Citizen Portal</span> ·
        Civic-virtue framework by the{" "}
        <span className="font-semibold text-bri-ink">Bill of Rights Institute</span>.
        Data refreshed every 5 minutes.
      </footer>
    </div>
  );
}
