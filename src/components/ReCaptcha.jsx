import React, { useEffect, useRef, memo } from 'react';

const DEFAULT_SITE_KEY =
  import.meta.env.VITE_TURNSTILE_SITE_KEY ||
  import.meta.env.VITE_RECAPTCHA_SITE_KEY ||
  '0x4AAAAAAG7M4TC_fJ-V89y0';

function ReCaptchaComponent({
  siteKey = DEFAULT_SITE_KEY,
  onChange,
  onExpired,
  onError,
  widgetRef
}) {
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);
  const renderedRef = useRef(false);

  // Keep latest callbacks in refs so parent re-renders never destroy/re-render the Turnstile widget
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const onExpiredRef = useRef(onExpired);
  onExpiredRef.current = onExpired;

  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  useEffect(() => {
    let isMounted = true;

    const renderWidget = () => {
      if (!isMounted || !containerRef.current || !window.turnstile || renderedRef.current) {
        return;
      }

      try {
        if (containerRef.current.hasChildNodes()) {
          return;
        }

        const id = window.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          theme: 'light',
          callback: (token) => {
            onChangeRef.current?.(token);
          },
          'expired-callback': () => {
            onExpiredRef.current?.();
          },
          'error-callback': () => {
            onErrorRef.current?.();
          }
        });

        widgetIdRef.current = id;
        renderedRef.current = true;

        if (widgetRef) {
          widgetRef.current = {
            reset: () => {
              if (window.turnstile && widgetIdRef.current !== null) {
                try {
                  window.turnstile.reset(widgetIdRef.current);
                } catch (e) {
                  console.warn('[Turnstile] reset notice:', e);
                }
              }
            },
            getResponse: () => {
              if (window.turnstile && widgetIdRef.current !== null) {
                try {
                  return window.turnstile.getResponse(widgetIdRef.current) || '';
                } catch {
                  return '';
                }
              }
              return '';
            }
          };
        }
      } catch (err) {
        console.warn('[Turnstile] render notice:', err);
      }
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      const scriptId = 'cloudflare-turnstile-script';
      let script = document.getElementById(scriptId);
      if (!script) {
        script = document.createElement('script');
        script.id = scriptId;
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }

      const interval = setInterval(() => {
        if (window.turnstile) {
          clearInterval(interval);
          renderWidget();
        }
      }, 100);

      return () => {
        isMounted = false;
        clearInterval(interval);
        if (window.turnstile && widgetIdRef.current !== null) {
          try {
            window.turnstile.remove(widgetIdRef.current);
          } catch {
            // ignore
          }
          widgetIdRef.current = null;
          renderedRef.current = false;
        }
      };
    }

    return () => {
      isMounted = false;
      if (window.turnstile && widgetIdRef.current !== null) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // ignore
        }
        widgetIdRef.current = null;
        renderedRef.current = false;
      }
    };
  }, [siteKey, widgetRef]);

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        margin: '16px 0 8px 0',
        minHeight: '65px',
        overflowX: 'auto',
        maxWidth: '100%'
      }}
    >
      <div ref={containerRef} />
    </div>
  );
}

export default memo(ReCaptchaComponent);
