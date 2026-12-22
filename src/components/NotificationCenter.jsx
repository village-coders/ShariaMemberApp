import React, { useContext, useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { NotificationContext } from '../context/NotificationContext';
import {
  Bell,
  X,
  CheckCheck,
  ChevronRight,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Info,
  BellRing,
  Sparkles
} from 'lucide-react';

function timeAgo(dateVal) {
  if (!dateVal) return '';
  const diff = Math.floor((Date.now() - new Date(dateVal).getTime()) / 1000);
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return new Date(dateVal).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function TypeIcon({ type }) {
  if (type === 'warning') return <AlertTriangle size={16} color="#d97706" />;
  if (type === 'success') return <CheckCircle2 size={16} color="#16a34a" />;
  if (type === 'error') return <AlertTriangle size={16} color="#dc2626" />;
  return <Info size={16} color="var(--primary)" />;
}

export default function NotificationCenter({ isOpen, onClose }) {
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    todoItems,
    liveAlert,
    dismissLiveAlert,
    markAsRead,
    markAllAsRead,
    notificationCategories = [],
    deviceAlertPermission,
    requestDeviceAlerts
  } = useContext(NotificationContext);

  const [activeCategory, setActiveCategory] = useState('all');

  useEffect(() => {
    if (!isOpen) setActiveCategory('all');
  }, [isOpen]);

  const categoryCounts = useMemo(() => {
    const counts = { all: todoItems.length + notifications.length };
    for (const item of todoItems) {
      if (item.category) counts[item.category] = (counts[item.category] || 0) + 1;
    }
    for (const n of notifications) {
      if (n.category) counts[n.category] = (counts[n.category] || 0) + 1;
    }
    return counts;
  }, [todoItems, notifications]);

  const filteredTodos = useMemo(
    () => (activeCategory === 'all' ? todoItems : todoItems.filter(t => t.category === activeCategory)),
    [todoItems, activeCategory]
  );

  const filteredNotifications = useMemo(
    () => (activeCategory === 'all' ? notifications : notifications.filter(n => n.category === activeCategory)),
    [notifications, activeCategory]
  );

  useEffect(() => {
    if (!liveAlert) return;
    const t = setTimeout(() => dismissLiveAlert(), 6500);
    return () => clearTimeout(t);
  }, [liveAlert, dismissLiveAlert]);

  const handleTodoClick = (item) => {
    onClose?.();
    if (item.route) {
      navigate(item.route, item.routeState ? { state: item.routeState } : undefined);
    }
  };

  const handleNotificationClick = async (n) => {
    if (!n.is_read) {
      await markAsRead(n._id);
    }
    onClose?.();
    if (n.link && n.link.startsWith('/')) {
      navigate(n.link);
    }
  };

  return (
    <>
      {/* Live Floating In-App Alert Banner */}
      {liveAlert && (
        <div
          onClick={() => {
            const target = liveAlert;
            dismissLiveAlert();
            if (target.route && target.route.startsWith('/')) {
              navigate(target.route, target.routeState ? { state: target.routeState } : undefined);
            }
          }}
          style={{
            position: 'fixed',
            top: 'calc(12px + env(safe-area-inset-top, 0px))',
            left: '50%',
            transform: 'translateX(-50%)',
            width: 'calc(100% - 24px)',
            maxWidth: 456,
            background: '#0f172a',
            color: '#fff',
            borderRadius: 14,
            padding: '12px 14px',
            zIndex: 9999,
            boxShadow: '0 10px 30px rgba(0,0,0,0.28)',
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
            cursor: 'pointer',
            border: '1px solid rgba(255,255,255,0.12)'
          }}
        >
          <div style={{
            width: 32,
            height: 32,
            borderRadius: 9,
            background: 'rgba(34,197,94,0.18)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <BellRing size={16} color="#4ade80" />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.25 }}>{liveAlert.title}</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.82)', marginTop: 2, lineHeight: 1.35 }}>
              {liveAlert.message}
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              dismissLiveAlert();
            }}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'rgba(255,255,255,0.65)',
              cursor: 'pointer',
              padding: 2
            }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Full Notification Drawer */}
      {isOpen && (
        <div
          onClick={onClose}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.5)',
            backdropFilter: 'blur(3px)',
            zIndex: 9990,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'flex-end'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 480,
              height: '86dvh',
              background: 'var(--bg)',
              borderTopLeftRadius: 22,
              borderTopRightRadius: 22,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 -8px 36px rgba(0,0,0,0.22)'
            }}
          >
            {/* Header */}
            <div style={{
              background: 'var(--surface)',
              padding: '16px 18px',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Bell size={19} color="var(--primary)" />
                <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-1)' }}>Notifications</span>
                {(unreadCount + todoItems.length) > 0 && (
                  <span style={{
                    fontSize: 11,
                    fontWeight: 700,
                    background: '#dc2626',
                    color: '#fff',
                    padding: '2px 7px',
                    borderRadius: 99
                  }}>
                    {unreadCount + todoItems.length}
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllAsRead}
                    style={{
                      background: 'var(--primary-subtle)',
                      color: 'var(--primary)',
                      border: 'none',
                      borderRadius: 8,
                      padding: '6px 10px',
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4
                    }}
                  >
                    <CheckCheck size={13} /> Mark all read
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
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
                  <X size={18} color="var(--text-2)" />
                </button>
              </div>
            </div>

            {/* Category Tabs */}
            {notificationCategories.length > 0 && (
              <div style={{
                background: 'var(--surface)',
                padding: '10px 16px',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                overflowX: 'auto',
                WebkitOverflowScrolling: 'touch',
                flexShrink: 0
              }}>
                {notificationCategories.map((cat) => {
                  const isActive = activeCategory === cat.key;
                  const count = categoryCounts[cat.key] || 0;
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => setActiveCategory(cat.key)}
                      style={{
                        border: 'none',
                        borderRadius: 99,
                        padding: '6px 12px',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        background: isActive ? 'var(--primary)' : '#f1f5f9',
                        color: isActive ? '#ffffff' : 'var(--text-2)',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <span>{cat.label}</span>
                      <span style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        padding: '1px 6px',
                        borderRadius: 99,
                        background: isActive ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.08)',
                        color: isActive ? '#ffffff' : 'var(--text-2)'
                      }}>
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Body */}
            <div style={{
              flex: 1,
              overflowY: 'auto',
              padding: '14px 16px calc(24px + env(safe-area-inset-bottom, 0px))',
              display: 'flex',
              flexDirection: 'column',
              gap: 16
            }}>
              {/* Enable Device Alerts bar */}
              {deviceAlertPermission === 'default' && (
                <div style={{
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  borderRadius: 12,
                  padding: '10px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10
                }}>
                  <div style={{ fontSize: 12, color: '#1e3a8a', lineHeight: 1.35 }}>
                    <strong>Enable device alerts</strong> to get notified even when the app is minimized.
                  </div>
                  <button
                    type="button"
                    onClick={requestDeviceAlerts}
                    style={{
                      background: '#2563eb',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 8,
                      padding: '6px 10px',
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                      flexShrink: 0
                    }}
                  >
                    Enable
                  </button>
                </div>
              )}

              {/* Action Required (To-Do) Section */}
              <div>
                <div style={{
                  fontSize: 11.5,
                  fontWeight: 700,
                  color: 'var(--text-3)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: 8,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5
                }}>
                  <Sparkles size={13} color="var(--primary)" /> Action Required ({filteredTodos.length})
                </div>

                {filteredTodos.length === 0 ? (
                  <div className="card" style={{ padding: '14px 16px', textAlign: 'center', color: 'var(--text-3)', fontSize: 13 }}>
                    All caught up! No pending actions{activeCategory !== 'all' ? ' in this category' : ' right now'}.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {filteredTodos.map(item => (
                      <div
                        key={item.id}
                        onClick={() => handleTodoClick(item)}
                        className="card"
                        style={{
                          padding: '12px 14px',
                          marginBottom: 0,
                          cursor: 'pointer',
                          border: '1.5px solid var(--primary-border)',
                          background: '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10
                        }}
                      >
                        <div style={{
                          width: 34,
                          height: 34,
                          borderRadius: 10,
                          background: item.type === 'warning' ? '#fef3c7' : 'var(--primary-subtle)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}>
                          <TypeIcon type={item.type} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-1)', lineHeight: 1.3 }}>
                              {item.title}
                            </div>
                            {item.categoryLabel && (
                              <span style={{
                                fontSize: 10,
                                fontWeight: 700,
                                padding: '2px 6px',
                                borderRadius: 99,
                                background: 'var(--primary-subtle)',
                                color: 'var(--primary)'
                              }}>
                                {item.categoryLabel}
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--text-2)', marginTop: 2, lineHeight: 1.35 }}>
                            {item.message}
                          </div>
                        </div>
                        <ChevronRight size={16} color="var(--primary)" style={{ flexShrink: 0 }} />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Activity Notifications */}
              <div>
                <div style={{
                  fontSize: 11.5,
                  fontWeight: 700,
                  color: 'var(--text-3)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  marginBottom: 8,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5
                }}>
                  <Clock size={13} /> Recent Alerts ({filteredNotifications.length})
                </div>

                {filteredNotifications.length === 0 ? (
                  <div className="card" style={{ padding: '14px 16px', textAlign: 'center', color: 'var(--text-3)', fontSize: 13 }}>
                    No recent notification history{activeCategory !== 'all' ? ' in this category' : ''}.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {filteredNotifications.map(n => (
                      <div
                        key={n._id}
                        onClick={() => handleNotificationClick(n)}
                        className="card"
                        style={{
                          padding: '12px 14px',
                          marginBottom: 0,
                          cursor: 'pointer',
                          background: n.is_read ? '#ffffff' : '#f0fdf4',
                          border: n.is_read ? '1px solid var(--border)' : '1.5px solid #86efac',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 10
                        }}
                      >
                        <div style={{
                          width: 32,
                          height: 32,
                          borderRadius: 9,
                          background: n.is_read ? '#f1f5f9' : '#dcfce7',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          marginTop: 2
                        }}>
                          <TypeIcon type={n.type} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                            <span style={{ fontSize: 13, fontWeight: n.is_read ? 600 : 700, color: 'var(--text-1)' }}>
                              {n.title}
                            </span>
                            {!n.is_read && (
                              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#16a34a', flexShrink: 0 }} />
                            )}
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--text-2)', marginTop: 2, lineHeight: 1.4 }}>
                            {n.message}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
                            <span style={{ fontSize: 10.5, color: 'var(--text-3)' }}>
                              {timeAgo(n.created_at || n.createdAt)}
                            </span>
                            {n.categoryLabel && (
                              <span style={{
                                fontSize: 10,
                                fontWeight: 600,
                                padding: '1px 6px',
                                borderRadius: 99,
                                background: '#f1f5f9',
                                color: 'var(--text-2)'
                              }}>
                                {n.categoryLabel}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
