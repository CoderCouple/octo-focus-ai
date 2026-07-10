"use client";

import { useEffect } from "react";

const DEAD_HOST = "via.placeholder.com";
const REPLACEMENT_HOST = "placehold.co";
const INSTALL_FLAG = "__octoPlaceholderShimInstalled";

function rewriteUrl(url: string): string | null {
  if (typeof url !== "string" || !url) return null;
  if (!url.includes(DEAD_HOST)) return null;
  return url.replace(DEAD_HOST, REPLACEMENT_HOST);
}

/**
 * `via.placeholder.com` was widely used as a fake-image URL in demo
 * content and starter templates. The service started returning 502
 * sometime in 2024–2025 and hasn't recovered — every user note or
 * component that pasted such a URL spams the console on every render
 * and loops through React + BlockNote mutation observers.
 *
 * A pure `error`-event listener isn't enough because the browser
 * fetches the image the moment `<img src=...>` is set, then the retry
 * on error just spawns another network hit. To stop the 502 from
 * hitting the wire in the first place, we intercept the assignment
 * itself by overriding the `src` setter on `HTMLImageElement.prototype`
 * (delegates to the original setter with the swapped host). This
 * catches every assignment path — JSX render, direct DOM, third-party
 * libraries, imperative `img.src = ...`.
 *
 * For belt-and-braces, `setAttribute("src", ...)` and `srcset` get the
 * same treatment, plus a document-level `error` capture listener as a
 * final safety net.
 *
 * The shim is a no-op after first install, and it's a no-op on the
 * server (guards on `typeof window`).
 */
export function DeadPlaceholderShim() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const w = window as Window & { [INSTALL_FLAG]?: true };
    if (w[INSTALL_FLAG]) return;
    w[INSTALL_FLAG] = true;

    // 1. Override the `src` property setter on <img>.
    const proto = HTMLImageElement.prototype;
    const originalDescriptor =
      Object.getOwnPropertyDescriptor(proto, "src") ??
      Object.getOwnPropertyDescriptor(HTMLElement.prototype, "src");
    if (originalDescriptor?.set && originalDescriptor.get) {
      const origSet = originalDescriptor.set;
      const origGet = originalDescriptor.get;
      Object.defineProperty(proto, "src", {
        configurable: true,
        enumerable: true,
        get() {
          return origGet.call(this);
        },
        set(value: string) {
          const swapped = rewriteUrl(String(value));
          origSet.call(this, swapped ?? value);
        },
      });
    }

    // 2. Override `srcset` for `<img srcset>` and `<source srcset>`.
    for (const target of [HTMLImageElement.prototype, HTMLSourceElement.prototype]) {
      const desc =
        Object.getOwnPropertyDescriptor(target, "srcset") ??
        Object.getOwnPropertyDescriptor(HTMLElement.prototype, "srcset");
      if (!desc?.set || !desc.get) continue;
      const origSet = desc.set;
      const origGet = desc.get;
      Object.defineProperty(target, "srcset", {
        configurable: true,
        enumerable: true,
        get() {
          return origGet.call(this);
        },
        set(value: string) {
          const swapped = rewriteUrl(String(value));
          origSet.call(this, swapped ?? value);
        },
      });
    }

    // 3. Wrap `setAttribute` on <img> and <source> so
    //    `el.setAttribute("src", ...)` gets the same swap.
    const origSetAttribute = Element.prototype.setAttribute;
    Element.prototype.setAttribute = function shimmedSetAttribute(
      name: string,
      value: string,
    ): void {
      if (
        (name === "src" || name === "srcset") &&
        (this instanceof HTMLImageElement || this instanceof HTMLSourceElement)
      ) {
        const swapped = rewriteUrl(String(value));
        return origSetAttribute.call(this, name, swapped ?? value);
      }
      return origSetAttribute.call(this, name, value);
    };

    // 4. Final safety net: catch already-broken images that slipped
    //    through (e.g. inline SVG image hrefs) and rewrite them on
    //    the error event. Capture phase so we see the img error.
    function onError(event: Event) {
      const target = event.target;
      if (!(target instanceof HTMLImageElement)) return;
      const swapped = rewriteUrl(target.src);
      if (swapped) target.src = swapped;
    }
    document.addEventListener("error", onError, true);
  }, []);

  return null;
}
