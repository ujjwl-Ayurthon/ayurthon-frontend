import { useState, useEffect, useRef } from 'react'
import { useNavigate, Link, useSearchParams } from 'react-router-dom'
import api from '../utils/api'
import { getStudentToken, getStudentData, saveStudentSession, clearStudentSession, getInitials } from '../utils/studentAuth'
import { renderGoogleButton, linkGoogle } from '../utils/googleSignIn'

export default function StudentProfile() {
  var [student,  setStudent]  = useState(getStudentData())
  var [editing,  setEditing]  = useState(false)
  var [changing, setChanging] = useState(false)
  var [loading,  setLoading]  = useState(false)
  var [message,  setMessage]  = useState(null)
  var [form,     setForm]     = useState({ name: '', telegram_username: '', phone: '', college: '', graduation_year: '' })
  var [pwForm,   setPwForm]   = useState({ old_password: '', new_password: '', confirm: '' })
  var [searchParams] = useSearchParams()
  var welcome = searchParams.get('welcome') === '1'
  var [googleBtnShown, setGoogleBtnShown] = useState(false)
  var googleLinkRef = useRef(null)
  var navigate = useNavigate()

  useEffect(function() {
    if (!getStudentToken()) { navigate('/student/login'); return }
    loadProfile()
    if (welcome) setEditing(true)
  }, [])

  // "Google account jodein" button for username accounts that aren't linked yet
  var needsGoogleLink = !!(student && student._id && !student.google_linked)
  useEffect(function() {
    if (!needsGoogleLink) return
    var cancelled = false
    renderGoogleButton(googleLinkRef.current, handleLinkCredential, { text: 'continue_with' }).then(function(shown) {
      if (!cancelled) setGoogleBtnShown(!!shown)
    })
    return function() { cancelled = true }
  }, [needsGoogleLink])

  function handleLinkCredential(credential) {
    setLoading(true)
    linkGoogle(credential, getStudentToken()).then(function(result) {
      setLoading(false)
      if (result.ok && result.data.student) {
        setStudent(result.data.student)
        saveStudentSession(getStudentToken(), result.data.student)
        setMessage({ type: 'success', text: '✅ Google account jud gaya! Ab "Continue with Google" se bhi login kar sakte ho.' })
      } else {
        setMessage({ type: 'error', text: (result.data && result.data.error) || 'Google account nahi jud paya' })
      }
    })
  }

  async function loadProfile() {
    try {
      var res = await api.get('/api/auth/me', { headers: { 'x-student-token': getStudentToken() } })
      setStudent(res.data.student)
      setForm({
        name:            res.data.student.name            || '',
        telegram_username: res.data.student.telegram_username || '',
        phone:           res.data.student.phone           || '',
        college:         res.data.student.college         || '',
        graduation_year: res.data.student.graduation_year || ''
      })
    } catch (err) {
      if (err.response && err.response.status === 401) { clearStudentSession(); navigate('/student/login') }
    }
  }

  async function saveProfile() {
    setLoading(true)
    try {
      var res = await api.put('/api/auth/profile', form, { headers: { 'x-student-token': getStudentToken() } })
      setStudent(res.data.student)
      var token = getStudentToken()
      saveStudentSession(token, res.data.student)
      setEditing(false)
      setMessage({ type: 'success', text: '✅ Profile update ho gaya!' })
      if (welcome) navigate('/student/profile', { replace: true })
    } catch (err) {
      setMessage({ type: 'error', text: err.response ? err.response.data.error : 'Update failed' })
    } finally { setLoading(false) }
  }

  async function changePassword() {
    if (pwForm.new_password !== pwForm.confirm) {
      return setMessage({ type: 'error', text: 'Naye passwords match nahi kar rahe' })
    }
    setLoading(true)
    try {
      await api.put('/api/auth/change-password', {
        old_password: pwForm.old_password,
        new_password: pwForm.new_password
      }, { headers: { 'x-student-token': getStudentToken() } })
      setChanging(false)
      setPwForm({ old_password: '', new_password: '', confirm: '' })
      setMessage({ type: 'success', text: hasPassword ? '✅ Password change ho gaya!' : '✅ Password set ho gaya!' })
      loadProfile()
    } catch (err) {
      setMessage({ type: 'error', text: err.response ? err.response.data.error : 'Error' })
    } finally { setLoading(false) }
  }

  var hasPassword = !student || student.has_password !== false

  function updatePw(k, v) { setPwForm(function(p) { var n=Object.assign({},p); n[k]=v; return n }) }
  function updateForm(k, v) { setForm(function(p) { var n=Object.assign({},p); n[k]=v; return n }) }

  var inputStyle = {
    width: '100%', padding: '11px 14px', borderRadius: '8px',
    border: '1px solid #D9D3C3',
    background: '#FFFFFF', color: '#141A18',
    fontSize: '0.9rem', boxSizing: 'border-box', outline: 'none',
    fontFamily: "'Hind',sans-serif"
  }
  var labelStyle = { display: 'block', color: '#4A524F', fontSize: '0.78rem', marginBottom: '6px', fontWeight: 600 }

  return (
    <div style={{ minHeight: '100vh', background: '#FAF8F2', fontFamily: "'Hind',sans-serif", paddingBottom: '80px' }}>

      <div style={{ background: '#141A18', padding: '20px 16px', borderBottom: '3px solid #E3A52B' }}>
        <Link to="/student/dashboard" style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.85rem', textDecoration: 'none', display: 'block', marginBottom: '8px' }}>← Back</Link>
        <h1 style={{ color: 'white', fontWeight: 800, fontSize: '1.3rem', margin: 0 }}>👤 My Profile</h1>
      </div>

      <div style={{ padding: '20px 16px' }}>

        {welcome && (
          <div style={{ background: 'rgba(29,79,71,0.08)', border: '1px solid rgba(29,79,71,0.25)', borderRadius: '6px', padding: '14px 16px', marginBottom: '16px', color: '#1D4F47', fontSize: '0.88rem', lineHeight: 1.55 }}>
            <strong>🎉 Account ban gaya!</strong> Apna Telegram username daal dijiye (optional) — leaderboard aur Telegram updates ke liye kaam aata hai.
            <div style={{ marginTop: '8px' }}>
              <Link to="/student/dashboard" style={{ color: '#1D4F47', fontWeight: 700 }}>Abhi skip karo → Dashboard</Link>
            </div>
          </div>
        )}

        {message && (
          <div style={{
            background: message.type === 'success' ? 'rgba(47,122,77,0.15)' : 'rgba(168,30,30,0.15)',
            border: '1px solid ' + (message.type === 'success' ? 'rgba(47,122,77,0.4)' : 'rgba(168,30,30,0.4)'),
            borderRadius: '4px', padding: '12px 16px', marginBottom: '16px',
            color: message.type === 'success' ? '#2F7A4D' : '#A81E1E',
            fontSize: '0.88rem', cursor: 'pointer'
          }} onClick={function() { setMessage(null) }}>
            {message.text}
          </div>
        )}

        {/* Avatar */}
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{
            width: '80px', height: '80px', borderRadius: '8px',
            background: (student && student.avatar_color && student.avatar_color.toUpperCase() !== '#E8750A') ? student.avatar_color : '#1D4F47',
            margin: '0 auto 12px', display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontWeight: 900, color: 'white',
            fontSize: '1.8rem', boxShadow: '0 8px 24px rgba(0,0,0,0.3)'
          }}>
            {student ? getInitials(student.name) : '?'}
          </div>
          <div style={{ color: '#141A18', fontWeight: 700, fontSize: '1.1rem' }}>{student ? student.name : ''}</div>
          <div style={{ color: '#6B716B', fontSize: '0.82rem', marginTop: '3px' }}>
            {student && student.telegram_username ? '@' + student.telegram_username : (student && student.email ? student.email : '')}
          </div>
          {student && student.google_linked && (
            <div style={{ display: 'inline-block', marginTop: '6px', padding: '2px 10px', borderRadius: '999px', background: 'rgba(43,76,126,0.10)', color: '#2B4C7E', fontSize: '0.72rem', fontWeight: 700 }}>
              Google se login{student.email && student.telegram_username ? ' · ' + student.email : ''}
            </div>
          )}
          {student && student.joined_at && (
            <div style={{ color: '#6B716B', fontSize: '0.75rem', marginTop: '4px' }}>
              Joined: {new Date(student.joined_at).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
            </div>
          )}
        </div>

        {/* Profile Info */}
        <div style={{ background: '#FFFFFF', border: '1px solid #D9D3C3', borderRadius: '6px', padding: '18px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <span style={{ color: '#141A18', fontWeight: 700, fontSize: '0.95rem' }}>Profile Details</span>
            {!editing && (
              <button onClick={function() { setEditing(true) }} style={{ background: 'rgba(227,165,43,0.2)', border: '1px solid rgba(227,165,43,0.4)', borderRadius: '8px', padding: '6px 14px', color: '#9A6A0E', cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600 }}>
                ✏️ Edit
              </button>
            )}
          </div>

          {editing ? (
            <>
              <div style={{ marginBottom: '12px' }}><label style={labelStyle}>Full Name</label><input style={inputStyle} value={form.name} onChange={function(e){updateForm('name',e.target.value)}} /></div>
              <div style={{ marginBottom: '12px' }}>
                <label style={labelStyle}>Telegram Username {student && student.auth_provider === 'google' ? '(optional)' : ''}</label>
                <input style={inputStyle} placeholder="@your_username" autoCapitalize="none" spellCheck={false} value={form.telegram_username} onChange={function(e){updateForm('telegram_username',e.target.value)}} />
                <div style={{ color: '#6B716B', fontSize: '0.72rem', marginTop: '4px' }}>Leaderboard par yahi dikhega. Password se login karne wale isi username se login karte hain.</div>
              </div>
              <div style={{ marginBottom: '12px' }}><label style={labelStyle}>Phone</label><input style={inputStyle} placeholder="+91 XXXXX XXXXX" value={form.phone} onChange={function(e){updateForm('phone',e.target.value)}} /></div>
              <div style={{ marginBottom: '12px' }}><label style={labelStyle}>College</label><input style={inputStyle} placeholder="e.g. IMS BHU" value={form.college} onChange={function(e){updateForm('college',e.target.value)}} /></div>
              <div style={{ marginBottom: '16px' }}><label style={labelStyle}>Graduation Year</label><input style={inputStyle} placeholder="e.g. 2023" value={form.graduation_year} onChange={function(e){updateForm('graduation_year',e.target.value)}} /></div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button onClick={function(){setEditing(false)}} style={{ flex: 1, padding: '11px', borderRadius: '8px', border: '1px solid #D9D3C3', background: 'transparent', color: '#4A524F', cursor: 'pointer', fontWeight: 600 }}>Cancel</button>
                <button onClick={saveProfile} disabled={loading} style={{ flex: 2, padding: '11px', borderRadius: '8px', border: 'none', background: '#E3A52B', color: '#141A18', cursor: 'pointer', fontWeight: 700 }}>
                  {loading ? '⏳...' : '💾 Save'}
                </button>
              </div>
            </>
          ) : (
            [
              { label: 'Telegram',        value: student && student.telegram_username ? '@' + student.telegram_username : '' },
              { label: 'Phone',           value: student ? student.phone           : '—' },
              { label: 'College',         value: student ? student.college         : '—' },
              { label: 'Graduation Year', value: student ? student.graduation_year : '—' }
            ].map(function(item) {
              return (
                <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #D9D3C3' }}>
                  <span style={{ color: '#6B716B', fontSize: '0.85rem' }}>{item.label}</span>
                  <span style={{ color: item.value ? '#141A18' : '#8A8F84', fontSize: '0.85rem', fontWeight: 600 }}>{item.value || 'Not set'}</span>
                </div>
              )
            })
          )}
        </div>

        {/* Change Password */}
        <div style={{ background: '#FFFFFF', border: '1px solid #D9D3C3', borderRadius: '6px', padding: '18px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: changing ? '16px' : '0' }}>
            <span style={{ color: '#141A18', fontWeight: 700, fontSize: '0.95rem' }}>{hasPassword ? '🔒 Password' : '🔒 Password set karein (optional)'}</span>
            <button onClick={function(){setChanging(function(p){return !p})}} style={{ background: '#ECE7DA', border: 'none', borderRadius: '8px', padding: '6px 14px', color: '#4A524F', cursor: 'pointer', fontSize: '0.82rem' }}>
              {changing ? 'Cancel' : (hasPassword ? 'Change' : 'Set')}
            </button>
          </div>
          {changing && (
            <>
              {hasPassword && <div style={{ marginBottom: '12px' }}><label style={labelStyle}>Current Password</label><input type="password" style={inputStyle} value={pwForm.old_password} onChange={function(e){updatePw('old_password',e.target.value)}} /></div>}
              <div style={{ marginBottom: '12px' }}><label style={labelStyle}>New Password</label><input type="password" style={inputStyle} value={pwForm.new_password} onChange={function(e){updatePw('new_password',e.target.value)}} /></div>
              <div style={{ marginBottom: '14px' }}><label style={labelStyle}>Confirm New Password</label><input type="password" style={inputStyle} value={pwForm.confirm} onChange={function(e){updatePw('confirm',e.target.value)}} /></div>
              <button onClick={changePassword} disabled={loading} style={{ width: '100%', padding: '11px', borderRadius: '8px', border: 'none', background: '#E3A52B', color: '#141A18', fontWeight: 700, cursor: 'pointer' }}>
                {loading ? '⏳...' : (hasPassword ? '🔒 Update Password' : '🔒 Set Password')}
              </button>
            </>
          )}
        </div>

        {/* Link Google (only for accounts not linked yet) */}
        {needsGoogleLink && (
          <div style={{ display: googleBtnShown ? 'block' : 'none', background: '#FFFFFF', border: '1px solid #D9D3C3', borderRadius: '6px', padding: '18px', marginBottom: '16px' }}>
            <div style={{ color: '#141A18', fontWeight: 700, fontSize: '0.95rem', marginBottom: '4px' }}>Google account jodein</div>
            <div style={{ color: '#6B716B', fontSize: '0.8rem', marginBottom: '12px' }}>Jodne ke baad password yaad rakhne ki zarurat nahi — "Continue with Google" se login ho jayega.</div>
            <div ref={googleLinkRef} style={{ width: '100%', minHeight: '44px', display: 'flex', justifyContent: 'center' }} />
          </div>
        )}

        {/* Logout */}
        <button onClick={function(){ clearStudentSession(); navigate('/student/login') }}
          style={{ width: '100%', padding: '13px', borderRadius: '4px', border: '1px solid rgba(168,30,30,0.3)', background: 'rgba(168,30,30,0.1)', color: '#A81E1E', fontWeight: 700, cursor: 'pointer', fontSize: '0.9rem' }}>
          🚪 Logout
        </button>
      </div>

      {/* Bottom Nav */}
      <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: 'rgba(20,26,24,0.95)', borderTop: '3px solid #E3A52B', display: 'flex', backdropFilter: 'blur(10px)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {[
          { icon: '🏠', label: 'Home',     path: '/student/dashboard' },
          { icon: '📝', label: 'Tests',    path: '/student/tests' },
          { icon: '📊', label: 'Progress', path: '/student/progress' },
          { icon: '👤', label: 'Profile',  path: '/student/profile', active: true }
        ].map(function(item) {
          return (
            <Link key={item.label} to={item.path} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '10px 4px', textDecoration: 'none', color: item.active ? '#E3A52B' : 'rgba(255,255,255,0.3)' }}>
              <span style={{ fontSize: '1.2rem' }}>{item.icon}</span>
              <span style={{ fontSize: '0.65rem', fontWeight: item.active ? 700 : 400, marginTop: '3px' }}>{item.label}</span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
