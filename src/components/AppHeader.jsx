import React, { useContext, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { NotificationContext } from '../context/NotificationContext';
import { LogOut, Bell, Download } from 'lucide-react';
import hfaLogo from '../assets/hfa-logo.png';
import NotificationCenter from './NotificationCenter';
import { isAppStandalone } from './PwaManager';

export default function AppHeader({ title }) {
  const { user, logout } = useContext(AuthContext);
  const notifCtx = useContext(NotificationContext);
  const badgeCount = notifCtx?.totalBadgeCount || 0;
  const [notifOpen, setNotifOpen] = useState(false);

  return (
    <>
      <header className="app-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
          <div style={{
            background: '#fff',
            borderRadius: '8px',
            padding: '4px 6px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}>
            <img
              src={hfaLogo}
              alt="HFA"
              style={{ height: '26px', objectFit: 'contain', display: 'block' }}
            />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '15px', fontWeight: 700, color: '#fff', lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{title}</div>
            <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.75)', marginTop: '1px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user?.full_name} &middot; {user?.role?.replace(/_/g, ' ')}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
          {!isAppStandalone() && (
            <button
              onClick={() => window.dispatchEvent(new CustomEvent('pwa-open-install-modal'))}
              style={{
                background: 'rgba(255,255,255,0.15)',
                border: 'none',
                color: 'white',
                cursor: 'pointer',
                borderRadius: '8px',
                padding: '7px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              title="Download App"
              aria-label="Download App"
            >
              <Download size={18} />
            </button>
          )}
          <button
            onClick={() => setNotifOpen(true)}
            style={{
              position: 'relative',
              background: 'rgba(255,255,255,0.15)',
              border: 'none',
              color: 'white',
              cursor: 'pointer',
              borderRadius: '8px',
              padding: '7px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            title="Notifications"
            aria-label="Notifications"
          >
            <Bell size={18} />
            {badgeCount > 0 && (
              <span style={{
                position: 'absolute',
                top: -4,
                right: -4,
                minWidth: 17,
                height: 17,
                padding: '0 4px',
                borderRadius: 99,
                background: '#ef4444',
                color: '#fff',
                fontSize: 10,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1.5px solid #1B5E20'
              }}>
                {badgeCount > 99 ? '99+' : badgeCount}
              </span>
            )}
          </button>
          <button
            onClick={logout}
            style={{
              background: 'rgba(255,255,255,0.15)',
              border: 'none',
              color: 'white',
              cursor: 'pointer',
              borderRadius: '8px',
              padding: '7px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            title="Logout"
            aria-label="Logout"
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>
      <NotificationCenter isOpen={notifOpen} onClose={() => setNotifOpen(false)} />
    </>
  );
}
