'use client';

import './globals.css';

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body>
        <main className="grid min-h-dvh place-items-center px-6">
          <div className="flex max-w-md flex-col items-center text-center">
            <h1 className="text-title-2">Something went wrong</h1>
            <p className="mt-2 text-body-lg text-ink-muted">
              The app hit an unexpected problem. Reload the page to continue.
            </p>
            <button
              type="button"
              onClick={reset}
              className="mt-6 h-10 rounded-control bg-ink px-4 text-label text-canvas"
            >
              Reload
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
