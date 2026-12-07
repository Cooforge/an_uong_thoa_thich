/**
 * ============================================================================
 *  🍔 Ăn Uống Thỏa Thích | Dopamine Sites
 *  GOOGLE APPS SCRIPT — Đếm LƯỢT TRUY CẬP (mỗi trình duyệt chỉ được tính 1 lần)
 * ============================================================================
 *
 *  CÁCH DÙNG (chỉ 3 bước, làm 1 lần duy nhất):
 *
 *  1) Vào https://script.google.com  →  "Dự án mới"  →  xóa hết code cũ  →
 *     dán TOÀN BỘ file này vào  →  bấm 💾 Lưu.
 *     (Hoặc mở Google Sheets → Tiện ích mở rộng → Apps Script → dán vào đó.
 *      Khi đó dữ liệu sẽ ghi thẳng vào chính file Google Sheets đó.)
 *
 *  2) Bấm "Triển khai" → "Tùy chọn triển khai mới" → bánh răng ⚙ chọn
 *     "Ứng dụng web":
 *        • Thực thi với tư cách  : Tôi
 *        • Người có quyền truy cập: Bất kỳ ai   (Anyone)
 *     → "Triển khai" → cấp quyền cho Google khi được hỏi
 *     → copy "URL ứng dụng web" (kết thúc bằng /exec).
 *
 *     Sau đó, trong trình soạn thảo chọn hàm  setup  rồi bấm ▶ Chạy một lần:
 *     Google Sheets "Ăn Uống Thỏa Thích - Lượt truy cập" được TỰ ĐỘNG tạo ra và
 *     ĐƯỜNG LINK SCRIPT TỰ ĐỘNG xuất hiện ở:
 *        – Nhật ký thực thi (Execution log)
 *        – Trang tính "Thông tin" (ô B3) trong Google Sheets
 *        – Trang trạng thái khi bạn mở thẳng URL /exec trên trình duyệt
 *
 *  3) Mở file  script.js  trên GitHub, dán đường link vào dòng đầu tiên:
 *        const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/.../exec';
 *     Xong! Từ giờ số lượt truy cập TỰ ĐỘNG cập nhật, không cần tải lại hay
 *     sửa gì thêm.
 *
 *  LƯU Ý
 *   • Mỗi trình duyệt có 1 mã ngẫu nhiên lưu trong trình duyệt → chỉ được tính
 *     1 lượt duy nhất, mở lại bao nhiêu lần cũng không tăng thêm.
 *   • Nếu bạn sửa code này sau khi đã triển khai: Triển khai → Quản lý triển
 *     khai → ✏ Chỉnh sửa → Phiên bản: "Phiên bản mới" → Triển khai.
 *     (URL /exec giữ nguyên, không phải dán lại.)
 *   • Đừng thêm/xóa dòng thủ công trong trang tính "Lượt truy cập".
 * ============================================================================
 */

const CFG = {
  FILE_NAME: 'Ăn Uống Thỏa Thích - Lượt truy cập',
  VISIT_SHEET: 'Lượt truy cập',
  INFO_SHEET: 'Thông tin',
  HEADERS: ['Thời gian', 'Mã trình duyệt', 'Ngôn ngữ', 'Múi giờ', 'Thiết bị'],
  CACHE_KEY: 'aut_total_visits',
  CACHE_SECONDS: 30
};

/* ------------------------------------------------------------------ */
/*  ĐIỂM VÀO (web app)                                                  */
/* ------------------------------------------------------------------ */

function doGet(e) {
  const p = (e && e.parameter) || {};
  const action = String(p.action || '');

  // Mở thẳng đường link trên trình duyệt → hiện trang trạng thái + đường link Script.
  if (!action) return statusPage_();

  const lock = LockService.getScriptLock();
  let locked = false;
  let out;
  try {
    if (action === 'visit') {
      lock.waitLock(20000);
      locked = true;
      out = handleVisit_(p);
    } else {
      out = handleCount_();
    }
  } catch (err) {
    out = { ok: false, error: String((err && err.message) || err) };
  } finally {
    if (locked) {
      try { lock.releaseLock(); } catch (e2) { /* bỏ qua */ }
    }
  }
  return reply_(out, p.callback);
}

function doPost(e) {
  return doGet(e);
}

/* ------------------------------------------------------------------ */
/*  CHẠY THỦ CÔNG 1 LẦN: tạo Google Sheets + hiện đường link Script      */
/* ------------------------------------------------------------------ */

function setup() {
  const sheet = getVisitSheet_();
  writeLink_();
  const ss = sheet.getParent();
  const url = getScriptUrl_();
  Logger.log('📄 Google Sheets : ' + ss.getUrl());
  Logger.log('🔗 Đường link Script (dán vào script.js): ' +
    (url || '(chưa có — hãy bấm Triển khai → Ứng dụng web rồi chạy lại hàm setup)'));
  Logger.log('👀 Tổng lượt truy cập hiện tại: ' + countVisits_(sheet));
}

/* ------------------------------------------------------------------ */
/*  XỬ LÝ                                                               */
/* ------------------------------------------------------------------ */

function handleVisit_(p) {
  const id = cleanId_(p.id);
  if (!id) return { ok: false, error: 'Thiếu mã trình duyệt' };

  const sheet = getVisitSheet_();
  const isNew = !hasId_(sheet, id);
  if (isNew) {
    sheet.appendRow([new Date(), id, clip_(p.lang, 20), clip_(p.tz, 40), clip_(p.dev, 20)]);
  }
  const total = countVisits_(sheet);
  CacheService.getScriptCache().put(CFG.CACHE_KEY, String(total), CFG.CACHE_SECONDS);
  writeLink_();
  return { ok: true, total: total, isNew: isNew };
}

function handleCount_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get(CFG.CACHE_KEY);
  if (hit !== null && hit !== undefined && !isNaN(Number(hit))) {
    return { ok: true, total: Number(hit), cached: true };
  }
  const total = countVisits_(getVisitSheet_());
  cache.put(CFG.CACHE_KEY, String(total), CFG.CACHE_SECONDS);
  return { ok: true, total: total };
}

/* ------------------------------------------------------------------ */
/*  GOOGLE SHEETS                                                       */
/* ------------------------------------------------------------------ */

function getSpreadsheet_() {
  let ss = null;
  try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) { ss = null; }
  if (ss) return ss;

  const props = PropertiesService.getScriptProperties();
  const savedId = props.getProperty('SHEET_ID');
  if (savedId) {
    try { return SpreadsheetApp.openById(savedId); } catch (e) { /* đã bị xóa → tạo lại */ }
  }
  ss = SpreadsheetApp.create(CFG.FILE_NAME);
  props.setProperty('SHEET_ID', ss.getId());
  return ss;
}

function getVisitSheet_() {
  const ss = getSpreadsheet_();
  let sh = ss.getSheetByName(CFG.VISIT_SHEET);
  if (!sh) {
    sh = ss.insertSheet(CFG.VISIT_SHEET);
    removeDefaultEmptySheets_(ss, sh);
  }
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, CFG.HEADERS.length)
      .setValues([CFG.HEADERS])
      .setFontWeight('bold')
      .setBackground('#ff3d8b')
      .setFontColor('#ffffff');
    sh.setFrozenRows(1);
    sh.setColumnWidth(1, 160);
    sh.setColumnWidth(2, 260);
    sh.getRange('A:A').setNumberFormat('dd/mm/yyyy hh:mm:ss');
    sh.getRange('B:B').setNumberFormat('@'); // luôn là chữ, không bị đổi thành số
  }
  return sh;
}

function removeDefaultEmptySheets_(ss, keep) {
  const defaults = /^(Sheet|Trang tính|Bảng tính)\s?\d+$/i;
  ss.getSheets().forEach(function (s) {
    if (s.getSheetId() === keep.getSheetId()) return;
    if (ss.getSheets().length <= 1) return;
    if (defaults.test(s.getName()) && s.getLastRow() === 0 && s.getLastColumn() === 0) {
      try { ss.deleteSheet(s); } catch (e) { /* bỏ qua */ }
    }
  });
}

function hasId_(sheet, id) {
  const last = sheet.getLastRow();
  if (last < 2) return false;
  return sheet.getRange(2, 2, last - 1, 1)
    .createTextFinder(id)
    .matchEntireCell(true)
    .matchCase(true)
    .findNext() !== null;
}

function countVisits_(sheet) {
  return Math.max(0, sheet.getLastRow() - 1);
}

/* ------------------------------------------------------------------ */
/*  ĐƯỜNG LINK SCRIPT TỰ ĐỘNG XUẤT HIỆN                                  */
/* ------------------------------------------------------------------ */

function getScriptUrl_() {
  try { return ScriptApp.getService().getUrl() || ''; } catch (e) { return ''; }
}

function writeLink_() {
  const url = getScriptUrl_();
  const props = PropertiesService.getScriptProperties();
  if (!url || props.getProperty('LINK_WRITTEN') === url) return;

  const ss = getSpreadsheet_();
  let info = ss.getSheetByName(CFG.INFO_SHEET);
  if (!info) info = ss.insertSheet(CFG.INFO_SHEET);
  info.clear();

  const rows = [
    ['🍔 Ăn Uống Thỏa Thích | Dopamine Sites — Đếm lượt truy cập', ''],
    ['', ''],
    ['🔗 Đường link Script (dán vào script.js)', url],
    ['👀 Tổng lượt truy cập (mỗi trình duyệt 1 lần)', ''],
    ['🕒 Cập nhật đường link lúc', new Date()],
    ['', ''],
    ['Cách dùng', 'Copy ô B3 → mở script.js trên GitHub → dán vào dòng: const APPS_SCRIPT_URL = \'...\';']
  ];
  info.getRange(1, 1, rows.length, 2).setValues(rows);
  info.getRange('B4').setFormula("=COUNTA('" + CFG.VISIT_SHEET + "'!B2:B)");
  info.getRange('A1').setFontWeight('bold').setFontSize(14);
  info.getRange('A3:A7').setFontWeight('bold');
  info.getRange('B4').setFontWeight('bold').setFontSize(14).setHorizontalAlignment('left');
  info.getRange('B5').setNumberFormat('dd/mm/yyyy hh:mm:ss');
  info.setColumnWidth(1, 330);
  info.setColumnWidth(2, 640);

  props.setProperty('LINK_WRITTEN', url);
}

/* ------------------------------------------------------------------ */
/*  TIỆN ÍCH                                                            */
/* ------------------------------------------------------------------ */

function reply_(obj, callback) {
  const json = JSON.stringify(obj);
  if (callback && /^[A-Za-z_$][A-Za-z0-9_$.]{0,63}$/.test(String(callback))) {
    return ContentService
      .createTextOutput(callback + '(' + json + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

function cleanId_(v) {
  const s = String(v || '');
  return /^[A-Za-z0-9_-]{8,64}$/.test(s) ? s : '';
}

function clip_(v, max) {
  return String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').slice(0, max);
}

function esc_(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function statusPage_() {
  let total = 0;
  let sheetUrl = '';
  try {
    const sh = getVisitSheet_();
    total = countVisits_(sh);
    sheetUrl = sh.getParent().getUrl();
    writeLink_();
  } catch (err) {
    return HtmlService.createHtmlOutput(
      '<body style="font-family:system-ui;padding:24px"><h2>⚠️ Chưa cấp quyền hoặc có lỗi</h2><pre>' +
      esc_(String((err && err.message) || err)) + '</pre></body>'
    ).setTitle('Ăn Uống Thỏa Thích — Apps Script');
  }
  const url = getScriptUrl_();
  const html =
    '<!doctype html><html lang="vi"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<style>' +
    'body{font-family:system-ui,Segoe UI,Arial,sans-serif;margin:0;padding:24px;background:#fff;color:#111}' +
    '.c{max-width:680px;margin:auto;border:3px solid #111;border-radius:18px;padding:22px;box-shadow:6px 6px 0 #ff3d8b}' +
    'h1{margin:0 0 6px;font-size:22px}.n{font-size:44px;font-weight:800;margin:8px 0}' +
    'input{width:100%;box-sizing:border-box;padding:10px;font-size:14px;border:2px solid #111;border-radius:10px}' +
    'a{color:#7c4dff;font-weight:700}p{line-height:1.5}' +
    '</style></head><body><div class="c">' +
    '<h1>🍔 Ăn Uống Thỏa Thích | Dopamine Sites</h1>' +
    '<p>✅ Script đang hoạt động.</p>' +
    '<div>👀 Tổng lượt truy cập (mỗi trình duyệt 1 lần)</div><div class="n">' + total + '</div>' +
    '<p><b>🔗 Đường link Script</b> (copy rồi dán vào <code>script.js</code>):</p>' +
    '<input readonly value="' + esc_(url || 'Chưa triển khai Ứng dụng web') + '" onclick="this.select()">' +
    (sheetUrl ? '<p>📄 <a href="' + esc_(sheetUrl) + '" target="_blank" rel="noopener">Mở Google Sheets lưu dữ liệu</a></p>' : '') +
    '</div></body></html>';
  return HtmlService.createHtmlOutput(html)
    .setTitle('Ăn Uống Thỏa Thích — Apps Script')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
