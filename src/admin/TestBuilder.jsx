import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../utils/api'
import { QTYPES, DIFFICULTY, typeLabel } from '../qtags'

var DEFAULT_COUNTS = { mcq: 15, statement: 5, assertion_reason: 5, match_following: 5 }

export default function TestBuilder() {
  var [title,       setTitle]       = useState('')
  var [type,        setType]        = useState('daily')
  var [duration,    setDuration]    = useState(60)
  var [correctMark, setCorrectMark] = useState(4)
  var [negMark,     setNegMark]     = useState(1)
  var [questions,   setQuestions]   = useState([])
  var [loading,     setLoading]     = useState(false)
  var [saving,      setSaving]      = useState(false)
  var [message,     setMessage]     = useState(null)
  var [taxonomy,    setTaxonomy]    = useState(null)
  var [sections,    setSections]    = useState([])
  var [picking,     setPicking]     = useState(false)
  var [pick,        setPick]        = useState({
    subject: '', sthan: '', adhyaya_from: '', adhyaya_to: '',
    difficulty: '', status: 'verified', unused_in_tests: false, counts: DEFAULT_COUNTS
  })
  var navigate = useNavigate()

  useEffect(function() {
    api.get('/api/questions/taxonomy').then(function(r) { setTaxonomy(r.data.taxonomy) })
  }, [])

  useEffect(function() {
    var stored = localStorage.getItem('ayurthon_selected_questions')
    if (stored) {
      var ids = JSON.parse(stored)
      if (ids.length > 0) fetchQuestions(ids)
    }
  }, [])

  async function fetchQuestions(ids) {
    setLoading(true)
    try {
      var res = await api.post('/api/questions/by-ids', { ids: ids })
      setQuestions(res.data.questions)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  // ── Auto-pick from the bank ─────────────────────────────
  function setPickField(key, value) {
    var next = Object.assign({}, pick)
    next[key] = value
    if (key === 'subject') next.sthan = ''
    setPick(next)
  }

  function setPickCount(type, value) {
    var counts = Object.assign({}, pick.counts)
    counts[type] = value
    setPick(Object.assign({}, pick, { counts: counts }))
  }

  var allSubjects = []
  var sthanList = []
  if (taxonomy) {
    Object.keys(taxonomy).forEach(function(c) {
      Object.keys(taxonomy[c].subjects || {}).forEach(function(s) {
        allSubjects.push(s)
        if (s === pick.subject) sthanList = Object.keys(taxonomy[c].subjects[s].sthan || {})
      })
    })
  }
  var pickTotal = QTYPES.reduce(function(sum, t) { return sum + (parseInt(pick.counts[t.value]) || 0) }, 0)

  async function autoPick() {
    if (!pick.subject) { setMessage({ type: 'error', text: 'Granth chunein' }); return }
    if (pickTotal === 0) { setMessage({ type: 'error', text: 'Kam se kam ek type ki ginti dein' }); return }
    setPicking(true); setMessage(null)
    try {
      var counts = {}
      QTYPES.forEach(function(t) { counts[t.value] = parseInt(pick.counts[t.value]) || 0 })
      var res = await api.post('/api/questions/pick', {
        subject: pick.subject, sthan: pick.sthan,
        adhyaya_from: pick.adhyaya_from, adhyaya_to: pick.adhyaya_to,
        difficulty: pick.difficulty, status: pick.status,
        unused_in_tests: pick.unused_in_tests,
        counts: counts,
        exclude_ids: questions.map(function(q) { return q._id })
      })
      var got = res.data.questions || []
      setQuestions(function(prev) { return prev.concat(got) })
      if (got.length > 0) {
        setSections(function(prev) {
          return prev.concat([{
            subject: pick.subject, sthan: pick.sthan,
            chapter: pick.adhyaya_from || pick.adhyaya_to ? 'Adhyaya ' + (pick.adhyaya_from || '1') + '–' + (pick.adhyaya_to || '…') : '',
            range_start: pick.adhyaya_from ? Number(pick.adhyaya_from) : null,
            range_end:   pick.adhyaya_to   ? Number(pick.adhyaya_to)   : null,
            question_count: got.length
          }])
        })
      }
      var short = Object.keys(res.data.shortfall || {})
      if (short.length) {
        setMessage({ type: 'error', text: '⚠️ ' + got.length + ' questions jude. Kam mile: ' + short.map(function(t) {
          return typeLabel(t) + ' (' + res.data.shortfall[t] + ' kam, bank mein ' + (res.data.available[t] || 0) + ')'
        }).join(', ') })
      } else {
        setMessage({ type: 'success', text: '✅ ' + got.length + ' questions jude — ' + pick.subject + (pick.sthan ? ' › ' + pick.sthan : '') })
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.response ? err.response.data.error : 'Pick failed' })
    } finally {
      setPicking(false)
    }
  }

  function clearAll() {
    if (questions.length && !confirm('Saare ' + questions.length + ' questions hata dein?')) return
    setQuestions([]); setSections([])
  }

  function removeQuestion(id) {
    setQuestions(function(prev) { return prev.filter(function(q) { return q._id !== id }) })
  }

  function moveQuestion(index, dir) {
    var newQ   = questions.slice()
    var target = index + dir
    if (target < 0 || target >= newQ.length) return
    var tmp = newQ[index]; newQ[index] = newQ[target]; newQ[target] = tmp
    setQuestions(newQ)
  }

  var totalMarks = questions.length * Math.round(Number(correctMark) || 4)

  async function handleSave(publish) {
    if (!title.trim()) { setMessage({ type: 'error', text: 'Test ka title dein' }); return }
    if (questions.length === 0) { setMessage({ type: 'error', text: 'Koi question select nahi kiya' }); return }

    setSaving(true); setMessage(null)
    try {
      var res = await api.post('/api/tests', {
        title:          title,
        type:           type,
        question_ids:   questions.map(function(q) { return q._id }),
        duration_minutes: Math.round(Number(duration)),
        correct_marks:  Math.round(Number(correctMark) || 4),
        negative_marks: Math.round(Math.abs(Number(negMark) || 1)),
        sections:       sections
      })

      if (publish) {
        var pubRes = await api.post('/api/tests/' + res.data.test._id + '/publish')
        setMessage({
          type: 'success',
          text: '✅ Published! Telegram: ' + (pubRes.data.telegram_sent ? '✅ Sent' : '⚠️ Failed')
        })
      } else {
        setMessage({ type: 'success', text: '✅ Test draft mein save ho gaya!' })
      }

      localStorage.removeItem('ayurthon_selected_questions')
      setTimeout(function() { navigate('/admin/tests') }, 1800)
    } catch (err) {
      setMessage({ type: 'error', text: err.response ? err.response.data.error : 'Error saving test' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>🏗️ Test Builder</h1>
        <p>Test configure karein aur publish karein</p>
      </div>

      {message && (
        <div className={'alert alert-' + message.type} style={{ cursor: 'pointer' }} onClick={function() { setMessage(null) }}>
          {message.text}
        </div>
      )}

      {/* Auto-pick from bank */}
      <div className="card" style={{ marginBottom: '24px' }}>
        <div className="card-title">🎯 Bank se auto-pick</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Granth *</label>
            <select className="form-control" value={pick.subject} onChange={function(e) { setPickField('subject', e.target.value) }}>
              <option value="">-- Select --</option>
              {allSubjects.map(function(s) { return <option key={s} value={s}>{s}</option> })}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Sthana</label>
            <select className="form-control" value={pick.sthan} onChange={function(e) { setPickField('sthan', e.target.value) }}>
              <option value="">Sab</option>
              {sthanList.map(function(s) { return <option key={s} value={s}>{s}</option> })}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Adhyaya (from – to)</label>
            <div style={{ display: 'flex', gap: '6px' }}>
              <input type="number" min="1" className="form-control" placeholder="1" value={pick.adhyaya_from} onChange={function(e) { setPickField('adhyaya_from', e.target.value) }} />
              <input type="number" min="1" className="form-control" placeholder="5" value={pick.adhyaya_to} onChange={function(e) { setPickField('adhyaya_to', e.target.value) }} />
            </div>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Difficulty</label>
            <select className="form-control" value={pick.difficulty} onChange={function(e) { setPickField('difficulty', e.target.value) }}>
              <option value="">Sab</option>
              {DIFFICULTY.map(function(o) { return <option key={o.value} value={o.value}>{o.label}</option> })}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Status</label>
            <select className="form-control" value={pick.status} onChange={function(e) { setPickField('status', e.target.value) }}>
              <option value="verified">Sirf Verified</option>
              <option value="any">Draft bhi (sirf practice)</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '12px', marginTop: '12px' }}>
          {QTYPES.map(function(t) {
            return (
              <div key={t.value} className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">{t.label}</label>
                <input type="number" min="0" className="form-control" value={pick.counts[t.value]} onChange={function(e) { setPickCount(t.value, e.target.value) }} />
              </div>
            )
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap', marginTop: '12px' }}>
          <label style={{ fontSize: '0.85rem', cursor: 'pointer', display: 'flex', gap: '6px', alignItems: 'center' }}>
            <input type="checkbox" checked={pick.unused_in_tests} onChange={function(e) { setPickField('unused_in_tests', e.target.checked) }} />
            Sirf woh questions jo kisi test mein nahi gaye
          </label>
          <button className="btn btn-primary" onClick={autoPick} disabled={picking}>
            {picking ? '⏳ Picking...' : '➕ ' + pickTotal + ' questions jodo'}
          </button>
          <small style={{ color: 'var(--text-muted)' }}>Baar-baar jod sakte hain, jaise Chikitsa 1–5 phir Sutra 1–10. Pehle se jude questions dobara nahi aate.</small>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '24px' }}>

        {/* Left: Config */}
        <div className="card" style={{ alignSelf: 'start' }}>
          <div className="card-title">⚙️ Test Settings</div>

          <div className="form-group">
            <label className="form-label">Test Title *</label>
            <input className="form-control" placeholder="e.g. Charak Sutra 1-10 + Rasa A" value={title} onChange={function(e) { setTitle(e.target.value) }} />
          </div>

          <div className="form-group">
            <label className="form-label">Test Type</label>
            <select className="form-control" value={type} onChange={function(e) { setType(e.target.value) }}>
              <option value="daily">📅 Daily CBT</option>
              <option value="diagnostic">🩺 Diagnostic Test</option>
              <option value="weekly">📆 Weekly CBT</option>
              <option value="grand">🏆 Grand Test</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Duration (minutes)</label>
            <input type="number" className="form-control" value={duration} onChange={function(e) { setDuration(e.target.value) }} />
          </div>

          {/* Marks Settings */}
          <div style={{ background: 'var(--saffron-light)', borderRadius: '8px', padding: '14px', marginBottom: '16px' }}>
            <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: '10px', color: 'var(--dark)' }}>
              📊 Marks Configuration
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">✅ Marks Per Correct</label>
                <input
                  type="number" className="form-control" min="1" max="10" step="1"
                  value={correctMark}
                  onChange={function(e) { setCorrectMark(e.target.value) }}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">❌ Negative Per Wrong</label>
                <input
                  type="number" className="form-control" min="0" max="10" step="1"
                  value={negMark}
                  onChange={function(e) { setNegMark(e.target.value) }}
                />
              </div>
            </div>
          </div>

          {/* Summary */}
          <div style={{ background: '#E8EDF4', borderRadius: '8px', padding: '12px', marginBottom: '16px', fontSize: '0.87rem' }}>
            <div>📋 Questions: <strong>{questions.length}</strong></div>
            <div>🏆 Total Marks: <strong style={{ color: 'var(--saffron)' }}>{totalMarks}</strong></div>
            <div>⏱ Duration: <strong>{duration} min</strong></div>
            <div>➕ Correct: <strong style={{ color: 'var(--success)' }}>+{correctMark}</strong> &nbsp; ➖ Wrong: <strong style={{ color: 'var(--error)' }}>-{negMark}</strong></div>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexDirection: 'column' }}>
            <button className="btn btn-outline btn-full" onClick={function() { handleSave(false) }} disabled={saving}>
              💾 Save as Draft
            </button>
            <button className="btn btn-success btn-full btn-lg" onClick={function() { handleSave(true) }} disabled={saving}>
              {saving ? '⏳...' : '🚀 Publish + Telegram bhejo'}
            </button>
          </div>

          <div style={{ marginTop: '12px' }}>
            <button className="btn btn-sm" style={{ background: 'var(--border)' }} onClick={function() { navigate('/admin/questions') }}>
              ← Aur questions add karo
            </button>
          </div>
        </div>

        {/* Right: Question List */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="card-title">📋 Selected Questions ({questions.length})</div>
            {questions.length > 0 && <button className="btn btn-sm" style={{ background: 'var(--border)' }} onClick={clearAll}>Clear all</button>}
          </div>
          {questions.length > 0 && (
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '10px' }}>
              {QTYPES.map(function(t) {
                var n = questions.filter(function(q) { return (q.type || 'mcq') === t.value }).length
                return n ? <span key={t.value} className="badge" style={{ background: '#FBF1D9', color: '#7A5408', fontSize: '0.72rem' }}>{t.label}: {n}</span> : null
              })}
            </div>
          )}

          {loading ? (
            <div className="loading-wrap"><div className="spinner" /></div>
          ) : questions.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
              <p>Koi question select nahi kiya</p>
              <button className="btn btn-outline" style={{ marginTop: '12px' }} onClick={function() { navigate('/admin/questions') }}>
                📚 Question Bank se select karo
              </button>
            </div>
          ) : (
            questions.map(function(q, i) {
              return (
                <div key={q._id} style={{ border: '1px solid var(--border)', borderRadius: '8px', padding: '12px', marginBottom: '8px', display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                  <div style={{ color: 'var(--text-muted)', fontWeight: 700, minWidth: '24px', fontSize: '0.85rem' }}>{i + 1}</div>
                  <div style={{ flex: 1 }}>
                    <p className="deva" style={{ fontSize: '0.88rem', whiteSpace: 'pre-line' }}>{q.text.substring(0, 160)}{q.text.length > 160 ? '...' : ''}</p>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                      {q.subject} {q.sthan ? '> ' + q.sthan : ''}{q.adhyaya_no ? ' > अ.' + q.adhyaya_no : ''} | {typeLabel(q.type)}{q.status === 'draft' ? ' | Draft' : ''} | Ans: <strong style={{ color: 'var(--success)' }}>{q.correct_answer}</strong>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <button className="btn btn-sm" style={{ padding: '2px 8px', background: 'var(--border)' }} onClick={function() { moveQuestion(i, -1) }} disabled={i === 0}>↑</button>
                    <button className="btn btn-sm" style={{ padding: '2px 8px', background: 'var(--border)' }} onClick={function() { moveQuestion(i, 1) }} disabled={i === questions.length - 1}>↓</button>
                    <button className="btn btn-sm btn-danger" style={{ padding: '2px 8px' }} onClick={function() { removeQuestion(q._id) }}>✕</button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
