import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../utils/api'
import { QTYPES, DIFFICULTY, QSTATUS, QUSE, QSOURCE, QTEXT_STYLE, labelOf, typeLabel } from '../qtags'

var PAGE_SIZE = 30

var EMPTY_FILTERS = {
  category: '', subject: '', sthan: '', adhyaya_from: '', adhyaya_to: '',
  type: '', difficulty: '', status: '', use: '', source: ''
}

var EMPTY_BULK = {
  status: '', use: '', difficulty: '', type: '', source: '',
  sthan: '', adhyaya_no: '', adhyaya_name: ''
}

var BADGE_BLUE  = { background: '#E8EDF4', color: '#2B4C7E', fontSize: '0.7rem' }
var BADGE_GOLD  = { background: '#FBF1D9', color: '#7A5408', fontSize: '0.7rem' }
var BADGE_GREEN = { background: '#DDEBE2', color: '#2F7A4D', fontSize: '0.7rem' }
var BADGE_GREY  = { background: '#EFEBE1', color: '#5B6159', fontSize: '0.7rem' }

function Select(props) {
  return (
    <div className="form-group" style={{ marginBottom: 0 }}>
      <label className="form-label">{props.label}</label>
      <select className="form-control" value={props.value} onChange={function(e) { props.onChange(e.target.value) }}>
        <option value="">{props.empty || 'All'}</option>
        {props.options.map(function(o) {
          var value = typeof o === 'string' ? o : o.value
          var label = typeof o === 'string' ? o : o.label
          return <option key={value} value={value}>{label}</option>
        })}
      </select>
    </div>
  )
}

export default function QuestionBank() {
  var [taxonomy,   setTaxonomy]   = useState(null)
  var [questions,  setQuestions]  = useState([])
  var [total,      setTotal]      = useState(0)
  var [loading,    setLoading]    = useState(false)
  var [selected,   setSelected]   = useState([])
  var [page,       setPage]       = useState(1)
  var [search,     setSearch]     = useState('')
  var [searchInput,setSearchInput]= useState('')
  var [sort,       setSort]       = useState('newest')
  var [filters,    setFilters]    = useState(EMPTY_FILTERS)
  var [editModal,  setEditModal]  = useState(null)
  var [editData,   setEditData]   = useState({})
  var [saving,     setSaving]     = useState(false)
  var [message,    setMessage]    = useState(null)
  var [bulk,       setBulk]       = useState(EMPTY_BULK)
  var [bulkBusy,   setBulkBusy]   = useState(false)

  var navigate = useNavigate()

  useEffect(function() {
    api.get('/api/questions/taxonomy').then(function(r) { setTaxonomy(r.data.taxonomy) })
  }, [])

  useEffect(function() {
    fetchQuestions()
  }, [filters, page, search, sort])

  function filterParams() {
    var params = new URLSearchParams()
    Object.keys(filters).forEach(function(k) { if (filters[k]) params.append(k, filters[k]) })
    if (search) params.append('search', search)
    return params
  }

  async function fetchQuestions() {
    setLoading(true)
    try {
      var params = filterParams()
      params.append('page', page)
      params.append('limit', PAGE_SIZE)
      if (sort === 'adhyaya') params.append('sort', 'adhyaya')
      var res = await api.get('/api/questions?' + params.toString())
      setQuestions(res.data.questions)
      setTotal(res.data.total)
    } catch (err) {
      console.error(err)
      setMessage({ type: 'error', text: err.response ? err.response.data.error : 'Questions load nahi hue' })
    } finally {
      setLoading(false)
    }
  }

  function setFilter(key, value) {
    var next = Object.assign({}, filters)
    next[key] = value
    if (key === 'category') { next.subject = ''; next.sthan = '' }
    if (key === 'subject')  { next.sthan = '' }
    setFilters(next)
    setPage(1)
  }

  function clearFilters() {
    setFilters(EMPTY_FILTERS)
    setSearch(''); setSearchInput('')
    setPage(1)
  }

  // ── Selection ─────────────────────────────────────────────
  function toggleSelect(id) {
    setSelected(function(prev) {
      return prev.includes(id) ? prev.filter(function(x) { return x !== id }) : prev.concat([id])
    })
  }

  function selectPage() {
    var ids = questions.map(function(q) { return q._id })
    setSelected(function(prev) {
      var combined = prev.concat(ids)
      return combined.filter(function(v, i, a) { return a.indexOf(v) === i })
    })
  }

  async function selectAllMatching() {
    try {
      var res = await api.get('/api/questions/ids?' + filterParams().toString())
      var ids = res.data.ids.map(String)
      setSelected(ids)
      setMessage({ type: 'success', text: '✅ ' + ids.length + ' questions select ho gaye' + (res.data.capped ? ' (max 10,000)' : '') })
    } catch (err) {
      setMessage({ type: 'error', text: 'Select nahi ho paye' })
    }
  }

  function clearSelection() { setSelected([]) }

  function goToBuilder() {
    localStorage.setItem('ayurthon_selected_questions', JSON.stringify(selected))
    navigate('/admin/builder')
  }

  // ── Bulk tag edit ─────────────────────────────────────────
  async function applyBulk(setOverride) {
    if (selected.length === 0) return
    var set = {}
    var source = setOverride || bulk
    Object.keys(source).forEach(function(k) { if (source[k] !== '') set[k] = source[k] })
    if (Object.keys(set).length === 0) { setMessage({ type: 'error', text: 'Bulk edit mein kuch chunein' }); return }
    var summary = Object.keys(set).map(function(k) { return k + ' = ' + set[k] }).join(', ')
    if (!confirm(selected.length + ' questions par lagana hai?\n\n' + summary)) return
    setBulkBusy(true)
    try {
      var res = await api.post('/api/questions/bulk-update', { ids: selected, set: set })
      setMessage({ type: 'success', text: '✅ ' + res.data.modified + ' questions update hue (' + summary + ')' })
      setBulk(EMPTY_BULK)
      fetchQuestions()
    } catch (err) {
      setMessage({ type: 'error', text: err.response ? err.response.data.error : 'Bulk update failed' })
    } finally {
      setBulkBusy(false)
    }
  }

  function setBulkField(key, value) {
    var next = Object.assign({}, bulk)
    next[key] = value
    setBulk(next)
  }

  // ── Edit ─────────────────────────────────────────────────
  function openEdit(q) {
    setEditData({
      text:           q.text,
      type:           q.type || 'mcq',
      optionA:        q.options.A,
      optionB:        q.options.B,
      optionC:        q.options.C,
      optionD:        q.options.D,
      correct_answer: q.correct_answer,
      explanation:    q.explanation || '',
      reference:      q.reference   || '',
      category:       q.category,
      subject:        q.subject,
      sthan:          q.sthan    || '',
      adhyaya_no:     q.adhyaya_no ? String(q.adhyaya_no) : '',
      adhyaya_name:   q.adhyaya_name || '',
      shloka_ref:     q.shloka_ref || '',
      difficulty:     q.difficulty || 'medium',
      status:         q.status || 'draft',
      use:            q.use || 'both',
      source:         q.source || 'other',
      source_detail:  q.source_detail || ''
    })
    setEditModal(q)
  }

  function setEdit(key, value) {
    var update = {}
    update[key] = value
    setEditData(Object.assign({}, editData, update))
  }

  async function saveEdit() {
    setSaving(true)
    try {
      await api.put('/api/questions/' + editModal._id, {
        text:           editData.text,
        type:           editData.type,
        options:        { A: editData.optionA, B: editData.optionB, C: editData.optionC, D: editData.optionD },
        correct_answer: editData.correct_answer,
        explanation:    editData.explanation,
        reference:      editData.reference,
        subject:        editData.subject,
        sthan:          editData.sthan,
        adhyaya_no:     editData.adhyaya_no,
        adhyaya_name:   editData.adhyaya_name,
        shloka_ref:     editData.shloka_ref,
        difficulty:     editData.difficulty,
        status:         editData.status,
        use:            editData.use,
        source:         editData.source,
        source_detail:  editData.source_detail
      })
      setMessage({ type: 'success', text: '✅ Question updated!' })
      setEditModal(null)
      fetchQuestions()
    } catch (err) {
      setMessage({ type: 'error', text: err.response ? err.response.data.error : 'Update failed' })
    } finally {
      setSaving(false)
    }
  }

  // ── Delete single ─────────────────────────────────────────
  async function deleteOne(id, text) {
    if (!confirm('Delete karna chahte ho?\n\n"' + text.substring(0, 80) + '"')) return
    try {
      await api.delete('/api/questions/' + id)
      setMessage({ type: 'success', text: '🗑️ Question deleted' })
      setSelected(function(prev) { return prev.filter(function(x) { return x !== id }) })
      fetchQuestions()
    } catch (err) {
      setMessage({ type: 'error', text: 'Delete failed' })
    }
  }

  // ── Bulk delete ───────────────────────────────────────────
  async function bulkDelete() {
    if (selected.length === 0) return
    if (!confirm('Kya aap ' + selected.length + ' questions delete karna chahte ho? Yeh action undo nahi hogi!')) return
    try {
      var res = await api.post('/api/questions/bulk-delete', { ids: selected })
      setMessage({ type: 'success', text: '🗑️ ' + res.data.deleted + ' questions deleted!' })
      setSelected([])
      fetchQuestions()
    } catch (err) {
      setMessage({ type: 'error', text: 'Bulk delete failed' })
    }
  }

  function handleSearch(e) {
    e.preventDefault()
    setSearch(searchInput)
    setPage(1)
  }

  // ── Taxonomy helpers ──────────────────────────────────────
  function subjectsOf(cat) {
    if (!taxonomy) return []
    if (cat) return Object.keys(taxonomy[cat] ? taxonomy[cat].subjects || {} : {})
    var all = []
    Object.keys(taxonomy).forEach(function(c) { all = all.concat(Object.keys(taxonomy[c].subjects || {})) })
    return all
  }
  function subjectEntry(subject) {
    if (!taxonomy || !subject) return null
    var found = null
    Object.keys(taxonomy).forEach(function(c) {
      if (taxonomy[c].subjects && taxonomy[c].subjects[subject]) found = taxonomy[c].subjects[subject]
    })
    return found
  }
  function sthansOf(subject) {
    var e = subjectEntry(subject)
    return e ? Object.keys(e.sthan || {}) : []
  }

  var subjects = subjectsOf(filters.category)
  var sthans   = sthansOf(filters.subject)
  var bulkSthans = filters.subject ? sthans : []
  var editSthans = editModal ? sthansOf(editData.subject) : []
  var activeFilters = Object.keys(filters).filter(function(k) { return filters[k] }).length + (search ? 1 : 0)

  return (
    <div>
      <div className="page-header">
        <h1>📚 Question Bank</h1>
        <p>Granth → sthana → adhyaya, type aur status se filter karein; tags bulk mein badlein</p>
      </div>

      {message && (
        <div className={'alert alert-' + message.type} style={{ cursor: 'pointer' }} onClick={function() { setMessage(null) }}>
          {message.text} <span style={{ float: 'right' }}>✕</span>
        </div>
      )}

      {/* Search Bar */}
      <form onSubmit={handleSearch} style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        <input
          className="form-control"
          placeholder="🔍 Question text, shloka ref, reference ya explanation search karein..."
          value={searchInput}
          onChange={function(e) { setSearchInput(e.target.value) }}
          style={{ flex: 1 }}
        />
        <button type="submit" className="btn btn-primary">Search</button>
        {search && (
          <button type="button" className="btn btn-outline" onClick={function() { setSearch(''); setSearchInput(''); setPage(1) }}>
            Clear
          </button>
        )}
      </form>

      {/* Filters */}
      <div className="card" style={{ marginBottom: '16px', padding: '16px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
          <Select label="Category" value={filters.category} onChange={function(v) { setFilter('category', v) }}
            options={[{ value: 'samhita', label: 'संहिता' }, { value: 'short_subject', label: 'लघु विषय' }, { value: 'modern', label: 'आधुनिक' }]} />
          <Select label="Granth / Subject" value={filters.subject} onChange={function(v) { setFilter('subject', v) }} options={subjects} />
          <Select label="Sthana" value={filters.sthan} onChange={function(v) { setFilter('sthan', v) }} options={sthans} />
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Adhyaya (from – to)</label>
            <div style={{ display: 'flex', gap: '6px' }}>
              <input type="number" min="1" className="form-control" placeholder="1" value={filters.adhyaya_from} onChange={function(e) { setFilter('adhyaya_from', e.target.value) }} />
              <input type="number" min="1" className="form-control" placeholder="30" value={filters.adhyaya_to} onChange={function(e) { setFilter('adhyaya_to', e.target.value) }} />
            </div>
          </div>
          <Select label="Type" value={filters.type} onChange={function(v) { setFilter('type', v) }} options={QTYPES} />
          <Select label="Difficulty" value={filters.difficulty} onChange={function(v) { setFilter('difficulty', v) }} options={DIFFICULTY} />
          <Select label="Status" value={filters.status} onChange={function(v) { setFilter('status', v) }} options={QSTATUS} />
          <Select label="Use" value={filters.use} onChange={function(v) { setFilter('use', v) }}
            options={[{ value: 'daily', label: 'Daily mein jaa sakte' }, { value: 'test', label: 'Test mein jaa sakte' }, { value: 'both', label: 'Sirf Daily + Test' }]} />
          <Select label="Source" value={filters.source} onChange={function(v) { setFilter('source', v) }} options={QSOURCE} />
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Order</label>
            <select className="form-control" value={sort} onChange={function(e) { setSort(e.target.value); setPage(1) }}>
              <option value="newest">Naye pehle</option>
              <option value="adhyaya">Adhyaya-wise</option>
            </select>
          </div>
        </div>
        {activeFilters > 0 && (
          <button className="btn btn-sm" style={{ background: 'var(--border)', marginTop: '10px' }} onClick={clearFilters}>✕ Sab filters hatao</button>
        )}
      </div>

      {/* Action Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Total: <strong>{total}</strong>
          {search && <span style={{ color: 'var(--saffron)' }}> (search: "{search}")</span>}
          {' | '} Selected: <strong style={{ color: 'var(--saffron)' }}>{selected.length}</strong>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button className="btn btn-outline btn-sm" onClick={selectPage}>✅ Select Page</button>
          <button className="btn btn-outline btn-sm" onClick={selectAllMatching} disabled={total === 0}>☑️ Select all {total}</button>
          <button className="btn btn-sm" style={{ background: 'var(--border)' }} onClick={clearSelection}>Clear</button>
          {selected.length > 0 && (
            <>
              <button className="btn btn-danger btn-sm" onClick={bulkDelete}>
                🗑️ Delete ({selected.length})
              </button>
              <button className="btn btn-primary btn-sm" onClick={goToBuilder}>
                🏗️ Build Test ({selected.length})
              </button>
            </>
          )}
        </div>
      </div>

      {/* Bulk tag edit */}
      {selected.length > 0 && (
        <div className="card" style={{ marginBottom: '16px', padding: '16px', borderLeft: '4px solid var(--turmeric)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
            <div className="card-title" style={{ marginBottom: 0 }}>🏷️ Bulk edit — {selected.length} selected</div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="btn btn-success btn-sm" disabled={bulkBusy} onClick={function() { applyBulk({ status: 'verified' }) }}>✅ Mark Verified</button>
              <button className="btn btn-outline btn-sm" disabled={bulkBusy} onClick={function() { applyBulk({ status: 'draft' }) }}>📝 Mark Draft</button>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px' }}>
            <Select label="Use" empty="— same —" value={bulk.use} onChange={function(v) { setBulkField('use', v) }} options={QUSE} />
            <Select label="Difficulty" empty="— same —" value={bulk.difficulty} onChange={function(v) { setBulkField('difficulty', v) }} options={DIFFICULTY} />
            <Select label="Type" empty="— same —" value={bulk.type} onChange={function(v) { setBulkField('type', v) }} options={QTYPES} />
            <Select label="Source" empty="— same —" value={bulk.source} onChange={function(v) { setBulkField('source', v) }} options={QSOURCE} />
            {bulkSthans.length > 0 && (
              <Select label="Sthana" empty="— same —" value={bulk.sthan} onChange={function(v) { setBulkField('sthan', v) }} options={bulkSthans} />
            )}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Adhyaya no.</label>
              <input type="number" min="1" className="form-control" placeholder="— same —" value={bulk.adhyaya_no} onChange={function(e) { setBulkField('adhyaya_no', e.target.value) }} />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Adhyaya name</label>
              <input className="form-control" placeholder="— same —" value={bulk.adhyaya_name} onChange={function(e) { setBulkField('adhyaya_name', e.target.value) }} />
            </div>
          </div>
          <button className="btn btn-primary btn-sm" style={{ marginTop: '12px' }} disabled={bulkBusy} onClick={function() { applyBulk(null) }}>
            {bulkBusy ? '⏳ Saving...' : '💾 Apply to ' + selected.length}
          </button>
          {!filters.subject && <small style={{ marginLeft: '10px', color: 'var(--text-muted)' }}>Sthana badalne ke liye upar Granth filter chunein</small>}
        </div>
      )}

      {/* Question List */}
      {loading ? (
        <div className="loading-wrap"><div className="spinner" /></div>
      ) : questions.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
          {search ? 'Koi question nahi mila "' + search + '" ke liye' : 'Is filter mein koi question nahi'}
        </div>
      ) : (
        <>
          {questions.map(function(q) {
            var isSelected = selected.includes(q._id)
            var verified = q.status === 'verified'
            return (
              <div
                key={q._id}
                className={'question-item' + (isSelected ? ' selected' : '')}
                onClick={function() { toggleSelect(q._id) }}
              >
                <input type="checkbox" checked={isSelected} onChange={function() {}} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', gap: '6px', marginBottom: '4px', flexWrap: 'wrap' }}>
                    <span className="badge" style={verified ? BADGE_GREEN : BADGE_GOLD}>{verified ? '✓ Verified' : 'Draft'}</span>
                    <span className="badge" style={BADGE_BLUE}>{q.subject}</span>
                    {q.sthan && <span className="badge" style={BADGE_BLUE}>{q.sthan}</span>}
                    {q.adhyaya_no && <span className="badge" style={BADGE_BLUE}>अ. {q.adhyaya_no}{q.adhyaya_name ? ' ' + q.adhyaya_name : ''}</span>}
                    <span className="badge" style={BADGE_GOLD}>{typeLabel(q.type)}</span>
                    {q.difficulty && <span className="badge" style={BADGE_GREY}>{labelOf(DIFFICULTY, q.difficulty)}</span>}
                    {q.use && q.use !== 'both' && <span className="badge" style={BADGE_GREY}>{labelOf(QUSE, q.use)}</span>}
                    {q.is_duplicate && <span className="badge" style={{ background: '#F8E8E5', color: 'var(--error)', fontSize: '0.7rem' }}>⚠️ Duplicate</span>}
                  </div>
                  <p className="question-text" style={QTEXT_STYLE}>{q.text.substring(0, 220)}{q.text.length > 220 ? '...' : ''}</p>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                    Ans: <strong style={{ color: 'var(--success)' }}>{q.correct_answer}</strong>
                    {q.shloka_ref && <span style={{ marginLeft: '12px' }}>📖 {q.shloka_ref}</span>}
                    {q.reference && <span style={{ marginLeft: '12px' }}>🔖 {q.reference}</span>}
                    {q.last_used_at && <span style={{ marginLeft: '12px' }}>📅 Daily: {new Date(q.last_used_at).toLocaleDateString('en-IN')}</span>}
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }} onClick={function(e) { e.stopPropagation() }}>
                  <button className="btn btn-outline btn-sm" onClick={function() { openEdit(q) }}>✏️ Edit</button>
                  <button className="btn btn-danger btn-sm" onClick={function() { deleteOne(q._id, q.text) }}>🗑️</button>
                </div>
              </div>
            )
          })}

          {/* Pagination */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '20px' }}>
            <button className="btn btn-outline btn-sm" onClick={function() { setPage(function(p) { return Math.max(1, p-1) }) }} disabled={page === 1}>← Prev</button>
            <span style={{ padding: '6px 14px', fontSize: '0.9rem' }}>Page {page} / {Math.max(1, Math.ceil(total / PAGE_SIZE))}</span>
            <button className="btn btn-outline btn-sm" onClick={function() { setPage(function(p) { return p+1 }) }} disabled={page * PAGE_SIZE >= total}>Next →</button>
          </div>
        </>
      )}

      {/* ── Edit Modal ───────────────────────────────────── */}
      {editModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div className="card" style={{ maxWidth: '680px', width: '100%', maxHeight: '92vh', overflowY: 'auto', position: 'relative' }}>
            <button onClick={function() { setEditModal(null) }} style={{ position: 'absolute', top: '12px', right: '12px', background: 'none', border: 'none', fontSize: '1.3rem', cursor: 'pointer' }}>✕</button>

            <div className="card-title">✏️ Question Edit</div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-control" value={editData.status} onChange={function(e) { setEdit('status', e.target.value) }}>
                  {QSTATUS.map(function(o) { return <option key={o.value} value={o.value}>{o.label}</option> })}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Type</label>
                <select className="form-control" value={editData.type} onChange={function(e) { setEdit('type', e.target.value) }}>
                  {QTYPES.map(function(o) { return <option key={o.value} value={o.value}>{o.label}</option> })}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Question Text * <small style={{ color: 'var(--text-muted)' }}>(statements har line par alag)</small></label>
              <textarea className="form-control deva" style={{ minHeight: '120px' }} value={editData.text} onChange={function(e) { setEdit('text', e.target.value) }} />
            </div>

            {['A','B','C','D'].map(function(k) {
              return (
                <div key={k} className="form-group">
                  <label className="form-label">Option {k}</label>
                  <input className="form-control deva" value={editData['option' + k] || ''} onChange={function(e) { setEdit('option' + k, e.target.value) }} />
                </div>
              )
            })}

            <div className="form-group">
              <label className="form-label">Correct Answer *</label>
              <select className="form-control" value={editData.correct_answer} onChange={function(e) { setEdit('correct_answer', e.target.value) }}>
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="C">C</option>
                <option value="D">D</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Explanation</label>
              <textarea className="form-control deva" style={{ minHeight: '80px' }} value={editData.explanation} onChange={function(e) { setEdit('explanation', e.target.value) }} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div className="form-group">
                <label className="form-label">Granth / Subject</label>
                <select className="form-control" value={editData.subject} onChange={function(e) {
                  setEditData(Object.assign({}, editData, { subject: e.target.value, sthan: '' }))
                }}>
                  {subjectsOf('').indexOf(editData.subject) === -1 && <option value={editData.subject}>{editData.subject}</option>}
                  {subjectsOf('').map(function(s) { return <option key={s} value={s}>{s}</option> })}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Sthana</label>
                <select className="form-control" value={editData.sthan} onChange={function(e) { setEdit('sthan', e.target.value) }}>
                  <option value="">—</option>
                  {editData.sthan && editSthans.indexOf(editData.sthan) === -1 && <option value={editData.sthan}>{editData.sthan}</option>}
                  {editSthans.map(function(s) { return <option key={s} value={s}>{s}</option> })}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Adhyaya no.</label>
                <input type="number" min="1" className="form-control" value={editData.adhyaya_no} onChange={function(e) { setEdit('adhyaya_no', e.target.value) }} />
              </div>
              <div className="form-group">
                <label className="form-label">Adhyaya name</label>
                <input className="form-control" value={editData.adhyaya_name} onChange={function(e) { setEdit('adhyaya_name', e.target.value) }} />
              </div>
              <div className="form-group">
                <label className="form-label">Shloka ref</label>
                <input className="form-control" placeholder="Ch.Chi.3/36" value={editData.shloka_ref} onChange={function(e) { setEdit('shloka_ref', e.target.value) }} />
              </div>
              <div className="form-group">
                <label className="form-label">Reference (other)</label>
                <input className="form-control" value={editData.reference} onChange={function(e) { setEdit('reference', e.target.value) }} />
              </div>
              <div className="form-group">
                <label className="form-label">Difficulty</label>
                <select className="form-control" value={editData.difficulty} onChange={function(e) { setEdit('difficulty', e.target.value) }}>
                  {DIFFICULTY.map(function(o) { return <option key={o.value} value={o.value}>{o.label}</option> })}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Use</label>
                <select className="form-control" value={editData.use} onChange={function(e) { setEdit('use', e.target.value) }}>
                  {QUSE.map(function(o) { return <option key={o.value} value={o.value}>{o.label}</option> })}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Source</label>
                <select className="form-control" value={editData.source} onChange={function(e) { setEdit('source', e.target.value) }}>
                  {QSOURCE.map(function(o) { return <option key={o.value} value={o.value}>{o.label}</option> })}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Source detail</label>
                <input className="form-control" placeholder="AIAPGET 2023 / book name" value={editData.source_detail} onChange={function(e) { setEdit('source_detail', e.target.value) }} />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
              <button className="btn btn-outline btn-full" onClick={function() { setEditModal(null) }}>Cancel</button>
              <button className="btn btn-primary btn-full" onClick={saveEdit} disabled={saving}>
                {saving ? '⏳ Saving...' : '💾 Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
