// =============================================================================
// src/brand.js — Samhita Shots brand config (ek hi jagah se naam, handles, rang)
// -----------------------------------------------------------------------------
// Telegram ka username badalna ho to sirf TELEGRAM_USERNAME badlein.
// Note: Telegram username mein dot (.) allowed nahi hai — sirf a-z, 0-9 aur _ .
// =============================================================================

var TELEGRAM_USERNAME  = "samhitashot";   // Samhita Shots Telegram channel (t.me/samhitashot, confirmed Jan 1, 2027)
var INSTAGRAM_USERNAME = "samhita.shots"; // Samhita Shots Instagram (confirmed Jan 1, 2027)

var BRAND = {
  name:        "Samhita Shots",
  shortName:   "Samhita Shots",
  wordmarkA:   "Samhita",
  wordmarkB:   "Shots",
  tagline:     "AIAPGET CBT — classical Samhita, exam-sharp practice",
  formerly:    "Formerly Ayurthon",
  author:      "Dr. Ujjawal Pratap Singh",
  degrees:     "BAMS (IMS BHU) · MD (GACH Patna)",

  telegramUsername:  TELEGRAM_USERNAME,
  telegramUrl:       "https://t.me/" + TELEGRAM_USERNAME,
  telegramHandle:    "@" + TELEGRAM_USERNAME,
  instagramUsername: INSTAGRAM_USERNAME,
  instagramUrl:      "https://instagram.com/" + INSTAGRAM_USERNAME,
  instagramHandle:   "@" + INSTAGRAM_USERNAME,

  supportWhatsapp: "916394099898",
  supportEmail:    "ujjawal9431@gmail.com",

  // Palette — same as Samhita Shots notes and site
  color: {
    paper:    "#FAF8F2",
    paper2:   "#F2EEE2",
    ink:      "#141A18",
    ink2:     "#4A524F",
    muted:    "#8A8F84",
    line:     "#D9D3C3",
    green:    "#1D4F47",
    green2:   "#163E38",
    turmeric: "#E3A52B",
    ochre:    "#9A6A0E",
    red:      "#A81E1E",
    success:  "#2F7A4D",
    blue:     "#2B4C7E"
  }
};

export default BRAND;
export { BRAND };
