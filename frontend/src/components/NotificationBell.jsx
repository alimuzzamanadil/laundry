import React, { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { apiClient } from '../lib/apiClient';
import { useAuth } from '../hooks/useAuth';

function resolveNotificationRoute(notif, role) {
  const { type, reference_type, reference_id } = notif;

  if (role === 'STAFF') return '/delivery';
  if (role === 'SHOP_OWNER') return '/shop-dashboard';
  if (role === 'CUSTOMER') {
    if (reference_type === 'ORDER' && reference_id) return `/orders/${reference_id}`;
    return '/orders';
  }
  if (role === 'BRANCH_MANAGER') {
    if (['NEW_ORDER', 'PICKUP_RETURNED'].includes(type)) return '/branch';
    if (['SHOP_REJECTED', 'READY_FOR_COLLECTION', 'SHOP_COLLECTION_RETURNED'].includes(type)) return '/branch/shops';
    if (['CASH_HANDOVER_PENDING'].includes(type)) return '/branch/deliveries';
    if (['DAMAGE_REPORT', 'DAMAGE_VERIFIED'].includes(type)) return '/branch/damage-reports';
    return '/branch';
  }
  if (role === 'ADMIN') {
    if (reference_type === 'ORDER') return '/admin/orders';
    return '/admin';
  }
  return '/';
}

export const NotificationBell = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = async () => {
    try {
      const res = await apiClient.get('/notifications');
      setNotifications(res.data || []);
      setUnreadCount(res.unread_count || 0);
    } catch {
      // ignore transient errors
    }
  };

  useEffect(() => {
    loadNotifications();

    const token = localStorage.getItem('token');
    const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    const socketUrl = apiBase.replace(/\/api\/?$/, '');
    const socket = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socket.on('notification', (notif) => {
      setNotifications((prev) => [notif, ...prev].slice(0, 30));
      setUnreadCount((c) => c + 1);
    });

    const timer = setInterval(loadNotifications, 30000);
    return () => {
      clearInterval(timer);
      socket.disconnect();
    };
  }, []);

  const handleNotificationClick = async (notif) => {
    if (!notif.is_read) {
      try {
        await apiClient.patch(`/notifications/${notif.id}/read`);
        await loadNotifications();
      } catch {
        // ignore
      }
    }
    setOpen(false);
    const targetPath = resolveNotificationRoute(notif, user?.role);
    navigate(targetPath);
  };

  const handleMarkAllRead = async () => {
    try {
      await apiClient.patch('/notifications/read-all');
      await loadNotifications();
    } catch {
      // ignore
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          if (!open) loadNotifications();
        }}
        className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition"
        aria-label="Notifications"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-700">Notifications</span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-xs text-primary-600 hover:underline font-medium"
              >
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <p className="p-4 text-xs text-slate-500 text-center">No notifications yet.</p>
            ) : (
              notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => handleNotificationClick(n)}
                  className={`w-full text-left p-3 text-xs cursor-pointer transition hover:bg-slate-50 ${
                    n.is_read ? 'bg-white text-slate-500' : 'bg-primary-50/40 text-slate-800'
                  }`}
                >
                  <p className="font-semibold">{n.title}</p>
                  <p className="mt-0.5">{n.message}</p>
                  <p className="text-[10px] text-slate-400 mt-1">
                    {new Date(n.created_at).toLocaleString()} • Click to open →
                  </p>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
