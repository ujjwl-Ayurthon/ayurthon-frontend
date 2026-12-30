// =============================================================================
// src/samhitas.js — Free Library ke shelves (landing page isi order mein dikhata hai)
// Naya shelf jodna ho to yahan ek line jodein: key (a-z), Devanagari naam, English naam.
// Admin → Library form mein yahi list dropdown mein aati hai.
// =============================================================================

var SAMHITAS = [
  { key: "charak",      sa: "चरक संहिता",       en: "Charak Samhita" },
  { key: "sushrut",     sa: "सुश्रुत संहिता",     en: "Sushrut Samhita" },
  { key: "ashtanga",    sa: "अष्टाङ्ग हृदय",       en: "Ashtanga Hridaya" },
  { key: "kashyap",     sa: "काश्यप संहिता",      en: "Kashyap Samhita" },
  { key: "madhav",      sa: "माधव निदान",        en: "Madhav Nidan" },
  { key: "sharangdhar", sa: "शार्ङ्गधर संहिता",    en: "Sharangdhar Samhita" },
  { key: "bhavprakash", sa: "भावप्रकाश",          en: "Bhavprakash" },
  { key: "other",       sa: "अन्य विषय",          en: "Other subjects" }
];

function samhitaByKey(key) {
  for (var i = 0; i < SAMHITAS.length; i++) {
    if (SAMHITAS[i].key === key) return SAMHITAS[i];
  }
  return SAMHITAS[SAMHITAS.length - 1];
}

export default SAMHITAS;
export { SAMHITAS, samhitaByKey };
