import { useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { QUESTION_TYPES } from '../../../services/courseAssessmentService';

export default function QuestionEditor({
  question,
  onChange,
  onSaveNow,
  saveStatus,
  saveError,
}) {
  const [tagDraft, setTagDraft] = useState('');

  if (!question) {
    return (
      <div className="admin-card" style={{ padding: 36, textAlign: 'center', color: '#64748b' }}>
        Select a question from the left list or add a new question to begin editing.
      </div>
    );
  }

  const qType = question.question_type || 'single_choice';
  const cfg = question.question_config || {};
  const setCfg = (key, val) => onChange('question_config', { ...cfg, [key]: val });

  const optionsList = Array.isArray(question.options) ? question.options : [];
  const matchingPairs =
    question.options && !Array.isArray(question.options) && Array.isArray(question.options.left)
      ? question.options.left.map((l, i) => ({
          left: l,
          right: question.options.right?.[i] || '',
        }))
      : [{ left: '', right: '' }];

  const updateMatchingPairs = (pairs) => {
    const left = pairs.map((p) => p.left);
    const right = pairs.map((p) => p.right);
    const answerObj = {};
    for (const p of pairs) {
      if (p.left.trim()) answerObj[p.left] = p.right;
    }
    onChange('options', { left, right });
    onChange('correct_answer', answerObj);
  };

  return (
    <div className="admin-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingBottom: 10,
          borderBottom: '1px solid #e2e8f0',
        }}
      >
        <div>
          <strong style={{ fontSize: 15, color: '#05192d' }}>Question Editor</strong>
          <div style={{ fontSize: 12, color: '#64748b' }}>
            {saveStatus === 'saving' && 'Saving...'}
            {saveStatus === 'dirty' && 'Unsaved changes...'}
            {saveStatus === 'saved' && 'Saved'}
            {saveStatus === 'error' && <span style={{ color: '#dc2626' }}>{saveError}</span>}
          </div>
        </div>
        <button type="button" className="admin-btn admin-btn-primary" onClick={onSaveNow}>
          <Save size={14} /> Save Question
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px 130px', gap: 10 }}>
        <div>
          <label className="admin-label">Question Type</label>
          <select
            className="admin-input"
            value={qType}
            onChange={(e) => {
              const nextType = e.target.value;
              onChange('question_type', nextType);
              if (nextType === 'true_false') {
                onChange('options', ['True', 'False']);
                onChange('correct_answer', 'True');
              } else if (nextType === 'multiple_choice' || nextType === 'ordering' || nextType === 'fill_blanks') {
                onChange('options', Array.isArray(question.options) ? question.options : ['Option 1', 'Option 2']);
                onChange('correct_answer', []);
              } else if (nextType === 'matching') {
                updateMatchingPairs([{ left: 'Term 1', right: 'Definition 1' }]);
              }
            }}
          >
            {QUESTION_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="admin-label">Marks</label>
          <input
            className="admin-input"
            type="number"
            min="0.5"
            step="0.5"
            value={question.points ?? 1}
            onChange={(e) => onChange('points', Math.max(0.5, Number(e.target.value || 1)))}
          />
        </div>

        <div>
          <label className="admin-label">Difficulty</label>
          <select
            className="admin-input"
            value={question.difficulty || 'medium'}
            onChange={(e) => onChange('difficulty', e.target.value)}
          >
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>
      </div>

      <div>
        <label className="admin-label">Question Prompt *</label>
        <textarea
          className="admin-input"
          rows={3}
          value={question.question_text || ''}
          onChange={(e) => onChange('question_text', e.target.value)}
          placeholder="Enter the question prompt..."
        />
      </div>

      <div>
        <label className="admin-label">Student Instructions (Optional)</label>
        <input
          className="admin-input"
          value={question.instructions || ''}
          onChange={(e) => onChange('instructions', e.target.value)}
          placeholder="e.g. Select all that apply"
        />
      </div>

      {/* Image-Based Config */}
      {qType === 'image_based' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div>
            <label className="admin-label">Image URL *</label>
            <input
              className="admin-input"
              type="url"
              value={cfg.image_url || ''}
              onChange={(e) => setCfg('image_url', e.target.value)}
              placeholder="https://..."
            />
          </div>
          <div>
            <label className="admin-label">Image Alt Text</label>
            <input
              className="admin-input"
              value={cfg.image_alt || ''}
              onChange={(e) => setCfg('image_alt', e.target.value)}
            />
          </div>
        </div>
      )}

      {/* Single Choice / Image Based / Multiple Choice Options */}
      {(qType === 'single_choice' || qType === 'multiple_choice' || qType === 'image_based') && (
        <div>
          <label className="admin-label">
            Answer Options ({qType === 'multiple_choice' ? 'Check all correct' : 'Select one correct'})
          </label>
          {optionsList.map((opt, idx) => {
            const isCorrect =
              qType === 'multiple_choice'
                ? Array.isArray(question.correct_answer) && question.correct_answer.includes(opt)
                : question.correct_answer === opt;
            return (
              <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
                <input
                  type={qType === 'multiple_choice' ? 'checkbox' : 'radio'}
                  name={`correct-${question.id}`}
                  checked={isCorrect}
                  onChange={() => {
                    if (qType === 'multiple_choice') {
                      const curr = Array.isArray(question.correct_answer) ? question.correct_answer : [];
                      onChange(
                        'correct_answer',
                        isCorrect ? curr.filter((x) => x !== opt) : [...curr, opt]
                      );
                    } else {
                      onChange('correct_answer', opt);
                    }
                  }}
                />
                <input
                  className="admin-input"
                  value={opt}
                  onChange={(e) => {
                    const nextOpts = optionsList.map((o, i) => (i === idx ? e.target.value : o));
                    onChange('options', nextOpts);
                  }}
                />
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() =>
                    onChange(
                      'options',
                      optionsList.filter((_, i) => i !== idx)
                    )
                  }
                >
                  <Trash2 size={13} />
                </button>
              </div>
            );
          })}
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => onChange('options', [...optionsList, `Option ${optionsList.length + 1}`])}
          >
            <Plus size={13} /> Add Option
          </button>
        </div>
      )}

      {/* True / False */}
      {qType === 'true_false' && (
        <div>
          <label className="admin-label">Correct Answer</label>
          <select
            className="admin-input"
            value={question.correct_answer || 'True'}
            onChange={(e) => onChange('correct_answer', e.target.value)}
          >
            <option value="True">True</option>
            <option value="False">False</option>
          </select>
        </div>
      )}

      {/* Short Answer */}
      {qType === 'short_answer' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
            <input
              type="checkbox"
              checked={Boolean(cfg.auto_grade)}
              onChange={(e) => setCfg('auto_grade', e.target.checked)}
            />
            <span>Enable automatic exact-match grading (otherwise manual review)</span>
          </label>
          <div>
            <label className="admin-label">Expected Answer</label>
            <input
              className="admin-input"
              value={typeof question.correct_answer === 'string' ? question.correct_answer : ''}
              onChange={(e) => onChange('correct_answer', e.target.value)}
              placeholder="Expected short answer..."
            />
          </div>
        </div>
      )}

      {/* Long Answer */}
      {qType === 'long_answer' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div>
            <label className="admin-label">Character Limit (Optional)</label>
            <input
              className="admin-input"
              type="number"
              min="50"
              value={cfg.char_limit || ''}
              onChange={(e) => setCfg('char_limit', e.target.value ? Number(e.target.value) : null)}
              placeholder="2000"
            />
          </div>
          <div style={{ alignSelf: 'end', fontSize: 12.5, color: '#64748b' }}>
            Evaluated manually by instructors in Attempts & Grading.
          </div>
        </div>
      )}

      {/* Code Written */}
      {qType === 'code_written' && (
        <div>
          <label className="admin-label">Programming Language</label>
          <input
            className="admin-input"
            value={cfg.language || 'python'}
            onChange={(e) => setCfg('language', e.target.value)}
            placeholder="python, sql, javascript..."
          />
          <small style={{ color: '#64748b', display: 'block', marginTop: 4 }}>
            Submitted as written code for manual instructor evaluation (no automated execution in Phase 5).
          </small>
        </div>
      )}

      {/* Fill in the Blanks */}
      {qType === 'fill_blanks' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label className="admin-label">Blanks & Expected Answers</label>
          {optionsList.map((label, idx) => {
            const ansArr = Array.isArray(question.correct_answer) ? question.correct_answer : [];
            return (
              <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8 }}>
                <input
                  className="admin-input"
                  value={label}
                  onChange={(e) =>
                    onChange(
                      'options',
                      optionsList.map((o, i) => (i === idx ? e.target.value : o))
                    )
                  }
                  placeholder={`Blank ${idx + 1} label`}
                />
                <input
                  className="admin-input"
                  value={ansArr[idx] || ''}
                  onChange={(e) => {
                    const next = [...ansArr];
                    next[idx] = e.target.value;
                    onChange('correct_answer', next);
                  }}
                  placeholder="Expected answer"
                />
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => {
                    onChange(
                      'options',
                      optionsList.filter((_, i) => i !== idx)
                    );
                    onChange(
                      'correct_answer',
                      ansArr.filter((_, i) => i !== idx)
                    );
                  }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            );
          })}
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            style={{ alignSelf: 'flex-start' }}
            onClick={() => {
              onChange('options', [...optionsList, `Blank ${optionsList.length + 1}`]);
            }}
          >
            <Plus size={13} /> Add Blank
          </button>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
            <input
              type="checkbox"
              checked={Boolean(cfg.case_sensitive)}
              onChange={(e) => setCfg('case_sensitive', e.target.checked)}
            />
            <span>Case-sensitive matching</span>
          </label>
        </div>
      )}

      {/* Matching */}
      {qType === 'matching' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label className="admin-label">Matching Pairs (Left → Right)</label>
          {matchingPairs.map((pair, idx) => (
            <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 8 }}>
              <input
                className="admin-input"
                value={pair.left}
                onChange={(e) =>
                  updateMatchingPairs(
                    matchingPairs.map((p, i) => (i === idx ? { ...p, left: e.target.value } : p))
                  )
                }
                placeholder="Prompt / Term"
              />
              <input
                className="admin-input"
                value={pair.right}
                onChange={(e) =>
                  updateMatchingPairs(
                    matchingPairs.map((p, i) => (i === idx ? { ...p, right: e.target.value } : p))
                  )
                }
                placeholder="Matching Answer"
              />
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() =>
                  updateMatchingPairs(matchingPairs.filter((_, i) => i !== idx))
                }
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            style={{ alignSelf: 'flex-start' }}
            onClick={() => updateMatchingPairs([...matchingPairs, { left: '', right: '' }])}
          >
            <Plus size={13} /> Add Pair
          </button>
        </div>
      )}

      {/* Ordering */}
      {qType === 'ordering' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label className="admin-label">Items in Correct Sequence (Top = 1st)</label>
          {optionsList.map((item, idx) => (
            <div key={idx} style={{ display: 'flex', gap: 8 }}>
              <input
                className="admin-input"
                value={item}
                onChange={(e) => {
                  const next = optionsList.map((o, i) => (i === idx ? e.target.value : o));
                  onChange('options', next);
                  onChange('correct_answer', next);
                }}
              />
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => {
                  const next = optionsList.filter((_, i) => i !== idx);
                  onChange('options', next);
                  onChange('correct_answer', next);
                }}
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            style={{ alignSelf: 'flex-start' }}
            onClick={() => {
              const next = [...optionsList, `Step ${optionsList.length + 1}`];
              onChange('options', next);
              onChange('correct_answer', next);
            }}
          >
            <Plus size={13} /> Add Sequence Step
          </button>
        </div>
      )}

      {/* Scoring & Explanation */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
          <input
            type="checkbox"
            checked={Boolean(question.partial_credit_enabled)}
            onChange={(e) => onChange('partial_credit_enabled', e.target.checked)}
          />
          <span>Enable partial credit (multi-select / matching / ordering / blanks)</span>
        </label>
        <div>
          <label className="admin-label">Negative Marking (0 = disabled)</label>
          <input
            className="admin-input"
            type="number"
            min="0"
            step="0.25"
            value={question.negative_marking ?? 0}
            onChange={(e) => onChange('negative_marking', Math.max(0, Number(e.target.value || 0)))}
          />
        </div>
      </div>

      <div>
        <label className="admin-label">Answer Explanation</label>
        <textarea
          className="admin-input"
          rows={2}
          value={question.explanation || ''}
          onChange={(e) => onChange('explanation', e.target.value)}
          placeholder="Shown to students when explanations are enabled..."
        />
      </div>

      {/* Tags & Bank */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ flex: 1, minWidth: 220 }}>
          <label className="admin-label">Tags (Press Enter)</label>
          <input
            className="admin-input"
            value={tagDraft}
            onChange={(e) => setTagDraft(e.target.value)}
            placeholder="e.g. Python, Loops"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                const clean = tagDraft.trim();
                const curr = Array.isArray(question.tags) ? question.tags : [];
                if (clean && !curr.includes(clean)) onChange('tags', [...curr, clean]);
                setTagDraft('');
              }
            }}
          />
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, marginTop: 18 }}>
          <input
            type="checkbox"
            checked={Boolean(question.is_bank_question)}
            onChange={(e) => onChange('is_bank_question', e.target.checked)}
          />
          <span>Save in Question Bank for reuse</span>
        </label>
      </div>
    </div>
  );
}
