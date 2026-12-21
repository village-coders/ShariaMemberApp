import React, { useState, useEffect, useContext } from 'react';
import { Download, RefreshCw, WifiOff, X, Share, MoreVertical, PlusSquare, BellRing } from 'lucide-react';
import { canInstallPWA, promptInstallPWA, applyPWAUpdate } from '../pwa';
import { NotificationContext } from '../context/NotificationContext';

const INSTALL_DISMISS_KEY = 'pwa_install_dismissed_until';
const INSTALL_COOLDOWN_MS = 60 * 60 * 1000; // 1 hour

function getDismissedUntil() {
  try {
    return Number(localStorage.getItem(INSTALL_DISMISS_KEY) || 0) || 0;
  } catch {
    return 0;
  }
}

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
  const [pushDismissed, setPushDismissed] = useState(() => sessionStorage.getItem('pwa_push_dismissed') === '1');
  const [updateReady, setUpdateReady] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);

  const isIos = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);
  const isAndroid = typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onInstallReady = () => setCanInstall(true);
    const onInstalled = () => {
      setCanInstall(false);
      setIsStandalone(true);
      setShowInstallModal(false);
      try {
        localStorage.removeItem(INSTALL_DISMISS_KEY);
      } catch {
        // ignore
      }
    };
    const onUpdateReady = () => setUpdateReady(true);
    const onOpenModal = async () => {
      if (canInstallPWA()) {
        const accepted = await promptInstallPWA();
        if (accepted) {
          setCanInstall(false);
          setIsStandalone(true);
          setShowInstallModal(false);
          return;
        }
      }
      setShowInstallModal(true);
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('pwa-install-available', onInstallReady);
    window.addEventListener('pwa-installed', onInstalled);
    window.addEventListener('pwa-update-available', onUpdateReady);
    window.addEventListener('pwa-open-install-modal', onOpenModal);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('pwa-install-available', onInstallReady);
      window.removeEventListener('pwa-installed', onInstalled);
      window.removeEventListener('pwa-update-available', onUpdateReady);
      window.removeEventListener('pwa-open-install-modal', onOpenModal);
    };
  }, []);

  useEffect(() => {
    if (isStandalone) {
      setShowInstallModal(false);
      return;
    }

    const remaining = getDismissedUntil() - Date.now();
    const delay = remaining > 0 ? remaining : 1200;
    const timer = setTimeout(() => {
      if (!isAppStandalone()) {
        setShowInstallModal(true);
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [isStandalone, showInstallModal]);

  const handleInstallClick = async () => {
    if (canInstallPWA()) {
      const accepted = await promptInstallPWA();
      if (accepted) {
        setCanInstall(false);
        setIsStandalone(true);
        setShowInstallModal(false);
        try {
          localStorage.removeItem(INSTALL_DISMISS_KEY);
        } catch {
          // ignore
        }
        return;
      }
    }
    setShowInstallModal(true);
  };

  const handleDismissInstall = () => {
    try {
      localStorage.setItem(INSTALL_DISMISS_KEY, String(Date.now() + INSTALL_COOLDOWN_MS));
    } catch {
      // ignore
    }
    setShowInstallModal(false);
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

      {/* Install App Modal Popup */}
      {!isStandalone && showInstallModal && (
        <div
          onClick={handleDismissInstall}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.58)',
            backdropFilter: 'blur(4px)',
            zIndex: 9995,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-modal-title"
            style={{
              width: '100%',
              maxWidth: 400,
              background: '#fff',
              borderRadius: 20,
              padding: '22px 20px 18px',
              boxShadow: '0 24px 54px rgba(0,0,0,0.26)',
              border: '1px solid rgba(15, 23, 42, 0.08)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 5,
                  flexShrink: 0
                }}>
                  <img src="/pwa-192x192.png" alt={appName} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                </div>
                <div>
                  <div id="pwa-install-modal-title" style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-1)', lineHeight: 1.25 }}>
                    Install {appName}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 2 }}>
                    Install on your device for instant access &amp; alerts
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleDismissInstall}
                aria-label="Close install dialog"
                style={{
                  background: '#f1f5f9',
                  border: 'none',
                  borderRadius: 9,
                  padding: 7,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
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
                style={{ marginTop: 6, borderRadius: 12, padding: 13, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
              >
                <Download size={16} /> Download &amp; Install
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
              onClick={handleDismissInstall}
              className="btn btn-secondary"
              style={{ marginTop: 12, borderRadius: 10, padding: 11, width: '100%' }}
            >
              Maybe Later
            </button>
          </div>
        </div>
      )}
    </>
  );
}
