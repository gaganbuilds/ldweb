import { useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Mail,
  MessageSquarePlus,
  Phone,
  Send,
  UserCheck,
  X,
} from 'lucide-react';
import {
  SUBMISSION_STATUSES,
  formatFieldLabel,
  getCategoryMeta,
  getStatusMeta,
} from '../../data/formRegistry';
import { formManagementService } from '../../services/formManagementService';

export default function SubmissionDetailDrawer({
  submission,
  adminUsers = [],
  currentAdmin,
  onClose,
  onUpdated,
}) {
  const [statusNote, setStatusNote] = useState('');
  const [noteText, setNoteText] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [followUpChannel, setFollowUpChannel] = useState('Call');
  const [followUpSummary, setFollowUpSummary] = useState('');
  const [completingId, setCompletingId] = useState(null);
  const [outcomeText, setOutcomeText] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState('');

  if (!submission) return null;

  const catMeta = getCategoryMeta(submission.form_category);
  const statusMeta = getStatusMeta(submission.status);
  const payloadEntries = Object.entries(submission.payload || {}).filter(
    ([, v]) => v !== null && v !== undefined && String(v).trim() !== ''
  );
  const notes = Array.isArray(submission.internal_notes) ? submission.internal_notes : [];
  const followUps = Array.isArray(submission.follow_ups) ? submission.follow_ups : [];
  const history = Array.isArray(submission.activity_history) ? submission.activity_history : [];

  const handleStatusChange = async (newStatus) => {
    setBusy(true);
    setFeedback('');
    const { data, error } = await formManagementService.updateStatus(
      submission,
      newStatus,
      currentAdmin,
      statusNote
    );
    setBusy(false);
    if (error) {
      setFeedback('Could not update status.');
      return;
    }
    setStatusNote('');
    onUpdated(data);
  };

  const handleAssignChange = async (adminId) => {
    setBusy(true);
    setFeedback('');
    const targetAdmin = adminUsers.find((u) => u.id === adminId) || null;
    const { data, error } = await formManagementService.assignAdmin(
      submission,
      targetAdmin,
      currentAdmin
    );
    setBusy(false);
    if (error) {
      setFeedback('Could not assign administrator.');
      return;
    }
    onUpdated(data);
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setBusy(true);
    setFeedback('');
    const { data, error } = await formManagementService.addInternalNote(
      submission,
      noteText,
      currentAdmin
    );
    setBusy(false);
    if (error) {
      setFeedback('Could not save note.');
      return;
    }
    setNoteText('');
    onUpdated(data);
  };

  const handleScheduleFollowUp = async (e) => {
    e.preventDefault();
    if (!followUpDate) return;
    setBusy(true);
    setFeedback('');
    const { data, error } = await formManagementService.scheduleFollowUp(
      submission,
      {
        scheduledAt: followUpDate,
        channel: followUpChannel,
        summary: followUpSummary,
      },
      currentAdmin
    );
    setBusy(false);
    if (error) {
      setFeedback('Could not schedule follow-up.');
      return;
    }
    setFollowUpDate('');
    setFollowUpSummary('');
    onUpdated(data);
  };

  const handleCompleteFollowUp = async (followUpId) => {
    setBusy(true);
    setFeedback('');
    const { data, error } = await formManagementService.completeFollowUp(
      submission,
      followUpId,
      outcomeText || 'Completed',
      currentAdmin
    );
    setBusy(false);
    if (error) {
      setFeedback('Could not mark follow-up completed.');
      return;
    }
    setCompletingId(null);
    setOutcomeText('');
    onUpdated(data);
  };

  return (
    <div
      className="crm-drawer-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <aside className="crm-drawer">
        <header className="crm-drawer-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="crm-code-pill">{submission.submission_code || 'SUBMISSION'}</span>
              <span
                className="crm-pill"
                style={{ backgroundColor: catMeta.bg, color: catMeta.color }}
              >
                {catMeta.label}
              </span>
              <span
                className="crm-pill"
                style={{ backgroundColor: statusMeta.bg, color: statusMeta.color }}
              >
                {submission.status}
              </span>
            </div>
            <h2 style={{ margin: '8px 0 2px', fontSize: 18 }}>{submission.submitter_name}</h2>
            <p style={{ margin: 0, fontSize: 12, color: '#6b7280' }}>
              {submission.organization ? `${submission.organization} · ` : ''}
              Submitted {new Date(submission.created_at).toLocaleString()}
              {submission.source_page ? ` · ${submission.source_page}` : ''}
            </p>
          </div>
          <button className="admin-icon-btn" onClick={onClose} aria-label="Close details">
            <X size={20} />
          </button>
        </header>

        <div className="crm-drawer-body">
          {feedback && <div className="admin-alert error">{feedback}</div>}

          {/* Contact Summary & Quick Actions */}
          <section className="crm-section">
            <div className="crm-contact-row">
              <a href={`mailto:${submission.email}`} className="crm-contact-chip">
                <Mail size={14} /> {submission.email}
              </a>
              {submission.phone && (
                <a href={`tel:${submission.phone}`} className="crm-contact-chip">
                  <Phone size={14} /> {submission.phone}
                </a>
              )}
            </div>

            <div className="crm-controls-grid">
              <div>
                <label className="crm-label">Workflow Status</label>
                <select
                  className="admin-input"
                  value={submission.status}
                  disabled={busy}
                  onChange={(e) => handleStatusChange(e.target.value)}
                >
                  {SUBMISSION_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <input
                  className="admin-input"
                  style={{ marginTop: 6, fontSize: 12 }}
                  placeholder="Optional note before changing status..."
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                />
              </div>

              <div>
                <label className="crm-label">
                  <UserCheck size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                  Assigned Administrator
                </label>
                <select
                  className="admin-input"
                  value={submission.assigned_admin_id || ''}
                  disabled={busy}
                  onChange={(e) => handleAssignChange(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {adminUsers.map((admin) => (
                    <option key={admin.id} value={admin.id}>
                      {admin.full_name || admin.email}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Dynamic Submitted Form Fields */}
          <section className="crm-section">
            <h3>Submitted Form Details</h3>
            {payloadEntries.length === 0 ? (
              <p style={{ fontSize: 13, color: '#6b7280', margin: 0 }}>
                No additional form fields recorded.
              </p>
            ) : (
              <div className="crm-fields-grid">
                {payloadEntries.map(([key, val]) => {
                  const strVal =
                    typeof val === 'object' ? JSON.stringify(val, null, 2) : String(val);
                  const isLong = strVal.length > 70 || strVal.includes('\n');
                  const isUrl = /^https?:\/\//i.test(strVal.trim());
                  return (
                    <div
                      key={key}
                      className={`crm-field-item ${isLong ? 'crm-field-wide' : ''}`}
                    >
                      <span className="crm-field-key">{formatFieldLabel(key)}</span>
                      {isUrl ? (
                        <a
                          href={strVal.trim()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="crm-field-val crm-link"
                        >
                          {strVal}
                        </a>
                      ) : (
                        <div className="crm-field-val">{strVal}</div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Follow-ups */}
          <section className="crm-section">
            <h3>
              <CalendarClock size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              Follow-Ups & Communication
            </h3>
            <form onSubmit={handleScheduleFollowUp} className="crm-followup-form">
              <input
                type="datetime-local"
                className="admin-input"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                required
              />
              <select
                className="admin-input"
                value={followUpChannel}
                onChange={(e) => setFollowUpChannel(e.target.value)}
              >
                <option value="Call">Call</option>
                <option value="Email">Email</option>
                <option value="Meeting">Meeting</option>
                <option value="WhatsApp">WhatsApp</option>
              </select>
              <input
                type="text"
                className="admin-input"
                placeholder="Follow-up agenda or summary..."
                value={followUpSummary}
                onChange={(e) => setFollowUpSummary(e.target.value)}
              />
              <button type="submit" className="admin-btn admin-btn-primary" disabled={busy}>
                Schedule
              </button>
            </form>

            {followUps.length > 0 && (
              <div className="crm-list-stack">
                {followUps.map((f) => (
                  <div
                    key={f.id}
                    className={`crm-followup-card ${f.completed ? 'completed' : ''}`}
                  >
                    <div className="crm-followup-top">
                      <strong>
                        {f.channel} · {new Date(f.scheduled_at).toLocaleString()}
                      </strong>
                      {f.completed ? (
                        <span className="crm-done-tag">
                          <CheckCircle2 size={13} /> Completed
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="crm-mini-btn"
                          onClick={() => {
                            setCompletingId(f.id);
                            setOutcomeText('');
                          }}
                        >
                          Mark Completed
                        </button>
                      )}
                    </div>
                    {f.summary && <p>{f.summary}</p>}
                    {f.outcome && (
                      <p className="crm-outcome">
                        <strong>Outcome:</strong> {f.outcome}
                      </p>
                    )}
                    {completingId === f.id && (
                      <div className="crm-complete-row">
                        <input
                          className="admin-input"
                          placeholder="Meeting / call outcome..."
                          value={outcomeText}
                          onChange={(e) => setOutcomeText(e.target.value)}
                        />
                        <button
                          type="button"
                          className="admin-btn admin-btn-primary"
                          disabled={busy}
                          onClick={() => handleCompleteFollowUp(f.id)}
                        >
                          Save
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Internal Notes */}
          <section className="crm-section">
            <h3>
              <MessageSquarePlus size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              Internal Admin Notes (Private)
            </h3>
            <form onSubmit={handleAddNote} className="crm-note-form">
              <textarea
                rows={2}
                className="admin-input"
                placeholder="Add private notes for the team..."
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
              />
              <button type="submit" className="admin-btn admin-btn-primary" disabled={busy || !noteText.trim()}>
                <Send size={14} /> Add Note
              </button>
            </form>

            {notes.length > 0 && (
              <div className="crm-list-stack">
                {notes.map((n) => (
                  <div key={n.id} className="crm-note-card">
                    <div className="crm-note-meta">
                      <strong>{n.author_name}</strong>
                      <span>{new Date(n.created_at).toLocaleString()}</span>
                    </div>
                    <p>{n.text}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Activity Timeline */}
          <section className="crm-section">
            <h3>
              <Clock size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              Activity Timeline
            </h3>
            {history.length === 0 ? (
              <p style={{ fontSize: 13, color: '#6b7280', margin: 0 }}>No activity recorded yet.</p>
            ) : (
              <ul className="crm-timeline">
                {history.map((item) => (
                  <li key={item.id}>
                    <div className="crm-timeline-dot" />
                    <div className="crm-timeline-content">
                      <div className="crm-timeline-title">{item.summary}</div>
                      {item.note && <div className="crm-timeline-sub">“{item.note}”</div>}
                      {item.outcome && <div className="crm-timeline-sub">Outcome: {item.outcome}</div>}
                      <div className="crm-timeline-meta">
                        {item.admin_name || 'System'} · {new Date(item.timestamp).toLocaleString()}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <style>{`
          .crm-drawer-overlay{position:fixed;inset:0;z-index:2000;background:rgba(15,23,42,0.55);display:flex;justify-content:flex-end}
          .crm-drawer{width:min(720px,100%);height:100%;background:#f8fafc;display:flex;flex-direction:column;box-shadow:-12px 0 40px rgba(0,0,0,0.18)}
          .crm-drawer-header{padding:18px 22px;background:#fff;border-bottom:1px solid #e5e7eb;display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
          .crm-drawer-body{padding:18px 22px;overflow:auto;display:flex;flex-direction:column;gap:16px}
          .crm-section{background:#fff;border:1px solid #e5e7eb;border-radius:10px;padding:16px}
          .crm-section h3{margin:0 0 12px;font-size:14px;font-weight:700;color:#111827}
          .crm-code-pill{font-family:monospace;font-size:11px;font-weight:700;background:#111827;color:#fff;padding:3px 8px;border-radius:5px}
          .crm-pill{font-size:11px;font-weight:600;padding:3px 9px;border-radius:999px;display:inline-flex;align-items:center}
          .crm-contact-row{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}
          .crm-contact-chip{display:inline-flex;align-items:center;gap:6px;font-size:12px;padding:6px 10px;border-radius:6px;background:#f3f4f6;color:#1f2937;text-decoration:none}
          .crm-contact-chip:hover{background:#e5e7eb}
          .crm-controls-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
          .crm-label{display:block;font-size:12px;font-weight:600;color:#4b5563;margin-bottom:5px}
          .crm-fields-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
          .crm-field-item{background:#f9fafb;border:1px solid #f1f5f9;border-radius:8px;padding:10px 12px}
          .crm-field-wide{grid-column:1 / -1}
          .crm-field-key{display:block;font-size:11px;font-weight:600;color:#6b7280;margin-bottom:3px}
          .crm-field-val{font-size:13px;color:#111827;white-space:pre-wrap;word-break:break-word}
          .crm-link{color:#047857;text-decoration:underline}
          .crm-followup-form{display:grid;grid-template-columns:1.2fr 0.8fr 1.5fr auto;gap:8px;margin-bottom:12px}
          .crm-note-form{display:flex;flex-direction:column;gap:8px;margin-bottom:12px}
          .crm-note-form button{align-self:flex-end;display:inline-flex;align-items:center;gap:6px}
          .crm-list-stack{display:flex;flex-direction:column;gap:8px}
          .crm-followup-card,.crm-note-card{background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:10px 12px;font-size:13px}
          .crm-followup-card.completed{opacity:0.75;background:#f0fdf4;border-color:#bbf7d0}
          .crm-followup-top,.crm-note-meta{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;margin-bottom:4px}
          .crm-note-meta span{color:#6b7280}
          .crm-followup-card p,.crm-note-card p{margin:4px 0 0;color:#374151}
          .crm-done-tag{display:inline-flex;align-items:center;gap:4px;color:#15803d;font-weight:600}
          .crm-mini-btn{border:1px solid #d1d5db;background:#fff;border-radius:5px;padding:3px 8px;font-size:11px;font-weight:600;cursor:pointer}
          .crm-complete-row{display:flex;gap:8px;margin-top:8px}
          .crm-timeline{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:12px}
          .crm-timeline li{display:flex;gap:10px;align-items:flex-start}
          .crm-timeline-dot{width:8px;height:8px;border-radius:50%;background:#e6235b;margin-top:6px;flex-shrink:0}
          .crm-timeline-title{font-size:13px;font-weight:600;color:#111827}
          .crm-timeline-sub{font-size:12px;color:#4b5563;margin-top:2px}
          .crm-timeline-meta{font-size:11px;color:#6b7280;margin-top:2px}
          @media(max-width:680px){.crm-controls-grid,.crm-fields-grid,.crm-followup-form{grid-template-columns:1fr}}
        `}</style>
      </aside>
    </div>
  );
}
