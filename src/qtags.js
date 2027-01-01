// =============================================================================
// src/qtags.js — Question bank tags (type, difficulty, status, use, source)
// Values must match the backend (questionTags.js). Labels are what admin sees.
// =============================================================================

var QTYPES = [
  { value: 'mcq',              label: 'One answer',        hi: 'एक उत्तर' },
  { value: 'statement',        label: 'Statement based',   hi: 'कथन आधारित' },
  { value: 'assertion_reason', label: 'Assertion–Reason',  hi: 'अभिकथन–तर्क' },
  { value: 'match_following',  label: 'Match the following', hi: 'सुमेलित करें' }
];

var DIFFICULTY = [
  { value: 'easy',   label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard',   label: 'Hard' }
];

var QSTATUS = [
  { value: 'draft',    label: 'Draft' },
  { value: 'verified', label: 'Verified' }
];

var QUSE = [
  { value: 'both',  label: 'Daily + Test' },
  { value: 'daily', label: 'Daily only' },
  { value: 'test',  label: 'Test only' }
];

var QSOURCE = [
  { value: 'notes', label: 'Notes' },
  { value: 'pyq',   label: 'PYQ' },
  { value: 'book',  label: 'Book / Samhita' },
  { value: 'other', label: 'Other' }
];

function labelOf(list, value) {
  for (var i = 0; i < list.length; i++) {
    if (list[i].value === value) return list[i].label;
  }
  return value || '';
}

function typeLabel(value) {
  return labelOf(QTYPES, value || 'mcq');
}

var CATEGORY_LABEL = { samhita: 'संहिता', short_subject: 'लघु विषय', modern: 'आधुनिक' };

// Question text keeps its line breaks (statements 1, 2, 3 …; match columns)
var QTEXT_STYLE = { whiteSpace: 'pre-line' };

export { QTYPES, DIFFICULTY, QSTATUS, QUSE, QSOURCE, CATEGORY_LABEL, QTEXT_STYLE, labelOf, typeLabel };
