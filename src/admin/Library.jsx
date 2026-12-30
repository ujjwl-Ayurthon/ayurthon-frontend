import { useState, useEffect } from 'react'
import api from '../utils/api'
import SAMHITAS, { samhitaByKey } from '../samhitas'

// =============================================================================
// Admin → Library
// Landing page ki "Free Library" yahin se add / edit / hide / delete hoti hai.
// Har item ek Samhita shelf mein jaata hai (list: src/samhitas.js).
// Link: Telegram post, Google Drive ya PDF.
// =============================================================================

var EMPTY = { kind: 'book', samhita: 'charak', title: '', subtitle: '', url: '', order: 0 }

function errMsg(err) {
  if (err && err.response && err.response.data) {
    return err.response.data.message || err.response.data.error || 'Request failed'
  }
  return (err && err.message) || 'Request failed'
}

export default function Library() {
  var [items,   setItems]   = useState([])
  var [loading, setLoading] = useState(true)
  var [form,    setForm]    = useState(EMPTY)
  var [editId,  setEditId]  = useState(null)
  var [saving,  setSaving]  = useState(false)
  var [message, setMessage] = useState(null)
  var [filter,  setFilter]  = useState('all')

  useEffect(function() { load() }, [])

  function load() {
    setLoading(true)
    api.get('/api/resources/all')
      .then(function(res) { setItems(res.data.resources || []) })
      .catch(function(err) { setMessage({ type: 'error', text: 'Library load nahi hui: ' + errMsg(err) }) })
      .finally(function() { setLoading(false) })
  }

  function setField(name) {
    return function(e) {
      var next = Object.assign({}, form)
      next[name] = e.target.value
      setForm(next)
    }
  }

  function startEdit(item) {
    setEditId(item._id)
    setForm({ kind: item.kind, samhita: item.samhita || 'other', title: item.title, subtitle: item.subtitle || '', url: item.url, order: item.order || 0 })
    setMessage(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function cancelEdit() {
    setEditId(null)
    setForm(EMPTY)
  }

  function save(e) {
    if (e) e.preventDefault()
    if (!form.title.trim()) { setMessage({ type: 'error', text: 'Title likhna zaroori hai.' }); return }
    if (!/^https?:\/\/\S+$/i.test(form.url.trim())) { setMessage({ type: 'error', text: 'Link http:// ya https:// se shuru hona chahiye.' }); return }
    setSaving(true)
    setMessage(null)
    var body = { kind: form.kind, samhita: form.samhita || 'other', title: form.title.trim(), subtitle: form.subtitle.trim(), url: form.url.trim(), order: Number(form.order) || 0 }
    var req = editId ? api.put('/api/resources/' + editId, body) : api.post('/api/resources', body)
    req.then(function() {
        setMessage({ type: 'success', text: editId ? 'Update ho gaya.' : '"' + samhitaByKey(form.samhita).en + '" shelf mein add ho gaya. Landing page par turant dikhega.' })
        setEditId(null)
        setForm(Object.assign({}, EMPTY, { kind: form.kind, samhita: form.samhita }))
        load()
      })
      .catch(function(err) { setMessage({ type: 'error', text: errMsg(err) }) })
      .finally(function() { setSaving(false) })
  }

  function toggleActive(item) {
    api.put('/api/resources/' + item._id, { active: !item.active })
      .then(load)
      .catch(function(err) { setMessage({ type: 'error', text: errMsg(err) }) })
  }

  function remove(item) {
    if (!window.confirm('"' + item.title + '" delete karna hai? Yeh wapas nahi aayega.')) return
    api.delete('/api/resources/' + item._id)
      .then(function() {
        if (editId === item._id) cancelEdit()
        setMessage({ type: 'success', text: 'Delete ho gaya.' })
        load()
      })
      .catch(function(err) { setMessage({ type: 'error', text: errMsg(err) }) })
  }

  var shown = items.filter(function(i) { return filter === 'all' || (i.samhita || 'other') === filter })
  function countFor(key) { return items.filter(function(i) { return (i.samhita || 'other') === key }).length }

  return (
    <div>
      <div className="page-header">
        <h1>Library</h1>
        <p>Notes aur PYQ jo landing page ki Free Library mein Samhita-wise shelves mein dikhte hain. Jab tak yahan kuch add nahi hota, landing page default list dikhata hai.</p>
      </div>

      {message && <div className={'alert alert-' + message.type}>{message.text}</div>}

      <div className="card" style={{ marginBottom: '24px' }}>
        <div className="card-title">{editId ? 'Edit item' : 'Add notes or PYQ'}</div>
        <form onSubmit={save}>
          <div className="form-group">
            <label className="form-label">Type</label>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {[['book', '📚 Notes / book'], ['paper', '📝 PYQ / paper']].map(function(k) {
                var on = form.kind === k[0]
                return (
                  <button type="button" key={k[0]} onClick={function() { setForm(Object.assign({}, form, { kind: k[0] })) }}
                    className={'btn btn-sm ' + (on ? 'btn-primary' : 'btn-outline')}>{k[1]}</button>
                )
              })}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Samhita (shelf) *</label>
            <select className="form-control deva" value={form.samhita} onChange={setField('samhita')}>
              {SAMHITAS.map(function(sh) { return <option key={sh.key} value={sh.key}>{sh.sa} — {sh.en}</option> })}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0 16px' }}>
            <div className="form-group">
              <label className="form-label">Title *</label>
              <input className="form-control" value={form.title} onChange={setField('title')}
                placeholder={form.kind === 'book' ? 'Kashyap Samhita — Chapter-wise Notes' : 'Charak Samhita — AIAPGET PYQs'} />
            </div>
            <div className="form-group">
              <label className="form-label">Subtitle (optional)</label>
              <input className="form-control" value={form.subtitle} onChange={setField('subtitle')}
                placeholder={form.kind === 'book' ? 'Sutrasthana · Ch 1–18' : 'PYQ 2019–2025'} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: '0 16px' }}>
            <div className="form-group">
              <label className="form-label">Link *</label>
              <input className="form-control" value={form.url} onChange={setField('url')}
                placeholder="https://t.me/... ya https://drive.google.com/..." inputMode="url" autoCapitalize="none" spellCheck={false} />
            </div>
            <div className="form-group">
              <label className="form-label">Order</label>
              <input className="form-control" type="number" value={form.order} onChange={setField('order')} />
            </div>
          </div>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: '-6px 0 16px' }}>
            Order: chhota number upar dikhega (0, 1, 2 …). Telegram link par student ko seedha channel post khulega; Drive/PDF link par pehle Telegram join karne ka option aayega, phir direct file.
          </p>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? 'Saving…' : (editId ? 'Save changes' : (form.kind === 'book' ? 'Add notes' : 'Add PYQ'))}
            </button>
            {editId && <button className="btn btn-outline" type="button" onClick={cancelEdit}>Cancel</button>}
          </div>
        </form>
      </div>

      <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
        <button className={'btn btn-sm ' + (filter === 'all' ? 'btn-primary' : 'btn-outline')} onClick={function() { setFilter('all') }}>All ({items.length})</button>
        {SAMHITAS.filter(function(sh) { return countFor(sh.key) > 0 }).map(function(sh) {
          return <button key={sh.key} className={'btn btn-sm ' + (filter === sh.key ? 'btn-primary' : 'btn-outline')} onClick={function() { setFilter(sh.key) }}>{sh.en} ({countFor(sh.key)})</button>
        })}
      </div>

      {loading ? (
        <div className="loading-wrap"><div className="spinner" /></div>
      ) : shown.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Abhi koi item nahi hai. Upar form se pehle notes ya PYQ add karein.</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th style={{ width: '60px' }}>Order</th><th>Title</th><th style={{ width: '150px' }}>Samhita</th><th style={{ width: '80px' }}>Type</th><th style={{ width: '90px' }}>Status</th><th style={{ width: '220px' }}>Actions</th></tr>
            </thead>
            <tbody>
              {shown.map(function(item) {
                return (
                  <tr key={item._id} style={{ opacity: item.active ? 1 : 0.55 }}>
                    <td>{item.order || 0}</td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{item.title}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {item.subtitle ? item.subtitle + ' · ' : ''}
                        <a href={item.url} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--green)', wordBreak: 'break-all' }}>{item.url}</a>
                      </div>
                    </td>
                    <td className="deva" style={{ fontSize: '0.92rem' }}>{samhitaByKey(item.samhita || 'other').sa}</td>
                    <td><span className={'badge ' + (item.kind === 'book' ? 'badge-diagnostic' : 'badge-daily')}>{item.kind === 'book' ? 'Notes' : 'PYQ'}</span></td>
                    <td><span className={'badge ' + (item.active ? 'badge-published' : 'badge-draft')}>{item.active ? 'Live' : 'Hidden'}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <button className="btn btn-sm btn-outline" onClick={function() { startEdit(item) }}>Edit</button>
                        <button className="btn btn-sm btn-outline" onClick={function() { toggleActive(item) }}>{item.active ? 'Hide' : 'Show'}</button>
                        <button className="btn btn-sm btn-danger" onClick={function() { remove(item) }}>Delete</button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
