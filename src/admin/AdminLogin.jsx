import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, Eye, EyeOff, Lock, Zap } from "lucide-react";

var API_BASE = (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_API_URL)
  ? import.meta.env.VITE_API_URL.replace(/\/$/, "")
  : "https://ayurthon-backend.onrender.com";

function getAdminToken() {
  try { return localStorage.getItem("admin_token") || ""; } catch (e) { return ""; }
}

function saveAdminToken(token) {
  try { localStorage.setItem("admin_token", token); } catch (e) {}
}

function apiFetch(path, options) {
  return fetch(API_BASE + path, options || {})
    .then(function (res) {
      var status = res.status;
      return res.json()
        .then(function (data) { return { ok: res.ok, status: status, data: data }; })
        .catch(function () { return { ok: res.ok, status: status, data: {} }; });
    })
    .catch(function (err) {
      return { ok: false, status: 0, data: { message: err.message || "Network error" } };
    });
}

function extractAdminToken(data) {
  if (!data) return "";
  return data.token || data.adminToken || data.admin_token
    || (data.data && data.data.token) || "";
}

function AdminLogin() {
  var navigate = useNavigate();

  var pwS   = useState("");    var password = pwS[0];   var setPassword = pwS[1];
  var showS = useState(false); var showPass = showS[0]; var setShowPass = showS[1];
  var loadS = useState(false); var loading  = loadS[0]; var setLoading  = loadS[1];
  var errS  = useState("");    var error    = errS[0];  var setError    = errS[1];

  // NO useEffect redirect here — causes loop when navigating back
  // Dashboard handles its own auth guard

  function handleLogin() {
    if (!password.trim()) { setError("Password required hai."); return; }
    setLoading(true);
    setError("");

    apiFetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: password }),
    }).then(function (result) {
      setLoading(false);

      if (result.status === 0) {
        setError("Server se connect nahi ho pa raha. Render backend 30 sec mein wake-up hoga — dobara try karo.");
        return;
      }

      var token = extractAdminToken(result.data);

      if (token) {
        saveAdminToken(token);
        navigate("/admin/dashboard", { replace: true });
        return;
      }

      var msg = result.data.message || result.data.error || result.data.msg || "";
      if (!msg) {
        if (result.status === 401 || result.status === 403) msg = "Password galat hai.";
        else msg = "Login fail (HTTP " + result.status + "). Backend logs check karo.";
      }
      setError(msg);
    });
  }

  function onKey(e) {
    if (e.key === "Enter" && !loading) handleLogin();
  }

  var pageStyle = {
    minHeight: "100vh",
    background: "#FAF8F2",
    display: "flex", flexDirection: "column",
    alignItems: "center", justifyContent: "center",
    fontFamily: "'Hind',system-ui,sans-serif",
    padding: "24px",
  };

  var cardStyle = {
    background: "#FFFFFF",
    backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)",
    border: "1px solid #D9D3C3",
    borderRadius: "8px",
    boxShadow: "0 1px 2px rgba(20,26,24,0.12)",
    padding: "40px 36px", width: "100%", maxWidth: "400px",
  };

  var inputStyle = {
    width: "100%", padding: "12px 16px", borderRadius: "5px",
    border: "1.5px solid rgba(29,79,71,0.20)",
    background: "#FFFFFF",
    fontSize: "14px", color: "#141A18", outline: "none",
    boxSizing: "border-box", fontFamily: "inherit",
  };

  return (
    <div style={pageStyle}>
      <div style={{ position: "fixed", top: "-100px", left: "-100px", width: "450px", height: "450px", borderRadius: "50%", background: "radial-gradient(circle,rgba(29,79,71,0.10) 0%,transparent 70%)", pointerEvents: "none" }} />
      <div style={{ position: "fixed", bottom: "-80px", right: "-80px", width: "380px", height: "380px", borderRadius: "50%", background: "radial-gradient(circle,rgba(227,165,43,0.09) 0%,transparent 70%)", pointerEvents: "none" }} />

      <div style={cardStyle}>
        <div style={{ textAlign: "center", marginBottom: "32px" }}>
          <div className="ss-mark" style={{ width: "56px", height: "56px", fontSize: "22px", marginBottom: "14px" }}>SS</div>
          <div className="ss-word" style={{ fontSize: "20px", color: "#141A18" }}>Samhita <span style={{ color: "#1D4F47" }}>Shots</span></div>
          <div style={{ fontSize: "11px", color: "#4A524F", letterSpacing: "1.5px", textTransform: "uppercase", marginTop: "3px" }}>Admin Panel</div>
        </div>

        <div style={{ marginBottom: "24px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
            <Lock size={16} color="#1D4F47" />
            <h1 style={{ fontFamily: "'Eczar',Georgia,serif", fontSize: "18px", fontWeight: "700", color: "#141A18", margin: "0" }}>Admin Login</h1>
          </div>
          <p style={{ fontSize: "13px", color: "#4A524F", margin: "0" }}>Apna admin password enter karo.</p>
        </div>

        <div>
          <label style={{ fontSize: "11px", fontWeight: "700", color: "#4A524F", marginBottom: "6px", display: "block", letterSpacing: "0.5px", textTransform: "uppercase" }}>Admin Password</label>
          <div style={{ position: "relative" }}>
            <input
              type={showPass ? "text" : "password"}
              value={password}
              onChange={function (e) { setPassword(e.target.value); if (error) setError(""); }}
              onKeyDown={onKey}
              placeholder="••••••••••••"
              style={Object.assign({}, inputStyle, { paddingRight: "44px" })}
              autoComplete="current-password"
              autoFocus
            />
            <button onClick={function () { setShowPass(!showPass); }} style={{ position: "absolute", right: "14px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#8A8F84", display: "flex", alignItems: "center", padding: "0" }}>
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        {error && (
          <div style={{ marginTop: "16px", padding: "12px 14px", borderRadius: "4px", background: "rgba(168,30,30,0.08)", border: "1px solid rgba(168,30,30,0.20)", color: "#A81E1E", fontSize: "13px", lineHeight: "1.55" }}>
            {error}
          </div>
        )}

        <button onClick={handleLogin} disabled={loading} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", width: "100%", marginTop: "24px", padding: "14px", borderRadius: "5px", border: "none", background: loading ? "#8A8F84" : "#1D4F47", color: "white", fontSize: "15px", fontWeight: "700", cursor: loading ? "not-allowed" : "pointer", boxShadow: loading ? "none" : "0 8px 24px rgba(29,79,71,0.30)" }}>
          {loading ? "Logging in..." : (<><Zap size={16} />Login to Admin Panel</>)}
        </button>

        <div style={{ marginTop: "20px", textAlign: "center", fontSize: "12px", color: "#8A8F84" }}>
          Students ke liye:{" "}
          <span onClick={function () { navigate("/student/login"); }} style={{ color: "#1D4F47", fontWeight: "600", cursor: "pointer" }}>Student Login →</span>
        </div>
      </div>
    </div>
  );
}

export default AdminLogin;
