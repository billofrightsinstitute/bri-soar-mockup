import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-16 text-center">
      <div className="text-5xl font-bold tracking-tight text-bri-ink">404</div>
      <p className="text-bri-muted">
        We couldn’t find that meeting in the BRI library.
      </p>
      <Link
        href="/"
        className="rounded-lg bg-bri-ink px-3 py-2 text-sm font-medium text-white"
      >
        Back to Library
      </Link>
    </div>
  );
}
