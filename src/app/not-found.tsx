import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center bg-paper px-8 py-16 text-center text-ink">
      <h1 className="font-editorial text-4xl font-medium tracking-tight">Page not found</h1>
      <p className="mt-3 text-sm text-muted">
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <Link
        className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-pine px-4 py-2 text-sm font-semibold text-white hover:bg-[#395b48]"
        href="/"
      >
        &larr; Back to DejaView
      </Link>
    </main>
  )
}
