// =============================================================================
// src/utils/sheetReader.js — Excel (.xlsx) aur CSV file ko rows mein padhna
// No library: .xlsx ek zip hai; browser ka DecompressionStream use karte hain.
// readQuestionSheet(file) → Promise<{ rows: [{ row_no, question, option_a, ... }], sheet }>
// =============================================================================

function u16(view, o) { return view.getUint16(o, true) }
function u32(view, o) { return view.getUint32(o, true) }

function inflateRaw(bytes) {
  if (typeof DecompressionStream === 'undefined') {
    return Promise.reject(new Error('Yeh browser .xlsx nahi padh sakta — Chrome use karein ya CSV upload karein'))
  }
  var stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
  return new Response(stream).arrayBuffer().then(function(buf) { return new Uint8Array(buf) })
}

function unzip(buffer) {
  var view = new DataView(buffer)
  var bytes = new Uint8Array(buffer)
  var eocd = -1
  for (var i = buffer.byteLength - 22; i >= Math.max(0, buffer.byteLength - 65557); i--) {
    if (u32(view, i) === 0x06054b50) { eocd = i; break }
  }
  if (eocd < 0) throw new Error('Yeh .xlsx file nahi lagti')
  var count = u16(view, eocd + 10)
  var offset = u32(view, eocd + 16)
  var entries = {}
  var decoder = new TextDecoder('utf-8')
  for (var n = 0; n < count; n++) {
    if (u32(view, offset) !== 0x02014b50) break
    var method = u16(view, offset + 10)
    var csize = u32(view, offset + 20)
    var nameLen = u16(view, offset + 28)
    var extraLen = u16(view, offset + 30)
    var commentLen = u16(view, offset + 32)
    var localOffset = u32(view, offset + 42)
    var name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLen))
    entries[name] = { method: method, csize: csize, localOffset: localOffset }
    offset += 46 + nameLen + extraLen + commentLen
  }
  return {
    has: function(name) { return !!entries[name] },
    text: function(name) {
      var e = entries[name]
      if (!e) return Promise.resolve(null)
      var lo = e.localOffset
      var start = lo + 30 + u16(view, lo + 26) + u16(view, lo + 28)
      var data = bytes.subarray(start, start + e.csize)
      var p = e.method === 0 ? Promise.resolve(data) : inflateRaw(data)
      return p.then(function(out) { return decoder.decode(out) })
    }
  }
}

function xml(text) {
  return new DOMParser().parseFromString(text, 'application/xml')
}

function byTag(node, tag) {
  return Array.prototype.slice.call(node.getElementsByTagNameNS('*', tag))
}

function colIndex(ref) {
  var letters = (ref || '').replace(/[^A-Z]/gi, '').toUpperCase()
  var n = 0
  for (var i = 0; i < letters.length; i++) n = n * 26 + (letters.charCodeAt(i) - 64)
  return n - 1
}

function readXlsx(buffer) {
  var zip = unzip(buffer)
  return Promise.all([
    zip.text('xl/workbook.xml'),
    zip.text('xl/_rels/workbook.xml.rels'),
    zip.text('xl/sharedStrings.xml')
  ]).then(function(parts) {
    if (!parts[0]) throw new Error('Workbook nahi mila')
    var wb = xml(parts[0])
    var sheets = byTag(wb, 'sheet').map(function(s) {
      return {
        name: s.getAttribute('name'),
        rid: s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')
      }
    })
    var target = sheets.filter(function(s) { return (s.name || '').toLowerCase() === 'questions' })[0] || sheets[0]
    var path = 'xl/worksheets/sheet1.xml'
    if (parts[1] && target) {
      byTag(xml(parts[1]), 'Relationship').forEach(function(r) {
        if (r.getAttribute('Id') === target.rid) {
          var t = r.getAttribute('Target').replace(/^\//, '')
          path = t.indexOf('xl/') === 0 ? t : 'xl/' + t
        }
      })
    }
    var shared = []
    if (parts[2]) {
      shared = byTag(xml(parts[2]), 'si').map(function(si) {
        return byTag(si, 't').map(function(t) { return t.textContent }).join('')
      })
    }
    return zip.text(path).then(function(sheetXml) {
      if (!sheetXml) throw new Error('Sheet nahi mili')
      var matrix = []
      byTag(xml(sheetXml), 'row').forEach(function(row) {
        var r = parseInt(row.getAttribute('r'), 10) - 1
        var cells = []
        byTag(row, 'c').forEach(function(c) {
          var t = c.getAttribute('t')
          var v = byTag(c, 'v')[0]
          var value = ''
          if (t === 's') value = shared[parseInt(v ? v.textContent : '0', 10)] || ''
          else if (t === 'inlineStr') value = byTag(c, 't').map(function(x) { return x.textContent }).join('')
          else if (t === 'b') value = v && v.textContent === '1' ? 'TRUE' : 'FALSE'
          else value = v ? v.textContent : ''
          cells[colIndex(c.getAttribute('r'))] = value
        })
        matrix[isNaN(r) ? matrix.length : r] = cells
      })
      return { matrix: matrix, sheet: target ? target.name : '' }
    })
  })
}

function readCsv(text) {
  text = text.replace(/^\uFEFF/, '')
  var rows = [], row = [], cell = '', q = false
  for (var i = 0; i < text.length; i++) {
    var ch = text[i]
    if (q) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++ } else q = false
      } else cell += ch
    } else if (ch === '"') q = true
    else if (ch === ',') { row.push(cell); cell = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(cell); rows.push(row); row = []; cell = ''
    } else cell += ch
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row) }
  return { matrix: rows, sheet: 'CSV' }
}

var HEADER_ALIASES = {
  question: 'question', question_text: 'question', prashna: 'question', 'प्रश्न': 'question',
  option_a: 'option_a', a: 'option_a', option_1: 'option_a',
  option_b: 'option_b', b: 'option_b', option_2: 'option_b',
  option_c: 'option_c', c: 'option_c', option_3: 'option_c',
  option_d: 'option_d', d: 'option_d', option_4: 'option_d',
  correct: 'correct', answer: 'correct', correct_answer: 'correct', correct_option: 'correct', 'उत्तर': 'correct',
  explanation: 'explanation', 'व्याख्या': 'explanation',
  type: 'type', question_type: 'type',
  category: 'category',
  granth: 'granth', subject: 'granth', samhita: 'granth',
  sthana: 'sthana', sthan: 'sthana', part: 'sthana',
  adhyaya_no: 'adhyaya_no', adhyaya: 'adhyaya_no', chapter_no: 'adhyaya_no', chapter: 'adhyaya_no',
  adhyaya_name: 'adhyaya_name', chapter_name: 'adhyaya_name',
  difficulty: 'difficulty', level: 'difficulty',
  shloka_ref: 'shloka_ref', shloka: 'shloka_ref', shloka_reference: 'shloka_ref',
  source: 'source', source_detail: 'source_detail', status: 'status', use: 'use',
  reference: 'reference'
}

function headerKey(h) {
  var k = String(h || '').trim().toLowerCase().replace(/\s*\(.*$/, '').replace(/[\s\-]+/g, '_')
  return HEADER_ALIASES[k] || ''
}

function toRows(matrix) {
  var headerRow = -1
  for (var i = 0; i < Math.min(matrix.length, 10); i++) {
    var r = matrix[i] || []
    if (r.some(function(h) { return headerKey(h) === 'question' })) { headerRow = i; break }
  }
  if (headerRow < 0) throw new Error('Header row nahi mili — pehli row mein "question", "option_a" … columns chahiye')
  var keys = (matrix[headerRow] || []).map(headerKey)
  var rows = []
  for (var j = headerRow + 1; j < matrix.length; j++) {
    var cells = matrix[j] || []
    var obj = { row_no: j + 1 }
    var any = false
    keys.forEach(function(k, c) {
      if (!k) return
      var v = cells[c] === undefined || cells[c] === null ? '' : String(cells[c]).trim()
      if (v !== '') any = true
      obj[k] = v
    })
    if (any) rows.push(obj)
  }
  return rows
}

function readQuestionSheet(file) {
  var name = (file.name || '').toLowerCase()
  if (name.slice(-4) === '.csv') {
    return file.text().then(function(t) {
      var out = readCsv(t)
      return { rows: toRows(out.matrix), sheet: out.sheet }
    })
  }
  if (name.slice(-5) !== '.xlsx') return Promise.reject(new Error('Sirf .xlsx ya .csv file chalegi'))
  return file.arrayBuffer().then(readXlsx).then(function(out) {
    return { rows: toRows(out.matrix), sheet: out.sheet }
  })
}

export { readQuestionSheet, readCsv, toRows }
