"use client";

import { useEffect } from "react";

const SELECTOR = "[data-reveal]";

/**
 * Fades every `data-reveal` element up when it scrolls into view, one after another.
 * Elements are hidden only by a paused animation, so without JavaScript they stay visible.
 */
export function ScrollReveal() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const waiting = new Map<Element, Animation>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries
          // Above the top edge counts too, after a reload halfway down the page.
          .filter((entry) => entry.isIntersecting || entry.boundingClientRect.bottom < 0)
          .forEach(({ target }, i) => {
            const animation = waiting.get(target);
            animation?.effect?.updateTiming({ delay: Math.min(i, 5) * 100 });
            animation?.play();
            waiting.delete(target);
            observer.unobserve(target);
          });
      },
      { rootMargin: "0px 0px -60px" },
    );
    const hide = (element: Element) => {
      if (waiting.has(element)) return;
      const animation = element.animate([{ offset: 0, opacity: 0, translate: "0 32px", scale: ".96" }], {
        duration: 700,
        easing: "cubic-bezier(.22,1,.36,1)",
        fill: "backwards",
      });
      animation.pause();
      waiting.set(element, animation);
      observer.observe(element);
    };

    // What the server already painted on screen stays; hiding it now would flash.
    document.querySelectorAll(SELECTOR).forEach((element) => {
      if (element.getBoundingClientRect().top >= innerHeight) hide(element);
    });

    const mutations = new MutationObserver((records) => {
      for (const [element] of waiting) if (!element.isConnected) waiting.delete(element);
      for (const { addedNodes } of records) {
        for (const node of addedNodes) {
          if (!(node instanceof Element) || !node.isConnected) continue;
          if (node.matches(SELECTOR)) hide(node);
          node.querySelectorAll(SELECTOR).forEach(hide);
        }
      }
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    const showAll = () => {
      waiting.forEach((animation) => animation.cancel());
      waiting.clear();
    };
    addEventListener("beforeprint", showAll);

    return () => {
      removeEventListener("beforeprint", showAll);
      mutations.disconnect();
      observer.disconnect();
      showAll();
    };
  }, []);

  return null;
}
