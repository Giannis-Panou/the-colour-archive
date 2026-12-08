/*
 * The phone's back gesture (and Android's back button) as a way to close things. While a dialog,
 * select mode or a menu is open, Back closes it instead of leaving the page, and on the first page
 * of the installed app, instead of closing the app. Built on the browser's CloseWatcher (Chrome
 * and Edge, including on Android); elsewhere Back keeps its usual meaning.
 */

interface CloseWatcherLike {
  onclose: (() => void) | null;
  destroy(): void;
}

type CloseWatcherConstructor = new () => CloseWatcherLike;

/**
 * Calls `onRequest` when the person asks to close something: the back gesture or button, or Escape.
 * The newest listener hears it first, so the top dialog closes before the one beneath it. If the
 * thing stays open (it asked "Discard your changes?" first), the next Back asks again.
 * Returns a function that stops listening; call it when the thing closes.
 */
export function listenForCloseRequest(onRequest: () => void): () => void {
  const Watcher = (window as unknown as { CloseWatcher?: CloseWatcherConstructor }).CloseWatcher;
  if (!Watcher) return () => {};
  let watcher: CloseWatcherLike | null = null;
  const arm = () => {
    try {
      watcher = new Watcher();
    } catch {
      watcher = null;
      return;
    }
    watcher.onclose = () => {
      // A watcher closes for good once used: listen again straight away, then answer.
      arm();
      onRequest();
    };
  };
  arm();
  return () => {
    watcher?.destroy();
    watcher = null;
  };
}

/**
 * When the installed app opens straight onto an inner page (restored by the phone, or from a link),
 * there's nothing behind it, so Back would close the app. Putting Home beneath it lets Back go Home
 * first, as in other apps. Share links are left alone: Back returns to wherever the link came from.
 */
export function putHomeBeneathFirstPage() {
  const installed = window.matchMedia?.("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const { pathname, search, hash } = window.location;
  // The router marks every entry it makes, so an unmarked one is a fresh start, not a reload.
  if (!installed || pathname === "/" || pathname.startsWith("/s/") || window.history.state !== null) return;
  window.history.replaceState(null, "", "/");
  window.history.pushState(null, "", pathname + search + hash);
}
