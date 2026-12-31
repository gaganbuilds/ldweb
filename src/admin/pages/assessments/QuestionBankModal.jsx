import { useEffect, useState } from 'react';
import { Check, Loader2, Search, X } from 'lucide-react';
import {
  courseAssessmentService,
  QUESTION_TYPES,
} from '../../../services/courseAssessmentService';

export default function QuestionBankModal({ quizId, nextOrder = 1, onClose, onAdded }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [qType, setQType] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let active = true;
    const run = async () => {
      const { data } = await courseAssessmentService.getQuestionBank({
        search,
        questionType: qType,
        difficulty,
      });
      if (!active) return;
      setItems(data || []);
      setLoading(false);
    };
    run();
    return () => {
      active = false;
    };
  }, [search, qType, difficulty]);

  const handleAdd = async () => {
    if (!selectedIds.length) return;
    setAdding(true);
    const added = [];
    let order = nextOrder;
    for (const id of selectedIds) {
      const target = items.find((i) => i.id === id);
      if (!target) continue;
      const { data } = await courseAssessmentService.addBankQuestionToAssessment(
        target,
        quizId,
        order
      );
      if (data) {
        added.push(data);
        order += 1;
      }
    }
    setAdding(false);
    if (added.length > 0 && onAdded) onAdded(added);
    onClose();
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(5, 25, 45, 0.5)',
        zIndex: 90,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        className="admin-card"
        style={{ width: '100%', maxWidth: 680, maxHeight: '85vh', display: 'flex', flexDirection: 'column', padding: 20 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 17 }}>Add From Question Bank</h3>
            <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#64748b' }}>
              Adds an independent snapshot copy to this assessment so bank edits never alter historical attempts.
            </p>
          </div>
          <button type="button" className="admin-action-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 180 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: '#64748b' }} />
            <input
              className="admin-input"
              style={{ paddingLeft: 30 }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search bank questions..."
            />
          </div>
          <select className="admin-input" style={{ width: 170 }} value={qType} onChange={(e) => setQType(e.target.value)}>
            <option value="">All Types</option>
            {QUESTION_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
          <select className="admin-input" style={{ width: 130 }} value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
            <option value="">All Difficulty</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
          {loading ? (
            <div style={{ padding: 24, textAlign: 'center' }}>
              <Loader2 className="spinner" size={18} /> Loading bank...
            </div>
          ) : items.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: '#64748b', fontSize: 13 }}>
              No active Question Bank items match your filters.
            </div>
          ) : (
            items.map((item) => {
              const selected = selectedIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    setSelectedIds((prev) =>
                      prev.includes(item.id) ? prev.filter((x) => x !== item.id) : [...prev, item.id]
                    )
                  }
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 8,
                    border: selected ? '1px solid #046848' : '1px solid #e2e8f0',
                    background: selected ? '#ecfdf5' : '#ffffff',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div>
                    <strong style={{ display: 'block', fontSize: 13.5 }}>{item.question_text}</strong>
                    <small style={{ color: '#64748b', textTransform: 'capitalize' }}>
                      {item.question_type.replace('_', ' ')} · {item.difficulty} · {item.points} pts
                    </small>
                  </div>
                  {selected && <Check size={16} color="#046848" />}
                </button>
              );
            })
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button type="button" className="admin-btn admin-btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="admin-btn admin-btn-primary"
            disabled={adding || selectedIds.length === 0}
            onClick={handleAdd}
          >
            {adding ? <Loader2 className="spinner" size={14} /> : null}
            <span>Add Selected ({selectedIds.length})</span>
          </button>
        </div>
      </div>
    </div>
  );
}
