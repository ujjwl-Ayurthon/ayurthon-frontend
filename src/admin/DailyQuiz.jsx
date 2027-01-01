import { useState, useEffect } from 'react'
import api from '../utils/api'
import { typeLabel } from '../qtags'

export default function DailyQuiz() {
  var [stats,    setStats]    = useState(null)
  var [count,    setCount]    = useState(5)
  var [cooldown, setCooldown] = useState(30)
  var [preview,  setPreview]  = useState(null)
  var [loading,  setLoading]  = useState(false)
  var [sending,  setSending]  = useState(false)
  var [target,   setTarget]   = useState('')
  var [testChat, setTestChat] = useState('')
  var [message,  setMessage]  = useState(null)

  useEffect(function() { loadStats() }, [])

  async function loadStats() {
    try {
      var res = await api.get('/api/daily-quiz/stats?cooldown_days=' + cooldown)
      setStats(res.data)
    } catch (err) {
      setMessage({ type: 'error', text: err.response ? err.response.data.error : 'Stats load nahi hue' })
    }
  }

  async function loadPreview() {
    setLoading(true); setMessage(null)
    try {
      var res = await api.get('/api/daily-quiz/preview?count=' + count + '&cooldown_days=' + cooldown)
      setPreview(res.data)
      if (!res.data.questions.length) setMessage({ type: 'error', text: 'Koi Verified daily question nahi bacha. Bank mein questions Verified karein (Use: Daily ya Daily + Test).' })
    } catch (err) {
      setMessage({ type: 'error', text: err.response ? err.response.data.error : 'Preview failed' })
    } finally {
      setLoading(false)
    }
  }

  async function send() {
    if (!preview || !preview.questions.length) return
    var where = target === 'test' ? 'test chat ' + testChat : (target || 'default daily channel')
    if (target === 'test' && !testChat.trim()) { setMessage({ type: 'error', text: 'Test chat ID dein' }); return }
    if (!confirm(preview.questions.length + ' quiz polls "' + where + '" par bhejne hain?')) return
    setSending(true); setMessage(null)
    try {
      var body = { question_ids: preview.questions.map(function(q) { return q._id }) }
      if (target === 'test') body.chat_id = testChat.trim()
      else if (target) body.channel = target
      var res = await api.post('/api/daily-quiz/send', body)
      setMessage({
        type: res.data.failed.length ? 'error' : 'success',
        text: '✅ ' + res.data.sent + ' polls gaye' + (res.data.failed.length ? ', ' + res.data.failed.length + ' fail: ' + res.data.failed[0].error : '')
      })
      setPreview(null)
      loadStats()
    } catch (err) {
      setMessage({ type: 'error', text: err.response ? err.response.data.error : 'Send failed' })
    } finally {
      setSending(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>📅 Daily Quiz</h1>
        <p>Verified questions se Telegram quiz polls — granth ghoom-ghoom kar, jaldi repeat nahi</p>
      </div>

      {message && (
        <div className={'alert alert-' + message.type} style={{ cursor: 'pointer' }} onClick={function() { setMessage(null) }}>
          {message.text} <span style={{ float: 'right' }}>✕</span>
        </div>
      )}

      {stats && (
        <div className="card" style={{ marginBottom: '16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px', textAlign: 'center' }}>
            <div><div style={{ fontSize: '1.6rem', fontWeight: 700 }}>{stats.ready}</div><div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Abhi bhejne layak</div></div>
            <div><div style={{ fontSize: '1.6rem', fontWeight: 700 }}>{stats.verified_daily}</div><div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Verified (Daily)</div></div>
            <div><div style={{ fontSize: '1.6rem', fontWeight: 700 }}>{stats.ready ? Math.floor(stats.ready / Math.max(1, count)) : 0}</div><div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Din ka stock ({count}/din)</div></div>
            <div><div style={{ fontSize: '1rem', fontWeight: 700, paddingTop: '8px' }}>{stats.last_sent_at ? new Date(stats.last_sent_at).toLocaleString('en-IN') : '—'}</div><div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Pichhli baar</div></div>
          </div>
          {stats.by_subject.length > 0 && (
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '12px' }}>
              {stats.by_subject.map(function(s) {
                return <span key={s._id} className="badge" style={{ background: '#E8EDF4', color: '#2B4C7E', fontSize: '0.72rem' }}>{s._id}: {s.count}</span>
              })}
            </div>
          )}
          {!stats.bot_ready && <div className="alert alert-error" style={{ marginTop: '12px' }}>Telegram bot set nahi hai (TELEGRAM_TOKEN)</div>}
        </div>
      )}

      <div className="card" style={{ marginBottom: '16px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px', alignItems: 'end' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Kitne questions</label>
            <input type="number" min="1" max="20" className="form-control" value={count} onChange={function(e) { setCount(e.target.value) }} />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Repeat nahi (din)</label>
            <input type="number" min="0" className="form-control" value={cooldown} onChange={function(e) { setCooldown(e.target.value) }} />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Kahan bhejein</label>
            <select className="form-control" value={target} onChange={function(e) { setTarget(e.target.value) }}>
              <option value="">Default daily channel</option>
              {stats && stats.channels.map(function(c) { return <option key={c} value={c}>{c}</option> })}
              <option value="test">Test chat (ID daalein)</option>
            </select>
          </div>
          {target === 'test' && (
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Test chat ID</label>
              <input className="form-control" placeholder="-100… ya @group" value={testChat} onChange={function(e) { setTestChat(e.target.value) }} />
            </div>
          )}
          <button className="btn btn-outline" onClick={loadPreview} disabled={loading}>{loading ? '⏳...' : '👁️ Preview'}</button>
        </div>
      </div>

      {preview && preview.questions.length > 0 && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
            <div className="card-title" style={{ marginBottom: 0 }}>Aaj ke {preview.questions.length} questions</div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="btn btn-outline btn-sm" onClick={loadPreview} disabled={loading}>🔄 Dusre chuno</button>
              <button className="btn btn-success btn-sm" onClick={send} disabled={sending}>{sending ? '⏳ Sending...' : '🚀 Telegram par bhejo'}</button>
            </div>
          </div>
          {preview.questions.map(function(q, i) {
            var poll = preview.polls[i]
            return (
              <div key={q._id} style={{ border: '1px solid var(--border)', borderRadius: '8px', padding: '12px', marginBottom: '10px' }}>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '6px' }}>
                  <span className="badge" style={{ background: '#E8EDF4', color: '#2B4C7E', fontSize: '0.7rem' }}>{i + 1}. {q.subject}{q.sthan ? ' › ' + q.sthan : ''}{q.adhyaya_no ? ' › अ.' + q.adhyaya_no : ''}</span>
                  <span className="badge" style={{ background: '#FBF1D9', color: '#7A5408', fontSize: '0.7rem' }}>{typeLabel(q.type)}</span>
                  {poll.pre_message && <span className="badge" style={{ background: '#EFEBE1', color: '#5B6159', fontSize: '0.7rem' }}>Lamba — pehle message, phir poll</span>}
                </div>
                <p className="deva" style={{ fontSize: '0.9rem', whiteSpace: 'pre-line', marginBottom: '6px' }}>{q.text}</p>
                {['A', 'B', 'C', 'D'].map(function(k) {
                  return <div key={k} className="deva" style={{ fontSize: '0.84rem', color: k === q.correct_answer ? 'var(--success)' : 'inherit', fontWeight: k === q.correct_answer ? 700 : 400 }}>{k === q.correct_answer ? '✅' : '○'} {k}. {q.options[k]}</div>
                })}
                {poll.explanation && <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '6px' }}>💡 {poll.explanation}</div>}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
