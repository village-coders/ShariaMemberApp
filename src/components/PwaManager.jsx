import React, { useState, useEffect } from 'react';
import { Download, RefreshCw, WifiOff, X, Share } from 'lucide-react';
import { canInstallPWA, promptInstallPWA, applyPWAUpdate } from '../pwa';

export default function PwaManager({ appName = 'HFA App' }) {
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [canInstall, setCanInstall] = useState(canInstallPWA());
  const [isIosTip, setIsIosTip] = useState(false);
  const [dismissed, setDismissed] = useState(() => localStorage.getItem('pwa_install_dismissed') === '1');
  const [updateReady, setUpdateReady] = useState(false);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onInstallReady = () => setCanInstall(true);
    const onInstalled = () => {
      setCanInstall(false);
      setIsIosTip(false);
    };
    const onUpdateReady = () => setUpdateReady(true);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('pwa-install-available', onInstallReady);
    window.addEventListener('pwa-installed', onInstalled);
    window.addEventListener('pwa-update-available', onUpdateReady);

    // Check if iOS Safari not in standalone mode
    const isStandalone = window.matchMedia?.('(display-mode: standalone)')?.matches || window.navigator.standalone === true;
    const isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
    if (isIos && !isStandalone) {
      setIsIosTip(true);
    }

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('pwa-install-available', onInstallReady);
      window.removeEventListener('pwa-installed', onInstalled);
      window.removeEventListener('pwa-update-available', onUpdateReady);
    };
  }, []);

  const handleInstall = async () => {
    const accepted = await promptInstallPWA();
    if (accepted) {
      setCanInstall(false);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    localStorage.setItem('pwa_install_dismissed', '1');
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

      {!dismissed && (canInstall || isIosTip) && (
        <div style={{
          margin: '10px 14px 0',
          padding: '10px 12px',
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
              width: 34,
              height: 34,
              borderRadius: 9,
              background: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              padding: 3
            }}>
              <img src="/hfa-logo.png" alt="HFA" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, lineHeight: 1.2 }}>
                Install {appName}
              </div>
              <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.88)', marginTop: 2, lineHeight: 1.3 }}>
                {canInstall ? (
                  'Add to your home screen for a fast native app experience'
                ) : (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, flexWrap: 'wrap' }}>
                    Tap <Share size={11} /> then &ldquo;Add to Home Screen&rdquo;
                  </span>
                )}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            {canInstall && (
              <button
                type="button"
                onClick={handleInstall}
                style={{
                  background: '#fff',
                  color: '#1B5E20',
                  border: 'none',
                  borderRadius: 8,
                  padding: '6px 10px',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4
                }}
              >
                <Download size={13} /> Install
              </button>
            )}
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss install prompt"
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
    </>
  );
}
