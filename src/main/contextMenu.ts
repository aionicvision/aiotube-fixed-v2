import { Menu, clipboard, type BrowserWindow, type ContextMenuParams, type WebContents } from 'electron';
import { isAllowedWebUrl } from '../shared/url';

export interface ContextMenuCallbacks {
  openInNewTab: (url: string) => void;
  goBack: () => void;
  goForward: () => void;
  reload: () => void;
  openDevTools: (wc: WebContents) => void;
  getExtensionMenuItems?: (wc: WebContents, params: ContextMenuParams) => Electron.MenuItem[];
}

export function attachWebContextMenu(
  wc: WebContents,
  getMainWindow: () => BrowserWindow | null,
  callbacks: ContextMenuCallbacks
): void {
  wc.on('context-menu', (_event, params: ContextMenuParams) => {
    const template: Electron.MenuItemConstructorOptions[] = [];

    if (params.linkURL && isAllowedWebUrl(params.linkURL)) {
      template.push(
        {
          label: 'Open link in new tab',
          click: () => callbacks.openInNewTab(params.linkURL),
        },
        {
          label: 'Copy link address',
          click: () => clipboard.writeText(params.linkURL),
        },
        { type: 'separator' }
      );
    }

    if (params.mediaType === 'image' && params.srcURL && isAllowedWebUrl(params.srcURL)) {
      template.push(
        {
          label: 'Open image in new tab',
          click: () => callbacks.openInNewTab(params.srcURL),
        },
        {
          label: 'Copy image address',
          click: () => clipboard.writeText(params.srcURL),
        },
        { type: 'separator' }
      );
    }

    if (params.isEditable) {
      template.push(
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
        { type: 'separator' }
      );
    } else if (params.selectionText) {
      const preview =
        params.selectionText.length > 28
          ? `${params.selectionText.slice(0, 28)}...`
          : params.selectionText;
      template.push(
        { role: 'copy' },
        {
          label: `Search Google for "${preview}"`,
          click: () => {
            const url = `https://www.google.com/search?q=${encodeURIComponent(params.selectionText)}`;
            callbacks.openInNewTab(url);
          },
        },
        { type: 'separator' }
      );
    }

    template.push(
      {
        label: 'Back',
        enabled: wc.navigationHistory.canGoBack(),
        click: () => callbacks.goBack(),
      },
      {
        label: 'Forward',
        enabled: wc.navigationHistory.canGoForward(),
        click: () => callbacks.goForward(),
      },
      {
        label: 'Reload',
        click: () => callbacks.reload(),
      },
      { type: 'separator' },
      {
        label: 'Inspect element',
        click: () => {
          callbacks.openDevTools(wc);
          wc.inspectElement(params.x, params.y);
        },
      }
    );

    const win = getMainWindow();
    const menu = Menu.buildFromTemplate(template);
    const extItems = callbacks.getExtensionMenuItems?.(wc, params) ?? [];
    if (extItems.length > 0) {
      const separator = Menu.buildFromTemplate([{ type: 'separator' }]).items[0];
      if (separator) menu.insert(0, separator);
      for (let i = extItems.length - 1; i >= 0; i -= 1) {
        menu.insert(0, extItems[i]);
      }
    }
    if (win && !win.isDestroyed()) {
      menu.popup({ window: win });
    }
  });
}
