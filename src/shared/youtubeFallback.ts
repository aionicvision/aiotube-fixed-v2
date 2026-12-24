import { isSiteExcepted } from './adblock';

export const YOUTUBE_AD_HIDE_CSS = `
ytd-ad-slot-renderer,
ytd-in-feed-ad-layout-renderer,
ytd-banner-promo-renderer,
ytd-promoted-sparkles-web-renderer,
ytd-promoted-video-renderer,
ytd-display-ad-renderer,
ytd-companion-slot-renderer,
ytd-action-companion-ad-renderer,
ytd-video-masthead-ad-v3-renderer,
ytd-primetime-promo-renderer,
ytd-player-legacy-desktop-watch-ads-renderer,
ytd-statement-banner-renderer,
#masthead-ad,
#player-ads,
.ytd-merch-shelf-renderer,
.video-ads.ytp-ad-module,
.ytp-ad-overlay-container,
.ytp-ad-image-overlay,
.ytp-ad-text-overlay {
  display: none !important;
}
`;

export const SKIP_BUTTON_SELECTORS = [
  '.ytp-skip-ad-button',
  '.ytp-ad-skip-button',
  '.ytp-ad-skip-button-modern',
  'button.ytp-ad-skip-button-text',
] as const;

export interface YouTubeFallbackConfig {
  enabled: boolean;
  exceptions: string[];
}

export function shouldRunYouTubeFallback(
  rawUrl: string,
  config: YouTubeFallbackConfig
): boolean {
  if (!config.enabled) return false;
  let host = '';
  try {
    host = new URL(rawUrl).hostname.toLowerCase();
  } catch {
    return false;
  }
  if (host !== 'youtube.com' && !host.endsWith('.youtube.com')) {
    return false;
  }
  return !isSiteExcepted(rawUrl, config.exceptions);
}
