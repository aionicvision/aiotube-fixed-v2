export const IPC_CHANNELS = {
  // Browser state
  STATE_GET: 'aiotube:state:get',
  STATE_CHANGED: 'aiotube:state:changed',

  // Tab management
  TAB_CREATE: 'aiotube:tab:create',
  TAB_CLOSE: 'aiotube:tab:close',
  TAB_SELECT: 'aiotube:tab:select',
  TAB_REOPEN_CLOSED: 'aiotube:tab:reopen-closed',
  TAB_DUPLICATE: 'aiotube:tab:duplicate',

  // Navigation
  NAV_GO: 'aiotube:nav:go',
  NAV_BACK: 'aiotube:nav:back',
  NAV_FORWARD: 'aiotube:nav:forward',
  NAV_RELOAD: 'aiotube:nav:reload',
  NAV_STOP: 'aiotube:nav:stop',
  NAV_HOME: 'aiotube:nav:home',

  // Zoom & Find
  ZOOM_IN: 'aiotube:zoom:in',
  ZOOM_OUT: 'aiotube:zoom:out',
  ZOOM_RESET: 'aiotube:zoom:reset',
  FIND_START: 'aiotube:find:start',
  FIND_NEXT: 'aiotube:find:next',
  FIND_STOP: 'aiotube:find:stop',

  // Layout overlay coordination (WebContentsView sits above DOM)
  VIEW_SET_OVERLAY: 'aiotube:view:set-overlay',

  // Window controls
  WIN_MINIMIZE: 'aiotube:win:minimize',
  WIN_MAXIMIZE_TOGGLE: 'aiotube:win:maximize-toggle',
  WIN_CLOSE: 'aiotube:win:close',
  WIN_FULLSCREEN_TOGGLE: 'aiotube:win:fullscreen-toggle',
  WIN_OPEN_DEVTOOLS: 'aiotube:win:open-devtools',

  // Bookmarks
  BOOKMARK_ADD: 'aiotube:bookmark:add',
  BOOKMARK_REMOVE: 'aiotube:bookmark:remove',
  BOOKMARK_UPDATE: 'aiotube:bookmark:update',
  BOOKMARK_LIST: 'aiotube:bookmark:list',

  // History
  HISTORY_LIST: 'aiotube:history:list',
  HISTORY_SEARCH: 'aiotube:history:search',
  HISTORY_DELETE: 'aiotube:history:delete',
  HISTORY_CLEAR: 'aiotube:history:clear',

  // Downloads
  DOWNLOAD_LIST: 'aiotube:download:list',
  DOWNLOAD_CANCEL: 'aiotube:download:cancel',
  DOWNLOAD_OPEN_FILE: 'aiotube:download:open-file',
  DOWNLOAD_SHOW_IN_FOLDER: 'aiotube:download:show-in-folder',
  DOWNLOAD_CLEAR_COMPLETED: 'aiotube:download:clear-completed',

  // Permissions
  PERMISSION_RESPOND: 'aiotube:permission:respond',
  PERMISSION_RESET_SITE: 'aiotube:permission:reset-site',

  // Settings
  SETTINGS_GET: 'aiotube:settings:get',
  SETTINGS_UPDATE: 'aiotube:settings:update',
  SETTINGS_PICK_DOWNLOAD_DIR: 'aiotube:settings:pick-download-dir',
  SETTINGS_DEFAULT_BROWSER_STATUS: 'aiotube:settings:default-browser-status',
  SETTINGS_SET_DEFAULT_BROWSER: 'aiotube:settings:set-default-browser',

  // AIO Net
  AIO_NET_SET_ENABLED: 'aiotube:aionet:set-enabled',
  AIO_NET_RESTART: 'aiotube:aionet:restart',
  AIO_NET_CONTINUE_DIRECT: 'aiotube:aionet:continue-direct',
  AIO_NET_REFRESH_STATS: 'aiotube:aionet:refresh-stats',

  // AIO Clean
  AIO_CLEAN_SET_ENABLED: 'aiotube:aioclean:set-enabled',
  AIO_CLEAN_ADD_EXCEPTION: 'aiotube:aioclean:add-exception',
  AIO_CLEAN_REMOVE_EXCEPTION: 'aiotube:aioclean:remove-exception',
  AIO_CLEAN_REBUILD_CACHE: 'aiotube:aioclean:rebuild-cache',

  // Scoped read-only YouTube fallback config (accessible to web preload on *.youtube.com)
  YT_FALLBACK_GET_CONFIG: 'aiotube:yt-fallback:get-config',
  YT_FALLBACK_CONFIG_CHANGED: 'aiotube:yt-fallback:config-changed',

  // Password vault (chrome UI)
  VAULT_LIST: 'aiotube:vault:list',
  VAULT_REVEAL: 'aiotube:vault:reveal',
  VAULT_COPY: 'aiotube:vault:copy',
  VAULT_UPDATE: 'aiotube:vault:update',
  VAULT_DELETE: 'aiotube:vault:delete',
  VAULT_PROMPT_RESPOND: 'aiotube:vault:prompt-respond',
  VAULT_REMOVE_NEVER_SITE: 'aiotube:vault:remove-never-site',

  // Scoped web preload vault channels (top-frame HTTPS only, validated in main)
  VAULT_LOGIN_SUBMITTED: 'aiotube:vault:login-submitted',
  VAULT_GET_AUTOFILL: 'aiotube:vault:get-autofill',

  // Clear browsing data
  DATA_CLEAR: 'aiotube:data:clear',

  // Dangerous site warning
  BADWARE_PROCEED: 'aiotube:badware:proceed',
  BADWARE_BACK_TO_SAFETY: 'aiotube:badware:back-to-safety',
  BADWARE_REBUILD: 'aiotube:badware:rebuild',

  // Auto-updater (GitHub Releases)
  UPDATE_CHECK: 'aiotube:update:check',
  UPDATE_DOWNLOAD: 'aiotube:update:download',
  UPDATE_INSTALL: 'aiotube:update:install',

  // Bundled license notices
  LICENSES_GET_TEXT: 'aiotube:licenses:get-text',

  // Chrome extensions (trusted chrome UI only)
  EXT_INSTALL_FROM_INPUT: 'aiotube:ext:install-from-input',
  EXT_SET_ENABLED: 'aiotube:ext:set-enabled',
  EXT_REMOVE: 'aiotube:ext:remove',
  EXT_CHECK_UPDATES: 'aiotube:ext:check-updates',
  EXT_OPEN_STORE: 'aiotube:ext:open-store',

  // Main -> chrome UI shortcut events
  UI_FOCUS_ADDRESS_BAR: 'aiotube:ui:focus-address-bar',
  UI_TOGGLE_FIND: 'aiotube:ui:toggle-find',
} as const;

export type IpcChannel = (typeof IPC_CHANNELS)[keyof typeof IPC_CHANNELS];
