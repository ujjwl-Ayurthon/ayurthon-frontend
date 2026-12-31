import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import {
  ChevronRight, X, HelpCircle, MessageCircle, Mail, Download,
  ExternalLink, Clock3, Languages, BarChart3, Trophy, RotateCcw, Send,
} from "lucide-react";
import BRAND from "./brand";
import SAMHITAS from "./samhitas";
import { apiFetch } from "./utils/api";
import "./landing.css";

// ─────────────────────────────────────────────────────────────────────────────
// LIBRARY DEFAULTS — Samhita-wise. Yeh tab tak dikhte hain jab tak admin panel
// (Admin → Library) se koi item add nahi hota. Admin se add karte hi wahi dikhenge.
// samhita: src/samhitas.js ki key · kind: "book" = Notes, "paper" = PYQ
// ─────────────────────────────────────────────────────────────────────────────
var DEFAULT_LIBRARY = [
  { _id: "d1", samhita: "charak",   kind: "book",  title: "Charak Samhita — BAMS Notes",              subtitle: "Sthana-wise notes",   url: BRAND.telegramUrl },
  { _id: "d2", samhita: "sushrut",  kind: "book",  title: "Sushrut Samhita — Complete Study Guide",   subtitle: "Sthana-wise guide",   url: BRAND.telegramUrl },
  { _id: "d3", samhita: "ashtanga", kind: "book",  title: "Ashtang Hridayam — Key Points Summary",    subtitle: "Key points",          url: BRAND.telegramUrl },
  { _id: "d4", samhita: "other",    kind: "book",  title: "Dravyaguna, RSBK",                         subtitle: "Subject notes",       url: BRAND.telegramUrl },
  { _id: "d5", samhita: "other",    kind: "book",  title: "Prasuti Tantra, Kaumarabhritya",           subtitle: "Subject notes",       url: BRAND.telegramUrl },
  { _id: "d6", samhita: "other",    kind: "book",  title: "Kriya Sharir — MCQ Bank (Subject-wise)",   subtitle: "MCQ bank",            url: BRAND.telegramUrl },
  { _id: "d7", samhita: "other",    kind: "book",  title: "Rachana Sharir — Diagram Notes",           subtitle: "Diagram notes",       url: BRAND.telegramUrl },
  { _id: "d8", samhita: "other",    kind: "book",  title: "Swasthavritta — Preventive Ayurveda Notes", subtitle: "Subject notes",      url: BRAND.telegramUrl },
  { _id: "d9", samhita: "other",    kind: "paper", title: "AIAPGET PYQ — Subject-wise Compiled PDF",  subtitle: "Previous year questions", url: BRAND.telegramUrl },
];

// ─────────────────────────────────────────────────────────────────────────────
// LEDGER — platform facts (numbers yahan badal sakte hain)
// ─────────────────────────────────────────────────────────────────────────────
var LEDGER = [
  { title: "Marking +4 / −1",      label: "AIAPGET pattern: +4 correct, −1 wrong, 0 skipped. Strict integer scoring." },
  { title: "Devanagari-native",    label: "Sanskrit and Hindi render exactly as printed." },
  { title: "4-tab result",         label: "All · Correct · Wrong · Skipped, with every answer reviewed." },
  { title: "Live rank",            label: "Your rank on the leaderboard after every test." },
];

// ─────────────────────────────────────────────────────────────────────────────
// FEATURES — what the platform does today
// ─────────────────────────────────────────────────────────────────────────────
var FEATURES = [
  { icon: Clock3,    title: "Real exam interface",        desc: "Timer, question palette and session resume — the same rhythm as the actual CBT." },
  { icon: Languages, title: "Sanskrit that reads right",  desc: "Shloka-based MCQs, Assertion–Reason and Match-the-Following, set in proper Devanagari type." },
  { icon: BarChart3, title: "Subject-wise accuracy",      desc: "Your progress page splits accuracy by subject, so the next revision goes where marks are leaking." },
  { icon: Trophy,    title: "Rank and leaderboard",       desc: "Every test ends with your score, rank and a full answer review with the correct options." },
  { icon: Send,      title: "Tests on Telegram",          desc: "Daily, weekly and grand tests arrive on the channel with a one-tap launch link." },
  { icon: RotateCcw, title: "Daily streaks",              desc: "Your dashboard keeps count of consecutive practice days." },
];

// ─────────────────────────────────────────────────────────────────────────────
// TESTIMONIALS — students' own words (written when the platform was Ayurthon)
// ─────────────────────────────────────────────────────────────────────────────
var TESTIMONIALS = [
  { id: "t1", name: "Dr. Rahul Agarwal",          college: "IMS BHU",    text: "Ayurthon ke daily tests ne mera revision completely structure kar diya. Result mein bada difference aaya." },
  { id: "t2", name: "Dr. Dhirendra Singh Yadav",  college: "IMS BHU",    text: "Sanskrit aur Hindi questions perfectly render hote hain. Pehli bar kisi platform par yeh dekha." },
  { id: "t3", name: "Dr. Shivam Jaiswal",         college: "IMS BHU",    text: "Progress page ne mujhe dikha diya ki Rachana Sharir main weak hoon. Target kar ke padha — score improve hua." },
  { id: "t4", name: "Dr. Ruchi Singh",            college: "GACH Patna", text: "Leaderboard feature ne competitive spirit jagaa diya. Har test mein apna rank improve karna motivation deta hai." },
];

// ─────────────────────────────────────────────────────────────────────────────
// BRAND PIECES
// ─────────────────────────────────────────────────────────────────────────────
function Brand(props) {
  return (
    <button type="button" className="ssl-brand" onClick={props.onClick} aria-label={BRAND.name + " home"}>
      <span className="ss-mark">SS</span>
      <span>
        <span className="nm">Samhita <b>Shots</b></span>
        <span className="by">by {BRAND.author}</span>
      </span>
    </button>
  );
}

function scrollToId(id) {
  var el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

function TopBar() {
  var navigate = useNavigate();
  function go(id) { return function(e) { e.preventDefault(); scrollToId(id); }; }
  return (
    <header className="ssl-top">
      <div className="wrap">
        <Brand onClick={function() { window.scrollTo({ top: 0, behavior: "smooth" }); }} />
        <nav className="ssl-nav" aria-label="Main navigation">
          <a href="#how" onClick={go("how")}>How it works</a>
          <a href="#library" onClick={go("library")}>Library</a>
          <a href="#author" onClick={go("author")}>About</a>
        </nav>
        <div className="ssl-actions">
          <button className="ssl-btn sm" onClick={function() { navigate("/student/login"); }}>Login</button>
          <button className="ssl-btn sm pri" onClick={function() { navigate("/student/login"); }}>Register free</button>
        </div>
      </div>
    </header>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// HERO — exam sheet mock
// ─────────────────────────────────────────────────────────────────────────────
function ExamSheet() {
  var options = [
    { k: "A", t: "१००" },
    { k: "B", t: "१२०" },
    { k: "C", t: "१५०" },
    { k: "D", t: "१८६" },
  ];
  var palette = [];
  for (var i = 1; i <= 30; i++) {
    var cls = "";
    if ([1,2,3,5,6,7,9,10,11,12,14].indexOf(i) !== -1) cls = "a";
    if (i === 4 || i === 8) cls = "r";
    if (i === 15) cls = "c";
    palette.push(<span key={i} className={cls}>{i}</span>);
  }
  return (
    <div className="ssl-sheet" aria-hidden="true">
      <div className="ssl-stamp">+4 / −1</div>
      <div className="hd">
        <span className="tt">GRAND TEST · SAMHITA</span>
        <span className="tm">01:42:08</span>
      </div>
      <div className="bd">
        <div className="qn"><span>Question <b>15</b> / 120</span><span>Charaka</span></div>
        <div className="q">चरकसंहिता में कुल कितने अध्याय हैं?</div>
        {options.map(function(o) {
          return <div key={o.k} className={"op" + (o.k === "B" ? " on" : "")}><i>{o.k}</i>{o.t}</div>;
        })}
      </div>
      <div className="pal">{palette}</div>
    </div>
  );
}

function Hero() {
  var navigate = useNavigate();
  return (
    <section className="ssl-hero" aria-label="Introduction">
      <div className="ssl-wm sa" aria-hidden="true">संहिता</div>
      <div className="wrap grid">
        <div>
          <div className="ssl-meta">
            <span className="k">AIAPGET · CBT</span>
            <span className="t">Devanagari-native</span>
          </div>
          <h1>Read the Samhita. <em>Sit the test.</em> Know your rank.</h1>
          <p className="lead">
            A computer-based test series for Ayurveda PG entrance, set by a practising physician —
            shloka-level questions, AIAPGET marking, and a result that tells you where the marks went.
          </p>
          <div className="cta">
            <button className="ssl-btn pri" onClick={function() { navigate("/student/login"); }}>
              Start practising free <ChevronRight size={17} />
            </button>
            <a className="ssl-btn" href={BRAND.telegramUrl} target="_blank" rel="noopener noreferrer">
              <Send size={16} /> Telegram {BRAND.telegramHandle}
            </a>
          </div>
          <div className="ssl-epi">
            <div className="sa">प्रयोजनं चास्य स्वस्थस्य स्वास्थ्यरक्षणम् आतुरस्य विकारप्रशमनं च ॥</div>
            <div className="src">— Charaka Samhita, Sutrasthana 30/26</div>
          </div>
        </div>
        <div><ExamSheet /></div>
      </div>
    </section>
  );
}

function Ledger() {
  return (
    <div className="ssl-ledger" aria-label="Platform facts">
      <ol className="wrap">
        {LEDGER.map(function(l, i) {
          return (
            <li key={l.title} className="cell">
              <span className="num">{i + 1}</span>
              <div>
                <div className="ttl">{l.title}</div>
                <div className="lbl">{l.label}</div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function SectionHead(props) {
  return (
    <div className="ssl-sh">
      <span className="no">§ {props.no}</span>
      <h2>{props.title}</h2>
      <span className="rule" aria-hidden="true" />
    </div>
  );
}

function HowItWorks() {
  var steps = [
    { n: "01", h: "Register with Telegram", p: "Your Telegram username is your login. One account, all tests, no app to install." },
    { n: "02", h: "Sit the CBT",            p: "Open the test link from the channel or your dashboard. Timer, palette and resume work like the real exam." },
    { n: "03", h: "Read your result",       p: "Score with +4/−1, rank on the leaderboard, every wrong answer with the correct option, subject-wise accuracy." },
  ];
  return (
    <section className="ssl-sec" id="how" aria-label="How it works">
      <div className="wrap">
        <SectionHead no="01" title="How it works" />
        <div className="ssl-steps">
          {steps.map(function(s) {
            return (
              <div key={s.n} className="ssl-step">
                <div className="n">{s.n}</div>
                <h3>{s.h}</h3>
                <p>{s.p}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Features() {
  return (
    <section className="ssl-sec alt" aria-label="What you get">
      <div className="wrap">
        <SectionHead no="02" title="What you get" />
        <div className="ssl-index">
          {FEATURES.map(function(f) {
            var Icon = f.icon;
            return (
              <div key={f.title} className="ssl-item">
                <div className="ic"><Icon size={20} color="#1D4F47" /></div>
                <div>
                  <h3>{f.title}</h3>
                  <p>{f.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// LIBRARY — books & papers (admin panel se manage hote hain)
// ─────────────────────────────────────────────────────────────────────────────
function DownloadModal(props) {
  var item = props.item;
  if (!item) return null;
  var isTelegram = (item.url || "").indexOf("t.me/") !== -1;

  function openTelegram() { window.open(isTelegram ? item.url : BRAND.telegramUrl, "_blank", "noopener"); props.onClose(); }
  function openDirect()   { window.open(item.url, "_blank", "noopener"); props.onClose(); }

  return (
    <div className="ssl-modal-bg" onClick={function(e) { if (e.target === e.currentTarget) props.onClose(); }} role="dialog" aria-modal="true" aria-label="Download">
      <div className="ssl-modal">
        <div className="hd">
          <span>SAMHITA SHOTS LIBRARY</span>
          <button onClick={props.onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="bd">
          <h3>Your copy is ready</h3>
          <p>Join the Telegram channel for daily tests, new notes and rank updates. Everything in the library is free.</p>
          <div className="doc">{item.title}</div>
          <button className="ssl-btn pri" onClick={openTelegram}><Send size={16} /> {isTelegram ? "Open on Telegram" : "Join Telegram (" + BRAND.telegramHandle + ")"}</button>
          {!isTelegram && (
            <button className="ssl-btn" onClick={openDirect}><ExternalLink size={15} /> Open the file directly</button>
          )}
          <p className="fine">Free, always. New material is posted on the channel first.</p>
        </div>
      </div>
    </div>
  );
}

function groupBySamhita(items) {
  var shelves = SAMHITAS.map(function(sh) { return { meta: sh, items: [] }; });
  var byKey = {};
  shelves.forEach(function(sh) { byKey[sh.meta.key] = sh; });
  items.forEach(function(it) {
    var shelf = byKey[it.samhita] || byKey.other;
    shelf.items.push(it);
  });
  return shelves.filter(function(sh) { return sh.items.length > 0; });
}

function Library() {
  var libS   = useState(DEFAULT_LIBRARY); var lib = libS[0];     var setLib = libS[1];
  var pickS  = useState("all");           var pick = pickS[0];   var setPick = pickS[1];
  var modalS = useState(null);            var modal = modalS[0]; var setModal = modalS[1];

  useEffect(function() {
    var alive = true;
    apiFetch("/api/resources").then(function(r) {
      if (!alive || !r.ok || !r.data) return;
      var items = Array.isArray(r.data.items) ? r.data.items
        : [].concat(Array.isArray(r.data.books) ? r.data.books : [], Array.isArray(r.data.papers) ? r.data.papers : []);
      if (items.length) setLib(items);
    });
    return function() { alive = false; };
  }, []);

  var shelves = groupBySamhita(lib);
  var shown = pick === "all" ? shelves : shelves.filter(function(sh) { return sh.meta.key === pick; });

  return (
    <section className="ssl-sec" id="library" aria-label="Free library">
      <div className="wrap">
        <SectionHead no="03" title="The free library" />
        <p className="ssl-sub">Notes and previous year questions, shelved Samhita by Samhita. No sign-up needed to read.</p>

        <div className="ssl-shelfnav" role="tablist" aria-label="Choose a Samhita">
          <button role="tab" aria-selected={pick === "all"} className={pick === "all" ? "on" : ""} onClick={function() { setPick("all"); }}>
            <span className="sa">सर्वम्</span><small>All · {lib.length}</small>
          </button>
          {shelves.map(function(sh) {
            return (
              <button key={sh.meta.key} role="tab" aria-selected={pick === sh.meta.key} className={pick === sh.meta.key ? "on" : ""} onClick={function() { setPick(sh.meta.key); }}>
                <span className="sa">{sh.meta.sa}</span><small>{sh.meta.en} · {sh.items.length}</small>
              </button>
            );
          })}
        </div>

        <div className={"ssl-vols" + (shown.length === 1 ? " one" : "")}>
          {shown.map(function(sh) {
            return (
              <article key={sh.meta.key} className="ssl-vol" aria-label={sh.meta.en}>
                <header className="ssl-vol-hd">
                  <span className="vno">Vol. {(shelves.indexOf(sh) + 1 < 10 ? "0" : "") + (shelves.indexOf(sh) + 1)}</span>
                  <h3 className="sa">{sh.meta.sa}</h3>
                  <div className="en">{sh.meta.en}</div>
                </header>
                <div className="ssl-vol-bd" role="list">
                  {sh.items.map(function(item) {
                    var isPyq = item.kind === "paper";
                    return (
                      <div key={item._id} className="ssl-entry" role="listitem">
                        <span className={"tag" + (isPyq ? " pyq" : "")}>{isPyq ? "PYQ" : "Notes"}</span>
                        <div className="txt">
                          <div className="tt">{item.title}</div>
                          {item.subtitle ? <div className="st">{item.subtitle}</div> : null}
                        </div>
                        <button className="ssl-btn sm" onClick={function() { setModal(item); }} aria-label={"Get " + item.title}>
                          <Download size={14} /> Get
                        </button>
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>

        <div className="ssl-note">
          New material is posted regularly — <a href={BRAND.telegramUrl} target="_blank" rel="noopener noreferrer">join {BRAND.telegramHandle} on Telegram</a> so you don't miss it.
        </div>
      </div>
      {modal && <DownloadModal item={modal} onClose={function() { setModal(null); }} />}
    </section>
  );
}

function Author() {
  return (
    <section className="ssl-sec alt" id="author" aria-label="About the author">
      <div className="wrap">
        <SectionHead no="04" title="Who sets the papers" />
        <div className="ssl-author">
          <div className="ssl-seal">UPS</div>
          <div>
            <h3>{BRAND.author}</h3>
            <div className="deg">{BRAND.degrees}</div>
            <p>
              Every question is written against the source text — sthana, adhyaya and shloka — and
              checked for the way AIAPGET actually asks it. Samhita Shots grew out of the Ayurthon test
              series, with the same question bank and a sharper focus on the classics.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Testimonials() {
  return (
    <section className="ssl-sec" aria-label="Student testimonials">
      <div className="wrap">
        <SectionHead no="05" title="In students' words" />
        <div className="ssl-quotes">
          {TESTIMONIALS.map(function(t) {
            return (
              <figure key={t.id} className="ssl-quote" style={{ margin: 0 }}>
                <p>{t.text}</p>
                <figcaption className="who">{t.name} <span>· {t.college}</span></figcaption>
              </figure>
            );
          })}
        </div>
        <div className="ssl-fine">{BRAND.name} was earlier called Ayurthon.</div>
      </div>
    </section>
  );
}

function Band() {
  var navigate = useNavigate();
  return (
    <section className="ssl-band" aria-label="Get started">
      <div className="wrap">
        <div>
          <h2>Your next test is one tap away.</h2>
          <p>Free account · AIAPGET marking (+4/−1) · Works on any phone</p>
        </div>
        <button className="ssl-btn gold" onClick={function() { navigate("/student/login"); }}>
          Register free <ChevronRight size={17} />
        </button>
      </div>
    </section>
  );
}

function Footer() {
  var navigate = useNavigate();
  var year = new Date().getFullYear();
  return (
    <footer className="ssl-foot">
      <div className="wrap">
        <div>
          <div className="nm">Samhita <b>Shots</b></div>
          <p style={{ margin: "8px 0 0", lineHeight: 1.6 }}>{BRAND.tagline}.<br />Curated by {BRAND.author} — {BRAND.degrees}</p>
        </div>
        <div>
          <h4>Follow</h4>
          <a href={BRAND.telegramUrl} target="_blank" rel="noopener noreferrer">Telegram {BRAND.telegramHandle}</a>
          <a href={BRAND.instagramUrl} target="_blank" rel="noopener noreferrer">Instagram {BRAND.instagramHandle}</a>
        </div>
        <div>
          <h4>Platform</h4>
          <a href="/student/login" onClick={function(e) { e.preventDefault(); navigate("/student/login"); }}>Student login</a>
          <a href="#library" onClick={function(e) { e.preventDefault(); scrollToId("library"); }}>Free library</a>
          <a href={"mailto:" + BRAND.supportEmail}>Support</a>
        </div>
        <div className="cr">© {year} {BRAND.name}. All rights reserved.</div>
      </div>
    </footer>
  );
}

function HelpWidget() {
  var s = useState(false); var open = s[0]; var setOpen = s[1];
  function openWA() { window.open("https://wa.me/" + BRAND.supportWhatsapp + "?text=" + encodeURIComponent("Namaste! Samhita Shots ke baare mein help chahiye."), "_blank"); }
  function openMail() { window.open("mailto:" + BRAND.supportEmail + "?subject=" + encodeURIComponent("Samhita Shots Support Request"), "_blank"); }
  return (
    <div className="ssl-help">
      {open && (
        <div className="panel">
          <div className="hd">
            <div>Need help?<small>We usually reply within 2 hours</small></div>
            <button onClick={function() { setOpen(false); }} aria-label="Close help"><X size={16} /></button>
          </div>
          <div className="bd">
            <button className="opt" onClick={openWA}>
              <span className="i" style={{ background: "#25D366" }}><MessageCircle size={18} color="white" fill="white" /></span>
              <span><b>WhatsApp</b><span>Chat with Dr. Ujjawal</span></span>
            </button>
            <button className="opt" onClick={openMail} style={{ marginBottom: 0 }}>
              <span className="i" style={{ background: "#1D4F47" }}><Mail size={18} color="white" /></span>
              <span><b>Email support</b><span>{BRAND.supportEmail}</span></span>
            </button>
          </div>
        </div>
      )}
      <button className="fab" onClick={function() { setOpen(!open); }} aria-label="Help and support">
        {open ? <X size={20} /> : <HelpCircle size={22} />}
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// LANDING PAGE
// ─────────────────────────────────────────────────────────────────────────────
function LandingPage() {
  useEffect(function() { document.title = BRAND.name + " — AIAPGET CBT Test Series"; }, []);
  return (
    <div className="ssl">
      <TopBar />
      <main>
        <Hero />
        <Ledger />
        <HowItWorks />
        <Features />
        <Library />
        <Author />
        <Testimonials />
        <Band />
      </main>
      <Footer />
      <HelpWidget />
    </div>
  );
}

export default LandingPage;
