import { createContext, useCallback, useContext, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

const AdminToastContext = createContext({ showToast: () => {} });

export function AdminToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  return (
    <AdminToastContext.Provider value={{ showToast }}>
      {children}
      {toasts.length > 0 && (
        <div
          style={{
            position: 'fixed',
            bottom: 20,
            right: 20,
            zIndex: 1500,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            maxWidth: 360,
          }}
        >
          {toasts.map((t) => {
            const bg =
              t.type === 'error' ? '#fef2f2' : t.type === 'warning' ? '#fffbeb' : '#ecfdf5';
            const border =
              t.type === 'error' ? '#fecaca' : t.type === 'warning' ? '#fde68a' : '#a7f3d0';
            const color =
              t.type === 'error' ? '#991b1b' : t.type === 'warning' ? '#92400e' : '#065f46';
            const Icon = t.type === 'error' ? AlertTriangle : t.type === 'warning' ? Info : CheckCircle2;
            return (
              <div
                key={t.id}
                style={{
                  background: bg,
                  border: `1px solid ${border}`,
                  color,
                  padding: '10px 14px',
                  borderRadius: 10,
                  boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 9,
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                <Icon size={16} style={{ flexShrink: 0 }} />
                <span style={{ flex: 1 }}>{t.message}</span>
                <button
                  type="button"
                  onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                  style={{ border: 'none', background: 'transparent', cursor: 'pointer', color }}
                >
                  <X size={14} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </AdminToastContext.Provider>
  );
}

export function useAdminToast() {
  return useContext(AdminToastContext);
}

export function AdminPageHeader({ title, subtitle, actions }) {
  return (
    <div className="admin-page-header">
      <div>
        <h1 className="admin-page-title">{title}</h1>
        {subtitle && <p className="admin-page-subtitle">{subtitle}</p>}
      </div>
      {actions && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {actions}
        </div>
      )}
    </div>
  );
}

export function AdminStatCard({ label, value, hint, icon: Icon }) {
  return (
    <div className="admin-card" style={{ padding: '16px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
      <div>
        <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>{label}</div>
        <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>{value}</div>
        {hint && <div style={{ fontSize: 11.5, color: '#046848', marginTop: 4 }}>{hint}</div>}
      </div>
      {Icon && (
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: 10,
            background: '#ecfdf5',
            color: '#046848',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <Icon size={18} />
        </div>
      )}
    </div>
  );
}

const BADGE_VARIANTS = {
  published: { bg: '#dcfce7', color: '#15803d' },
  approved: { bg: '#dcfce7', color: '#15803d' },
  completed: { bg: '#dcfce7', color: '#15803d' },
  active: { bg: '#dcfce7', color: '#15803d' },
  issued: { bg: '#dcfce7', color: '#15803d' },
  draft: { bg: '#fef3c7', color: '#92400e' },
  pending: { bg: '#fef3c7', color: '#92400e' },
  in_progress: { bg: '#e0f2fe', color: '#0369a1' },
  archived: { bg: '#fee2e2', color: '#991b1b' },
  rejected: { bg: '#fee2e2', color: '#991b1b' },
  revoked: { bg: '#fee2e2', color: '#991b1b' },
  neutral: { bg: '#f1f5f9', color: '#475569' },
};

export function AdminStatusBadge({ status, label }) {
  const key = String(status || 'neutral').toLowerCase();
  const style = BADGE_VARIANTS[key] || BADGE_VARIANTS.neutral;
  return (
    <span
      className="admin-badge"
      style={{
        background: style.bg,
        color: style.color,
        textTransform: 'capitalize',
      }}
    >
      {label || String(status || '').replace(/_/g, ' ')}
    </span>
  );
}

export function AdminEmptyState({ icon: Icon, title, description, action }) {
  return (
    <div style={{ textAlign: 'center', padding: '42px 24px', color: '#64748b' }}>
      {Icon && (
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 12,
            background: '#ecfdf5',
            color: '#046848',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 12,
          }}
        >
          <Icon size={22} />
        </div>
      )}
      <h4 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 700, color: '#0f172a' }}>{title}</h4>
      {description && <p style={{ margin: '0 0 14px', fontSize: 13.5 }}>{description}</p>}
      {action}
    </div>
  );
}

export function AdminSkeletonRows({ rows = 5, cols = 5 }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r}>
          {Array.from({ length: cols }).map((__, c) => (
            <td key={c}>
              <div className="admin-skeleton" style={{ height: 14, width: c === 0 ? '70%' : '55%' }} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function AdminModal({ open, title, subtitle, onClose, children, footer, maxWidth = 540 }) {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.55)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1300,
        padding: 16,
      }}
    >
      <div
        className="admin-card"
        style={{
          maxWidth,
          width: '100%',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          padding: 0,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 12,
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#0f172a' }}>{title}</h3>
            {subtitle && <p style={{ margin: '3px 0 0', fontSize: 12.5, color: '#64748b' }}>{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b' }}
          >
            <X size={18} />
          </button>
        </div>
        <div style={{ padding: 20, overflowY: 'auto', flex: 1 }}>{children}</div>
        {footer && (
          <div
            style={{
              padding: '12px 20px',
              borderTop: '1px solid #e2e8f0',
              background: '#f8fafc',
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 10,
            }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
