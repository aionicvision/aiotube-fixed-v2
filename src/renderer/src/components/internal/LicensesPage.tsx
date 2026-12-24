import { useEffect, useState } from 'react';
import { useI18n } from '../../i18nContext';

const SHROUDLY_MIT = `MIT License

Copyright (c) Umut Bayraktar (umutxyp)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;

const YT_ADBLOCKER_MIT = `MIT License

Copyright (c) 2023 Kanani Nirav

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;

const DEPENDENCIES: Array<{ name: string; license: string; author: string; url: string }> = [
  { name: 'Electron (electron)', license: 'MIT', author: 'Electron contributors / GitHub Inc.', url: 'https://github.com/electron/electron' },
  { name: 'React & React DOM (react, react-dom)', license: 'MIT', author: 'Meta Platforms, Inc. and affiliates', url: 'https://github.com/facebook/react' },
  { name: 'Lucide React (lucide-react)', license: 'ISC', author: 'Lucide Contributors', url: 'https://github.com/lucide-icons/lucide' },
  { name: '@ghostery/adblocker-electron', license: 'MPL-2.0', author: 'Ghostery', url: 'https://github.com/ghostery/adblocker' },
  { name: 'uBlock Origin uAssets (badware.txt)', license: 'GPL-3.0 (filter list)', author: 'uBlockOrigin Contributors', url: 'https://github.com/uBlockOrigin/uAssets' },
  { name: 'electron-chrome-extensions', license: 'GPL-3.0', author: 'Samuel Maddock', url: 'https://github.com/samuelmaddock/electron-chrome-extensions' },
  { name: 'electron-chrome-web-store', license: 'MIT', author: 'Samuel Maddock', url: 'https://github.com/samuelmaddock/electron-chrome-web-store' },
  { name: 'electron-updater', license: 'MIT', author: 'Vladimir Krivosheev', url: 'https://github.com/electron-userland/electron-builder' },
  { name: 'electron-vite', license: 'MIT', author: 'Alex Wei', url: 'https://github.com/alex8088/electron-vite' },
  { name: 'electron-builder', license: 'MIT', author: 'Vladimir Krivosheev', url: 'https://github.com/electron-userland/electron-builder' },
  { name: 'Vite (vite)', license: 'MIT', author: 'Evan You & Vite Contributors', url: 'https://github.com/vitejs/vite' },
  { name: 'Tailwind CSS (tailwindcss)', license: 'MIT', author: 'Tailwind Labs, Inc.', url: 'https://github.com/tailwindlabs/tailwindcss' },
  { name: 'TypeScript (typescript)', license: 'Apache-2.0', author: 'Microsoft Corporation', url: 'https://github.com/microsoft/TypeScript' },
];

export function LicensesPage() {
  const { t } = useI18n();
  const [bundledNotices, setBundledNotices] = useState<string>('');

  useEffect(() => {
    let active = true;
    void window.aiotube.getLicensesText().then((text) => {
      if (active) setBundledNotices(text);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="selectable flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 px-8 py-8 text-slate-900 dark:text-slate-100">
      <div className="mx-auto max-w-4xl space-y-8">
        <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
          <h1 className="text-2xl font-semibold tracking-tight">{t.licensesTitle}</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">{t.licensesSubtitle}</p>
        </div>

        <section className="space-y-4">
          <h2 className="text-base font-semibold">{t.licensesUpstreamSection}</h2>

          <div
            dir="ltr"
            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 text-left"
          >
            <div>
              <h3 className="text-sm font-semibold">Shroudly (AIO Net local engine)</h3>
              <p className="text-xs text-slate-500">
                https://github.com/umutxyp/Shroudly · Commit 668c67be14cd76baafbf055f8d9bdefb70ac081f · MIT License
              </p>
            </div>
            <pre className="overflow-x-auto whitespace-pre-wrap rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 font-mono text-xs text-slate-700 dark:text-slate-300">
              {SHROUDLY_MIT}
            </pre>
          </div>

          <div
            dir="ltr"
            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 text-left"
          >
            <div>
              <h3 className="text-sm font-semibold">
                Youtube-AdBlocker (AIO Clean YouTube fallback design reference)
              </h3>
              <p className="text-xs text-slate-500">
                https://github.com/kananinirav/Youtube-AdBlocker · MIT License
              </p>
            </div>
            <pre className="overflow-x-auto whitespace-pre-wrap rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 font-mono text-xs text-slate-700 dark:text-slate-300">
              {YT_ADBLOCKER_MIT}
            </pre>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-base font-semibold">{t.licensesDepsSection}</h2>
          <ul
            dir="ltr"
            className="divide-y divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-left"
          >
            {DEPENDENCIES.map((dep) => (
              <li key={dep.name} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-slate-100">{dep.name}</div>
                  <div className="text-slate-500">
                    {dep.author} · {dep.url}
                  </div>
                </div>
                <span className="font-mono text-slate-600 dark:text-slate-300">{dep.license}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="text-base font-semibold">{t.licensesVerbatimSection}</h2>
          <div
            dir="ltr"
            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-left"
          >
            {bundledNotices ? (
              <pre className="max-h-96 overflow-auto whitespace-pre-wrap font-mono text-xs text-slate-700 dark:text-slate-300">
                {bundledNotices}
              </pre>
            ) : (
              <p className="text-xs text-slate-500">{t.licensesVerbatimEmpty}</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
