/**
 * Shared test setup for the web app.
 *
 * jsdom does not implement `window.matchMedia`, which is used by the shared
 * reading comfort store (`useReducedMotionPreference`) and by framer-motion.
 * The stub reports "no reduced motion" by default; individual tests can
 * override it through `vi.stubGlobal`.
 */
if (typeof window !== "undefined" && typeof window.matchMedia !== "function") {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: (query: string): MediaQueryList =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      }) as MediaQueryList,
  });
}
