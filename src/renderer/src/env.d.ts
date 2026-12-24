import type { ChromeApi } from '@shared/chromeApi';
import type { DetailedHTMLProps, HTMLAttributes } from 'react';

declare global {
  interface Window {
    aiotube: ChromeApi;
  }
}

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'browser-action-list': DetailedHTMLProps<
        HTMLAttributes<HTMLElement> & {
          partition?: string;
        },
        HTMLElement
      >;
    }
  }
}

export {};
