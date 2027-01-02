/* 엑셀 파일 만들기. 밖의 도구 없이 폰 안에서 만든다 (.xlsx = 압축하지 않은 zip 안의 xml 몇 개) */
const Excel = (() => {
  const X = s => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const abc = i => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26);
  const serial = d => { const [y, m, n] = d.split('-').map(Number); return Math.round((Date.UTC(y, m - 1, n || 1) - Date.UTC(1899, 11, 30)) / 864e5); };
  /* 칸 모양: 글, 가운데 글, 날짜, 달, 정수, 소수 */
  const STY = { text: 0, head: 1, mid: 2, date: 3, month: 4, int: 5, dec: 6 }, HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const xf = (num, more = '', al = '') => `<xf numFmtId="${num}" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" ${more}><alignment vertical="center"${al}/></xf>`;
  const styles = HEAD + `<styleSheet xmlns="${NS}"><numFmts count="3"><numFmt numFmtId="170" formatCode="yyyy\\-mm\\-dd"/><numFmt numFmtId="171" formatCode="yyyy&quot;년&quot;\\ m&quot;월&quot;"/><numFmt numFmtId="172" formatCode="#,##0.0"/></numFmts><fonts count="2"><font><sz val="11"/><color rgb="FF2D2A45"/><name val="맑은 고딕"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FF2D2A45"/><name val="맑은 고딕"/><family val="2"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDCE2FA"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FF8492DD"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7">${xf(0)}<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>${xf(0, '', ' horizontal="center"')}${xf(170, '', ' horizontal="center"')}${xf(171, '', ' horizontal="center"')}${xf(3)}${xf(172)}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

  const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = b => { let c = ~0; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
  function zip(files) {
    const te = new TextEncoder(), now = new Date(), time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1, day = now.getFullYear() - 1980 << 9 | now.getMonth() + 1 << 5 | now.getDate(), out = [], dir = []; let at = 0, size = 0;
    const rec = (sig, a) => { const v = new DataView(new ArrayBuffer(4 + a.reduce((n, [w]) => n + w, 0))); v.setUint32(0, sig, true); let p = 4; for (const [w, x] of a) { w === 4 ? v.setUint32(p, x, true) : v.setUint16(p, x, true); p += w; } return new Uint8Array(v.buffer); };
    for (const [name, text] of files) {
      const n = te.encode(name), b = te.encode(text), c = crc(b), same = [[2, 20], [2, 0], [2, 0], [2, time], [2, day], [4, c], [4, b.length], [4, b.length], [2, n.length], [2, 0]];
      const h = rec(0x04034b50, same), d = rec(0x02014b50, [[2, 20], ...same, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]]);
      out.push(h, n, b); dir.push(d, n); at += h.length + n.length + b.length; size += d.length + n.length;
    }
    return new Blob([...out, ...dir, rec(0x06054b50, [[2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, at], [2, 0]])], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  /* sheets: [{ name, cols: [[제목, 너비, 모양]], rows: [[값]] }]. 빈 값은 빈칸으로 둔다 */
  function make(sheets) {
    const words = new Map(), word = s => { s = String(s); if (!words.has(s)) words.set(s, words.size); return words.get(s); }; let uses = 0;
    const cell = (v, r, c, k) => { if (v == null || v === '') return ''; const at = abc(c) + r, st = STY[k]; if (k === 'date' || k === 'month') return `<c r="${at}" s="${st}"><v>${serial(v)}</v></c>`; if (typeof v === 'number') return `<c r="${at}" s="${st}"><v>${v}</v></c>`; uses++; return `<c r="${at}" s="${k === 'int' || k === 'dec' ? STY.mid : st}" t="s"><v>${word(v)}</v></c>`; };
    const xml = sheets.map((s, i) => { const last = abc(s.cols.length - 1) + (s.rows.length + 1); return HEAD + `<worksheet xmlns="${NS}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${last}"/><sheetViews><sheetView ${i ? '' : 'tabSelected="1" '}workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="18" customHeight="1"/><cols>${s.cols.map(([, w], c) => `<col min="${c + 1}" max="${c + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData><row r="1" ht="24" customHeight="1">${s.cols.map(([t], c) => cell(t, 1, c, 'head')).join('')}</row>${s.rows.map((row, n) => `<row r="${n + 2}">${row.map((v, c) => cell(v, n + 2, c, s.cols[c][2])).join('')}</row>`).join('')}</sheetData><autoFilter ref="A1:${last}"/><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/></worksheet>`; });
    const n = sheets.length, ids = sheets.map((_, i) => i + 1);
    return zip([
      ['[Content_Types].xml', HEAD + `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>${ids.map(i => `<Override PartName="/xl/worksheets/sheet${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
      ['_rels/.rels', HEAD + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', HEAD + `<workbook xmlns="${NS}" xmlns:r="${REL}"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${sheets.map((s, i) => `<sheet name="${X(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><definedNames>${sheets.map((s, i) => `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${X(s.name)}'!$A$1:$${abc(s.cols.length - 1)}$${s.rows.length + 1}</definedName>`).join('')}${sheets.map((s, i) => `<definedName name="_xlnm.Print_Titles" localSheetId="${i}">'${X(s.name)}'!$1:$1</definedName>`).join('')}</definedNames></workbook>`],
      ['xl/_rels/workbook.xml.rels', HEAD + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${ids.map(i => `<Relationship Id="rId${i}" Type="${REL}/worksheet" Target="worksheets/sheet${i}.xml"/>`).join('')}<Relationship Id="rId${n + 1}" Type="${REL}/styles" Target="styles.xml"/><Relationship Id="rId${n + 2}" Type="${REL}/sharedStrings" Target="sharedStrings.xml"/></Relationships>`],
      ['xl/styles.xml', styles],
      ['xl/sharedStrings.xml', HEAD + `<sst xmlns="${NS}" count="${uses}" uniqueCount="${words.size}">${[...words.keys()].map(w => `<si><t xml:space="preserve">${X(w)}</t></si>`).join('')}</sst>`],
      ...xml.map((x, i) => [`xl/worksheets/sheet${i + 1}.xml`, x])
    ]);
  }
  return { make };
})();
