import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

function PreviewPage() {
  return (
    <main className="flex min-h-full items-center justify-center bg-slate-950 px-6 text-slate-100">
      <div className="w-full max-w-md space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-rose-600">
          <svg
            viewBox="0 0 24 24"
            className="h-6 w-6 fill-white"
            aria-hidden="true"
          >
            <path d="M8 5v14l11-7z" />
          </svg>
        </div>
        <h1 className="text-xl font-semibold tracking-tight text-white">aiotube</h1>
        <p className="text-sm leading-relaxed text-slate-300">
          Desktop app: build with GitHub Actions
        </p>
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PreviewPage />
  </StrictMode>
);
