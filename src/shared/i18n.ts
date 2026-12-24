export type AppLanguage = 'en' | 'fa';

export function getDirection(language: AppLanguage): 'ltr' | 'rtl' {
  return language === 'fa' ? 'rtl' : 'ltr';
}

export interface Translations {
  // Common
  loadingApp: string;
  cancel: string;
  save: string;
  update: string;
  remove: string;
  delete: string;
  clear: string;
  open: string;
  add: string;
  manage: string;
  close: string;
  search: string;
  updateNow: string;
  updating: string;

  // Navigation & Tabs
  newTab: string;
  closeTab: string;
  reopenClosedTab: string;
  back: string;
  forward: string;
  reload: string;
  stop: string;
  home: string;
  addressPlaceholder: string;
  addressLabel: string;
  bookmarkAdd: string;
  bookmarkRemove: string;
  bookmarks: string;
  downloads: string;
  menu: string;
  minimize: string;
  maximize: string;
  restore: string;
  closeWindow: string;

  // Menu
  zoom: string;
  zoomIn: string;
  zoomOut: string;
  zoomReset: string;
  fullscreen: string;
  showBookmarksBar: string;
  hideBookmarksBar: string;
  history: string;
  passwords: string;
  clearBrowsingData: string;
  settings: string;
  extensions: string;
  getExtensions: string;
  licenses: string;
  devTools: string;

  // Find bar
  findPlaceholder: string;
  findPrev: string;
  findNext: string;
  findClose: string;
  findNoMatches: string;

  // Banners & prompts
  permissionWantsTo: string;
  rememberForSite: string;
  block: string;
  allow: string;
  permMedia: string;
  permGeolocation: string;
  permNotifications: string;
  permClipboardRead: string;
  permClipboardWrite: string;
  savePasswordPrefix: string;
  updatePasswordPrefix: string;
  savePasswordOn: string;
  neverForSite: string;
  notNow: string;
  aioNetFailedBanner: string;
  aioNetExitedBanner: string;
  restart: string;
  continueWithoutAioNet: string;
  showInFolder: string;
  viewAllDownloads: string;
  dismiss: string;

  // AIO Net / Clean status
  aioNetLabel: string;
  aioCleanLabel: string;
  aioNetOn: string;
  aioNetOff: string;
  aioNetStarting: string;
  aioNetReady: string;
  aioNetFailed: string;
  aioNetStopped: string;
  aioNetBypassed: string;
  aioNetVpnDisclaimer: string;
  aioCleanOn: string;
  aioCleanOff: string;

  // Settings
  settingsTitle: string;
  settingsSubtitle: string;
  languageLabel: string;
  languageDescription: string;
  englishOption: string;
  persianOption: string;
  enableAioNet: string;
  enableAioNetDesc: string;
  connectionState: string;
  enableAioClean: string;
  enableAioCleanDesc: string;
  blockedRequestsLabel: string;
  injectedScriptletsLabel: string;
  filterListsTitle: string;
  filterListsNotCached: string;
  filterListsUpdated: string;
  siteExceptionsTitle: string;
  siteExceptionsDesc: string;
  siteExceptionsEmpty: string;
  privacySecurityTitle: string;
  dangerousSiteTitle: string;
  dangerousSiteWaiting: string;
  dangerousSiteActive: string;
  dangerousSiteDisclaimer: string;
  savedPasswordsTitle: string;
  savedPasswordsCount: string;
  encryptionUnavailableShort: string;
  clearDataDesc: string;
  updatesTitle: string;
  updatesCurrentVersion: string;
  updatesCheckButton: string;
  updatesDownloadButton: string;
  updatesInstallButton: string;
  updatesIdle: string;
  updatesDisabled: string;
  updatesChecking: string;
  updatesAvailable: string;
  updatesNotAvailable: string;
  updatesDownloading: string;
  updatesDownloaded: string;
  updatesError: string;
  generalTitle: string;
  homePageLabel: string;
  homePageDesc: string;
  themeLabel: string;
  themeDesc: string;
  themeDark: string;
  themeLight: string;
  showBookmarksBarLabel: string;
  showBookmarksBarDesc: string;
  restoreTabsLabel: string;
  restoreTabsDesc: string;
  downloadFolderLabel: string;
  change: string;
  defaultBrowserLabel: string;
  defaultBrowserRegistered: string;
  defaultBrowserPrompt: string;
  registered: string;
  setAsDefault: string;
  sitePermissionsTitle: string;
  sitePermissionsEmpty: string;
  resetAll: string;
  shortcutsTitle: string;
  aboutLicensesTitle: string;
  aboutLicensesDesc: string;
  viewLicenses: string;

  // Bookmarks / History / Downloads
  bookmarksTitle: string;
  bookmarksEmpty: string;
  bookmarkTitlePlaceholder: string;
  bookmarkUrlPlaceholder: string;
  historyTitle: string;
  historySearchPlaceholder: string;
  historyClearAll: string;
  historyEmpty: string;
  downloadsTitle: string;
  downloadsClearCompleted: string;
  downloadsEmpty: string;
  downloadStateProgressing: string;
  downloadStateCompleted: string;
  downloadStateCancelled: string;
  downloadStateInterrupted: string;

  // Passwords page
  passwordsTitle: string;
  passwordsSubtitle: string;
  encryptionUnavailableTitle: string;
  encryptionUnavailableBody: string;
  passwordsSearchPlaceholder: string;
  savedLoginsHeading: string;
  noMatchingPasswords: string;
  noSavedPasswords: string;
  newPasswordPlaceholder: string;
  saveChanges: string;
  neverSaveHeading: string;
  neverSaveEmpty: string;
  passwordCopiedNotice: string;
  passwordDecryptFailed: string;
  passwordUpdatedNotice: string;
  copy: string;
  copied: string;

  // Clear data page
  clearDataTitle: string;
  clearDataSubtitle: string;
  clearHistoryTitle: string;
  clearHistoryDesc: string;
  clearCookiesTitle: string;
  clearCookiesDesc: string;
  clearCacheTitle: string;
  clearCacheDesc: string;
  clearPasswordsTitle: string;
  clearPasswordsDesc: string;
  clearPasswordsConfirm: string;
  clearSuccess: string;
  clearSelectedButton: string;
  confirmClearButton: string;
  clearing: string;

  // Badware warning page
  badwareTitle: string;
  badwareBody: string;
  badwareProceed: string;
  badwareBackToSafety: string;

  // Licenses page
  licensesTitle: string;
  licensesSubtitle: string;
  licensesUpstreamSection: string;
  licensesDepsSection: string;
  licensesVerbatimSection: string;
  licensesVerbatimEmpty: string;

  // Extensions page
  extensionsTitle: string;
  extensionsSubtitle: string;
  extensionsOpenStore: string;
  extensionsCheckUpdates: string;
  extensionsUpdating: string;
  extensionsInstallTitle: string;
  extensionsInstallDesc: string;
  extensionsInstallPlaceholder: string;
  extensionsInstallButton: string;
  extensionsInstalling: string;
  extensionsInstallInvalid: string;
  extensionsInstallSuccess: string;
  extensionsInstalledHeading: string;
  extensionsEmpty: string;
  extensionsEnabled: string;
  extensionsDisabled: string;
  extensionsPermissionsLabel: string;
  extensionsNoPermissions: string;
  extensionsUnavailable: string;
  extensionsLimitsTitle: string;
  extensionsLimitsBody: string;
  extensionsLimitsWebRequest: string;
  extensionsLimitsProxy: string;
  extensionsLimitsInternal: string;
  extensionsLimitsVault: string;
}

const EN: Translations = {
  loadingApp: 'Loading aiotube...',
  cancel: 'Cancel',
  save: 'Save',
  update: 'Update',
  remove: 'Remove',
  delete: 'Delete',
  clear: 'Clear',
  open: 'Open',
  add: 'Add',
  manage: 'Manage',
  close: 'Close',
  search: 'Search',
  updateNow: 'Update now',
  updating: 'Updating...',

  newTab: 'New tab',
  closeTab: 'Close tab',
  reopenClosedTab: 'Reopen closed tab',
  back: 'Back',
  forward: 'Forward',
  reload: 'Reload',
  stop: 'Stop',
  home: 'Home',
  addressPlaceholder: 'Search Google or enter a URL',
  addressLabel: 'Address bar',
  bookmarkAdd: 'Bookmark this page',
  bookmarkRemove: 'Remove bookmark',
  bookmarks: 'Bookmarks',
  downloads: 'Downloads',
  menu: 'Menu',
  minimize: 'Minimize',
  maximize: 'Maximize',
  restore: 'Restore',
  closeWindow: 'Close',

  zoom: 'Zoom',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  zoomReset: 'Reset zoom',
  fullscreen: 'Fullscreen',
  showBookmarksBar: 'Show bookmarks bar',
  hideBookmarksBar: 'Hide bookmarks bar',
  history: 'History',
  passwords: 'Passwords',
  clearBrowsingData: 'Clear browsing data',
  settings: 'Settings',
  extensions: 'Extensions',
  getExtensions: 'Get extensions',
  licenses: 'Licenses',
  devTools: 'Developer tools',

  findPlaceholder: 'Find in page',
  findPrev: 'Previous match',
  findNext: 'Next match',
  findClose: 'Close find bar',
  findNoMatches: '0/0',

  permissionWantsTo: 'wants to',
  rememberForSite: 'Remember for this site',
  block: 'Block',
  allow: 'Allow',
  permMedia: 'use your camera or microphone',
  permGeolocation: 'know your location',
  permNotifications: 'show notifications',
  permClipboardRead: 'read from your clipboard',
  permClipboardWrite: 'write to your clipboard',
  savePasswordPrefix: 'Save password for ',
  updatePasswordPrefix: 'Update saved password for ',
  savePasswordOn: 'on',
  neverForSite: 'Never for this site',
  notNow: 'Not now',
  aioNetFailedBanner: 'AIO Net failed to start.',
  aioNetExitedBanner: 'AIO Net stopped unexpectedly.',
  restart: 'Restart',
  continueWithoutAioNet: 'Continue without AIO Net',
  showInFolder: 'Show in folder',
  viewAllDownloads: 'All downloads',
  dismiss: 'Dismiss',

  aioNetLabel: 'AIO Net',
  aioCleanLabel: 'AIO Clean',
  aioNetOn: 'AIO Net: Active',
  aioNetOff: 'Off (direct connection)',
  aioNetStarting: 'Starting',
  aioNetReady: 'Active',
  aioNetFailed: 'Failed',
  aioNetStopped: 'Stopped',
  aioNetBypassed: 'Bypassed (direct connection)',
  aioNetVpnDisclaimer: 'AIO Net does not hide your IP address. It is not a VPN.',
  aioCleanOn: 'AIO Clean: On',
  aioCleanOff: 'AIO Clean: Off',

  settingsTitle: 'Settings',
  settingsSubtitle:
    'Network, ad blocking, language, updates, appearance, downloads, and security for aiotube.',
  languageLabel: 'Language',
  languageDescription: 'Switch browser interface language between English and Persian (RTL).',
  englishOption: 'English',
  persianOption: 'فارسی',
  enableAioNet: 'Enable AIO Net',
  enableAioNetDesc: 'Encrypted DNS and censorship-resistant routing for this browser only.',
  connectionState: 'Connection state',
  enableAioClean: 'Enable AIO Clean',
  enableAioCleanDesc: 'Block ads and trackers across sites, applied live without restarting.',
  blockedRequestsLabel: 'Blocked requests (current page)',
  injectedScriptletsLabel: 'Injected scriptlets (current page)',
  filterListsTitle: 'Filter lists',
  filterListsNotCached: 'Not cached yet (downloads through AIO Net)',
  filterListsUpdated: 'Last updated {date} · rebuilds weekly',
  siteExceptionsTitle: 'Site exceptions',
  siteExceptionsDesc: 'AIO Clean pauses on these sites and their subdomains.',
  siteExceptionsEmpty: 'No excepted sites.',
  privacySecurityTitle: 'Privacy & security',
  dangerousSiteTitle: 'Dangerous site warning',
  dangerousSiteWaiting: 'Waiting for initial download through AIO Net',
  dangerousSiteActive: '{count} rules active · {updated}',
  dangerousSiteDisclaimer: 'This is basic protection, not Google Safe Browsing.',
  savedPasswordsTitle: 'Saved passwords',
  savedPasswordsCount: '{count} saved login(s) encrypted with system storage.',
  encryptionUnavailableShort: 'OS encryption unavailable — password saving is disabled.',
  clearDataDesc: 'Clear history, cookies, cache, or saved passwords separately.',
  updatesTitle: 'Updates',
  updatesCurrentVersion: 'Current version: {version}',
  updatesCheckButton: 'Check for updates',
  updatesDownloadButton: 'Download update',
  updatesInstallButton: 'Restart to install',
  updatesIdle: 'Updates are delivered from GitHub Releases.',
  updatesDisabled: 'Automatic updates are available only in installed release builds.',
  updatesChecking: 'Checking for updates...',
  updatesAvailable: 'Version {version} is available.',
  updatesNotAvailable: 'You are using the latest version.',
  updatesDownloading: 'Downloading update ({percent}%)...',
  updatesDownloaded: 'Version {version} is ready to install.',
  updatesError: 'Update error: {error}',
  generalTitle: 'General',
  homePageLabel: 'Home page',
  homePageDesc: 'Used on startup, new tabs, and the Home button: {url}',
  themeLabel: 'Theme',
  themeDesc: 'Choose dark or light browser controls',
  themeDark: 'Dark',
  themeLight: 'Light',
  showBookmarksBarLabel: 'Show bookmarks bar',
  showBookmarksBarDesc: 'Display saved bookmarks under the address bar',
  restoreTabsLabel: 'Restore previous tabs on startup',
  restoreTabsDesc: 'Otherwise, aiotube opens YouTube on startup',
  downloadFolderLabel: 'Download folder',
  change: 'Change',
  defaultBrowserLabel: 'Default browser',
  defaultBrowserRegistered: 'aiotube is registered for http and https links.',
  defaultBrowserPrompt:
    'Register aiotube to open http and https links. On Windows 10/11, confirm in Default apps.',
  registered: 'Registered',
  setAsDefault: 'Set as default',
  sitePermissionsTitle: 'Site permissions',
  sitePermissionsEmpty:
    'No saved site permissions. Camera, microphone, location, notifications, and clipboard read stay blocked until you allow them.',
  resetAll: 'Reset all',
  shortcutsTitle: 'Keyboard shortcuts',
  aboutLicensesTitle: 'Open-source licenses',
  aboutLicensesDesc: 'Third-party notices and full MIT licenses included with aiotube.',
  viewLicenses: 'View licenses',

  bookmarksTitle: 'Bookmarks',
  bookmarksEmpty: 'No bookmarks yet.',
  bookmarkTitlePlaceholder: 'Title',
  bookmarkUrlPlaceholder: 'https://example.com',
  historyTitle: 'History',
  historySearchPlaceholder: 'Search history...',
  historyClearAll: 'Clear history',
  historyEmpty: 'No browsing history yet.',
  downloadsTitle: 'Downloads',
  downloadsClearCompleted: 'Clear completed',
  downloadsEmpty: 'No downloads yet.',
  downloadStateProgressing: 'Downloading',
  downloadStateCompleted: 'Completed',
  downloadStateCancelled: 'Cancelled',
  downloadStateInterrupted: 'Interrupted',

  passwordsTitle: 'Passwords',
  passwordsSubtitle:
    'Saved logins are encrypted with Windows credential storage and autofilled only on exact HTTPS origins in the top frame.',
  encryptionUnavailableTitle: 'OS encryption is unavailable',
  encryptionUnavailableBody:
    'aiotube refuses to save passwords in plain text. Saving and autofill are disabled until system encryption is available.',
  passwordsSearchPlaceholder: 'Search saved sites or usernames...',
  savedLoginsHeading: 'Saved logins ({count})',
  noMatchingPasswords: 'No matching saved passwords.',
  noSavedPasswords: 'No saved passwords yet.',
  newPasswordPlaceholder: 'New password (leave blank to keep)',
  saveChanges: 'Save changes',
  neverSaveHeading: 'Never save for these sites',
  neverSaveEmpty: 'No sites are excluded from password saving.',
  passwordCopiedNotice: 'Password copied. Clipboard will clear automatically in 30 seconds.',
  passwordDecryptFailed: 'Could not decrypt password. OS encryption may be unavailable.',
  passwordUpdatedNotice: 'Saved entry updated.',
  copy: 'Copy',
  copied: 'Copied',

  clearDataTitle: 'Clear browsing data',
  clearDataSubtitle: 'Choose exactly which items to remove. Each category is cleared independently.',
  clearHistoryTitle: 'Browsing history',
  clearHistoryDesc: 'Removes visited pages from your local history list.',
  clearCookiesTitle: 'Cookies and other site data',
  clearCookiesDesc: 'Signs you out of most sites and removes local site storage.',
  clearCacheTitle: 'Cached images and files',
  clearCacheDesc: 'Clears temporary web cache to free disk space or reload fresh assets.',
  clearPasswordsTitle: 'Saved passwords ({count})',
  clearPasswordsDesc: 'Permanently deletes all encrypted passwords and never-save site rules.',
  clearPasswordsConfirm:
    'This will permanently delete all {count} saved password(s). Click Confirm clear to proceed.',
  clearSuccess: 'Selected browsing data has been cleared.',
  clearSelectedButton: 'Clear selected data',
  confirmClearButton: 'Confirm clear',
  clearing: 'Clearing...',

  badwareTitle: 'Dangerous site warning',
  badwareBody:
    'aiotube blocked this page because it matched the dangerous site filter list. Visiting it could expose you to malware, phishing, or unwanted downloads.',
  badwareProceed: 'Continue to site anyway',
  badwareBackToSafety: 'Back to safety',

  licensesTitle: 'Open-source licenses',
  licensesSubtitle: 'Attribution and license notices for open-source components used in aiotube.',
  licensesUpstreamSection: 'Upstream projects',
  licensesDepsSection: 'Dependencies & filter lists',
  licensesVerbatimSection: 'Bundled notice file (THIRD_PARTY_NOTICES.md)',
  licensesVerbatimEmpty: 'Full bundled notice file is available inside installed builds.',

  extensionsTitle: 'Extensions',
  extensionsSubtitle: 'Manage installed browser extensions, updates, and compatibility limits.',
  extensionsOpenStore: 'Get extensions',
  extensionsCheckUpdates: 'Check for updates',
  extensionsUpdating: 'Checking...',
  extensionsInstallTitle: 'Install by store link or ID',
  extensionsInstallDesc:
    'Paste a Chrome Web Store link or a 32-character extension ID. You will always see a confirmation dialog listing permissions before installation.',
  extensionsInstallPlaceholder: 'https://chromewebstore.google.com/detail/... or extension ID',
  extensionsInstallButton: 'Install',
  extensionsInstalling: 'Installing...',
  extensionsInstallInvalid: 'Enter a valid Chrome Web Store URL or 32-character extension ID.',
  extensionsInstallSuccess: 'Extension installed successfully.',
  extensionsInstalledHeading: 'Installed extensions ({count})',
  extensionsEmpty: 'No extensions installed yet. No extensions are preinstalled by default.',
  extensionsEnabled: 'Enabled',
  extensionsDisabled: 'Disabled',
  extensionsPermissionsLabel: 'Permissions:',
  extensionsNoPermissions: 'None declared',
  extensionsUnavailable: 'Extension support is unavailable in this build or session.',
  extensionsLimitsTitle: 'Security boundaries & unsupported APIs',
  extensionsLimitsBody:
    'Extensions run isolated from sensitive browser internals and may not support every Chrome API:',
  extensionsLimitsWebRequest:
    'chrome.webRequest is unavailable because AIO Clean owns session.webRequest.',
  extensionsLimitsProxy:
    'chrome.proxy and network overrides are disabled so extensions cannot override AIO Net.',
  extensionsLimitsInternal:
    'Extensions cannot open, modify, or run scripts on internal aiotube:// pages.',
  extensionsLimitsVault:
    'Extensions have no access to the encrypted password vault.',
};

const FA: Translations = {
  loadingApp: 'در حال بارگذاری aiotube...',
  cancel: 'انصراف',
  save: 'ذخیره',
  update: 'به‌روزرسانی',
  remove: 'حذف',
  delete: 'پاک کردن',
  clear: 'پاک کردن',
  open: 'باز کردن',
  add: 'افزودن',
  manage: 'مدیریت',
  close: 'بستن',
  search: 'جستجو',
  updateNow: 'به‌روزرسانی اکنون',
  updating: 'در حال به‌روزرسانی...',

  newTab: 'تب جدید',
  closeTab: 'بستن تب',
  reopenClosedTab: 'بازگرداندن تب بسته‌شده',
  back: 'بازگشت',
  forward: 'جلو',
  reload: 'بارگذاری مجدد',
  stop: 'توقف',
  home: 'خانه',
  addressPlaceholder: 'جستجو در گوگل یا وارد کردن آدرس',
  addressLabel: 'نوار آدرس',
  bookmarkAdd: 'افزودن به نشانک‌ها',
  bookmarkRemove: 'حذف نشانک',
  bookmarks: 'نشانک‌ها',
  downloads: 'دانلودها',
  menu: 'منو',
  minimize: 'کوچک کردن',
  maximize: 'بزرگ کردن',
  restore: 'بازگردانی اندازه',
  closeWindow: 'بستن',

  zoom: 'بزرگ‌نمایی',
  zoomIn: 'بزرگ‌تر',
  zoomOut: 'کوچک‌تر',
  zoomReset: 'بازنشانی بزرگ‌نمایی',
  fullscreen: 'تمام‌صفحه',
  showBookmarksBar: 'نمایش نوار نشانک‌ها',
  hideBookmarksBar: 'مخفی کردن نوار نشانک‌ها',
  history: 'تاریخچه',
  passwords: 'رمزهای عبور',
  clearBrowsingData: 'پاک‌سازی اطلاعات مرور',
  settings: 'تنظیمات',
  extensions: 'افزونه‌ها',
  getExtensions: 'دریافت افزونه‌ها',
  licenses: 'مجوزها',
  devTools: 'ابزار توسعه‌دهندگان',

  findPlaceholder: 'جستجو در صفحه',
  findPrev: 'مورد قبلی',
  findNext: 'مورد بعدی',
  findClose: 'بستن نوار جستجو',
  findNoMatches: '0/0',

  permissionWantsTo: 'درخواست دارد که',
  rememberForSite: 'برای این سایت به خاطر بسپار',
  block: 'مسدود کردن',
  allow: 'اجازه دادن',
  permMedia: 'از دوربین یا میکروفون شما استفاده کند',
  permGeolocation: 'موقعیت مکانی شما را بداند',
  permNotifications: 'اعلان نمایش دهد',
  permClipboardRead: 'از کلیپ‌بورد شما بخواند',
  permClipboardWrite: 'در کلیپ‌بورد شما بنویسد',
  savePasswordPrefix: 'ذخیره رمز عبور برای ',
  updatePasswordPrefix: 'به‌روزرسانی رمز عبور برای ',
  savePasswordOn: 'در',
  neverForSite: 'هرگز برای این سایت',
  notNow: 'اکنون نه',
  aioNetFailedBanner: 'اجرای AIO Net با خطا مواجه شد.',
  aioNetExitedBanner: 'AIO Net به‌صورت غیرمنتظره متوقف شد.',
  restart: 'راه‌اندازی مجدد',
  continueWithoutAioNet: 'ادامه بدون AIO Net',
  showInFolder: 'نمایش در پوشه',
  viewAllDownloads: 'همه دانلودها',
  dismiss: 'بستن',

  aioNetLabel: 'AIO Net',
  aioCleanLabel: 'AIO Clean',
  aioNetOn: 'AIO Net: فعال',
  aioNetOff: 'خاموش (اتصال مستقیم)',
  aioNetStarting: 'در حال شروع',
  aioNetReady: 'فعال',
  aioNetFailed: 'ناموفق',
  aioNetStopped: 'متوقف‌شده',
  aioNetBypassed: 'دور زده شده (اتصال مستقیم)',
  aioNetVpnDisclaimer: 'AIO Net آدرس IP شما را پنهان نمی‌کند و VPN نیست.',
  aioCleanOn: 'AIO Clean: روشن',
  aioCleanOff: 'AIO Clean: خاموش',

  settingsTitle: 'تنظیمات',
  settingsSubtitle:
    'شبکه، مسدودسازی تبلیغات، زبان، به‌روزرسانی، ظاهر، دانلودها و امنیت در aiotube.',
  languageLabel: 'زبان رابط کاربری',
  languageDescription: 'تغییر زبان مرورگر بین انگلیسی و فارسی (راست‌به‌چپ).',
  englishOption: 'English',
  persianOption: 'فارسی',
  enableAioNet: 'فعال کردن AIO Net',
  enableAioNetDesc: 'DNS رمزنگاری‌شده و عبور از محدودیت شبکه فقط برای این مرورگر.',
  connectionState: 'وضعیت اتصال',
  enableAioClean: 'فعال کردن AIO Clean',
  enableAioCleanDesc: 'مسدودسازی تبلیغات و ردیاب‌ها در همه سایت‌ها، بدون نیاز به ری‌استارت.',
  blockedRequestsLabel: 'درخواست‌های مسدودشده (صفحه فعلی)',
  injectedScriptletsLabel: 'اسکریپت‌لت‌های تزریق‌شده (صفحه فعلی)',
  filterListsTitle: 'فهرست‌های فیلتر',
  filterListsNotCached: 'هنوز ذخیره نشده (از طریق AIO Net دانلود می‌شود)',
  filterListsUpdated: 'آخرین به‌روزرسانی {date} · بازسازی هفتگی',
  siteExceptionsTitle: 'استثناهای سایت',
  siteExceptionsDesc: 'AIO Clean در این سایت‌ها و زیردامنه‌های آن‌ها متوقف می‌شود.',
  siteExceptionsEmpty: 'هیچ سایت استثنایی ثبت نشده است.',
  privacySecurityTitle: 'حریم خصوصی و امنیت',
  dangerousSiteTitle: 'هشدار سایت‌های خطرناک',
  dangerousSiteWaiting: 'در انتظار اولین دانلود از طریق AIO Net',
  dangerousSiteActive: '{count} قانون فعال · {updated}',
  dangerousSiteDisclaimer: 'این محافظت پایه است، نه Google Safe Browsing.',
  savedPasswordsTitle: 'رمزهای عبور ذخیره‌شده',
  savedPasswordsCount: '{count} حساب ذخیره‌شده با رمزنگاری سیستم‌عامل.',
  encryptionUnavailableShort: 'رمزنگاری سیستم‌عامل در دسترس نیست — ذخیره رمز غیرفعال است.',
  clearDataDesc: 'پاک‌سازی جداگانه تاریخچه، کوکی‌ها، کش یا رمزهای ذخیره‌شده.',
  updatesTitle: 'به‌روزرسانی‌ها',
  updatesCurrentVersion: 'نسخه فعلی: {version}',
  updatesCheckButton: 'بررسی به‌روزرسانی',
  updatesDownloadButton: 'دانلود نسخه جدید',
  updatesInstallButton: 'راه‌اندازی مجدد و نصب',
  updatesIdle: 'به‌روزرسانی‌ها از طریق GitHub Releases دریافت می‌شوند.',
  updatesDisabled: 'به‌روزرسانی خودکار فقط در نسخه نصب‌شده فعال است.',
  updatesChecking: 'در حال بررسی نسخه جدید...',
  updatesAvailable: 'نسخه {version} آماده دانلود است.',
  updatesNotAvailable: 'شما از آخرین نسخه استفاده می‌کنید.',
  updatesDownloading: 'در حال دانلود ({percent}%)...',
  updatesDownloaded: 'نسخه {version} آماده نصب است.',
  updatesError: 'خطای به‌روزرسانی: {error}',
  generalTitle: 'عمومی',
  homePageLabel: 'صفحه اصلی',
  homePageDesc: 'در شروع، تب جدید و دکمه خانه باز می‌شود: {url}',
  themeLabel: 'پوسته',
  themeDesc: 'انتخاب حالت تیره یا روشن برای رابط مرورگر',
  themeDark: 'تیره',
  themeLight: 'روشن',
  showBookmarksBarLabel: 'نمایش نوار نشانک‌ها',
  showBookmarksBarDesc: 'نمایش نشانک‌های ذخیره‌شده زیر نوار آدرس',
  restoreTabsLabel: 'بازگردانی تب‌های قبلی در شروع',
  restoreTabsDesc: 'در غیر این صورت، aiotube با YouTube باز می‌شود',
  downloadFolderLabel: 'پوشه دانلود',
  change: 'تغییر',
  defaultBrowserLabel: 'مرورگر پیش‌فرض',
  defaultBrowserRegistered: 'aiotube برای لینک‌های http و https ثبت شده است.',
  defaultBrowserPrompt:
    'aiotube را برای باز کردن لینک‌های http و https ثبت کنید. در ویندوز ۱۰/۱۱ از بخش Default apps تأیید کنید.',
  registered: 'ثبت شده',
  setAsDefault: 'تنظیم به عنوان پیش‌فرض',
  sitePermissionsTitle: 'مجوزهای سایت‌ها',
  sitePermissionsEmpty:
    'مجوز ذخیره‌شده‌ای وجود ندارد. دوربین، میکروفون، موقعیت مکانی، اعلان‌ها و خواندن کلیپ‌بورد تا زمان اجازه شما مسدود می‌مانند.',
  resetAll: 'بازنشانی همه',
  shortcutsTitle: 'میانبرهای صفحه‌کلید',
  aboutLicensesTitle: 'مجوزهای متن‌باز',
  aboutLicensesDesc: 'یادداشت‌های شخص ثالث و متن کامل مجوز MIT اجزای استفاده‌شده در aiotube.',
  viewLicenses: 'مشاهده مجوزها',

  bookmarksTitle: 'نشانک‌ها',
  bookmarksEmpty: 'هنوز نشانکی ذخیره نشده است.',
  bookmarkTitlePlaceholder: 'عنوان',
  bookmarkUrlPlaceholder: 'https://example.com',
  historyTitle: 'تاریخچه',
  historySearchPlaceholder: 'جستجو در تاریخچه...',
  historyClearAll: 'پاک کردن تاریخچه',
  historyEmpty: 'تاریخچه مروری وجود ندارد.',
  downloadsTitle: 'دانلودها',
  downloadsClearCompleted: 'پاک کردن تکمیل‌شده‌ها',
  downloadsEmpty: 'دانلودی وجود ندارد.',
  downloadStateProgressing: 'در حال دانلود',
  downloadStateCompleted: 'تکمیل شد',
  downloadStateCancelled: 'لغو شد',
  downloadStateInterrupted: 'متوقف شد',

  passwordsTitle: 'رمزهای عبور',
  passwordsSubtitle:
    'رمزهای ذخیره‌شده با ذخیره‌سازی امن ویندوز رمزنگاری می‌شوند و فقط در HTTPS و فریم اصلی همان دامنه دقیق پر می‌شوند.',
  encryptionUnavailableTitle: 'رمزنگاری سیستم‌عامل در دسترس نیست',
  encryptionUnavailableBody:
    'aiotube از ذخیره رمز به شکل متن ساده خودداری می‌کند. ذخیره و تکمیل خودکار تا فعال شدن رمزنگاری سیستم غیرفعال است.',
  passwordsSearchPlaceholder: 'جستجو بر اساس سایت یا نام کاربری...',
  savedLoginsHeading: 'ورودهای ذخیره‌شده ({count})',
  noMatchingPasswords: 'موردی مطابقت نداشت.',
  noSavedPasswords: 'هنوز رمزی ذخیره نشده است.',
  newPasswordPlaceholder: 'رمز جدید (برای حفظ رمز قبلی خالی بگذارید)',
  saveChanges: 'ذخیره تغییرات',
  neverSaveHeading: 'سایت‌هایی که هرگز ذخیره نمی‌شوند',
  neverSaveEmpty: 'هیچ سایتی در لیست استثنا نیست.',
  passwordCopiedNotice: 'رمز کپی شد. کلیپ‌بورد پس از ۳۰ ثانیه به‌صورت خودکار پاک می‌شود.',
  passwordDecryptFailed: 'رمزگشایی انجام نشد. ممکن است رمزنگاری سیستم در دسترس نباشد.',
  passwordUpdatedNotice: 'ورود ذخیره‌شده به‌روزرسانی شد.',
  copy: 'کپی',
  copied: 'کپی شد',

  clearDataTitle: 'پاک‌سازی اطلاعات مرور',
  clearDataSubtitle: 'دقیقاً انتخاب کنید چه مواردی حذف شوند. هر بخش به‌صورت جداگانه پاک می‌شود.',
  clearHistoryTitle: 'تاریخچه مرور',
  clearHistoryDesc: 'صفحات بازدیدشده را از فهرست تاریخچه محلی حذف می‌کند.',
  clearCookiesTitle: 'کوکی‌ها و سایر داده‌های سایت',
  clearCookiesDesc: 'شما را از بیشتر سایت‌ها خارج می‌کند و حافظه محلی سایت‌ها را پاک می‌کند.',
  clearCacheTitle: 'تصاویر و فایل‌های کش‌شده',
  clearCacheDesc: 'کش موقت وب را برای آزادسازی فضا یا بارگذاری تازه پاک می‌کند.',
  clearPasswordsTitle: 'رمزهای عبور ذخیره‌شده ({count})',
  clearPasswordsDesc: 'تمام رمزهای رمزنگاری‌شده و لیست Never را برای همیشه حذف می‌کند.',
  clearPasswordsConfirm:
    'با این کار تمام {count} رمز عبور ذخیره‌شده برای همیشه حذف می‌شوند. برای ادامه روی «تأیید پاک‌سازی» بزنید.',
  clearSuccess: 'اطلاعات انتخاب‌شده پاک شدند.',
  clearSelectedButton: 'پاک‌سازی موارد انتخاب‌شده',
  confirmClearButton: 'تأیید پاک‌سازی',
  clearing: 'در حال پاک‌سازی...',

  badwareTitle: 'هشدار سایت خطرناک',
  badwareBody:
    'aiotube این صفحه را مسدود کرد زیرا با فهرست سایت‌های خطرناک مطابقت داشت. باز کردن آن ممکن است شما را در معرض بدافزار، فیشینگ یا دانلود ناخواسته قرار دهد.',
  badwareProceed: 'به‌هرحال ادامه به سایت',
  badwareBackToSafety: 'بازگشت به جای امن',

  licensesTitle: 'مجوزهای متن‌باز',
  licensesSubtitle: 'منابع و متن مجوزهای متن‌باز استفاده‌شده در aiotube.',
  licensesUpstreamSection: 'پروژه‌های بالادستی',
  licensesDepsSection: 'وابستگی‌ها و فهرست‌های فیلتر',
  licensesVerbatimSection: 'فایل کامل یادداشت‌ها (THIRD_PARTY_NOTICES.md)',
  licensesVerbatimEmpty: 'متن کامل فایل یادداشت‌ها در نسخه نصب‌شده در دسترس است.',

  extensionsTitle: 'افزونه‌ها',
  extensionsSubtitle: 'مدیریت افزونه‌های نصب‌شده، بررسی به‌روزرسانی و محدودیت‌های سازگاری.',
  extensionsOpenStore: 'دریافت افزونه‌ها',
  extensionsCheckUpdates: 'بررسی به‌روزرسانی',
  extensionsUpdating: 'در حال بررسی...',
  extensionsInstallTitle: 'نصب با لینک فروشگاه یا شناسه',
  extensionsInstallDesc:
    'لینک صفحه فروشگاه یا شناسه ۳۲ کاراکتری افزونه را وارد کنید. پیش از نصب همیشه پنجره تأیید مجوزها نمایش داده می‌شود.',
  extensionsInstallPlaceholder: 'https://chromewebstore.google.com/detail/... یا شناسه افزونه',
  extensionsInstallButton: 'نصب',
  extensionsInstalling: 'در حال نصب...',
  extensionsInstallInvalid: 'یک لینک معتبر فروشگاه Chrome Web Store یا شناسه ۳۲ کاراکتری وارد کنید.',
  extensionsInstallSuccess: 'افزونه با موفقیت نصب شد.',
  extensionsInstalledHeading: 'افزونه‌های نصب‌شده ({count})',
  extensionsEmpty: 'هنوز هیچ افزونه‌ای نصب نشده است. هیچ افزونه‌ای به‌صورت پیش‌فرض نصب نیست.',
  extensionsEnabled: 'فعال',
  extensionsDisabled: 'غیرفعال',
  extensionsPermissionsLabel: 'مجوزها:',
  extensionsNoPermissions: 'موردی اعلام نشده',
  extensionsUnavailable: 'پشتیبانی از افزونه‌ها در این نسخه یا سشن در دسترس نیست.',
  extensionsLimitsTitle: 'محدودیت‌های امنیتی و APIهای پشتیبانی‌نشده',
  extensionsLimitsBody:
    'افزونه‌ها از بخش‌های حساس مرورگر ایزوله هستند و ممکن است برخی APIهای کروم در آن‌ها کار نکند:',
  extensionsLimitsWebRequest:
    'API موسوم به chrome.webRequest در دسترس نیست، چون AIO Clean مالک session.webRequest است.',
  extensionsLimitsProxy:
    'API موسوم به chrome.proxy غیرفعال است تا افزونه‌ها نتوانند تنظیمات AIO Net را تغییر دهند.',
  extensionsLimitsInternal:
    'افزونه‌ها اجازه دسترسی، تغییر یا اجرای اسکریپت روی صفحات داخلی aiotube:// را ندارند.',
  extensionsLimitsVault:
    'افزونه‌ها هیچ دسترسی به خزانه رمزنگاری‌شده رمزهای عبور ندارند.',
};

export const DICTIONARIES: Record<AppLanguage, Translations> = {
  en: EN,
  fa: FA,
};

export function getTranslations(language: AppLanguage): Translations {
  return DICTIONARIES[language] ?? EN;
}

export function formatMessage(
  template: string,
  params: Record<string, string | number>
): string {
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key: string) =>
    key in params ? String(params[key]) : match
  );
}
