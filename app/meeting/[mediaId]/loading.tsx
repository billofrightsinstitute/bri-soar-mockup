export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:px-6">
      <div className="h-8 w-1/3 animate-pulse rounded bg-white" />
      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <div className="aspect-video animate-pulse rounded-xl bg-white" />
          <div className="h-28 animate-pulse rounded-xl bg-white" />
          <div className="h-40 animate-pulse rounded-xl bg-white" />
        </div>
        <div className="h-[60vh] animate-pulse rounded-xl bg-white" />
      </div>
    </div>
  );
}
