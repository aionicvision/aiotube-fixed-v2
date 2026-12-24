import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { BrowserStateSnapshot } from '@shared/types';
import { getDirection } from '@shared/i18n';
import { I18nProvider } from './i18nContext';
import { AioNetBanner } from './components/AioNetBanner';
import { BookmarksBar } from './components/BookmarksBar';
import { DownloadsBar } from './components/DownloadsBar';
import { FindBar } from './components/FindBar';
import { MenuPanel } from './components/MenuPanel';
import { PermissionBar } from './components/PermissionBar';
import { SavePasswordBar } from './components/SavePasswordBar';
import { TabBar } from './components/TabBar';
import { Toolbar } from './components/Toolbar';
import { BadwareWarningPage } from './components/internal/BadwareWarningPage';
import { BookmarksPage } from './components/internal/BookmarksPage';
import { ClearDataPage } from './components/internal/ClearDataPage';
import { DownloadsPage } from './components/internal/DownloadsPage';
import { ExtensionsPage } from './components/internal/ExtensionsPage';
import { HistoryPage } from './components/internal/HistoryPage';
import { LicensesPage } from './components/internal/LicensesPage';
import { PasswordsPage } from './components/internal/PasswordsPage';
import { SettingsPage } from './components/internal/SettingsPage';

export function App() {
  const [state, setState] = useState<BrowserStateSnapshot | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [downloadsBarVisible, setDownloadsBarVisible] = useState(false);
  const prevDownloadCountRef = useRef(0);
  const topChromeRef = useRef<HTMLDivElement>(null);
  const bottomChromeRef = useRef<HTMLDivElement>(null);
  const addressInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    void window.aiotube.getState().then((initial) => {
      if (active) {
        setState(initial);
        prevDownloadCountRef.current = initial.downloads.length;
      }
    });

    const unsubState = window.aiotube.onStateChanged((next) => {
      setState(next);
      if (next.downloads.length > prevDownloadCountRef.current) {
        setDownloadsBarVisible(true);
      }
      prevDownloadCountRef.current = next.downloads.length;
    });

    const unsubFocus = window.aiotube.onFocusAddressBar(() => {
      setMenuOpen(false);
      addressInputRef.current?.focus();
      addressInputRef.current?.select();
    });

    const unsubFind = window.aiotube.onToggleFind(() => {
      setMenuOpen(false);
      setState((prev) => {
        if (!prev) return prev;
        if (prev.find.active) {
          void window.aiotube.findStop();
          return {
            ...prev,
            find: { active: false, query: '', activeMatchOrdinal: 0, matches: 0 },
          };
        }
        return { ...prev, find: { ...prev.find, active: true } };
      });
    });

    return () => {
      active = false;
      unsubState();
      unsubFocus();
      unsubFind();
    };
  }, []);

  // Sync dual-theme `.dark` class and language/RTL direction on documentElement.
  useEffect(() => {
    const theme = state?.settings.theme ?? 'dark';
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [state?.settings.theme]);

  useEffect(() => {
    const language = state?.settings.language ?? 'en';
    document.documentElement.lang = language;
    document.documentElement.dir = getDirection(language);
  }, [state?.settings.language]);

  const activeTab =
    state?.tabs.find((t) => t.id === state.activeTabId) ?? null;

  // Report top/bottom chrome height and hidden state so main process positions/hides WebContentsView.
  useLayoutEffect(() => {
    if (!state) return;

    const sendInsets = () => {
      const top = topChromeRef.current?.getBoundingClientRect().height ?? 0;
      const bottom = bottomChromeRef.current?.getBoundingClientRect().height ?? 0;
      const hidden = menuOpen || Boolean(activeTab?.isInternal) || Boolean(activeTab?.warningUrl);
      window.aiotube.setViewOverlay({ top, bottom, hidden });
    };

    sendInsets();

    const observer = new ResizeObserver(sendInsets);
    if (topChromeRef.current) observer.observe(topChromeRef.current);
    if (bottomChromeRef.current) observer.observe(bottomChromeRef.current);
    window.addEventListener('resize', sendInsets);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', sendInsets);
    };
  }, [
    state?.settings.showBookmarksBar,
    state?.bookmarks.length,
    state?.find.active,
    state?.pendingPermission?.id,
    state?.pendingPassword?.id,
    state?.aioNet.status,
    state?.isFullscreen,
    downloadsBarVisible,
    state?.downloads.length,
    menuOpen,
    activeTab?.isInternal,
    activeTab?.warningUrl,
  ]);

  if (!state) {
    return (
      <div className="flex h-full items-center justify-center bg-slate-950 text-sm text-slate-400">
        Loading aiotube...
      </div>
    );
  }

  const hasActiveDownload = state.downloads.some((d) => d.state === 'progressing');

  const handleToggleBookmark = () => {
    if (!activeTab || activeTab.isInternal) return;
    const existing = state.bookmarks.find((b) => b.url === activeTab.url);
    if (existing) {
      void window.aiotube.removeBookmark(existing.id);
    } else {
      void window.aiotube.addBookmark(activeTab.title || activeTab.url, activeTab.url);
    }
  };

  const renderInternalPage = () => {
    if (!activeTab?.internalRoute) return null;
    switch (activeTab.internalRoute) {
      case 'bookmarks':
        return (
          <BookmarksPage
            bookmarks={state.bookmarks}
            onOpen={(url) => void window.aiotube.navigate(url)}
            onAdd={async (title, url) => {
              await window.aiotube.addBookmark(title, url);
            }}
            onUpdate={async (id, title, url) => {
              await window.aiotube.updateBookmark(id, title, url);
            }}
            onRemove={async (id) => {
              await window.aiotube.removeBookmark(id);
            }}
          />
        );
      case 'history':
        return <HistoryPage onOpen={(url) => void window.aiotube.navigate(url)} />;
      case 'downloads':
        return (
          <DownloadsPage
            downloads={state.downloads}
            onCancel={(id) => void window.aiotube.cancelDownload(id)}
            onOpenFile={(id) => void window.aiotube.openDownloadFile(id)}
            onShowInFolder={(id) => void window.aiotube.showDownloadInFolder(id)}
            onClearCompleted={() => void window.aiotube.clearCompletedDownloads()}
          />
        );
      case 'settings':
        return (
          <SettingsPage
            settings={state.settings}
            aioNet={state.aioNet}
            aioClean={state.aioClean}
            vault={state.vault}
            badware={state.badware}
            updater={state.updater}
            onUpdateSettings={async (patch) => {
              await window.aiotube.updateSettings(patch);
            }}
            onPickDownloadDir={async () => {
              await window.aiotube.pickDownloadDir();
            }}
            onResetSitePermission={async (origin, permission) => {
              await window.aiotube.resetSitePermission(origin, permission);
            }}
            onSetAioNetEnabled={async (enabled) => {
              await window.aiotube.setAioNetEnabled(enabled);
            }}
            onRestartAioNet={async () => {
              await window.aiotube.restartAioNet();
            }}
            onSetAioCleanEnabled={async (enabled) => {
              await window.aiotube.setAioCleanEnabled(enabled);
            }}
            onAddAioCleanException={async (site) => {
              await window.aiotube.addAioCleanException(site);
            }}
            onRemoveAioCleanException={async (site) => {
              await window.aiotube.removeAioCleanException(site);
            }}
            onRebuildAioCleanCache={async () => {
              await window.aiotube.rebuildAioCleanCache();
            }}
            onRebuildBadwareList={async () => {
              await window.aiotube.rebuildBadwareList();
            }}
            onCheckForUpdates={async () => {
              await window.aiotube.checkForUpdates();
            }}
            onDownloadUpdate={async () => {
              await window.aiotube.downloadUpdate();
            }}
            onInstallUpdate={async () => {
              await window.aiotube.installUpdate();
            }}
            onOpenInternal={(route) => void window.aiotube.openInternal(route)}
          />
        );
      case 'passwords':
        return (
          <PasswordsPage
            vault={state.vault}
            onRemoveNeverSite={async (origin) => {
              await window.aiotube.removeNeverSaveSite(origin);
            }}
          />
        );
      case 'clear-data':
        return (
          <ClearDataPage
            savedPasswordCount={state.vault.count}
            onClearData={async (options) => {
              await window.aiotube.clearBrowsingData(options);
            }}
          />
        );
      case 'licenses':
        return <LicensesPage />;
      case 'extensions':
        return (
          <ExtensionsPage
            extensions={state.extensions}
            onOpenStore={async () => {
              await window.aiotube.openExtensionsStore();
            }}
            onCheckUpdates={async () => {
              await window.aiotube.checkExtensionUpdates();
            }}
            onInstallFromInput={async (input) => window.aiotube.installExtensionFromInput(input)}
            onSetEnabled={async (id, enabled) => {
              await window.aiotube.setExtensionEnabled(id, enabled);
            }}
            onRemove={async (id) => {
              await window.aiotube.removeExtension(id);
            }}
          />
        );
    }
  };

  return (
    <I18nProvider language={state.settings.language}>
      <div className="flex h-full flex-col bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {!state.isFullscreen && (
        <div ref={topChromeRef} className="shrink-0">
          <TabBar
            tabs={state.tabs}
            activeTabId={state.activeTabId}
            canReopenClosedTab={state.canReopenClosedTab}
            isMaximized={state.isMaximized}
            onSelectTab={(id) => {
              setMenuOpen(false);
              void window.aiotube.selectTab(id);
            }}
            onCloseTab={(id) => void window.aiotube.closeTab(id)}
            onNewTab={() => {
              setMenuOpen(false);
              void window.aiotube.createTab();
            }}
            onReopenClosedTab={() => {
              setMenuOpen(false);
              void window.aiotube.reopenClosedTab();
            }}
            onMinimize={() => void window.aiotube.minimizeWindow()}
            onToggleMaximize={() => void window.aiotube.toggleMaximizeWindow()}
            onCloseWindow={() => void window.aiotube.closeWindow()}
          />
          <Toolbar
            activeTab={activeTab}
            bookmarks={state.bookmarks}
            hasActiveDownload={hasActiveDownload}
            menuOpen={menuOpen}
            aioNet={state.aioNet}
            aioClean={state.aioClean}
            addressInputRef={addressInputRef}
            onBack={() => void window.aiotube.goBack()}
            onForward={() => void window.aiotube.goForward()}
            onReload={() => void window.aiotube.reload()}
            onStop={() => void window.aiotube.stop()}
            onHome={() => {
              setMenuOpen(false);
              void window.aiotube.goHome();
            }}
            onNavigate={(input) => {
              setMenuOpen(false);
              void window.aiotube.navigate(input);
            }}
            onToggleBookmark={handleToggleBookmark}
            onToggleAioNet={() =>
              void window.aiotube.setAioNetEnabled(!state.settings.aioNetEnabled)
            }
            onToggleAioClean={() =>
              void window.aiotube.setAioCleanEnabled(!state.settings.aioCleanEnabled)
            }
            onOpenDownloads={() => {
              setMenuOpen(false);
              void window.aiotube.openInternal('downloads');
            }}
            onOpenBookmarks={() => {
              setMenuOpen(false);
              void window.aiotube.openInternal('bookmarks');
            }}
            onToggleMenu={() => setMenuOpen((prev) => !prev)}
          />
          <AioNetBanner
            aioNet={state.aioNet}
            onRestart={() => void window.aiotube.restartAioNet()}
            onContinueDirect={() => void window.aiotube.continueWithoutAioNet()}
          />
          {state.settings.showBookmarksBar && (
            <BookmarksBar
              bookmarks={state.bookmarks}
              onOpen={(url) => {
                setMenuOpen(false);
                void window.aiotube.navigate(url);
              }}
            />
          )}
          <PermissionBar
            request={state.pendingPermission}
            onRespond={(requestId, decision, remember) =>
              void window.aiotube.respondPermission(requestId, decision, remember)
            }
          />
          <SavePasswordBar
            prompt={state.pendingPassword}
            onRespond={(promptId, action) =>
              void window.aiotube.respondPasswordPrompt(promptId, action)
            }
          />
          <FindBar
            find={state.find}
            onQueryChange={(query) => {
              setState((prev) =>
                prev ? { ...prev, find: { ...prev.find, active: true, query } } : prev
              );
              void window.aiotube.findStart(query);
            }}
            onNext={(forward) => void window.aiotube.findNext(forward)}
            onClose={() => void window.aiotube.findStop()}
          />
        </div>
      )}

      {/* Main viewport region: WebContentsView occupies this space when not hidden/internal */}
      <main className="relative flex min-h-0 flex-1 flex-col">
        {menuOpen ? (
          <MenuPanel
            canReopenClosedTab={state.canReopenClosedTab}
            zoomFactor={activeTab?.zoomFactor ?? 1}
            showBookmarksBar={state.settings.showBookmarksBar}
            onNewTab={() => void window.aiotube.createTab()}
            onReopenClosedTab={() => void window.aiotube.reopenClosedTab()}
            onOpenInternal={(route) => void window.aiotube.openInternal(route)}
            onOpenExtensionsStore={() => void window.aiotube.openExtensionsStore()}
            onToggleBookmarksBar={() =>
              void window.aiotube.updateSettings({
                showBookmarksBar: !state.settings.showBookmarksBar,
              })
            }
            onZoomIn={() => void window.aiotube.zoomIn()}
            onZoomOut={() => void window.aiotube.zoomOut()}
            onZoomReset={() => void window.aiotube.zoomReset()}
            onToggleFullscreen={() => void window.aiotube.toggleFullscreen()}
            onOpenDevTools={() => void window.aiotube.openDevTools()}
            onClose={() => setMenuOpen(false)}
          />
        ) : activeTab?.warningUrl ? (
          <BadwareWarningPage
            blockedUrl={activeTab.warningUrl}
            onBackToSafety={() => void window.aiotube.badwareBackToSafety(activeTab.id)}
            onProceed={() => void window.aiotube.proceedPastBadwareWarning(activeTab.id)}
          />
        ) : activeTab?.isInternal ? (
          renderInternalPage()
        ) : (
          <div className="flex-1 bg-slate-950" aria-hidden="true" />
        )}
      </main>

      {!state.isFullscreen && (
        <div ref={bottomChromeRef} className="shrink-0">
          <DownloadsBar
            downloads={state.downloads}
            visible={downloadsBarVisible && !activeTab?.isInternal && !activeTab?.warningUrl}
            onOpenFile={(id) => void window.aiotube.openDownloadFile(id)}
            onShowInFolder={(id) => void window.aiotube.showDownloadInFolder(id)}
            onCancel={(id) => void window.aiotube.cancelDownload(id)}
            onOpenAll={() => {
              setDownloadsBarVisible(false);
              void window.aiotube.openInternal('downloads');
            }}
            onDismiss={() => setDownloadsBarVisible(false)}
          />
        </div>
      )}
      </div>
    </I18nProvider>
  );
}
