import { ipcRenderer } from 'electron';
import { IPC_CHANNELS } from '../shared/ipcChannels';
import {
  SKIP_BUTTON_SELECTORS,
  YOUTUBE_AD_HIDE_CSS,
  shouldRunYouTubeFallback,
  type YouTubeFallbackConfig,
} from '../shared/youtubeFallback';

/**
 * YouTube ad-skip/hide fallback for ads that slip past AIO Clean's filter engine.
 * Runs strictly on *.youtube.com. Never opens Google Ad Center, never clicks
 * "Block ad", never changes volume level, and never loads remote code.
 */
function initYouTubeFallback(): void {
  const host = window.location.hostname.toLowerCase();
  if (host !== 'youtube.com' && !host.endsWith('.youtube.com')) {
    return;
  }

  const STYLE_ID = 'aiotube-yt-clean-style';
  let active = false;
  let observer: MutationObserver | null = null;
  let wasAdShowing = false;
  let savedMuted: boolean | null = null;
  let savedPlaybackRate: number | null = null;

  function ensureCss(): void {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = YOUTUBE_AD_HIDE_CSS;
    const parent = document.head || document.documentElement;
    parent?.appendChild(style);
  }

  function removeCss(): void {
    document.getElementById(STYLE_ID)?.remove();
  }

  function isVisible(el: HTMLElement): boolean {
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function clickSkipIfVisible(): boolean {
    for (const selector of SKIP_BUTTON_SELECTORS) {
      const btn = document.querySelector<HTMLElement>(selector);
      if (btn && isVisible(btn)) {
        btn.click();
        return true;
      }
    }
    return false;
  }

  function handlePlayerMutation(): void {
    if (!active) return;

    const player =
      document.getElementById('movie_player') ||
      document.querySelector<HTMLElement>('.html5-video-player');
    const video = document.querySelector<HTMLVideoElement>('video.html5-main-video, video');

    if (!player || !video) return;

    const adShowing = player.classList.contains('ad-showing');

    if (adShowing) {
      if (!wasAdShowing) {
        wasAdShowing = true;
        savedMuted = video.muted;
        savedPlaybackRate = video.playbackRate;
      }

      if (!video.muted) {
        video.muted = true;
      }

      if (!clickSkipIfVisible()) {
        if (Number.isFinite(video.duration) && video.duration > 0 && video.currentTime < video.duration - 0.1) {
          video.currentTime = video.duration;
        }
      }
    } else if (wasAdShowing) {
      wasAdShowing = false;
      if (savedMuted !== null) {
        video.muted = savedMuted;
        savedMuted = null;
      }
      if (savedPlaybackRate !== null) {
        video.playbackRate = savedPlaybackRate;
        savedPlaybackRate = null;
      }
    }
  }

  function startObserver(): void {
    ensureCss();
    if (observer) return;
    observer = new MutationObserver(() => handlePlayerMutation());
    const root = document.documentElement;
    if (root) {
      observer.observe(root, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class'],
      });
    }
    handlePlayerMutation();
  }

  function stopObserver(): void {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    removeCss();
    if (wasAdShowing) {
      const video = document.querySelector<HTMLVideoElement>('video.html5-main-video, video');
      if (video) {
        if (savedMuted !== null) video.muted = savedMuted;
        if (savedPlaybackRate !== null) video.playbackRate = savedPlaybackRate;
      }
      wasAdShowing = false;
      savedMuted = null;
      savedPlaybackRate = null;
    }
  }

  function applyConfig(config: YouTubeFallbackConfig): void {
    const nextActive = shouldRunYouTubeFallback(window.location.href, config);
    if (nextActive === active) return;
    active = nextActive;
    if (active) {
      startObserver();
    } else {
      stopObserver();
    }
  }

  ipcRenderer.on(IPC_CHANNELS.YT_FALLBACK_CONFIG_CHANGED, (_event, config: YouTubeFallbackConfig) => {
    if (config && typeof config.enabled === 'boolean' && Array.isArray(config.exceptions)) {
      applyConfig(config);
    }
  });

  const bootstrap = () => {
    void ipcRenderer
      .invoke(IPC_CHANNELS.YT_FALLBACK_GET_CONFIG)
      .then((config: YouTubeFallbackConfig) => {
        if (config && typeof config.enabled === 'boolean' && Array.isArray(config.exceptions)) {
          applyConfig(config);
        }
      })
      .catch(() => {
        // Ignore if unavailable.
      });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
  } else {
    bootstrap();
  }
}

initYouTubeFallback();

/**
 * Top-frame HTTPS-only password capture and autofill.
 * Never runs in subframes or over plain HTTP. Origin is derived strictly in main.
 */
function initPasswordAutofillAndCapture(): void {
  if (window.self !== window.top) return;
  if (window.location.protocol !== 'https:') return;

  function isVisibleInput(el: HTMLInputElement): boolean {
    if (el.disabled || el.readOnly) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function findUsernameInput(
    scope: ParentNode,
    passwordInput: HTMLInputElement
  ): HTMLInputElement | null {
    const candidates = Array.from(
      scope.querySelectorAll<HTMLInputElement>(
        'input[autocomplete="username"], input[type="email"], input[type="text"], input:not([type])'
      )
    ).filter(isVisibleInput);

    if (candidates.length === 0) return null;

    const preferred = candidates.find((el) => {
      const auto = (el.getAttribute('autocomplete') || '').toLowerCase();
      const name = (el.name || '').toLowerCase();
      const id = (el.id || '').toLowerCase();
      return (
        auto === 'username' ||
        el.type === 'email' ||
        name.includes('user') ||
        name.includes('email') ||
        name.includes('login') ||
        id.includes('user') ||
        id.includes('email') ||
        id.includes('login')
      );
    });
    if (preferred) return preferred;

    // Fallback to the closest text input appearing before the password field.
    const preceding = candidates.filter((el) => {
      const pos = el.compareDocumentPosition(passwordInput);
      return Boolean(pos & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    return preceding.length > 0 ? preceding[preceding.length - 1] : candidates[0];
  }

  function setInputValue(input: HTMLInputElement, value: string): void {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    if (setter) {
      setter.call(input, value);
    } else {
      input.value = value;
    }
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function tryAutofill(): void {
    const passwordInputs = Array.from(
      document.querySelectorAll<HTMLInputElement>('input[type="password"]')
    ).filter(isVisibleInput);

    if (passwordInputs.length === 0) return;

    void ipcRenderer
      .invoke(IPC_CHANNELS.VAULT_GET_AUTOFILL)
      .then((cred: { username: string; password: string } | null) => {
        if (!cred || typeof cred.username !== 'string' || typeof cred.password !== 'string') {
          return;
        }
        const pwInput = passwordInputs.find((el) => !el.value) ?? null;
        if (!pwInput) return;

        const scope: ParentNode = pwInput.form || document;
        const userInput = findUsernameInput(scope, pwInput);
        if (userInput && !userInput.value) {
          setInputValue(userInput, cred.username);
        }
        setInputValue(pwInput, cred.password);
      })
      .catch(() => {
        // Ignore if unavailable.
      });
  }

  document.addEventListener(
    'submit',
    (event) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;

      const pwInputs = Array.from(
        form.querySelectorAll<HTMLInputElement>('input[type="password"]')
      ).filter((el) => isVisibleInput(el) && el.value.length > 0);

      if (pwInputs.length === 0) return;
      const pwInput = pwInputs[0];
      const userInput = findUsernameInput(form, pwInput);
      const username = userInput?.value?.trim() ?? '';
      const password = pwInput.value;
      if (!username || !password) return;

      void ipcRenderer
        .invoke(IPC_CHANNELS.VAULT_LOGIN_SUBMITTED, { username, password })
        .catch(() => {
          // Ignore errors without logging credentials.
        });
    },
    true
  );

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', tryAutofill, { once: true });
  } else {
    tryAutofill();
  }
}

initPasswordAutofillAndCapture();
