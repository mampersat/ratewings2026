"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import Script from "next/script";

type TurnstileSize = "normal" | "flexible" | "compact";

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement,
        opts: {
          sitekey: string;
          callback: (token: string) => void;
          "error-callback"?: () => void;
          "expired-callback"?: () => void;
          theme?: "light" | "dark" | "auto";
          size?: TurnstileSize;
        }
      ) => string;
      reset: (widgetId?: string) => void;
    };
  }
}

type Props = {
  onToken: (token: string) => void;
  theme?: "light" | "dark" | "auto";
  size?: TurnstileSize;
  ref?: Ref<TurnstileHandle>;
};

export type TurnstileHandle = { reset: () => void };

export default function TurnstileWidget({ onToken, theme = "auto", size = "normal", ref }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  useImperativeHandle(ref, () => ({
    reset() {
      const widgetId = widgetIdRef.current;
      if (widgetId !== null) window.turnstile?.reset(widgetId);
    },
  }), []);

  useEffect(() => {
    if (!siteKey || !containerRef.current) return;
    if (widgetIdRef.current) return;

    const tryRender = () => {
      if (!window.turnstile || !containerRef.current) return false;
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        theme,
        size,
        callback: onToken,
        "expired-callback": () => onToken(""),
        "error-callback": () => onToken(""),
      });
      return true;
    };

    if (!tryRender()) {
      const interval = setInterval(() => {
        if (tryRender()) clearInterval(interval);
      }, 100);
      return () => clearInterval(interval);
    }
  }, [siteKey, theme, size, onToken]);

  if (!siteKey) return null;

  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="afterInteractive" async defer />
      <div ref={containerRef} />
    </>
  );
}
