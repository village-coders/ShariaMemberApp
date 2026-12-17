import React, { useState, useEffect, useContext } from 'react';
import { Download, RefreshCw, WifiOff, X, Share, Smartphone, MoreVertical, PlusSquare, BellRing } from 'lucide-react';
import { canInstallPWA, promptInstallPWA, applyPWAUpdate } from '../pwa';
import { NotificationContext } from '../context/NotificationContext';

export function isAppStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    window.navigator.standalone === true
  );
}

export default function PwaManager({ appName = 'HFA App', showPushPrompt = false }) {
  const notifCtx = useContext(NotificationContext);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [canInstall, setCanInstall] = useState(canInstallPWA());
  const [isStandalone, setIsStandalone] = useState(isAppStandalone());
  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem('pwa_banner_dismissed') === '1');
  const [pushDismissed, setPushDismissed] = useState(() => sessionStorage.getItem('pwa_push_dismissed') === '1');
  const [updateReady, setUpdateReady] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  const isIos = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);
  const isAndroid = typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onInstallReady = () => setCanInstall(true);
    const onInstalled = () => {
      setCanInstall(false);
      setIsStandalone(true);
      setShowGuide(false);
    };
    const onUpdateReady = () => setUpdateReady(true);
    const onOpenGuide = async () => {
      if (canInstallPWA()) {
        const accepted = await promptInstallPWA();
        if (accepted) {
          setCanInstall(false);
          setIsStandalone(true);
          return;
        }
      }
      setShowGuide(true);
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('pwa-install-available', onInstallReady);
    window.addEventListener('pwa-installed', onInstalled);
    window.addEventListener('pwa-update-available', onUpdateReady);
    window.addEventListener('pwa-open-install-modal', onOpenGuide);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('pwa-install-available', onInstallReady);
      window.removeEventListener('pwa-installed', onInstalled);
      window.removeEventListener('pwa-update-available', onUpdateReady);
      window.removeEventListener('pwa-open-install-modal', onOpenGuide);
    };
  }, []);

  const handleInstallClick = async () => {
    if (canInstall) {
      const accepted = await promptInstallPWA();
      if (accepted) {
        setCanInstall(false);
        setIsStandalone(true);
        return;
      }
    }
    setShowGuide(true);
  };

  const handleDismiss = () => {
    setDismissed(true);
    sessionStorage.setItem('pwa_banner_dismissed', '1');
  };

  return (
    <>
      {!isOnline && (
        <div style={{
          background: '#b45309',
          color: '#fff',
          fontSize: 12,
          fontWeight: 600,
          padding: '6px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          zIndex: 150
        }}>
          <WifiOff size={14} />
          You are offline — some live actions require a connection
        </div>
      )}

      {updateReady && (
        <div style={{
          background: '#0f172a',
          color: '#fff',
          fontSize: 12.5,
          padding: '8px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          zIndex: 150
        }}>
          <span style={{ fontWeight: 500 }}>A new update is ready.</span>
          <button
            type="button"
            onClick={applyPWAUpdate}
            style={{
              background: '#22c55e',
              color: '#052e16',
              border: 'none',
              borderRadius: 8,
              padding: '5px 10px',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4
            }}
          >
            <RefreshCw size={12} /> Update
          </button>
        </div>
      )}

      {!isStandalone && !dismissed && (
        <div style={{
          margin: '10px 14px 0',
          padding: '11px 12px',
          borderRadius: 12,
          background: 'linear-gradient(135deg, #1B5E20 0%, #2E7D32 100%)',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          boxShadow: '0 4px 14px rgba(27,94,32,0.22)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
            <div style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              padding: 4
            }}>
              <img src="/pwa-192x192.png" alt="HFA" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.2 }}>
                Download {appName}
              </div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.88)', marginTop: 2, lineHeight: 1.3 }}>
                Install on your device for instant access &amp; alerts
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            <button
              type="button"
              onClick={handleInstallClick}
              style={{
                background: '#fff',
                color: '#1B5E20',
                border: 'none',
                borderRadius: 8,
                padding: '7px 11px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5
              }}
            >
              <Download size={13} /> Download
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss download prompt"
              style={{
                background: 'rgba(255,255,255,0.16)',
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                padding: 5,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {showPushPrompt && notifCtx?.deviceAlertPermission === 'default' && !pushDismissed && (
        <div style={{
          margin: '10px 14px 0',
          padding: '10px 12px',
          borderRadius: 12,
          background: '#eff6ff',
          border: '1px solid #bfdbfe',
          color: '#1e3a8a',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0, flex: 1 }}>
            <BellRing size={18} color="#2563eb" style={{ flexShrink: 0 }} />
            <div style={{ fontSize: 12, lineHeight: 1.3 }}>
              <strong>Enable App Notifications</strong> to receive instant alerts even when closed.
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => notifCtx.requestDeviceAlerts()}
              style={{
                background: '#2563eb',
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                padding: '6px 10px',
                fontSize: 11.5,
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              Allow
            </button>
            <button
              type="button"
              onClick={() => {
                setPushDismissed(true);
                sessionStorage.setItem('pwa_push_dismissed', '1');
              }}
              aria-label="Dismiss notification prompt"
              style={{
                background: 'transparent',
                color: '#64748b',
                border: 'none',
                padding: 4,
                cursor: 'pointer',
                display: 'flex'
              }}
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Install Guide Modal when native prompt isn't directly available */}
      {showGuide && (
        <div
          onClick={() => setShowGuide(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            backdropFilter: 'blur(3px)',
            zIndex: 9995,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 400,
              background: '#fff',
              borderRadius: 18,
              padding: '20px 18px',
              boxShadow: '0 20px 50px rgba(0,0,0,0.25)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: 'var(--primary-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Smartphone size={20} color="var(--primary)" />
                </div>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-1)' }}>
                    Install {appName}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-3)' }}>
                    Use it just like a native mobile app
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                style={{
                  background: '#f1f5f9',
                  border: 'none',
                  borderRadius: 8,
                  padding: 6,
                  cursor: 'pointer'
                }}
              >
                <X size={16} color="var(--text-2)" />
              </button>
            </div>

            {canInstall ? (
              <button
                type="button"
                onClick={handleInstallClick}
                className="btn btn-primary"
                style={{ marginTop: 8, borderRadius: 12, padding: 13 }}
              >
                <Download size={16} /> Install App Now
              </button>
            ) : isIos ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13, color: 'var(--text-2)', lineHeight: 1.45 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#f8fafc', padding: 10, borderRadius: 10 }}>
                  <Share size={18} color="var(--primary)" style={{ flexShrink: 0 }} />
                  <span>1. Tap the <strong>Share</strong> button at the bottom of Safari.</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#f8fafc', padding: 10, borderRadius: 10 }}>
                  <PlusSquare size={18} color="var(--primary)" style={{ flexShrink: 0 }} />
                  <span>2. Scroll down and tap <strong>&ldquo;Add to Home Screen&rdquo;</strong>.</span>
                </div>
                <div style={{ background: '#f8fafc', padding: 10, borderRadius: 10 }}>
                  <span>3. Tap <strong>Add</strong> in the top right to install.</span>
                </div>
              </div>
            ) : isAndroid ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13, color: 'var(--text-2)', lineHeight: 1.45 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#f8fafc', padding: 10, borderRadius: 10 }}>
                  <MoreVertical size={18} color="var(--primary)" style={{ flexShrink: 0 }} />
                  <span>1. Tap the <strong>⋮ Menu</strong> button in your browser&apos;s top right corner.</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#f8fafc', padding: 10, borderRadius: 10 }}>
                  <Download size={18} color="var(--primary)" style={{ flexShrink: 0 }} />
                  <span>2. Tap <strong>&ldquo;Install app&rdquo;</strong> or <strong>&ldquo;Add to Home screen&rdquo;</strong>.</span>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13, color: 'var(--text-2)', lineHeight: 1.45 }}>
                <div style={{ background: '#f8fafc', padding: 10, borderRadius: 10 }}>
                  1. Click the <strong>Install icon</strong> in the right side of your browser&apos;s address bar (or open the browser menu <strong>⋮</strong>).
                </div>
                <div style={{ background: '#f8fafc', padding: 10, borderRadius: 10 }}>
                  2. Select <strong>&ldquo;Install {appName}&rdquo;</strong> to download it to your device.
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="btn btn-secondary"
              style={{ marginTop: 14, borderRadius: 10, padding: 10 }}
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
