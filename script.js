/* ============================================================================
   🍔 Ăn Uống Thỏa Thích | Dopamine Sites  —  script.js
   ----------------------------------------------------------------------------
   ► BƯỚC DUY NHẤT BẠN CẦN LÀM: dán đường link Google Apps Script vào dòng dưới.
     (Lấy ở Apps Script → Triển khai → URL ứng dụng web, kết thúc bằng /exec)
     Để trống / giữ nguyên chữ DÁN... thì web vẫn chạy bình thường, chỉ đếm lượt
     truy cập ngay trong trình duyệt này.
   ============================================================================ */
const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxZ9Qr950glFRju47o5NoXI54WnmNVsIZAAp1QzKDYDG0P8a2sfQsGnkv6FHjpyxUJQ/exec';

/* ----------------------------------------------------------------------------
   ➕ MUỐN THÊM MÓN ĂN MỚI?  Tìm danh sách DISHES bên dưới, copy 1 khối { ... },
   dán thêm vào cuối danh sách rồi sửa: id (không trùng), cat ('noodle' = Bún/Mì/Phở,
   'rice' = Cơm, 'other' = khác), name, price, rating, img (link ảnh — để '' nếu
   muốn dùng ảnh minh họa tự động), spices (Gia vị), sides (Ăn kèm).
   Mọi thứ khác (tìm kiếm, sắp xếp, ngẫu nhiên, giỏ hàng…) tự cập nhật theo.
   ---------------------------------------------------------------------------- */

(function () {
  'use strict';

  /* ==========================================================================
     0. CHẾ ĐỘ SERVICE WORKER
        Chính file này cũng được trình duyệt dùng làm Service Worker để lưu
        trang vào bộ nhớ → mở lại KHÔNG CẦN MẠNG vẫn chơi được 100%.
        (Chỉ 3 file trên GitHub, không cần thêm file nào.)
     ========================================================================== */
  if (typeof document === 'undefined') {
    runServiceWorker();
    return;
  }

  function runServiceWorker() {
    var CACHE = 'aut-cache-v1';
    var CORE = ['./', 'index.html', 'style.css', 'script.js'];

    self.addEventListener('install', function (e) {
      e.waitUntil(
        caches.open(CACHE).then(function (c) {
          return Promise.all(CORE.map(function (u) {
            return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
          }));
        }).then(function () { return self.skipWaiting(); })
      );
    });

    self.addEventListener('activate', function (e) {
      e.waitUntil(
        caches.keys().then(function (keys) {
          return Promise.all(keys.filter(function (k) {
            return k.indexOf('aut-cache-') === 0 && k !== CACHE;
          }).map(function (k) { return caches.delete(k); }));
        }).then(function () { return self.clients.claim(); })
      );
    });

    self.addEventListener('fetch', function (e) {
      var req = e.request;
      if (req.method !== 'GET') return;
      var url;
      try { url = new URL(req.url); } catch (err) { return; }
      if (url.protocol.indexOf('http') !== 0) return;
      // Dữ liệu đếm lượt truy cập luôn đi thẳng ra mạng, không lưu.
      if (/(^|\.)script\.google(usercontent)?\.com$/.test(url.hostname)) return;
      if (url.origin === self.location.origin) {
        e.respondWith(networkFirst(req));
      } else if (req.destination === 'image') {
        e.respondWith(staleWhileRevalidate(req));
      }
    });

    function fetchWithTimeout(req, ms) {
      return new Promise(function (resolve, reject) {
        var t = setTimeout(function () { reject(new Error('timeout')); }, ms);
        fetch(req).then(function (r) { clearTimeout(t); resolve(r); },
                        function (err) { clearTimeout(t); reject(err); });
      });
    }

    function networkFirst(req) {
      return caches.open(CACHE).then(function (cache) {
        return fetchWithTimeout(req, 5000).then(function (res) {
          if (res && res.status === 200) cache.put(req, res.clone());
          return res;
        }).catch(function () {
          return cache.match(req, { ignoreSearch: true }).then(function (hit) {
            if (hit) return hit;
            if (req.mode === 'navigate') {
              return cache.match('./').then(function (r) {
                return r || cache.match('index.html');
              }).then(function (r) { return r || Response.error(); });
            }
            return Response.error();
          });
        });
      });
    }

    function staleWhileRevalidate(req) {
      return caches.open(CACHE).then(function (cache) {
        return cache.match(req).then(function (hit) {
          var net = fetch(req).then(function (res) {
            if (res && (res.status === 200 || res.type === 'opaque')) cache.put(req, res.clone());
            return res;
          }).catch(function () { return hit || Response.error(); });
          return hit || net;
        });
      });
    }
  }

  /* ==========================================================================
     1. TIỆN ÍCH
     ========================================================================== */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function clamp(n, a, b) { return Math.min(b, Math.max(a, n)); }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function money(n) { return '₫' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function rate1(n) { return Number(n).toFixed(1).replace('.', ','); }
  function norm(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();
  }
  function randInt(a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function uid(prefix) { return (prefix || '') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function hashStr(s) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function clock(ts) { var d = new Date(ts); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function dayStart(ts) { var d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function whenText(ts) {
    var diff = Math.round((dayStart(Date.now()) - dayStart(ts)) / 86400000);
    if (diff <= 0) return clock(ts) + ' hôm nay';
    if (diff === 1) return clock(ts) + ' hôm qua';
    var d = new Date(ts);
    return clock(ts) + ' ' + pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear();
  }
  function mmss(ms) {
    var s = Math.max(0, Math.ceil(ms / 1000));
    return pad2(Math.floor(s / 60)) + ':' + pad2(s % 60);
  }
  var reduceMotion = false;
  try { reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { reduceMotion = false; }

  /* ==========================================================================
     2. DỮ LIỆU: PHÔNG CHỮ · CỠ CHỮ · MÓN ĂN · THANH TOÁN
     ========================================================================== */
  var FONTS = [
    { id: 'system',    name: 'Phông chữ hệ thống', css: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' },
    { id: 'arial',     name: 'Arial',              css: 'Arial, Helvetica, sans-serif' },
    { id: 'verdana',   name: 'Verdana',            css: 'Verdana, Geneva, sans-serif' },
    { id: 'tahoma',    name: 'Tahoma',             css: 'Tahoma, Geneva, sans-serif' },
    { id: 'trebuchet', name: 'Trebuchet MS',       css: '"Trebuchet MS", "Lucida Grande", sans-serif' },
    { id: 'segoe',     name: 'Segoe UI',           css: '"Segoe UI", Roboto, "Helvetica Neue", sans-serif' },
    { id: 'rounded',   name: 'Bo tròn dễ thương',  css: 'ui-rounded, "SF Pro Rounded", "Hiragino Maru Gothic ProN", Quicksand, Nunito, "Varela Round", "Segoe UI", sans-serif' },
    { id: 'georgia',   name: 'Georgia (có chân)',  css: 'Georgia, "Times New Roman", serif' },
    { id: 'times',     name: 'Times New Roman',    css: '"Times New Roman", Times, serif' },
    { id: 'palatino',  name: 'Palatino',           css: '"Palatino Linotype", Palatino, "Book Antiqua", serif' },
    { id: 'garamond',  name: 'Garamond',           css: 'Garamond, "Hoefler Text", Baskerville, Georgia, serif' },
    { id: 'comic',     name: 'Chữ viết tay vui nhộn', css: '"Comic Sans MS", "Comic Neue", "Chalkboard SE", "Marker Felt", cursive' },
    { id: 'courier',   name: 'Máy đánh chữ (Courier)', css: '"Courier New", Courier, "Lucida Console", monospace' },
    { id: 'mono',      name: 'Mã code (Monospace)', css: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' }
  ];
  var SIZES = [0.85, 0.92, 1, 1.1, 1.2, 1.35, 1.5];
  var SIZE_DEFAULT = 2;

  var CATS = {
    noodle: { title: 'Bún/Mì/Phở', emoji: '🍜', tile: 2 },
    rice:   { title: 'Cơm',        emoji: '🍚', tile: 3 },
    other:  { title: 'Món khác',   emoji: '🥖', tile: 1 }
  };

  var DISHES = [
    /* ---- Món ăn 1 (đúng theo yêu cầu của bạn) ---- */
    {
      id: 'pho-bo', cat: 'noodle', name: 'Phở bò', price: 20000, rating: 5.0,
      img: 'https://i.ibb.co/G3RzLjMR/8ce5f8f6be5bef52542fd1aa5a12aca3.jpg',
      emoji: '🍜', hue: 18,
      spices: [['Chanh', 2000], ['Ớt tươi', 1000], ['Tương ớt', 2000], ['Tương đen', 2000]],
      sides:  [['Giá đỗ', 5000], ['Húng quế', 3000], ['Ngò gai', 2000], ['Hành lá, hành tây', 3000]]
    },

    /* ---- Các món mẫu thêm vào để các trang Bún/Mì/Phở, Cơm, Ngẫu nhiên… có nội dung.
            Ảnh minh họa được vẽ tự động; bạn có thể thay bằng link ảnh thật ở mục img. ---- */
    {
      id: 'bun-cha', cat: 'noodle', name: 'Bún chả Hà Nội', price: 35000, rating: 4.8, img: '', emoji: '🍜', hue: 28,
      spices: [['Ớt tươi', 1000], ['Tỏi ngâm', 1000], ['Tương ớt', 2000], ['Nước mắm chua ngọt thêm', 3000]],
      sides:  [['Rau sống', 5000], ['Nem rán', 15000], ['Bún thêm', 5000], ['Chả thêm', 12000]]
    },
    {
      id: 'bun-bo-hue', cat: 'noodle', name: 'Bún bò Huế', price: 38000, rating: 4.9, img: '', emoji: '🍜', hue: 8,
      spices: [['Chanh', 2000], ['Ớt sa tế', 2000], ['Mắm ruốc', 2000], ['Hành phi', 1000]],
      sides:  [['Rau sống', 5000], ['Giò heo', 20000], ['Chả cua', 12000], ['Huyết', 6000]]
    },
    {
      id: 'mi-quang', cat: 'noodle', name: 'Mì Quảng tôm thịt', price: 32000, rating: 4.7, img: '', emoji: '🍜', hue: 46,
      spices: [['Ớt tươi', 1000], ['Chanh', 2000], ['Tương ớt', 2000], ['Tỏi phi', 1000]],
      sides:  [['Bánh tráng', 3000], ['Rau sống', 5000], ['Tôm thêm', 15000], ['Trứng cút', 6000]]
    },
    {
      id: 'hu-tieu', cat: 'noodle', name: 'Hủ tiếu Nam Vang', price: 30000, rating: 4.6, img: '', emoji: '🍜', hue: 200,
      spices: [['Chanh', 2000], ['Ớt tươi', 1000], ['Tương đen', 2000], ['Tương ớt', 2000]],
      sides:  [['Giá đỗ', 5000], ['Hẹ', 2000], ['Trứng cút', 6000], ['Tôm thêm', 15000]]
    },
    {
      id: 'com-tam', cat: 'rice', name: 'Cơm tấm sườn bì chả', price: 40000, rating: 4.9, img: '', emoji: '🍚', hue: 340,
      spices: [['Ớt tươi', 1000], ['Tương ớt', 2000], ['Mỡ hành', 3000], ['Nước mắm pha thêm', 2000]],
      sides:  [['Trứng ốp la', 8000], ['Chả trứng', 10000], ['Bì', 8000], ['Đồ chua', 4000]]
    },
    {
      id: 'com-ga-hoi-an', cat: 'rice', name: 'Cơm gà Hội An', price: 36000, rating: 4.7, img: '', emoji: '🍚', hue: 52,
      spices: [['Muối tiêu chanh', 2000], ['Ớt tươi', 1000], ['Tương ớt', 2000], ['Nước mắm gừng', 3000]],
      sides:  [['Rau răm', 3000], ['Gỏi gà', 12000], ['Canh', 8000], ['Đùi gà thêm', 20000]]
    },
    {
      id: 'com-chien', cat: 'rice', name: 'Cơm chiên Dương Châu', price: 34000, rating: 4.5, img: '', emoji: '🍚', hue: 90,
      spices: [['Tương ớt', 2000], ['Tương cà', 2000], ['Ớt tươi', 1000]],
      sides:  [['Trứng ốp la', 8000], ['Canh rong biển', 10000], ['Dưa leo', 3000], ['Xúc xích', 8000]]
    },
    {
      id: 'com-dua-bo', cat: 'rice', name: 'Cơm rang dưa bò', price: 38000, rating: 4.6, img: '', emoji: '🍚', hue: 130,
      spices: [['Ớt tươi', 1000], ['Tương ớt', 2000], ['Chanh', 2000]],
      sides:  [['Trứng ốp la', 8000], ['Dưa chuột muối', 4000], ['Canh', 8000], ['Bò thêm', 20000]]
    },
    {
      id: 'com-thit-kho', cat: 'rice', name: 'Cơm thịt kho trứng', price: 33000, rating: 4.8, img: '', emoji: '🍚', hue: 24,
      spices: [['Ớt tươi', 1000], ['Nước mắm tỏi ớt', 2000], ['Tiêu', 1000]],
      sides:  [['Trứng kho thêm', 6000], ['Canh chua', 10000], ['Dưa cải', 4000], ['Thịt kho thêm', 15000]]
    },
    {
      id: 'banh-mi', cat: 'other', name: 'Bánh mì thịt nướng', price: 18000, rating: 4.7, img: '', emoji: '🥖', hue: 40,
      spices: [['Ớt tươi', 1000], ['Tương ớt', 2000], ['Pate thêm', 3000]],
      sides:  [['Trứng ốp la', 8000], ['Chả lụa thêm', 10000], ['Dưa leo', 2000], ['Đồ chua', 3000]]
    },
    {
      id: 'goi-cuon', cat: 'other', name: 'Gỏi cuốn tôm thịt', price: 30000, rating: 4.8, img: '', emoji: '🥗', hue: 150,
      spices: [['Tương đậu phộng', 3000], ['Mắm nêm', 3000], ['Ớt tươi', 1000]],
      sides:  [['Rau thơm', 4000], ['Bún', 5000], ['Tôm thêm', 15000]]
    }
  ];

  /* Gắn thêm dữ liệu chuẩn hóa cho từng món */
  var DISH_BY_ID = {};
  DISHES.forEach(function (d) {
    d.spices = (d.spices || []).map(function (o) { return { name: o[0], price: o[1] }; });
    d.sides = (d.sides || []).map(function (o) { return { name: o[0], price: o[1] }; });
    d._n = norm(d.name);
    DISH_BY_ID[d.id] = d;
  });

  var PAYMENTS = [
    { id: 'cod',       name: 'Thanh toán khi nhận hàng', sub: 'Trả tiền mặt cho shipper',      c: '#00a85a', ic: 'cash' },
    { id: 'momo',      name: 'Ví MoMo',                  sub: 'Quét mã QR (mô phỏng)',         c: '#d82d8b', t: 'Mo' },
    { id: 'zalopay',   name: 'ZaloPay',                  sub: 'Thanh toán 1 chạm (mô phỏng)',  c: '#0068ff', t: 'Zp' },
    { id: 'vnpay',     name: 'VNPAY-QR',                 sub: 'Quét mã bằng app ngân hàng',    c: '#005baa', t: 'VN' },
    { id: 'shopeepay', name: 'ShopeePay',                sub: 'Ví điện tử (mô phỏng)',         c: '#ee4d2d', t: 'Sp' },
    { id: 'atm',       name: 'Thẻ ATM nội địa',          sub: 'Mô phỏng — không nhập số thẻ',  c: '#7a4dff', ic: 'card' },
    { id: 'visa',      name: 'Thẻ Visa / Mastercard',    sub: 'Mô phỏng — không nhập số thẻ',  c: '#1a1f71', ic: 'card' },
    { id: 'bank',      name: 'Chuyển khoản ngân hàng',   sub: 'Mô phỏng — không chuyển tiền thật', c: '#00a0e9', ic: 'bank' }
  ];

  /* ==========================================================================
     3. LƯU TRỮ AN TOÀN TRÊN TRÌNH DUYỆT (không mất dữ liệu)
        • Ghi 2 bản (chính + dự phòng) · tự phục hồi nếu bản chính hỏng
        • Nếu trình duyệt chặn localStorage vẫn chạy bình thường trong phiên
     ========================================================================== */
  var KEY = 'aut.v1';
  var KEY_BAK = 'aut.v1.bak';
  var memStore = {};

  function lsGet(k) {
    try { var v = window.localStorage.getItem(k); return v; } catch (e) { return memStore.hasOwnProperty(k) ? memStore[k] : null; }
  }
  function lsSet(k, v) {
    try { window.localStorage.setItem(k, v); return true; } catch (e) { memStore[k] = v; return false; }
  }

  function defaultState() {
    return {
      v: 1,
      settings: { theme: 'system', font: 'system', fontCss: FONTS[0].css, size: SIZE_DEFAULT },
      cart: [],          // [{key, id, spices:[tên], sides:[tên], qty, sel}]
      recent: [],        // [{id, t}]
      orders: [],        // đơn đã đặt
      drafts: [],        // đơn nháp
      checkout: null,    // phiên thanh toán đang mở {items:[], from:'cart'|'buy'|'draft', draftId}
      pay: 'cod',
      sort: '',          // '' | 'desc' | 'asc'
      vid: '',           // mã ngẫu nhiên của trình duyệt (đếm lượt truy cập)
      visit: { done: false, total: 0 }
    };
  }

  function isObj(x) { return x && typeof x === 'object' && !Array.isArray(x); }

  function sanitizeLine(l) {
    if (!isObj(l) || !DISH_BY_ID[l.id]) return null;
    var d = DISH_BY_ID[l.id];
    var spices = (Array.isArray(l.spices) ? l.spices : []).filter(function (n) { return d.spices.some(function (o) { return o.name === n; }); });
    var sides = (Array.isArray(l.sides) ? l.sides : []).filter(function (n) { return d.sides.some(function (o) { return o.name === n; }); });
    var qty = clamp(parseInt(l.qty, 10) || 1, 1, 99);
    return { key: lineKey(d.id, spices, sides), id: d.id, spices: spices, sides: sides, qty: qty, sel: l.sel !== false };
  }

  function normalizeState(raw) {
    var s = defaultState();
    if (!isObj(raw)) return s;
    if (isObj(raw.settings)) {
      var st = raw.settings;
      if (st.theme === 'light' || st.theme === 'dark' || st.theme === 'system') s.settings.theme = st.theme;
      var f = FONTS.filter(function (x) { return x.id === st.font; })[0];
      if (f) { s.settings.font = f.id; s.settings.fontCss = f.css; }
      if (typeof st.size === 'number' && st.size >= 0 && st.size < SIZES.length) s.settings.size = Math.round(st.size);
    }
    if (Array.isArray(raw.cart)) s.cart = raw.cart.map(sanitizeLine).filter(Boolean);
    if (Array.isArray(raw.recent)) {
      s.recent = raw.recent.filter(function (r) { return isObj(r) && DISH_BY_ID[r.id] && typeof r.t === 'number'; })
        .map(function (r) { return { id: r.id, t: r.t }; }).slice(0, 40);
    }
    if (Array.isArray(raw.orders)) {
      s.orders = raw.orders.filter(function (o) { return isObj(o) && typeof o.id === 'string' && Array.isArray(o.items) && typeof o.createdAt === 'number'; }).slice(0, 100);
    }
    if (Array.isArray(raw.drafts)) {
      s.drafts = raw.drafts.filter(function (o) { return isObj(o) && typeof o.id === 'string' && Array.isArray(o.items); })
        .map(function (o) {
          return { id: o.id, t: typeof o.t === 'number' ? o.t : Date.now(), items: o.items.map(sanitizeLine).filter(Boolean) };
        }).filter(function (o) { return o.items.length; }).slice(0, 30);
    }
    if (isObj(raw.checkout) && Array.isArray(raw.checkout.items)) {
      var ci = raw.checkout.items.map(sanitizeLine).filter(Boolean);
      if (ci.length) s.checkout = { items: ci, from: raw.checkout.from || 'cart', draftId: raw.checkout.draftId || '' };
    }
    if (PAYMENTS.some(function (p) { return p.id === raw.pay; })) s.pay = raw.pay;
    if (raw.sort === 'asc' || raw.sort === 'desc') s.sort = raw.sort;
    if (typeof raw.vid === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(raw.vid)) s.vid = raw.vid;
    if (isObj(raw.visit)) s.visit = { done: !!raw.visit.done, total: Math.max(0, parseInt(raw.visit.total, 10) || 0) };
    return s;
  }

  function loadState() {
    var tries = [lsGet(KEY), lsGet(KEY_BAK)];
    for (var i = 0; i < tries.length; i++) {
      if (!tries[i]) continue;
      try { return normalizeState(JSON.parse(tries[i])); } catch (e) { /* thử bản dự phòng */ }
    }
    return defaultState();
  }

  var S = loadState();
  var saveTimer = 0;

  function saveNow() {
    clearTimeout(saveTimer); saveTimer = 0;
    try {
      var json = JSON.stringify(S);
      var old = lsGet(KEY);
      if (old && old !== json) lsSet(KEY_BAK, old);
      lsSet(KEY, json);
    } catch (e) { /* bỏ qua */ }
  }
  function save() {
    if (saveTimer) return;
    saveTimer = setTimeout(saveNow, 120);
  }
  window.addEventListener('pagehide', saveNow);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') saveNow(); });
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (e) { /* bỏ qua */ }

  /* ==========================================================================
     4. ẢNH MÓN ĂN: ảnh thật (có lưu offline) + ảnh minh họa tự vẽ
     ========================================================================== */
  var artCache = {};
  function dishArt(d) {
    if (artCache[d.id]) return artCache[d.id];
    var h = typeof d.hue === 'number' ? d.hue : hashStr(d.id) % 360;
    var h2 = (h + 42) % 360;
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="hsl(' + h + ' 95% 62%)"/><stop offset="1" stop-color="hsl(' + h2 + ' 92% 54%)"/></linearGradient>' +
      '<radialGradient id="r" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".97"/><stop offset="1" stop-color="#fff" stop-opacity=".8"/></radialGradient></defs>' +
      '<rect width="800" height="600" fill="url(#g)"/>' +
      '<circle cx="120" cy="110" r="90" fill="#fff" opacity=".14"/><circle cx="700" cy="500" r="130" fill="#fff" opacity=".14"/>' +
      '<circle cx="705" cy="95" r="48" fill="#fff" opacity=".2"/><circle cx="90" cy="520" r="34" fill="#fff" opacity=".2"/>' +
      '<circle cx="400" cy="325" r="215" fill="url(#r)"/><circle cx="400" cy="325" r="215" fill="none" stroke="#fff" stroke-width="10" opacity=".75"/>' +
      '<circle cx="400" cy="325" r="178" fill="none" stroke="hsl(' + h + ' 90% 60%)" stroke-width="4" stroke-dasharray="3 14" stroke-linecap="round" opacity=".6"/>' +
      '<text x="400" y="402" font-size="230" text-anchor="middle" font-family="Apple Color Emoji,Segoe UI Emoji,Noto Color Emoji,sans-serif">' + (d.emoji || '🍽️') + '</text>' +
      '<g fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".85">' +
      '<path d="M335 118c-18 22 18 38 0 62"/><path d="M400 96c-18 22 18 38 0 62"/><path d="M465 118c-18 22 18 38 0 62"/></g>' +
      '</svg>';
    artCache[d.id] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    return artCache[d.id];
  }

  var imgURL = {}; // dishId -> blob: URL (ảnh thật đã lưu offline)
  function imgSrc(d) { return imgURL[d.id] || d.img || dishArt(d); }
  function imgTag(d, alt) {
    return '<img src="' + esc(imgSrc(d)) + '" data-art="' + esc(dishArt(d)) + '" alt="' + esc(alt || d.name) +
      '" loading="lazy" decoding="async" draggable="false">';
  }
  // Ảnh lỗi (mất mạng / link hỏng) → tự đổi sang ảnh minh họa, không bao giờ hiện ô trống.
  document.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG' && t.dataset && t.dataset.art && !t.dataset.fb) {
      t.dataset.fb = '1';
      t.src = t.dataset.art;
    }
  }, true);

  var imgStore = (function () {
    var dbp = null;
    function open() {
      if (dbp) return dbp;
      dbp = new Promise(function (resolve) {
        try {
          var rq = indexedDB.open('aut-img', 1);
          rq.onupgradeneeded = function () { rq.result.createObjectStore('i'); };
          rq.onsuccess = function () { resolve(rq.result); };
          rq.onerror = function () { resolve(null); };
          rq.onblocked = function () { resolve(null); };
        } catch (e) { resolve(null); }
      });
      return dbp;
    }
    function get(key) {
      return open().then(function (db) {
        if (!db) return null;
        return new Promise(function (resolve) {
          try {
            var rq = db.transaction('i').objectStore('i').get(key);
            rq.onsuccess = function () { resolve(rq.result || null); };
            rq.onerror = function () { resolve(null); };
          } catch (e) { resolve(null); }
        });
      });
    }
    function put(key, blob) {
      return open().then(function (db) {
        if (!db) return false;
        return new Promise(function (resolve) {
          try {
            var tx = db.transaction('i', 'readwrite');
            tx.objectStore('i').put(blob, key);
            tx.oncomplete = function () { resolve(true); };
            tx.onerror = tx.onabort = function () { resolve(false); };
          } catch (e) { resolve(false); }
        });
      });
    }
    return { get: get, put: put };
  })();

  function warmImages() {
    var jobs = DISHES.filter(function (d) { return d.img; }).map(function (d) {
      return imgStore.get(d.img).then(function (blob) {
        if (blob && blob.size) { try { imgURL[d.id] = URL.createObjectURL(blob); } catch (e) { /* bỏ qua */ } }
      });
    });
    return Promise.all(jobs);
  }
  function cacheImagesOnline() {
    if (navigator.onLine === false || typeof fetch !== 'function') return;
    DISHES.forEach(function (d) {
      if (!d.img || imgURL[d.id]) return;
      fetch(d.img, { mode: 'cors' }).then(function (r) { return r.ok ? r.blob() : null; }).then(function (b) {
        if (b && b.size && /^image\//.test(b.type)) {
          imgStore.put(d.img, b);
          try { imgURL[d.id] = URL.createObjectURL(b); } catch (e) { /* bỏ qua */ }
        }
      }).catch(function () { /* máy chủ ảnh không cho lưu → vẫn dùng ảnh minh họa khi offline */ });
    });
  }

  /* ==========================================================================
     5. TẠO MÃ QR (tự viết, không cần thư viện → chạy offline)
        Chuẩn QR Model 2 · chế độ byte · sửa lỗi mức M · phiên bản 1–25
     ========================================================================== */
  var QR = (function () {
    var MAXV = 25;
    var ECC_PER_BLOCK = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28];
    var NUM_BLOCKS    = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21];

    function utf8(str) {
      var out = [];
      var s = unescape(encodeURIComponent(str));
      for (var i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
      return out;
    }
    function appendBits(val, len, bb) { for (var i = len - 1; i >= 0; i--) bb.push((val >>> i) & 1); }
    function getBit(x, i) { return ((x >>> i) & 1) !== 0; }

    function rawModules(ver) {
      var r = (16 * ver + 128) * ver + 64;
      if (ver >= 2) {
        var na = Math.floor(ver / 7) + 2;
        r -= (25 * na - 10) * na - 55;
        if (ver >= 7) r -= 36;
      }
      return r;
    }
    function dataCodewords(ver) { return Math.floor(rawModules(ver) / 8) - ECC_PER_BLOCK[ver] * NUM_BLOCKS[ver]; }

    function rsMul(x, y) {
      var z = 0;
      for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; }
      return z;
    }
    function rsDivisor(deg) {
      var res = [], i, j;
      for (i = 0; i < deg - 1; i++) res.push(0);
      res.push(1);
      var root = 1;
      for (i = 0; i < deg; i++) {
        for (j = 0; j < res.length; j++) {
          res[j] = rsMul(res[j], root);
          if (j + 1 < res.length) res[j] ^= res[j + 1];
        }
        root = rsMul(root, 2);
      }
      return res;
    }
    function rsRemainder(data, div) {
      var res = div.map(function () { return 0; });
      data.forEach(function (b) {
        var f = b ^ res.shift();
        res.push(0);
        div.forEach(function (c, i) { res[i] ^= rsMul(c, f); });
      });
      return res;
    }
    function addEcc(data, ver) {
      var nb = NUM_BLOCKS[ver], el = ECC_PER_BLOCK[ver];
      var raw = Math.floor(rawModules(ver) / 8);
      var nShort = nb - (raw % nb);
      var shortLen = Math.floor(raw / nb);
      var blocks = [], div = rsDivisor(el);
      for (var i = 0, k = 0; i < nb; i++) {
        var dat = data.slice(k, k + shortLen - el + (i < nShort ? 0 : 1));
        k += dat.length;
        var ecc = rsRemainder(dat, div);
        if (i < nShort) dat.push(0);
        blocks.push(dat.concat(ecc));
      }
      var out = [];
      for (var x = 0; x < blocks[0].length; x++) {
        for (var j = 0; j < blocks.length; j++) {
          if (x !== shortLen - el || j >= nShort) out.push(blocks[j][x]);
        }
      }
      return out;
    }

    function alignPositions(ver) {
      if (ver === 1) return [];
      var na = Math.floor(ver / 7) + 2;
      var step = (ver === 32) ? 26 : Math.ceil((ver * 4 + 4) / (na * 2 - 2)) * 2;
      var res = [6], size = ver * 4 + 17;
      for (var pos = size - 7; res.length < na; pos -= step) res.splice(1, 0, pos);
      return res;
    }

    function penalty(m, size) {
      var score = 0, x, y, run, i;
      var line;
      for (var pass = 0; pass < 2; pass++) {
        var s = '';
        for (y = 0; y < size; y++) {
          line = '';
          run = 1;
          for (x = 0; x < size; x++) {
            var cur = pass === 0 ? m[y][x] : m[x][y];
            line += cur ? '1' : '0';
            if (x > 0) {
              var prev = pass === 0 ? m[y][x - 1] : m[x - 1][y];
              if (cur === prev) { run++; if (run === 5) score += 3; else if (run > 5) score += 1; } else run = 1;
            }
          }
          var idx = -1;
          while ((idx = line.indexOf('10111010000', idx + 1)) !== -1) score += 40;
          idx = -1;
          while ((idx = line.indexOf('00001011101', idx + 1)) !== -1) score += 40;
        }
      }
      for (y = 0; y < size - 1; y++) {
        for (x = 0; x < size - 1; x++) {
          var c = m[y][x];
          if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) score += 3;
        }
      }
      var dark = 0;
      for (y = 0; y < size; y++) for (x = 0; x < size; x++) if (m[y][x]) dark++;
      var total = size * size;
      var k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
      score += Math.max(0, k) * 10;
      return score;
    }

    function make(text) {
      var data = utf8(String(text));
      var ver, ccBits;
      for (ver = 1; ; ver++) {
        if (ver > MAXV) return null;
        ccBits = 8;                      // byte mode, version 1–9: 8 bit; 10+: 16 bit
        if (ver >= 10) ccBits = 16;
        if (4 + ccBits + data.length * 8 <= dataCodewords(ver) * 8) break;
      }
      var cap = dataCodewords(ver) * 8;
      var bb = [];
      appendBits(4, 4, bb);
      appendBits(data.length, ccBits, bb);
      data.forEach(function (b) { appendBits(b, 8, bb); });
      appendBits(0, Math.min(4, cap - bb.length), bb);
      appendBits(0, (8 - (bb.length % 8)) % 8, bb);
      for (var padB = 0xEC; bb.length < cap; padB ^= 0xEC ^ 0x11) appendBits(padB, 8, bb);
      var cw = [];
      for (var i = 0; i < bb.length; i += 8) {
        var v = 0;
        for (var b = 0; b < 8; b++) v = (v << 1) | bb[i + b];
        cw.push(v);
      }
      var all = addEcc(cw, ver);

      var size = ver * 4 + 17, x, y;
      var m = [], fn = [];
      for (y = 0; y < size; y++) { m.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
      function setFn(px, py, dark) { m[py][px] = !!dark; fn[py][px] = true; }

      for (i = 0; i < size; i++) { setFn(6, i, i % 2 === 0); setFn(i, 6, i % 2 === 0); }
      function finder(cx, cy) {
        for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
          var dist = Math.max(Math.abs(dx), Math.abs(dy)), xx = cx + dx, yy = cy + dy;
          if (xx >= 0 && xx < size && yy >= 0 && yy < size) setFn(xx, yy, dist !== 2 && dist !== 4);
        }
      }
      finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
      var ap = alignPositions(ver), na = ap.length;
      for (i = 0; i < na; i++) for (var j = 0; j < na; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) continue;
        for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) setFn(ap[i] + dx, ap[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      }
      function formatBits(mask) {
        var d = (0 << 3) | mask;           // mức sửa lỗi M = 00
        var rem = d;
        for (var q = 0; q < 10; q++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
        var bits = ((d << 10) | rem) ^ 0x5412;
        var t;
        for (t = 0; t <= 5; t++) setFn(8, t, getBit(bits, t));
        setFn(8, 7, getBit(bits, 6)); setFn(8, 8, getBit(bits, 7)); setFn(7, 8, getBit(bits, 8));
        for (t = 9; t < 15; t++) setFn(14 - t, 8, getBit(bits, t));
        for (t = 0; t < 8; t++) setFn(size - 1 - t, 8, getBit(bits, t));
        for (t = 8; t < 15; t++) setFn(8, size - 15 + t, getBit(bits, t));
        setFn(8, size - 8, true);
      }
      formatBits(0);
      if (ver >= 7) {
        var rem = ver;
        for (i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
        var vb = (ver << 12) | rem;
        for (i = 0; i < 18; i++) {
          var col = getBit(vb, i), a = size - 11 + (i % 3), bq = Math.floor(i / 3);
          setFn(a, bq, col); setFn(bq, a, col);
        }
      }

      var idx = 0;
      for (var right = size - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5;
        for (var vert = 0; vert < size; vert++) {
          for (j = 0; j < 2; j++) {
            x = right - j;
            var upward = ((right + 1) & 2) === 0;
            y = upward ? size - 1 - vert : vert;
            if (!fn[y][x] && idx < all.length * 8) {
              m[y][x] = getBit(all[idx >>> 3], 7 - (idx & 7));
              idx++;
            }
          }
        }
      }

      function applyMask(mask) {
        for (y = 0; y < size; y++) for (x = 0; x < size; x++) {
          var inv;
          switch (mask) {
            case 0: inv = (x + y) % 2 === 0; break;
            case 1: inv = y % 2 === 0; break;
            case 2: inv = x % 3 === 0; break;
            case 3: inv = (x + y) % 3 === 0; break;
            case 4: inv = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break;
            case 5: inv = ((x * y) % 2) + ((x * y) % 3) === 0; break;
            case 6: inv = (((x * y) % 2) + ((x * y) % 3)) % 2 === 0; break;
            default: inv = (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
          }
          if (!fn[y][x] && inv) m[y][x] = !m[y][x];
        }
      }
      var best = 0, bestScore = Infinity;
      for (var mk = 0; mk < 8; mk++) {
        applyMask(mk); formatBits(mk);
        var sc = penalty(m, size);
        if (sc < bestScore) { bestScore = sc; best = mk; }
        applyMask(mk);
      }
      applyMask(best); formatBits(best);
      return { size: size, version: ver, modules: m };
    }

    function svg(text, quiet) {
      var q = make(text);
      if (!q) return '';
      quiet = quiet == null ? 4 : quiet;
      var n = q.size + quiet * 2, d = '';
      for (var y = 0; y < q.size; y++) {
        var x = 0;
        while (x < q.size) {
          if (!q.modules[y][x]) { x++; continue; }
          var s = x;
          while (x < q.size && q.modules[y][x]) x++;
          d += 'M' + (s + quiet) + ' ' + (y + quiet) + 'h' + (x - s) + 'v1h-' + (x - s) + 'z';
        }
      }
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges" role="img" aria-label="Mã QR">' +
        '<rect width="' + n + '" height="' + n + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
    }
    return { make: make, svg: svg };
  })();

  /* ==========================================================================
     6. BỘ ICON (SVG tự vẽ — không cần mạng)
     ========================================================================== */
  var P = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    cart: '<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/>',
    back: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
    chevR: '<path d="m9 18 6-6-6-6"/>',
    chevD: '<path d="m6 9 6 6 6-6"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    type: '<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>',
    sort: '<path d="M7 4v16"/><path d="m3 16 4 4 4-4"/><path d="M17 20V4"/><path d="m13 8 4-4 4 4"/>',
    sortDesc: '<path d="M11 5h10M11 9h7M11 13h4"/><path d="m3 17 3 3 3-3"/><path d="M6 18V4"/>',
    sortAsc: '<path d="M11 5h4M11 9h7M11 13h10"/><path d="m3 8 3-3 3 3"/><path d="M6 6v14"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h3M20 17v4"/>',
    dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.1" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.1" fill="currentColor"/><circle cx="12" cy="12" r="1.1" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.1" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.1" fill="currentColor"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    star: '<path d="m12 2.5 2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.5 6.1 20.7l1.2-6.6L2.5 9.5l6.6-.9z"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m6 6 1 14h10l1-14"/><path d="M10 11v6M14 11v6"/>',
    pin: '<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    alert: '<circle cx="12" cy="12" r="10"/><path d="M12 7v6"/><path d="M12 17h.01"/>',
    bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    truck: '<path d="M1 3h15v13H1z"/><path d="M16 8h4l3 3v5h-7z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
    store: '<path d="M3 9 5 4h14l2 5"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 12v8h14v-8"/>',
    clip: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
    okc: '<path d="M22 11.1V12a10 10 0 1 1-5.9-9.1"/><path d="m22 4-10 10-3-3"/>',
    hash: '<path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
    cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
    card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
    bank: '<path d="M3 10 12 4l9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8"/><path d="M3 20h18"/>',
    receipt: '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
    refresh: '<path d="M21 12a9 9 0 0 1-15.5 6.3L3 16"/><path d="M3 21v-5h5"/><path d="M3 12A9 9 0 0 1 18.5 5.7L21 8"/><path d="M21 3v5h-5"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    home: '<path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>'
  };
  function ic(name, cls, sw) {
    return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 2.2) +
      '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (P[name] || '') + '</svg>';
  }

  /* ==========================================================================
     7. GIỎ HÀNG · GIÁ · TRẠNG THÁI ĐƠN
     ========================================================================== */
  function lineKey(id, spices, sides) {
    return id + '|' + spices.slice().sort().join(',') + '|' + sides.slice().sort().join(',');
  }
  function optPrice(list, names) {
    return names.reduce(function (s, n) {
      var o = list.filter(function (x) { return x.name === n; })[0];
      return s + (o ? o.price : 0);
    }, 0);
  }
  function unitPrice(line) {
    var d = DISH_BY_ID[line.id];
    if (!d) return line.unit || 0;
    return d.price + optPrice(d.spices, line.spices) + optPrice(d.sides, line.sides);
  }
  function lineTotal(line) { return unitPrice(line) * line.qty; }
  function sumLines(lines) { return lines.reduce(function (s, l) { return s + lineTotal(l); }, 0); }
  function qtyOf(lines) { return lines.reduce(function (s, l) { return s + l.qty; }, 0); }
  function optText(line) {
    var p = [];
    if (line.spices && line.spices.length) p.push('Gia vị: ' + line.spices.join(', '));
    if (line.sides && line.sides.length) p.push('Ăn kèm: ' + line.sides.join(', '));
    return p.join(' · ');
  }
  function dishOf(it) {
    return DISH_BY_ID[it.id] || { id: it.id, name: it.name || 'Món ăn', price: it.unit || 0, rating: 0, img: '', emoji: '🍽️', hue: 200, spices: [], sides: [] };
  }
  function cartQty() { return qtyOf(S.cart); }

  function addToCart(id, spices, sides, qty) {
    var key = lineKey(id, spices, sides);
    var hit = S.cart.filter(function (l) { return l.key === key; })[0];
    if (hit) { hit.qty = clamp(hit.qty + qty, 1, 99); hit.sel = true; }
    else S.cart.push({ key: key, id: id, spices: spices, sides: sides, qty: clamp(qty, 1, 99), sel: true });
    save();
    syncBadges(true);
  }
  function syncBadges(bump) {
    var n = cartQty();
    $$('.cart-badge').forEach(function (b) {
      b.textContent = n > 99 ? '99+' : String(n);
      if (bump) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
    });
  }
  function touchRecent(id) {
    S.recent = S.recent.filter(function (r) { return r.id !== id; });
    S.recent.unshift({ id: id, t: Date.now() });
    if (S.recent.length > 30) S.recent.length = 30;
    save();
  }

  function newOrderCode() {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
    for (var i = 0; i < 8; i++) s += chars.charAt(randInt(0, chars.length - 1));
    return 'AUT-' + s;
  }
  // Mốc thời gian của đơn: 4 giai đoạn
  var STAGE_AT = [0, 0.14, 0.30, 1];
  function stageOf(o, now) {
    var f = (now - o.createdAt) / o.total;
    if (f >= 1) return 4;
    if (f >= STAGE_AT[2]) return 3;
    if (f >= STAGE_AT[1]) return 2;
    return 1;
  }
  var STAGE_NAME = ['', 'Chờ xác nhận', 'Chờ lấy hàng', 'Chờ giao hàng', 'Đã giao hàng thành công'];
  function isDone(o, now) { return now - o.createdAt >= o.total; }
  function findOrder(id) { return S.orders.filter(function (o) { return o.id === id; })[0] || null; }
  function payOf(id) { return PAYMENTS.filter(function (p) { return p.id === id; })[0] || PAYMENTS[0]; }

  function orderText(o) {
    var now = Date.now();
    var done = isDone(o, now);
    var lines = ['🍔 ĂN UỐNG THỎA THÍCH — ĐƠN HÀNG', '',
      'Mã đơn hàng: ' + o.id,
      'Thời gian đặt: ' + whenText(o.createdAt),
      'Địa chỉ giao hàng: Nhà mình',
      'Trạng thái: ' + (done ? 'Đã giao hàng thành công ✅' : STAGE_NAME[stageOf(o, now)]),
      '', 'Món đã đặt:'];
    o.items.forEach(function (it, i) {
      var d = dishOf(it);
      var ot = optText(it);
      lines.push((i + 1) + '. ' + d.name + ' x' + it.qty + ' — ' + money(it.unit * it.qty) + (ot ? '\n   (' + ot + ')' : ''));
    });
    lines.push('', 'Phương thức thanh toán: ' + payOf(o.pay).name, 'Tổng cộng: ' + money(o.sum));
    return lines.join('\n');
  }

  /* ==========================================================================
     8. GIAO DIỆN: THEME · PHÔNG · CỠ CHỮ
     ========================================================================== */
  var root = document.documentElement;
  var darkMQ = null;
  try { darkMQ = window.matchMedia('(prefers-color-scheme: dark)'); } catch (e) { darkMQ = null; }

  function applyTheme() {
    root.setAttribute('data-theme', S.settings.theme);
    var dark = S.settings.theme === 'dark' || (S.settings.theme === 'system' && darkMQ && darkMQ.matches);
    var m = $('meta[name="theme-color"]');
    if (m) m.setAttribute('content', dark ? '#08080d' : '#ffffff');
  }
  function applyFont() { root.style.setProperty('--font', S.settings.fontCss); }
  function applySize() { root.style.setProperty('--scale', SIZES[S.settings.size]); }
  if (darkMQ) {
    var onMQ = function () { if (S.settings.theme === 'system') applyTheme(); };
    if (darkMQ.addEventListener) darkMQ.addEventListener('change', onMQ);
    else if (darkMQ.addListener) darkMQ.addListener(onMQ);
  }

  /* ==========================================================================
     9. THÔNG BÁO · HỘP THOẠI · HIỆU ỨNG (ripple, pháo giấy)
     ========================================================================== */
  function toast(msg, kind) {
    var box = $('#toasts');
    if (!box) return;
    while (box.children.length >= 3) box.removeChild(box.firstChild);
    var t = document.createElement('div');
    t.className = 'toast' + (kind === 'warn' ? ' warn-t' : '');
    t.innerHTML = ic(kind === 'warn' ? 'alert' : 'check') + '<span>' + esc(msg) + '</span>';
    box.appendChild(t);
    setTimeout(function () {
      t.classList.add('out');
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 320);
    }, 2600);
  }

  var modalOpener = null;
  function openModal(inner, onClose) {
    closeModal(true);
    var rootEl = $('#modal-root');
    modalOpener = document.activeElement;
    rootEl.innerHTML = '<div class="modal-back" data-act="modal-bg"><div class="modal" role="dialog" aria-modal="true">' + inner + '</div></div>';
    document.body.classList.add('lock');
    rootEl._onClose = onClose || null;
    var x = $('.modal .x', rootEl);
    if (x) x.focus();
  }
  function closeModal(instant) {
    var rootEl = $('#modal-root');
    var back = $('.modal-back', rootEl);
    if (!back) return;
    stopRoll();
    var cb = rootEl._onClose; rootEl._onClose = null;
    var finish = function () {
      rootEl.innerHTML = '';
      document.body.classList.remove('lock');
      if (cb) { try { cb(); } catch (e) { /* bỏ qua */ } }
      if (modalOpener && modalOpener.focus && document.contains(modalOpener)) { try { modalOpener.focus(); } catch (e) { /* bỏ qua */ } }
      modalOpener = null;
    };
    if (instant || reduceMotion) { finish(); return; }
    back.classList.add('closing');
    setTimeout(finish, 190);
  }

  function ripple(e) {
    var b = e.target.closest ? e.target.closest('.btn') : null;
    if (!b || reduceMotion) return;
    var r = b.getBoundingClientRect();
    var size = Math.max(r.width, r.height);
    var s = document.createElement('span');
    s.className = 'ripple';
    s.style.width = s.style.height = size + 'px';
    s.style.left = (e.clientX - r.left - size / 2) + 'px';
    s.style.top = (e.clientY - r.top - size / 2) + 'px';
    b.appendChild(s);
    setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 650);
  }

  function confetti() {
    if (reduceMotion) return;
    var cv = document.createElement('canvas');
    cv.className = 'confetti';
    document.body.appendChild(cv);
    var ctx = cv.getContext('2d');
    if (!ctx) { document.body.removeChild(cv); return; }
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = cv.width = Math.floor(window.innerWidth * dpr);
    var h = cv.height = Math.floor(window.innerHeight * dpr);
    var cols = ['#f0137a', '#ff8a00', '#ffd60a', '#00c569', '#00b7ff', '#7a4dff'];
    var parts = [];
    for (var i = 0; i < 150; i++) {
      parts.push({
        x: w * (0.2 + Math.random() * 0.6), y: h * 0.35, vx: (Math.random() - 0.5) * 16 * dpr, vy: (-Math.random() * 15 - 5) * dpr,
        s: (Math.random() * 7 + 5) * dpr, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.4, c: pick(cols), g: 0.42 * dpr
      });
    }
    var t0 = performance.now();
    (function frame(t) {
      var e = t - t0;
      ctx.clearRect(0, 0, w, h);
      parts.forEach(function (p) {
        p.vy += p.g; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vx *= 0.99;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.globalAlpha = clamp(1 - (e - 1800) / 1000, 0, 1);
        ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        ctx.restore();
      });
      if (e < 2900) requestAnimationFrame(frame);
      else if (cv.parentNode) cv.parentNode.removeChild(cv);
    })(t0);
  }

  function copyText(text) {
    function fallback() {
      return new Promise(function (resolve, reject) {
        try {
          var ta = document.createElement('textarea');
          ta.value = text; ta.setAttribute('readonly', '');
          ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
          document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
          var ok = document.execCommand && document.execCommand('copy');
          document.body.removeChild(ta);
          ok ? resolve() : reject(new Error('copy'));
        } catch (e) { reject(e); }
      });
    }
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(fallback);
    }
    return fallback();
  }

  /* ==========================================================================
     10. ĐẾM LƯỢT TRUY CẬP (mỗi trình duyệt 1 lần) — Google Apps Script
     ========================================================================== */
  function scriptUrlOk(u) {
    return /^https:\/\/script\.google\.com\/(a\/[^\/]+\/)?macros\/s\/[\w-]+\/exec$/.test(String(u || '').trim());
  }
  function genVid() {
    var a = '';
    try {
      var buf = new Uint8Array(16);
      (window.crypto || window.msCrypto).getRandomValues(buf);
      for (var i = 0; i < buf.length; i++) a += ('0' + buf[i].toString(16)).slice(-2);
    } catch (e) { a = (Date.now().toString(16) + Math.random().toString(16).slice(2) + Math.random().toString(16).slice(2)); }
    return 'v' + a.slice(0, 31);
  }
  function callScript(query) {
    var base = String(APPS_SCRIPT_URL).trim();
    var url = base + (base.indexOf('?') < 0 ? '?' : '&') + query + '&_=' + Date.now();
    function viaFetch() {
      if (typeof fetch !== 'function') return Promise.reject(new Error('no fetch'));
      var ctl = (typeof AbortController === 'function') ? new AbortController() : null;
      var timer = ctl ? setTimeout(function () { ctl.abort(); }, 12000) : 0;
      return fetch(url, { cache: 'no-store', redirect: 'follow', signal: ctl ? ctl.signal : undefined })
        .then(function (r) { clearTimeout(timer); if (!r.ok) throw new Error('http'); return r.json(); })
        .catch(function (e) { clearTimeout(timer); throw e; });
    }
    function viaJsonp() {
      return new Promise(function (resolve, reject) {
        var cb = '__aut_' + Math.random().toString(36).slice(2);
        var s = document.createElement('script');
        var done = false;
        function end() {
          done = true; try { delete window[cb]; } catch (e) { window[cb] = undefined; }
          if (s.parentNode) s.parentNode.removeChild(s);
        }
        window[cb] = function (data) { if (done) return; end(); resolve(data); };
        s.onerror = function () { if (done) return; end(); reject(new Error('jsonp')); };
        s.src = url + '&callback=' + cb;
        document.head.appendChild(s);
        setTimeout(function () { if (!done) { end(); reject(new Error('timeout')); } }, 12000);
      });
    }
    /* Gửi song song để nhanh nhất: fetch chạy ngay; nếu fetch lỗi hoặc quá 3,5 giây chưa có
       kết quả thì gửi thêm 1 yêu cầu JSONP — cái nào về trước thì dùng cái đó.
       (Máy chủ chỉ tính 1 lượt cho mỗi trình duyệt nên gửi 2 lần cũng không bị đếm trùng.) */
    return new Promise(function (resolve, reject) {
      var settled = false, jStarted = false, failed = 0, hedge = 0;
      function win(d) { if (settled) return; settled = true; clearTimeout(hedge); resolve(d); }
      function startJ() {
        if (jStarted || settled) return;
        jStarted = true;
        viaJsonp().then(win, lose);
      }
      function lose() {
        failed++;
        if (!jStarted) { startJ(); return; }
        if (failed >= 2 && !settled) { settled = true; clearTimeout(hedge); reject(new Error('fail')); }
      }
      hedge = setTimeout(startJ, 3500);
      viaFetch().then(win, lose);
    });
  }

  /* Hiện số ngay lập tức bằng số đã nhớ lần trước; số mới từ Google Sheets về là đổi liền (đếm nhanh 0,35 giây). */
  var visitFailed = false;
  function visitKnown() { return S.visit.done || S.visit.total > 0; }
  function visitText() { return visitKnown() ? String(Math.max(S.visit.total, 1)) : (visitFailed ? '–' : '…'); }
  function renderVisit() {
    var numEl = $('#visit-num');
    var noteEl = $('#visit-note');
    if (noteEl) noteEl.textContent = scriptUrlOk(APPS_SCRIPT_URL) ? '(mỗi trình duyệt tính 1 lần)' : '(trên trình duyệt này)';
    if (!numEl) return;
    if (!visitKnown()) { numEl.textContent = visitText(); return; }
    var target = Math.max(S.visit.total, 1);
    var from = parseInt(numEl.textContent, 10);
    if (isNaN(from) || reduceMotion || from === target || Math.abs(target - from) > 5000) { numEl.textContent = String(target); return; }
    var t0 = performance.now(), dur = 350;
    (function step(t) {
      var k = clamp((t - t0) / dur, 0, 1);
      var e = 1 - Math.pow(1 - k, 3);
      var el = $('#visit-num');
      if (!el) return;
      el.textContent = String(k >= 1 ? target : Math.round(from + (target - from) * e));
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }

  var visitBusy = false;
  function syncVisit() {
    if (!S.vid) { S.vid = genVid(); save(); }
    if (!scriptUrlOk(APPS_SCRIPT_URL)) {
      // Chưa dán link Script → đếm tại chỗ trong trình duyệt này
      if (!S.visit.done) { S.visit.done = true; S.visit.total = Math.max(1, S.visit.total); save(); }
      renderVisit();
      return;
    }
    if (visitBusy || navigator.onLine === false) { renderVisit(); return; }
    visitBusy = true;
    var first = !S.visit.done;
    var q = first
      ? 'action=visit&id=' + encodeURIComponent(S.vid) +
        '&lang=' + encodeURIComponent(navigator.language || '') +
        '&tz=' + encodeURIComponent((function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { return ''; } })()) +
        '&dev=' + encodeURIComponent(window.innerWidth < 700 ? 'mobile' : (window.innerWidth < 1100 ? 'tablet' : 'desktop'))
      : 'action=count';
    callScript(q).then(function (data) {
      if (data && data.ok && typeof data.total === 'number') {
        if (first) S.visit.done = true;
        S.visit.total = data.total;
        visitFailed = false;
        saveNow();
      } else { visitFailed = true; }
    }).catch(function () { visitFailed = true; /* mất mạng: giữ số cũ */ }).then(function () {
      visitBusy = false;
      renderVisit();
    });
  }

  /* ==========================================================================
     11. TRẠNG THÁI GIAO DIỆN (không cần lưu) + CÁC KHỐI HTML DÙNG CHUNG
     ========================================================================== */
  var ui = { open: {}, q: '', tab: 'run', detail: null, nav: 'init', qrOpen: false, still: false };
  var appEl = $('#app');

  function cartBtn() {
    return '<button type="button" class="icon-btn" data-act="go" data-go="#/cart" aria-label="Giỏ hàng">' + ic('cart') +
      '<span class="badge cart-badge">' + cartQty() + '</span></button>';
  }
  function pghead(title, sub, noCart) {
    return '<div class="pghead"><button type="button" class="btn back" data-act="back">' + ic('back') + '<span>Quay lại</span></button>' +
      '<h1 class="pgtitle">' + title + (sub ? '<small>' + sub + '</small>' : '') + '</h1>' + (noCart ? '' : cartBtn()) + '</div>';
  }
  function rateHtml(r) { return '<span class="rate">' + ic('star') + '<span>' + rate1(r) + '</span></span>'; }

  function tbtn(id, icon, label) {
    var open = !!ui.open[id];
    return '<button type="button" class="btn tbtn" data-act="panel" data-p="' + id + '" aria-expanded="' + open + '" aria-controls="p-' + id + '">' +
      ic(icon) + '<span>' + label + '</span>' + ic('chevD', 'chev') + '</button>';
  }
  function collapse(id, inner) {
    return '<div class="collapse' + (ui.open[id] ? ' open' : '') + '" id="p-' + id + '"><div class="inner">' + inner + '</div></div>';
  }

  /* ---- Các nút chọn (có ô tích màu) ---- */
  function themePanel() {
    var opts = [['light', 'Sáng', 'sun'], ['dark', 'Tối', 'moon'], ['system', 'Hệ thống', 'monitor']].map(function (o) {
      var on = S.settings.theme === o[0];
      return '<button type="button" class="opt round' + (on ? ' active' : '') + '" role="radio" aria-checked="' + on + '" data-act="theme" data-v="' + o[0] + '">' +
        '<span class="tick">' + ic('check') + '</span>' + ic(o[2], 'ic') + '<span>' + o[1] + '</span></button>';
    }).join('');
    return '<div class="panel"><div class="group"><div class="group-title">' + ic('sun') + 'Giao diện</div><div class="chips" role="radiogroup" aria-label="Giao diện">' + opts + '</div></div></div>';
  }
  function fontPanel() {
    var opts = FONTS.map(function (f) {
      var on = S.settings.font === f.id;
      return '<button type="button" class="opt round' + (on ? ' active' : '') + '" role="radio" aria-checked="' + on + '" data-act="font" data-v="' + f.id +
        '" style="font-family:' + esc(f.css) + '"><span class="tick">' + ic('check') + '</span><span>' + esc(f.name) + '</span></button>';
    }).join('');
    return '<div class="panel"><div class="group"><div class="group-title">' + ic('type') + 'Phông chữ</div><div class="fontlist" role="radiogroup" aria-label="Phông chữ">' + opts + '</div></div>' +
      '<div class="group"><div class="sizebar"><span class="lbl">Đổi cỡ chữ</span>' +
      '<button type="button" class="btn btn-sm" data-act="size" data-v="-1" aria-label="Giảm cỡ chữ"><span class="a-small">-A</span></button>' +
      '<button type="button" class="btn btn-sm btn-yellow" data-act="size" data-v="0">Mặc định</button>' +
      '<button type="button" class="btn btn-sm" data-act="size" data-v="1" aria-label="Tăng cỡ chữ"><span class="a-big">A+</span></button>' +
      '<span class="val" id="size-val">' + Math.round(SIZES[S.settings.size] * 100) + '%</span></div></div></div>';
  }
  function sortPanel() {
    var opts = [['desc', 'Sắp xếp theo giá: Cao đến Thấp', 'sortDesc'], ['asc', 'Sắp xếp theo giá: Thấp đến Cao', 'sortAsc']].map(function (o) {
      var on = S.sort === o[0];
      return '<button type="button" class="opt round' + (on ? ' active' : '') + '" role="radio" aria-checked="' + on + '" data-act="sort" data-v="' + o[0] + '">' +
        '<span class="tick">' + ic('check') + '</span>' + ic(o[2], 'ic') + '<span>' + o[1] + '</span></button>';
    }).join('');
    return '<div class="panel"><div class="group"><div class="group-title">' + ic('sort') + 'Sắp xếp</div><div class="chips" role="radiogroup" aria-label="Sắp xếp">' + opts + '</div></div></div>';
  }
  function siteUrl() { return location.href.split('#')[0]; }
  function qrHtml() {
    var url = siteUrl();
    var svg = QR.svg(url, 3);
    if (!svg) return '<div class="qr-link">Đường link quá dài để tạo mã QR.</div>';
    return '<div class="qr-frame">' + svg + '</div><div class="qr-ok">' + ic('check') + 'Đã mở hình ảnh mã QR code.</div><div class="qr-link">' + esc(url) + '</div>';
  }
  function sharePanel() {
    return '<div class="panel"><div class="group"><div class="group-title">' + ic('share') + 'Chia sẻ</div>' +
      '<div class="chips"><button type="button" class="btn btn-violet" data-act="share-site">' + ic('share') + 'Chia sẻ ngay</button>' +
      '<button type="button" class="btn" data-act="copy-link">' + ic('copy') + 'Sao chép link</button></div></div>' +
      '<div class="group"><button type="button" class="subtoggle" data-act="qr-toggle" aria-expanded="' + ui.qrOpen + '" aria-controls="qr-collapse">' +
      '<span class="l">' + ic('qr') + 'Mã QR code</span>' + ic('chevD', 'chev') + '</button>' +
      '<div class="collapse' + (ui.qrOpen ? ' open' : '') + '" id="qr-collapse"><div class="inner"><div class="qr-box" id="qr-box">' + (ui.qrOpen ? qrHtml() : '') + '</div></div></div></div></div>';
  }

  /* ---- Thẻ món ăn ---- */
  function sortedDishes(list) {
    var a = list.slice();
    if (S.sort === 'asc') a.sort(function (x, y) { return x.price - y.price || y.rating - x.rating; });
    else if (S.sort === 'desc') a.sort(function (x, y) { return y.price - x.price || y.rating - x.rating; });
    return a;
  }
  function filterDishes(list, q) {
    var n = norm(q);
    if (!n) return list;
    var words = n.split(/\s+/);
    return list.filter(function (d) {
      var hay = d._n + ' ' + norm(CATS[d.cat] ? CATS[d.cat].title : '');
      return words.every(function (w) { return hay.indexOf(w) !== -1; });
    });
  }
  function dishCard(d, i) {
    return '<article class="dish" style="--i:' + Math.min(i, 14) + '">' +
      '<button type="button" class="thumb" data-act="open" data-id="' + esc(d.id) + '" aria-label="Xem ' + esc(d.name) + '">' + imgTag(d) + '</button>' +
      '<div class="dish-body"><button type="button" class="dish-name" data-act="open" data-id="' + esc(d.id) + '">' + esc(d.name) + '</button>' +
      '<div class="dish-meta">' + rateHtml(d.rating) + '<span class="price">' + money(d.price) + '</span></div></div></article>';
  }
  function gridInner(list) {
    if (!list.length) return '<div class="no-result" style="grid-column:1/-1"><span class="big">🔍</span>Không tìm thấy món nào phù hợp.</div>';
    return list.map(dishCard).join('');
  }
  function recentCard(r, withRate) {
    var d = DISH_BY_ID[r.id];
    return '<button type="button" class="rc" data-act="open" data-id="' + esc(d.id) + '"><span class="pic">' + imgTag(d) + '</span>' +
      '<span class="txt"><span class="nm">' + esc(d.name) + '</span>' + (withRate ? rateHtml(d.rating) : '') +
      '<span class="tm">' + ic('clock') + 'Đã xem ' + esc(whenText(r.t)) + '</span></span></button>';
  }
  function emptyBlock(emoji, text, btn) {
    return '<div class="empty"><span class="em">' + emoji + '</span><span>' + text + '</span>' + (btn || '') + '</div>';
  }

  /* ==========================================================================
     12. CÁC TRANG
     ========================================================================== */
  function viewHome() {
    var list = sortedDishes(filterDishes(DISHES, ui.q));
    var rec = S.recent.slice(0, 4);
    var cnt = function (c) { return DISHES.filter(function (d) { return d.cat === c; }).length; };
    return '<section class="page" id="home">' +
      '<header class="hero">' +
      '<h1 class="hero-title"><span class="nw"><span class="emo">🍔</span> <span class="grad">Ăn Uống Thỏa Thích</span> <span class="sep">|</span></span> <span class="nw grad2">Dopamine Sites</span></h1>' +
      '<p class="lead"><b>Ăn Uống Thỏa Thích</b> là một website đặt đồ ăn giả lập (<i>Fake Food Ordering Website</i>), được xây dựng theo phong cách <b>Dopamine Sites</b> – nơi hội tụ của màu sắc rực rỡ, giao diện sáng tạo, hiệu ứng bắt mắt và trải nghiệm tương tác đầy thú vị.</p>' +
      '<p class="lead">Website tái hiện một nền tảng đặt món ăn trực tuyến với thế giới ẩm thực phong phú. Người dùng có thể tự do khám phá thực đơn, lựa chọn món yêu thích, thêm vào giỏ hàng, đặt món và trải nghiệm quy trình thanh toán mô phỏng.</p>' +
      '<div class="visit" id="visit">' + ic('eye') + '<span>Lượt truy cập:</span><span class="num" id="visit-num">' + visitText() + '</span><small id="visit-note"></small></div>' +
      '</header>' +
      '<div class="topbar"><label class="search">' + ic('search') +
      '<input id="q" type="search" placeholder="Tìm kiếm" aria-label="Tìm kiếm" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" value="' + esc(ui.q) + '">' +
      '<button type="button" class="clear" id="q-clear" data-act="clear-q" aria-label="Xóa tìm kiếm"' + (ui.q ? '' : ' hidden') + '>' + ic('x') + '</button></label>' + cartBtn() + '</div>' +
      '<div class="toolbar">' + tbtn('settings', 'gear', 'Cài đặt') + tbtn('font', 'type', 'Đổi phông chữ') + tbtn('sort', 'sort', 'Sắp xếp') + tbtn('share', 'share', 'Chia sẻ') +
      '<button type="button" class="btn btn-pink" data-act="random">' + ic('dice') + '<span>Chọn ngẫu nhiên</span></button></div>' +
      collapse('settings', themePanel()) + collapse('font', fontPanel()) + collapse('sort', sortPanel()) + collapse('share', sharePanel()) +
      '<div class="quick">' +
      '<button type="button" class="tile tile-1" data-act="go" data-go="#/orders"><span class="emo">🧾</span><span class="lbl">Đơn hàng</span><span class="cnt" id="orders-cnt">' + S.orders.length + ' đơn</span></button>' +
      '<button type="button" class="tile tile-2" data-act="go" data-go="#/cat/noodle"><span class="emo">🍜</span><span class="lbl">Bún/Mì/Phở</span><span class="cnt">' + cnt('noodle') + ' món</span></button>' +
      '<button type="button" class="tile tile-3" data-act="go" data-go="#/cat/rice"><span class="emo">🍚</span><span class="lbl">Cơm</span><span class="cnt">' + cnt('rice') + ' món</span></button></div>' +
      '<section class="sec"><div class="sec-head"><h2 class="sec-title"><span class="hl">Xem gần đây</span></h2>' +
      '<button type="button" class="link-more" data-act="go" data-go="#/recent"><span>Xem thêm</span>' + ic('chevR') + '</button></div>' +
      (rec.length ? '<div class="recent-list">' + rec.map(function (r) { return recentCard(r, false); }).join('') + '</div>'
        : emptyBlock('👀', 'Bạn chưa xem món nào. Hãy bấm vào một món bên dưới nhé!')) + '</section>' +
      '<section class="sec"><div class="sec-head"><h2 class="sec-title" id="list-title">' + listTitle(list.length) + '</h2></div>' +
      '<div class="grid" id="dish-grid">' + gridInner(list) + '</div></section></section>';
  }
  function listTitle(n) {
    return ui.q.trim() ? 'Kết quả cho “' + esc(ui.q.trim()) + '” <span class="count-pill">' + n + '</span>' : '<span class="hl">Món ăn Việt Nam</span>';
  }
  function updateHomeList() {
    var list = sortedDishes(filterDishes(DISHES, ui.q));
    var g = $('#dish-grid'), t = $('#list-title');
    if (g) { g.innerHTML = gridInner(list); }
    if (t) t.innerHTML = listTitle(list.length);
    var c = $('#q-clear'); if (c) c.hidden = !ui.q;
  }

  function viewRecent() {
    var items = S.recent.filter(function (r) { return DISH_BY_ID[r.id]; });
    return '<section class="page">' + pghead('Xem gần đây', items.length + ' món đã xem') +
      (items.length ? '<div class="recent-list">' + items.map(function (r) { return recentCard(r, true); }).join('') + '</div>'
        : emptyBlock('👀', 'Bạn chưa xem món nào.', '<button type="button" class="btn btn-pink" data-act="go" data-go="#/">' + ic('home') + 'Khám phá món ăn</button>')) + '</section>';
  }

  function viewCat(c) {
    var cat = CATS[c];
    var list = sortedDishes(DISHES.filter(function (d) { return d.cat === c; }));
    return '<section class="page">' + pghead(cat.emoji + ' ' + esc(cat.title), list.length + ' món') +
      '<div class="toolbar">' + tbtn('sort', 'sort', 'Sắp xếp') + '</div>' + collapse('sort', sortPanel()) +
      '<div class="grid" id="cat-grid">' + gridInner(list) + '</div></section>';
  }

  /* ---- Chi tiết món ---- */
  function galleryOf(d) {
    var g = [
      { n: 'Toàn cảnh', s: 1, o: '50% 50%', art: false },
      { n: 'Cận cảnh', s: 1.7, o: '32% 42%', art: false },
      { n: 'Chi tiết', s: 2.4, o: '72% 66%', art: false }
    ];
    if (d.img) g.push({ n: 'Minh họa', s: 1, o: '50% 50%', art: true });
    return g;
  }
  function galSrc(d, g) { return g.art ? dishArt(d) : imgSrc(d); }
  function optBtn(kind, name, price, on) {
    return '<button type="button" class="opt' + (on ? ' active' : '') + '" role="checkbox" aria-checked="' + on + '" data-act="opt" data-kind="' + kind + '" data-name="' + esc(name) + '">' +
      '<span class="tick">' + ic('check') + '</span><span>' + (name ? esc(name) : 'Không có') + ' <span class="sub">– ' + money(price) + '</span></span></button>';
  }
  function optGroup(title, kind, list, chosen) {
    if (!list.length) return '';
    return '<div class="opt-group" id="g-' + kind + '"><h3>' + title + '</h3><div class="chips">' + optBtn(kind, '', 0, chosen.length === 0) +
      list.map(function (o) { return optBtn(kind, o.name, o.price, chosen.indexOf(o.name) >= 0); }).join('') + '</div></div>';
  }
  function detailUnit() {
    var det = ui.detail, d = DISH_BY_ID[det.id];
    return d.price + optPrice(d.spices, det.spices) + optPrice(d.sides, det.sides);
  }
  function viewDish(id) {
    var d = DISH_BY_ID[id];
    if (ui.nav !== 'back' || !ui.detail || ui.detail.id !== id) ui.detail = { id: id, spices: [], sides: [], qty: 1, img: 0 };
    touchRecent(id);
    var det = ui.detail, gal = galleryOf(d), g0 = gal[det.img] || gal[0];
    var thumbs = gal.map(function (g, i) {
      return '<button type="button" class="' + (i === det.img ? 'active' : '') + '" data-act="thumb" data-i="' + i + '" aria-label="' + esc(g.n) + '">' +
        '<img src="' + esc(galSrc(d, g)) + '" data-art="' + esc(dishArt(d)) + '" alt="" loading="lazy" decoding="async" draggable="false" style="transform:scale(' + g.s + ');transform-origin:' + g.o + '"></button>';
    }).join('');
    return '<section class="page">' + pghead('Chi tiết món', '') +
      '<div class="detail"><div class="gallery"><div class="stage">' +
      '<img id="stage-img" src="' + esc(galSrc(d, g0)) + '" data-art="' + esc(dishArt(d)) + '" alt="' + esc(d.name) + '" decoding="async" draggable="false" style="transform:scale(' + g0.s + ');transform-origin:' + g0.o + '">' +
      '<span class="cap" id="stage-cap">' + esc(g0.n) + '</span></div><div class="thumbs" id="thumbs">' + thumbs + '</div></div>' +
      '<div class="info"><h1>' + esc(d.name) + '</h1>' +
      '<div class="rate">' + ic('star') + '<span>' + rate1(d.rating) + '</span><span class="out">/ 5,0</span></div>' +
      '<div class="big-price">' + money(d.price) + '</div>' +
      optGroup('🌶️ Gia vị:', 'spice', d.spices, det.spices) + optGroup('🥬 Ăn kèm:', 'side', d.sides, det.sides) +
      '<div class="qty-row"><span class="lbl">Số lượng</span><div class="qty"><button type="button" data-act="qty" data-v="-1" aria-label="Giảm số lượng"' + (det.qty <= 1 ? ' disabled' : '') + '>' + ic('minus') + '</button>' +
      '<output id="d-qty" aria-live="polite">' + det.qty + '</output><button type="button" data-act="qty" data-v="1" aria-label="Tăng số lượng">' + ic('plus') + '</button></div></div>' +
      '<div class="total-line"><span>Tạm tính</span><span class="v" id="d-total">' + money(detailUnit() * det.qty) + '</span></div>' +
      '<div class="actions"><button type="button" class="btn btn-big btn-pink" data-act="add">' + ic('plus') + '<span>Thêm vào Giỏ hàng</span></button>' +
      '<button type="button" class="btn btn-big btn-yellow" data-act="buy"><span>Mua ngay</span></button></div></div></div></section>';
  }
  function updateDetail() {
    var det = ui.detail; if (!det) return;
    var d = DISH_BY_ID[det.id];
    $$('.opt[data-act="opt"]').forEach(function (b) {
      var kind = b.dataset.kind, name = b.dataset.name;
      var arr = kind === 'spice' ? det.spices : det.sides;
      var on = name ? arr.indexOf(name) >= 0 : arr.length === 0;
      b.classList.toggle('active', on); b.setAttribute('aria-checked', String(on));
    });
    var q = $('#d-qty'); if (q) q.textContent = det.qty;
    var minus = $('[data-act="qty"][data-v="-1"]'); if (minus) minus.disabled = det.qty <= 1;
    var t = $('#d-total'); if (t) { t.textContent = money(detailUnit() * det.qty); t.classList.remove('bump'); }
    var gal = galleryOf(d), g = gal[det.img] || gal[0];
    var si = $('#stage-img');
    if (si) {
      var src = galSrc(d, g);
      if (si.getAttribute('src') !== src) { delete si.dataset.fb; si.src = src; }
      si.style.transform = 'scale(' + g.s + ')'; si.style.transformOrigin = g.o;
    }
    var cap = $('#stage-cap'); if (cap) cap.textContent = g.n;
    $$('#thumbs button').forEach(function (b, i) { b.classList.toggle('active', i === det.img); });
  }

  /* ---- Giỏ hàng ---- */
  function cartSelected() { return S.cart.filter(function (l) { return l.sel; }); }
  function cartLine(l, i) {
    var d = DISH_BY_ID[l.id], ot = optText(l);
    return '<li class="ci" style="--i:' + Math.min(i, 12) + '">' +
      '<button type="button" class="check' + (l.sel ? ' on' : '') + '" data-act="c-sel" data-key="' + esc(l.key) + '" role="checkbox" aria-checked="' + l.sel + '" aria-label="Chọn món này">' + ic('check') + '</button>' +
      '<button type="button" class="pic" data-act="open" data-id="' + esc(d.id) + '" aria-label="Xem ' + esc(d.name) + '">' + imgTag(d) + '</button>' +
      '<div class="meta"><button type="button" class="nm" data-act="open" data-id="' + esc(d.id) + '">' + esc(d.name) + '</button>' +
      (ot ? '<span class="opts">' + esc(ot) + '</span>' : '') + '<span class="unit">' + money(unitPrice(l)) + '</span></div>' +
      '<div class="ci-side"><div class="qty sm"><button type="button" data-act="c-qty" data-key="' + esc(l.key) + '" data-v="-1" aria-label="Giảm"' + (l.qty <= 1 ? ' disabled' : '') + '>' + ic('minus') + '</button>' +
      '<output>' + l.qty + '</output><button type="button" data-act="c-qty" data-key="' + esc(l.key) + '" data-v="1" aria-label="Tăng">' + ic('plus') + '</button></div>' +
      '<span class="line-total">' + money(lineTotal(l)) + '</span>' +
      '<button type="button" class="icon-btn sm del" data-act="c-del" data-key="' + esc(l.key) + '" aria-label="Xóa khỏi giỏ hàng">' + ic('trash') + '</button></div></li>';
  }
  function viewCart() {
    var n = cartQty(), sel = cartSelected(), allOn = S.cart.length > 0 && sel.length === S.cart.length;
    return '<section class="page' + (ui.still ? ' still' : '') + '">' + pghead('Giỏ hàng (' + n + ')', '', true) +
      (S.cart.length
        ? '<ul class="cart-list">' + S.cart.map(cartLine).join('') + '</ul>' +
          '<div class="bar" id="cart-bar"><button type="button" class="all" data-act="c-all" role="checkbox" aria-checked="' + allOn + '"><span class="check' + (allOn ? ' on' : '') + '">' + ic('check') + '</span>Tất cả</button>' +
          '<div class="sum"><small>Đã chọn ' + qtyOf(sel) + ' món</small><b>' + money(sumLines(sel)) + '</b></div>' +
          '<button type="button" class="btn btn-pink btn-big" data-act="c-buy">' + ic('bag') + '<span>Mua hàng (' + qtyOf(sel) + ')</span></button></div>' +
          '<div class="warn" id="cart-warn" hidden>' + ic('alert') + '<span>Bạn vẫn chưa chọn món ăn nào để mua!</span></div>'
        : emptyBlock('🛒', 'Giỏ hàng đang trống.', '<button type="button" class="btn btn-pink" data-act="go" data-go="#/">' + ic('home') + 'Đi chọn món</button>')) + '</section>';
  }

  /* ---- Thanh toán ---- */
  function liRow(it) {
    var d = dishOf(it), ot = optText(it), unit = it.unit != null ? it.unit : unitPrice(it);
    return '<div class="li"><div class="pic">' + imgTag(d) + '</div><div class="t"><b>' + esc(d.name) + '</b>' + (ot ? '<span>' + esc(ot) + '</span>' : '') +
      '</div><div class="r"><b>' + money(unit) + '</b><span>Số lượng x' + it.qty + '</span></div></div>';
  }
  function payBadge(p) {
    return '<span class="pm" style="background:' + p.c + '">' + (p.ic ? ic(p.ic) : esc(p.t)) + '</span>';
  }
  function viewCheckout() {
    var items = S.checkout.items, total = sumLines(items);
    var pays = PAYMENTS.map(function (p) {
      var on = S.pay === p.id;
      return '<button type="button" class="opt round' + (on ? ' active' : '') + '" role="radio" aria-checked="' + on + '" data-act="pay" data-v="' + p.id + '">' +
        '<span class="tick">' + ic('check') + '</span>' + payBadge(p) + '<span class="tx"><span>' + esc(p.name) + '</span><small>' + esc(p.sub) + '</small></span></button>';
    }).join('');
    return '<section class="page">' + pghead('Thanh toán', '', true) + '<div class="co"><div class="stack">' +
      '<div class="box"><h2>' + ic('pin') + 'Địa chỉ giao hàng:</h2><div class="addr"><span class="pin">' + ic('home') + '</span><span>Nhà mình<small>Giao tận nơi · Miễn phí giao hàng</small></span></div></div>' +
      '<div class="box"><h2>' + ic('bag') + 'Món đã chọn</h2>' + items.map(liRow).join('') + '</div>' +
      '<div class="box"><h2>' + ic('card') + 'Phương thức thanh toán</h2><div class="pay-list" role="radiogroup" aria-label="Phương thức thanh toán">' + pays + '</div>' +
      '<p class="note" style="margin-top:.8rem">' + ic('info') + '<span>Đây là website giả lập: không có giao dịch thật và không cần nhập thông tin thẻ.</span></p></div></div>' +
      '<aside class="box sum-box"><h2>' + ic('receipt') + 'Tóm tắt</h2>' +
      '<div class="total-line"><span>Tạm tính (' + qtyOf(items) + ' món)</span><span>' + money(total) + '</span></div>' +
      '<div class="total-line" style="margin-top:.3rem"><span>Phí giao hàng</span><span style="color:var(--ok)">Miễn phí</span></div>' +
      '<hr style="border:0;border-top:2px dashed var(--muted);opacity:.4;margin:.8rem 0">' +
      '<div class="grand"><span>Tổng cộng</span><span class="v">' + money(total) + '</span></div>' +
      '<div class="actions" style="margin-top:1rem"><button type="button" class="btn btn-big btn-pink" data-act="place">' + ic('check') + '<span>Đặt hàng</span></button>' +
      '<button type="button" class="btn" data-act="draft-save">' + ic('file') + '<span>Lưu đơn nháp</span></button></div></aside></div></section>';
  }

  /* ---- Đơn hàng ---- */
  var TABS = [['run', 'Đang đến', 'var(--orange)'], ['deal', 'Deal đã mua', 'var(--green)'], ['history', 'Lịch sử', 'var(--violet)'], ['draft', 'Đơn nháp', 'var(--cyan)']];
  function tabCount(k, now) {
    if (k === 'run') return S.orders.filter(function (o) { return !isDone(o, now); }).length;
    if (k === 'deal') return S.orders.filter(function (o) { return isDone(o, now); }).length;
    if (k === 'history') return S.orders.length;
    return S.drafts.length;
  }
  function tabsHtml() {
    var now = Date.now();
    return TABS.map(function (t) {
      var n = tabCount(t[0], now), on = ui.tab === t[0];
      return '<button type="button" class="tab' + (on ? ' active' : '') + '" role="tab" aria-selected="' + on + '" data-act="tab" data-v="' + t[0] + '" data-n="' + n + '" style="--sel:' + t[2] + '">' +
        '<span>' + t[1] + '</span><span class="n">' + n + '</span></button>';
    }).join('');
  }
  function orderCard(o, i, now) {
    var done = isDone(o, now), st = stageOf(o, now);
    var chip = done ? '<span class="chip ok">' + ic('check') + 'Đã giao</span>' : '<span class="chip run">' + ic('truck') + '<span data-stage="' + esc(o.id) + '">' + STAGE_NAME[st] + '</span></span>';
    var shown = o.items.slice(0, 2), more = o.items.length - shown.length;
    return '<article class="oc" style="--i:' + Math.min(i, 10) + '"><div class="oc-head"><span class="code">' + esc(o.id) + '</span>' + chip + '</div>' +
      '<div class="when">' + ic('clock', '') + ' ' + esc(whenText(o.createdAt)) + (done ? '' : ' · Còn <b data-eta="' + esc(o.id) + '">' + mmss(o.createdAt + o.total - now) + '</b>') + '</div>' +
      '<div class="items">' + shown.map(liRow).join('') + (more > 0 ? '<div class="when" style="padding-top:.3rem">+ ' + more + ' món khác</div>' : '') + '</div>' +
      '<div class="oc-foot"><span class="tot">' + money(o.sum) + '</span><div class="btns">' +
      '<button type="button" class="btn btn-sm btn-yellow" data-act="o-view" data-id="' + esc(o.id) + '">' + ic('eye') + 'Xem đơn</button>' +
      '<button type="button" class="btn btn-sm" data-act="o-copy" data-id="' + esc(o.id) + '">' + ic('copy') + 'Sao chép</button>' +
      '<button type="button" class="btn btn-sm" data-act="o-rebuy" data-id="' + esc(o.id) + '">' + ic('refresh') + 'Mua lại</button></div></div></article>';
  }
  function draftCard(dr, i) {
    return '<article class="oc" style="--i:' + Math.min(i, 10) + '"><div class="oc-head"><span class="code">Đơn nháp</span><span class="chip draft">' + ic('file') + 'Chưa đặt</span></div>' +
      '<div class="when">' + ic('clock', '') + ' Lưu lúc ' + esc(whenText(dr.t)) + '</div>' +
      '<div class="items">' + dr.items.slice(0, 2).map(liRow).join('') + (dr.items.length > 2 ? '<div class="when" style="padding-top:.3rem">+ ' + (dr.items.length - 2) + ' món khác</div>' : '') + '</div>' +
      '<div class="oc-foot"><span class="tot">' + money(sumLines(dr.items)) + '</span><div class="btns">' +
      '<button type="button" class="btn btn-sm btn-pink" data-act="d-resume" data-id="' + esc(dr.id) + '">' + ic('chevR') + 'Tiếp tục đặt</button>' +
      '<button type="button" class="btn btn-sm" data-act="d-del" data-id="' + esc(dr.id) + '">' + ic('trash') + 'Xóa</button></div></div></article>';
  }
  function ordersListHtml() {
    var now = Date.now(), k = ui.tab, list;
    if (k === 'draft') {
      return S.drafts.length ? '<div class="orders">' + S.drafts.map(draftCard).join('') + '</div>'
        : emptyBlock('📝', 'Chưa có đơn nháp nào. Ở trang thanh toán, bấm “Lưu đơn nháp” để lưu lại.');
    }
    if (k === 'run') list = S.orders.filter(function (o) { return !isDone(o, now); });
    else if (k === 'deal') list = S.orders.filter(function (o) { return isDone(o, now); });
    else list = S.orders.slice();
    if (!list.length) {
      var msg = { run: 'Không có đơn nào đang đến.', deal: 'Bạn chưa có deal nào đã mua.', history: 'Chưa có lịch sử đơn hàng.' }[k];
      return emptyBlock(k === 'run' ? '🛵' : '🧾', msg, '<button type="button" class="btn btn-pink" data-act="go" data-go="#/">' + ic('bag') + 'Đặt món ngay</button>');
    }
    return '<div class="orders">' + list.map(function (o, i) { return orderCard(o, i, now); }).join('') + '</div>';
  }
  function viewOrders() {
    return '<section class="page' + (ui.still ? ' still' : '') + '">' + pghead('🧾 Đơn hàng', '') +
      '<div class="tabs" role="tablist" id="o-tabs">' + tabsHtml() + '</div><div id="orders-list">' + ordersListHtml() + '</div></section>';
  }

  function viewCrash(e) {
    try { console.error(e); } catch (x) { /* bỏ qua */ }
    return '<section class="page"><div class="crash"><div class="em">😵</div><h2>Có lỗi nhỏ xảy ra</h2><p>Dữ liệu của bạn vẫn an toàn. Hãy thử lại nhé!</p>' +
      '<div class="actions"><button type="button" class="btn btn-pink" data-act="reload">' + ic('refresh') + 'Tải lại trang</button>' +
      '<button type="button" class="btn" data-act="go" data-go="#/">' + ic('home') + 'Về trang chủ</button></div></div></section>';
  }

  /* ==========================================================================
     13. BẢN ĐỒ THÀNH PHỐ (mỗi đơn hàng một thành phố khác nhau)
         Đường đi chạy đúng theo tim đường — tòa nhà chỉ nằm trong các khối phố,
         nên tuyến giao hàng KHÔNG BAO GIỜ xuyên qua tường/nhà.
     ========================================================================== */
  var SELF_SRC = (document.currentScript && document.currentScript.src) || 'script.js';
  var STREETS = ['Đường Hoa Sen', 'Phố Ẩm Thực', 'Đại lộ Dopamine', 'Đường Bánh Mì', 'Phố Cà Phê', 'Đường Phở Bò', 'Đường Cơm Tấm',
    'Phố Trà Sữa', 'Đại lộ Vị Ngon', 'Đường Hương Vị', 'Phố Xôi Chè', 'Đường Nem Rán', 'Phố Bún Chả', 'Đường Gỏi Cuốn'];

  function treeSvg(x, y, r) {
    return '<circle cx="' + (x + 1.5).toFixed(1) + '" cy="' + (y + 2.5).toFixed(1) + '" r="' + r + '" fill="#000" opacity=".12"/>' +
      '<circle class="m-tree" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r + '"/>' +
      '<circle cx="' + (x - r * 0.3).toFixed(1) + '" cy="' + (y - r * 0.3).toFixed(1) + '" r="' + (r * 0.42).toFixed(1) + '" fill="#fff" opacity=".22"/>';
  }
  function pinSvg(x, y, color, emoji) {
    return '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"><ellipse cy="1" rx="9" ry="3" fill="#000" opacity=".22"/>' +
      '<path d="M0 0C-13-13-17-22-17-29a17 17 0 1 1 34 0C17-22 13-13 0 0z" fill="' + color + '" stroke="#0d0d12" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<circle cy="-29" r="11.5" fill="#fff"/><text y="-23.5" font-size="15" text-anchor="middle">' + emoji + '</text></g>';
  }
  function roundedPath(pts, rad) {
    var d = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (var i = 1; i < pts.length - 1; i++) {
      var a = pts[i - 1], b = pts[i], c = pts[i + 1];
      var l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
      var r = Math.min(rad, l1 / 2, l2 / 2);
      d += 'L' + (b[0] - (b[0] - a[0]) / l1 * r).toFixed(1) + ' ' + (b[1] - (b[1] - a[1]) / l1 * r).toFixed(1) +
        'Q' + b[0] + ' ' + b[1] + ' ' + (b[0] + (c[0] - b[0]) / l2 * r).toFixed(1) + ' ' + (b[1] + (c[1] - b[1]) / l2 * r).toFixed(1);
    }
    var last = pts[pts.length - 1];
    return d + 'L' + last[0] + ' ' + last[1];
  }

  function buildCity(seed) {
    var R = rng(seed), W = 800, H = 520, nc = 6, nr = 4, i, j, n, k;
    var xs = [], ys = [];
    for (i = 0; i < nc; i++) xs.push(Math.round(64 + i * (W - 128) / (nc - 1) + (i > 0 && i < nc - 1 ? (R() - 0.5) * 22 : 0)));
    for (j = 0; j < nr; j++) ys.push(Math.round(54 + j * (H - 108) / (nr - 1) + (j > 0 && j < nr - 1 ? (R() - 0.5) * 18 : 0)));
    var rwX = xs.map(function () { return R() < 0.35 ? 26 : 18; });
    var rwY = ys.map(function () { return R() < 0.35 ? 26 : 18; });

    /* vị trí quán & nhà (ở 2 phía đối diện nhau) */
    var sNode, hNode, tries = 0;
    do {
      sNode = { i: Math.floor(R() * 2), j: Math.floor(R() * nr) };
      hNode = { i: nc - 1 - Math.floor(R() * 2), j: Math.floor(R() * nr) };
      tries++;
    } while (Math.abs(sNode.i - hNode.i) + Math.abs(sNode.j - hNode.j) < 5 && tries < 30);
    function blockFor(nd) { return { bi: Math.min(nd.i, nc - 2), bj: Math.min(nd.j, nr - 2) }; }
    var sb = blockFor(sNode), hb = blockFor(hNode);

    /* cây ở vùng rìa */
    var decor = '';
    for (k = 0; k < 22; k++) {
      var tx, ty;
      var side = Math.floor(R() * 4);
      if (side === 0) { tx = 6 + R() * (xs[0] - rwX[0] / 2 - 18); ty = 8 + R() * (H - 16); }
      else if (side === 1) { tx = xs[nc - 1] + rwX[nc - 1] / 2 + 12 + R() * (W - xs[nc - 1] - rwX[nc - 1] / 2 - 18); ty = 8 + R() * (H - 16); }
      else if (side === 2) { tx = 8 + R() * (W - 16); ty = 6 + R() * (ys[0] - rwY[0] / 2 - 18); }
      else { tx = 8 + R() * (W - 16); ty = ys[nr - 1] + rwY[nr - 1] / 2 + 12 + R() * (H - ys[nr - 1] - rwY[nr - 1] / 2 - 18); }
      if (tx > 4 && tx < W - 4 && ty > 4 && ty < H - 4) decor += treeSvg(tx, ty, 4 + R() * 3);
    }

    /* đường */
    var edge = '', fill = '', dash = '', names = '';
    for (i = 0; i < nc; i++) {
      edge += '<path class="m-road-edge" stroke-width="' + (rwX[i] + 6) + '" d="M' + xs[i] + ' -2V' + (H + 2) + '"/>';
      fill += '<path class="m-road" stroke-width="' + rwX[i] + '" d="M' + xs[i] + ' -2V' + (H + 2) + '"/>';
    }
    for (j = 0; j < nr; j++) {
      edge += '<path class="m-road-edge" stroke-width="' + (rwY[j] + 6) + '" d="M-2 ' + ys[j] + 'H' + (W + 2) + '"/>';
      fill += '<path class="m-road" stroke-width="' + rwY[j] + '" d="M-2 ' + ys[j] + 'H' + (W + 2) + '"/>';
    }
    for (i = 0; i < nc; i++) for (j = 0; j < nr - 1; j++) {
      dash += '<path class="m-road-line" stroke-width="1.8" d="M' + xs[i] + ' ' + (ys[j] + rwY[j] / 2 + 8) + 'V' + (ys[j + 1] - rwY[j + 1] / 2 - 8) + '"/>';
    }
    for (j = 0; j < nr; j++) for (i = 0; i < nc - 1; i++) {
      dash += '<path class="m-road-line" stroke-width="1.8" d="M' + (xs[i] + rwX[i] / 2 + 8) + ' ' + ys[j] + 'H' + (xs[i + 1] - rwX[i + 1] / 2 - 8) + '"/>';
    }
    var pool = STREETS.slice();
    for (j = 0; j < nr; j++) {
      var a = 1 + Math.floor(R() * (nc - 3)), nm = pool.splice(Math.floor(R() * pool.length), 1)[0];
      names += '<text class="m-name" x="' + ((xs[a] + xs[a + 1]) / 2).toFixed(0) + '" y="' + ys[j] + '" text-anchor="middle" dy=".35em">' + nm + '</text>';
    }
    for (i = 1; i < nc - 1; i += 2) {
      var b = Math.floor(R() * (nr - 1)), nm2 = pool.splice(Math.floor(R() * pool.length), 1)[0];
      if (nm2) names += '<text class="m-name" transform="translate(' + xs[i] + ' ' + ((ys[b] + ys[b + 1]) / 2).toFixed(0) + ') rotate(-90)" text-anchor="middle" dy=".35em">' + nm2 + '</text>';
    }

    /* khối phố, tòa nhà, công viên */
    var blocks = '', pins = '';
    function special(bx, by, bw, bh, nd, kind) {
      var cx = xs[nd.i], cy = ys[nd.j];
      var left = cx <= bx + bw / 2, top = cy <= by + bh / 2;
      var w = 44, h = 34, x = left ? bx + 7 : bx + bw - 7 - w, y = top ? by + 7 : by + bh - 7 - h;
      var s = '<rect class="m-park" x="' + (bx + 4) + '" y="' + (by + 4) + '" width="' + (bw - 8) + '" height="' + (bh - 8) + '" rx="8" opacity=".55"/>';
      var t;
      for (t = 0; t < 5; t++) {
        var px = bx + 12 + R() * (bw - 24), py = by + 12 + R() * (bh - 24);
        if (px > x - 10 && px < x + w + 10 && py > y - 10 && py < y + h + 10) continue;
        s += treeSvg(px, py, 5 + R() * 3);
      }
      s += '<rect class="m-side" x="' + (x + 4) + '" y="' + (y + 5) + '" width="' + w + '" height="' + h + '" rx="4"/>';
      if (kind === 'shop') {
        s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="4" fill="#ff8a00" stroke="#0d0d12" stroke-width="2"/>';
        for (t = 0; t < 6; t++) s += '<rect x="' + (x + 1 + t * (w - 2) / 6) + '" y="' + (y + 1) + '" width="' + ((w - 2) / 6) + '" height="10" fill="' + (t % 2 ? '#fff' : '#f0137a') + '"/>';
        s += '<rect x="' + (x + w / 2 - 6) + '" y="' + (y + h - 12) + '" width="12" height="11" rx="2" fill="#fff" opacity=".85"/>';
      } else {
        s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="4" fill="#7a4dff" stroke="#0d0d12" stroke-width="2"/>' +
          '<rect class="m-roof" x="' + (x + 4) + '" y="' + (y + 4) + '" width="' + (w - 8) + '" height="' + (h - 8) + '" rx="3"/>' +
          '<rect x="' + (x + w / 2 - 5) + '" y="' + (y + h - 12) + '" width="10" height="11" rx="2" fill="#ffd60a"/>';
      }
      pins += pinSvg(x + w / 2, y + 6, kind === 'shop' ? '#ff8a00' : '#00c569', kind === 'shop' ? '🍜' : '🏠');
      return s;
    }
    var BCOL = ['m-b1', 'm-b2', 'm-b3', 'm-b4', 'm-b5'];
    var PATTERNS = [[2, 2], [3, 2], [2, 3], [3, 3], [2, 1], [1, 2], [3, 1]];
    for (i = 0; i < nc - 1; i++) for (j = 0; j < nr - 1; j++) {
      var bx = xs[i] + rwX[i] / 2 + 5, by = ys[j] + rwY[j] / 2 + 5;
      var bw = xs[i + 1] - rwX[i + 1] / 2 - 5 - bx, bh = ys[j + 1] - rwY[j + 1] / 2 - 5 - by;
      blocks += '<rect class="m-block" x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bh + '" rx="9"/>';
      if (i === sb.bi && j === sb.bj) { blocks += special(bx, by, bw, bh, sNode, 'shop'); continue; }
      if (i === hb.bi && j === hb.bj) { blocks += special(bx, by, bw, bh, hNode, 'home'); continue; }
      if (R() < 0.2) {
        blocks += '<rect class="m-park" x="' + (bx + 5) + '" y="' + (by + 5) + '" width="' + (bw - 10) + '" height="' + (bh - 10) + '" rx="8"/>';
        if (R() < 0.5) blocks += '<ellipse class="m-pond" cx="' + (bx + bw / 2).toFixed(1) + '" cy="' + (by + bh / 2).toFixed(1) + '" rx="' + (bw * 0.2).toFixed(1) + '" ry="' + (bh * 0.15).toFixed(1) + '"/>';
        var nt = 6 + Math.floor(R() * 4);
        for (k = 0; k < nt; k++) blocks += treeSvg(bx + 12 + R() * (bw - 24), by + 12 + R() * (bh - 24), 5 + R() * 3.5);
      } else {
        var pat = PATTERNS[Math.floor(R() * PATTERNS.length)], cw = (bw - 12) / pat[0], ch = (bh - 12) / pat[1];
        for (var cc = 0; cc < pat[0]; cc++) for (var rr = 0; rr < pat[1]; rr++) {
          var ix = 2 + R() * 5, iy = 2 + R() * 5;
          var x0 = bx + 6 + cc * cw + ix, y0 = by + 6 + rr * ch + iy, w0 = cw - 2 * ix, h0 = ch - 2 * iy;
          if (w0 < 8 || h0 < 8) continue;
          blocks += '<rect class="m-side" x="' + (x0 + 4).toFixed(1) + '" y="' + (y0 + 5).toFixed(1) + '" width="' + w0.toFixed(1) + '" height="' + h0.toFixed(1) + '" rx="3"/>' +
            '<rect style="fill:var(--' + BCOL[Math.floor(R() * BCOL.length)] + ')" x="' + x0.toFixed(1) + '" y="' + y0.toFixed(1) + '" width="' + w0.toFixed(1) + '" height="' + h0.toFixed(1) + '" rx="3" stroke="#0d0d12" stroke-opacity=".35" stroke-width="1.2"/>' +
            '<rect class="m-roof" x="' + (x0 + 3).toFixed(1) + '" y="' + (y0 + 3).toFixed(1) + '" width="' + (w0 - 6).toFixed(1) + '" height="' + (h0 - 6).toFixed(1) + '" rx="2"/>';
          if (R() < 0.45) blocks += '<rect x="' + (x0 + w0 * 0.55).toFixed(1) + '" y="' + (y0 + h0 * 0.5).toFixed(1) + '" width="7" height="6" rx="1" fill="#000" opacity=".14"/>';
        }
      }
    }

    /* xe cộ chạy nền */
    var cars = '';
    if (!reduceMotion) {
      var CC = ['#ff3b30', '#ffd60a', '#00b7ff', '#7a4dff', '#ffffff', '#00c569'];
      for (k = 0; k < 6; k++) {
        var horiz = k % 2 === 0, dur = (14 + R() * 14).toFixed(1), col = CC[Math.floor(R() * CC.length)], fwd = R() < 0.5, p;
        if (horiz) {
          var yy = ys[Math.floor(R() * nr)] + (fwd ? 5 : -5);
          p = fwd ? 'M-30 ' + yy + 'H830' : 'M830 ' + yy + 'H-30';
          cars += '<rect x="-7" y="-3.5" width="14" height="7" rx="3" fill="' + col + '" stroke="#0d0d12" stroke-width="1.2"><animateMotion dur="' + dur + 's" begin="-' + (R() * 14).toFixed(1) + 's" repeatCount="indefinite" path="' + p + '"/></rect>';
        } else {
          var xx = xs[Math.floor(R() * nc)] + (fwd ? 5 : -5);
          p = fwd ? 'M' + xx + ' -30V550' : 'M' + xx + ' 550V-30';
          cars += '<rect x="-3.5" y="-7" width="7" height="14" rx="3" fill="' + col + '" stroke="#0d0d12" stroke-width="1.2"><animateMotion dur="' + dur + 's" begin="-' + (R() * 14).toFixed(1) + 's" repeatCount="indefinite" path="' + p + '"/></rect>';
        }
      }
    }

    /* tuyến giao hàng: Dijkstra trên lưới đường, trọng số ngẫu nhiên → mỗi đơn một lộ trình */
    var N = nc * nr, adj = [];
    for (n = 0; n < N; n++) adj.push([]);
    function link(a2, b2, len) { var w = len * (1 + R() * 0.9); adj[a2].push([b2, w]); adj[b2].push([a2, w]); }
    for (j = 0; j < nr; j++) for (i = 0; i < nc; i++) {
      n = j * nc + i;
      if (i < nc - 1) link(n, n + 1, xs[i + 1] - xs[i]);
      if (j < nr - 1) link(n, n + nc, ys[j + 1] - ys[j]);
    }
    var dist = [], prev = [], seen = [];
    for (n = 0; n < N; n++) { dist.push(Infinity); prev.push(-1); seen.push(false); }
    var src = sNode.j * nc + sNode.i, dst = hNode.j * nc + hNode.i;
    dist[src] = 0;
    for (var it = 0; it < N; it++) {
      var u = -1;
      for (n = 0; n < N; n++) if (!seen[n] && (u < 0 || dist[n] < dist[u])) u = n;
      if (u < 0 || dist[u] === Infinity) break;
      seen[u] = true;
      for (var e = 0; e < adj[u].length; e++) {
        var v = adj[u][e][0], wv = dist[u] + adj[u][e][1];
        if (wv < dist[v]) { dist[v] = wv; prev[v] = u; }
      }
    }
    var pts = [], cur = dst;
    while (cur !== -1) { pts.unshift([xs[cur % nc], ys[Math.floor(cur / nc)]]); cur = prev[cur]; }
    var d = roundedPath(pts, 14);

    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Bản đồ giao hàng" font-family="Apple Color Emoji,Segoe UI Emoji,Noto Color Emoji,sans-serif">' +
      '<rect class="m-ground" width="' + W + '" height="' + H + '"/>' + decor + edge + fill + dash + names + blocks + cars +
      '<path id="route-ghost" class="m-route-ghost" stroke-width="5" d="' + d + '"/>' +
      '<path id="route" class="m-route" stroke-width="6" d="' + d + '"/>' + pins +
      '<g id="veh" transform="translate(' + pts[0][0] + ' ' + pts[0][1] + ')" style="opacity:0"><circle class="m-pulse" r="16" fill="#f0137a" opacity=".5"/>' +
      '<circle r="15.5" fill="#fff" stroke="#0d0d12" stroke-width="2.6"/><text class="m-bob" y="6.5" font-size="19" text-anchor="middle">🛵</text></g></svg>';
    return { svg: svg, d: d, pts: pts };
  }

  /* ==========================================================================
     14. TRANG THEO DÕI ĐƠN HÀNG
     ========================================================================== */
  var BAN = ['', 'Đang chờ quán xác nhận đơn hàng…', 'Quán đang chuẩn bị và đóng gói món cho bạn…', 'Shipper đang trên đường tới Nhà mình!', 'Đã giao hàng thành công. Chúc bạn ngon miệng!'];
  var STEP_META = [null,
    { ic: 'clip', sub: function (o) { return 'Mã đơn hàng: ' + o.id; } },
    { ic: 'store', sub: function () { return 'Quán đang chuẩn bị món'; } },
    { ic: 'truck', sub: function () { return 'Shipper đang tới Nhà mình'; } },
    { ic: 'okc', sub: function () { return 'Chúc bạn ngon miệng! 🎉'; } }];

  function stepsHtml(o, now) {
    var st = stageOf(o, now);
    return [1, 2, 3, 4].map(function (k) {
      var cls = 'step' + ((k < st || st === 4) ? ' done' : '') + ((k === st && st !== 4) ? ' now' : '') + (k === 4 ? ' final' : '');
      var meta = STEP_META[k];
      var at = k <= st ? '<small>' + clock(o.createdAt + STAGE_AT[k - 1] * o.total) + '</small>' : '';
      return '<div class="' + cls + '"><span class="ic">' + ic(meta.ic) + '</span><div class="tx"><b>' + STAGE_NAME[k] + '</b><small>' + esc(meta.sub(o)) + '</small>' + at + '</div></div>';
    }).join('');
  }
  function viewTrack(id) {
    var o = findOrder(id), now = Date.now(), st = stageOf(o, now), done = st === 4;
    var city = buildCity(hashStr(o.id));
    return '<section class="page">' + pghead('Theo dõi đơn hàng', '') + '<div class="track"><div class="left"><div class="map-wrap">' + city.svg +
      '<div class="map-eta' + (done ? ' done' : '') + '" id="t-eta"><small id="t-eta-l">' + (done ? 'Hoàn tất' : 'Giao tới nhà sau') + '</small><b id="t-eta-v">' + (done ? 'Đã giao' : mmss(o.createdAt + o.total - now)) + '</b></div>' +
      '<div class="map-ban">' + ic('truck') + '<span id="t-ban">' + BAN[st] + '</span></div></div></div>' +
      '<div class="right stack"><div><span class="code-badge">' + ic('hash') + '<span>' + esc(o.id) + '</span></span></div>' +
      '<div class="success" id="t-success"' + (done ? '' : ' hidden') + '>' + ic('okc') + '<span>Đã giao hàng thành công!</span></div>' +
      '<div class="box"><div class="steps" id="t-steps">' + stepsHtml(o, now) + '</div></div>' +
      '<div class="box"><h2>' + ic('bag') + 'Đơn hàng của bạn</h2>' + o.items.map(liRow).join('') +
      '<div class="total-line" style="margin-top:.6rem"><span>' + ic('pin', '') + ' Giao tới: <b>Nhà mình</b></span></div>' +
      '<div class="total-line"><span>Thanh toán: <b>' + esc(payOf(o.pay).name) + '</b></span></div>' +
      '<div class="grand" style="margin-top:.6rem"><span>Tổng cộng</span><span class="v">' + money(o.sum) + '</span></div></div>' +
      '<div class="actions"><button type="button" class="btn btn-violet" id="t-share" data-act="o-share" data-id="' + esc(o.id) + '"' + (done ? '' : ' hidden') + '>' + ic('share') + '<span>Chia sẻ</span></button>' +
      '<button type="button" class="btn btn-yellow" data-act="o-copy" data-id="' + esc(o.id) + '">' + ic('copy') + '<span>Sao chép đơn hàng</span></button>' +
      '<button type="button" class="btn" data-act="o-rebuy" data-id="' + esc(o.id) + '">' + ic('refresh') + '<span>Mua lại</span></button></div></div></div></section>';
  }

  var tk = { o: null, len: 0, stage: 0, raf: 0, iv: 0, route: null, veh: null };
  function trackProgress(o, now) {
    var f = (now - o.createdAt) / o.total;
    if (f <= STAGE_AT[2]) return 0;
    return clamp((f - STAGE_AT[2]) / (1 - STAGE_AT[2]), 0, 1);
  }
  function placeVehicle() {
    var o = tk.o;
    if (!o || !tk.route || !tk.veh) return;
    var now = Date.now(), st = stageOf(o, now), p = trackProgress(o, now), L = tk.len;
    var pt = tk.route.getPointAtLength(L * p);
    tk.veh.setAttribute('transform', 'translate(' + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1) + ')');
    tk.veh.style.opacity = st === 1 ? '0' : '1';
    tk.route.style.opacity = p > 0 ? '1' : '0';
    tk.route.style.strokeDasharray = (L * p).toFixed(1) + ' ' + (L + 4).toFixed(1);
  }
  function updateTrack() {
    var o = tk.o;
    if (!o) return;
    var now = Date.now(), st = stageOf(o, now);
    var ev = $('#t-eta-v'), el = $('#t-eta-l'), eta = $('#t-eta');
    if (st === 4) {
      if (eta) eta.classList.add('done');
      if (ev) ev.textContent = 'Đã giao';
      if (el) el.textContent = 'Hoàn tất';
    } else if (ev) ev.textContent = mmss(o.createdAt + o.total - now);
    if (st !== tk.stage) {
      var first = tk.stage === 0;
      tk.stage = st;
      var steps = $('#t-steps'); if (steps) steps.innerHTML = stepsHtml(o, now);
      var ban = $('#t-ban'); if (ban) ban.textContent = BAN[st];
      var suc = $('#t-success'); if (suc) suc.hidden = st !== 4;
      var sh = $('#t-share'); if (sh) sh.hidden = st !== 4;
      placeVehicle();
      if (st === 4 && !first) confetti();
    }
  }
  function startTrack(o) {
    stopTrack();
    var route = $('#route'), veh = $('#veh');
    if (!o || !route || !veh) return;
    tk.o = o; tk.route = route; tk.veh = veh; tk.stage = 0;
    try { tk.len = route.getTotalLength(); } catch (e) { tk.len = 1; }
    if (!(tk.len > 0)) tk.len = 1;
    var loop = function () { placeVehicle(); tk.raf = requestAnimationFrame(loop); };
    tk.raf = requestAnimationFrame(loop);
    tk.iv = setInterval(updateTrack, 250);
    updateTrack();
  }
  function stopTrack() {
    if (tk.raf) cancelAnimationFrame(tk.raf);
    if (tk.iv) clearInterval(tk.iv);
    tk.raf = 0; tk.iv = 0; tk.o = null; tk.route = null; tk.veh = null; tk.stage = 0;
  }

  /* ==========================================================================
     15. CHIA SẺ ĐƠN HÀNG (kèm hình ảnh món ăn + đầy đủ thông tin)
     ========================================================================== */
  function loadImage(src) {
    return new Promise(function (res, rej) {
      var im = new Image();
      im.onload = function () { res(im); };
      im.onerror = function () { rej(new Error('img')); };
      im.src = src;
    });
  }
  function canvasImage(d) {
    var tries = [];
    if (imgURL[d.id]) tries.push(function () { return loadImage(imgURL[d.id]); });
    if (d.img && typeof fetch === 'function') {
      tries.push(function () {
        return fetch(d.img, { mode: 'cors' }).then(function (r) { if (!r.ok) throw new Error('http'); return r.blob(); })
          .then(function (b) { return loadImage(URL.createObjectURL(b)); });
      });
    }
    tries.push(function () { return loadImage(dishArt(d)); });
    return tries.reduce(function (p, f) { return p.catch(f); }, Promise.reject(new Error('start')));
  }
  function rrPath(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function fitText(ctx, text, maxW) {
    var t = String(text);
    if (ctx.measureText(t).width <= maxW) return t;
    while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
    return t + '…';
  }
  function paintShare(ctx, W, H, img, o) {
    var ff = (window.getComputedStyle(document.body).fontFamily || 'sans-serif');
    var now = Date.now(), done = isDone(o, now), st = stageOf(o, now);
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#ff3d8b'); g.addColorStop(0.55, '#ff8a00'); g.addColorStop(1, '#7a4dff');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.13)';
    for (var dx = 20; dx < W; dx += 44) for (var dy = 20; dy < H; dy += 44) { ctx.beginPath(); ctx.arc(dx, dy, 2.6, 0, 6.3); ctx.fill(); }
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#fff'; ctx.font = '900 56px ' + ff; ctx.fillText('🍔 Ăn Uống Thỏa Thích', W / 2, 92);
    ctx.font = '700 28px ' + ff; ctx.fillText('Dopamine Sites', W / 2, 136);

    var cx = 44, cy = 170, cw = W - 88, ch = H - cy - 96;
    ctx.fillStyle = '#0d0d12'; rrPath(ctx, cx + 10, cy + 12, cw, ch, 44); ctx.fill();
    ctx.fillStyle = '#fff'; rrPath(ctx, cx, cy, cw, ch, 44); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = '#0d0d12'; ctx.stroke();

    var x = cx + 44, iw = cw - 88, y = cy + 44, right = x + iw;
    ctx.save(); rrPath(ctx, x, y, iw, 470, 34); ctx.clip();
    var sc = Math.max(iw / img.width, 470 / img.height), w2 = img.width * sc, h2 = img.height * sc;
    ctx.drawImage(img, x + (iw - w2) / 2, y + (470 - h2) / 2, w2, h2); ctx.restore();
    ctx.lineWidth = 6; ctx.strokeStyle = '#0d0d12'; rrPath(ctx, x, y, iw, 470, 34); ctx.stroke();
    y += 470 + 44;

    var label = done ? '✓ Đã giao hàng thành công' : '🛵 ' + STAGE_NAME[st];
    ctx.font = '800 32px ' + ff; ctx.textAlign = 'left';
    var tw = ctx.measureText(label).width + 56;
    ctx.fillStyle = done ? '#00c569' : '#ff8a00'; rrPath(ctx, x, y, tw, 60, 30); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#0d0d12'; ctx.stroke();
    ctx.fillStyle = '#06150d'; ctx.textBaseline = 'middle'; ctx.fillText(label, x + 28, y + 31);
    ctx.textBaseline = 'alphabetic'; y += 60 + 50;

    ctx.fillStyle = '#5b5b70'; ctx.font = '700 26px ' + ff; ctx.fillText('Mã đơn hàng', x, y); y += 58;
    ctx.fillStyle = '#0d0d12'; ctx.font = '900 56px ' + ff; ctx.fillText(o.id, x, y); y += 50;
    ctx.fillStyle = '#5b5b70'; ctx.font = '600 27px ' + ff;
    ctx.fillText('Thời gian đặt: ' + whenText(o.createdAt), x, y); y += 40;
    ctx.fillText('Địa chỉ giao hàng: Nhà mình', x, y); y += 40;
    ctx.fillText('Thanh toán: ' + payOf(o.pay).name, x, y); y += 36;

    function divider() {
      ctx.save(); ctx.strokeStyle = 'rgba(13,13,18,.3)'; ctx.lineWidth = 3; ctx.setLineDash([10, 10]);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(right, y); ctx.stroke(); ctx.restore(); y += 40;
    }
    divider();
    var shown = o.items.slice(0, 6);
    shown.forEach(function (it) {
      var dd = dishOf(it), price = money(it.unit * it.qty);
      ctx.font = '800 33px ' + ff; ctx.fillStyle = '#f0137a'; ctx.textAlign = 'right'; ctx.fillText(price, right, y);
      var pw = ctx.measureText(price).width;
      ctx.fillStyle = '#0d0d12'; ctx.textAlign = 'left'; ctx.fillText(fitText(ctx, dd.name + ' x' + it.qty, iw - pw - 24), x, y);
      var ot = optText(it);
      if (ot) { y += 36; ctx.font = '600 24px ' + ff; ctx.fillStyle = '#5b5b70'; ctx.fillText(fitText(ctx, ot, iw), x, y); }
      y += 52;
    });
    if (o.items.length > shown.length) {
      ctx.font = '700 26px ' + ff; ctx.fillStyle = '#5b5b70'; ctx.fillText('+ ' + (o.items.length - shown.length) + ' món khác', x, y); y += 46;
    }
    divider();
    ctx.font = '900 38px ' + ff; ctx.fillStyle = '#0d0d12'; ctx.textAlign = 'left'; ctx.fillText('Tổng cộng', x, y + 6);
    ctx.fillStyle = '#f0137a'; ctx.font = '900 52px ' + ff; ctx.textAlign = 'right'; ctx.fillText(money(o.sum), right, y + 6);
    y += 40;
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = '800 30px ' + ff;
    ctx.fillText('Cảm ơn bạn đã đặt món! 🎉', W / 2, cy + (H - cy - 96) + 62);
    return y;
  }
  function makeShareImage(o) {
    return canvasImage(dishOf(o.items[0])).then(function (img) {
      var W = 1080;
      var probe = document.createElement('canvas'); probe.width = 10; probe.height = 10;
      var endY = paintShare(probe.getContext('2d'), W, 4000, img, o);
      var H = Math.round(endY + 150);
      var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      paintShare(cv.getContext('2d'), W, H, img, o);
      return new Promise(function (res, rej) {
        cv.toBlob(function (b) { b ? res(b) : rej(new Error('blob')); }, 'image/png');
      });
    });
  }
  function shareOrder(o) {
    var text = orderText(o), title = '🍔 Đơn hàng ' + o.id + ' — Ăn Uống Thỏa Thích';
    toast('Đang chuẩn bị hình ảnh để chia sẻ…');
    return makeShareImage(o).catch(function () { return null; }).then(function (blob) {
      var file = null;
      try { if (blob) file = new File([blob], 'don-hang-' + o.id + '.png', { type: 'image/png' }); } catch (e) { file = null; }
      if (navigator.share) {
        var data = { title: title, text: text };
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) data.files = [file];
        return navigator.share(data).catch(function (e) {
          if (e && e.name === 'AbortError') return;
          shareFallback(o, text, blob);
        });
      }
      shareFallback(o, text, blob);
    });
  }
  var shareState = { text: '', url: '' };
  function shareFallback(o, text, blob) {
    var url = blob ? URL.createObjectURL(blob) : '';
    shareState.text = text; shareState.url = url;
    openModal('<button type="button" class="icon-btn x" data-act="close" aria-label="Đóng">' + ic('x') + '</button>' +
      '<h2>' + ic('share', '') + ' Chia sẻ đơn hàng</h2>' +
      (url ? '<div class="roll-stage"><img src="' + url + '" alt="Hình ảnh đơn hàng" style="width:100%;border-radius:1rem;border:2px solid var(--line)"></div>' : '') +
      '<div class="actions"><button type="button" class="btn btn-violet" data-act="sh-copy">' + ic('copy') + '<span>Sao chép nội dung</span></button>' +
      (url ? '<a class="btn btn-yellow" href="' + url + '" download="don-hang-' + esc(o.id) + '.png">' + ic('download') + '<span>Lưu hình ảnh</span></a>' : '') + '</div>',
      function () { if (url) { try { URL.revokeObjectURL(url); } catch (e) { /* bỏ qua */ } } });
  }

  /* ==========================================================================
     16. CHỌN NGẪU NHIÊN MÓN ĂN
     ========================================================================== */
  var roll = { timer: 0, last: '', cur: null };
  function stopRoll() { if (roll.timer) clearTimeout(roll.timer); roll.timer = 0; }
  function rollCard(d, cls) {
    return '<div class="roll-card ' + cls + '"><div class="pic">' + imgTag(d) + '</div><div class="nm">' + esc(d.name) + '</div>' +
      '<div class="row">' + rateHtml(d.rating) + '<span class="price">' + money(d.price) + '</span></div></div>';
  }
  function startRoll() {
    stopRoll();
    var stage = $('#roll-stage'), again = $('#roll-again'), open = $('#roll-open');
    if (!stage) return;
    var finals = DISHES.filter(function (d) { return d.id !== roll.last; });
    var fin = pick(finals.length ? finals : DISHES), steps = reduceMotion ? 0 : 14, i = 0;
    if (again) again.classList.add('is-off'); if (open) open.classList.add('is-off');
    function next() {
      if (!$('#roll-stage')) return;
      if (i >= steps) {
        stage.innerHTML = rollCard(fin, 'landed');
        roll.last = fin.id; roll.cur = fin;
        if (again) { again.classList.remove('is-off'); again.firstElementChild.classList.remove('dice-spin'); }
        if (open) open.classList.remove('is-off');
        return;
      }
      stage.innerHTML = rollCard(pick(DISHES), 'spinning');
      i++;
      roll.timer = setTimeout(next, 50 + i * i * 1.2);
    }
    if (again && again.firstElementChild) again.firstElementChild.classList.add('dice-spin');
    next();
  }
  function openRandom() {
    openModal('<button type="button" class="icon-btn x" data-act="close" aria-label="Đóng">' + ic('x') + '</button>' +
      '<h2>🎲 Chọn ngẫu nhiên món ăn</h2><div class="roll-stage" id="roll-stage"></div>' +
      '<div class="actions"><button type="button" class="btn btn-pink" id="roll-again" data-act="rand-again">' + ic('dice') + '<span>Chọn lại</span></button>' +
      '<button type="button" class="btn btn-yellow" id="roll-open" data-act="rand-open">' + ic('chevR') + '<span>Xem món này</span></button></div>');
    startRoll();
  }

  /* ==========================================================================
     17. ĐIỀU HƯỚNG
     ========================================================================== */
  var navStack = [], scrollMem = {};
  function safeDecode(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }
  function parseRoute() {
    var h = location.hash || '#/';
    var parts = h.replace(/^#\/?/, '').split('/');
    return { name: parts[0] || 'home', arg: parts[1] ? safeDecode(parts[1]) : '', hash: h };
  }
  function parentOf(r) { return r.name === 'checkout' ? '#/cart' : (r.name === 'track' ? '#/orders' : '#/'); }
  function go(hash) {
    if ((location.hash || '#/') === hash) { render(); return; }
    location.hash = hash;
  }
  function replaceTo(hash) {
    ui.replacing = true;
    location.replace(location.href.split('#')[0] + hash);
  }
  function goBack() {
    if (navStack.length > 1) { history.back(); return; }
    go(parentOf(parseRoute()));
  }
  function onHash() {
    var h = location.hash || '#/', top = navStack[navStack.length - 1];
    if (top) scrollMem[top] = window.pageYOffset;
    if (ui.replacing) { ui.replacing = false; navStack[navStack.length - 1] = h; ui.nav = 'replace'; }
    else if (navStack.length >= 2 && navStack[navStack.length - 2] === h) { navStack.pop(); ui.nav = 'back'; }
    else if (top === h) ui.nav = 'same';
    else { navStack.push(h); ui.nav = 'forward'; }
    if (navStack.length > 60) navStack.shift();
    ui.open = {}; ui.still = false;
    render();
    window.scrollTo(0, ui.nav === 'back' ? (scrollMem[h] || 0) : 0);
  }

  function render() {
    stopTrack(); stopRoll();
    var r = parseRoute(), html = '';
    try {
      if (r.name === 'dish' && !DISH_BY_ID[r.arg]) { replaceTo('#/'); return; }
      if (r.name === 'cat' && !CATS[r.arg]) { replaceTo('#/'); return; }
      if (r.name === 'checkout' && (!S.checkout || !S.checkout.items.length)) { replaceTo('#/cart'); return; }
      if (r.name === 'track' && !findOrder(r.arg)) { replaceTo('#/orders'); return; }
      switch (r.name) {
        case 'recent': html = viewRecent(); break;
        case 'orders': html = viewOrders(); break;
        case 'cat': html = viewCat(r.arg); break;
        case 'dish': html = viewDish(r.arg); break;
        case 'cart': html = viewCart(); break;
        case 'checkout': html = viewCheckout(); break;
        case 'track': html = viewTrack(r.arg); break;
        default: html = viewHome();
      }
    } catch (e) { html = viewCrash(e); }
    appEl.innerHTML = html;
    ui.still = false;
    syncBadges(false);
    if (r.name === 'home') renderVisit();
    if (r.name === 'orders') ui.ordSig = ordersSig();
    if (r.name === 'track') startTrack(findOrder(r.arg));
  }
  function rerender() {
    var y = window.pageYOffset;
    ui.still = true; render();
    window.scrollTo(0, y);
  }
  function ordersSig() {
    var now = Date.now();
    return S.orders.map(function (o) { return o.id + ':' + stageOf(o, now); }).join(',') + '|' + S.drafts.length;
  }
  function refreshLists() {
    var r = parseRoute();
    if (r.name === 'home') updateHomeList();
    else if (r.name === 'cat') { var g = $('#cat-grid'); if (g) g.innerHTML = gridInner(sortedDishes(DISHES.filter(function (d) { return d.cat === r.arg; }))); }
  }
  function markActive(el) {
    var grp = el.closest('[role="radiogroup"]') || el.parentNode;
    $$('.opt', grp).forEach(function (b) { var on = b === el; b.classList.toggle('active', on); b.setAttribute('aria-checked', String(on)); });
  }
  function cloneLines(lines) {
    return lines.map(function (l) { return { key: l.key, id: l.id, spices: l.spices.slice(), sides: l.sides.slice(), qty: l.qty, sel: true }; });
  }
  function copyLink() {
    copyText(siteUrl()).then(function () { toast('Đã sao chép link'); }).catch(function () { toast('Không sao chép được link', 'warn'); });
  }

  /* ==========================================================================
     18. XỬ LÝ NÚT BẤM
     ========================================================================== */
  var ACT = {
    go: function (el) { go(el.dataset.go); },
    back: function () { goBack(); },
    reload: function () { location.reload(); },
    open: function (el) { go('#/dish/' + encodeURIComponent(el.dataset.id)); },

    panel: function (el) {
      var id = el.dataset.p, open = !ui.open[id];
      ui.open = {}; if (open) ui.open[id] = true;
      $$('.toolbar .tbtn').forEach(function (b) { b.setAttribute('aria-expanded', String(!!ui.open[b.dataset.p])); });
      $$('.collapse[id^="p-"]').forEach(function (c) { c.classList.toggle('open', !!ui.open[c.id.slice(2)]); });
    },
    theme: function (el) { S.settings.theme = el.dataset.v; applyTheme(); save(); markActive(el); },
    font: function (el) {
      var f = FONTS.filter(function (x) { return x.id === el.dataset.v; })[0];
      if (!f) return;
      S.settings.font = f.id; S.settings.fontCss = f.css; applyFont(); save(); markActive(el);
    },
    size: function (el) {
      var v = parseInt(el.dataset.v, 10);
      S.settings.size = v === 0 ? SIZE_DEFAULT : clamp(S.settings.size + v, 0, SIZES.length - 1);
      applySize(); save();
      var val = $('#size-val'); if (val) val.textContent = Math.round(SIZES[S.settings.size] * 100) + '%';
    },
    sort: function (el) {
      S.sort = S.sort === el.dataset.v ? '' : el.dataset.v;
      save();
      $$('.opt[data-act="sort"]').forEach(function (b) { var on = b.dataset.v === S.sort; b.classList.toggle('active', on); b.setAttribute('aria-checked', String(on)); });
      refreshLists();
    },
    'qr-toggle': function (el) {
      ui.qrOpen = !ui.qrOpen;
      el.setAttribute('aria-expanded', String(ui.qrOpen));
      var box = $('#qr-box'), col = $('#qr-collapse');
      if (ui.qrOpen && box && !box.innerHTML) box.innerHTML = qrHtml();
      if (col) col.classList.toggle('open', ui.qrOpen);
    },
    'share-site': function () {
      var data = { title: '🍔 Ăn Uống Thỏa Thích | Dopamine Sites', text: 'Cùng đặt món ăn giả lập vui nhộn nè!', url: siteUrl() };
      if (navigator.share) navigator.share(data).catch(function (e) { if (!e || e.name !== 'AbortError') copyLink(); });
      else copyLink();
    },
    'copy-link': function () { copyLink(); },
    'clear-q': function () {
      ui.q = ''; var q = $('#q'); if (q) { q.value = ''; q.focus(); }
      updateHomeList();
    },

    random: function () { openRandom(); },
    'rand-again': function (el) { if (!el.classList.contains('is-off')) startRoll(); },
    'rand-open': function (el) {
      if (el.classList.contains('is-off') || !roll.cur) return;
      var id = roll.cur.id; closeModal(true); go('#/dish/' + encodeURIComponent(id));
    },
    close: function () { closeModal(); },
    'modal-bg': function () { closeModal(); },
    'sh-copy': function () {
      copyText(shareState.text).then(function () { toast('Đã sao chép nội dung đơn hàng'); }).catch(function () { toast('Không sao chép được', 'warn'); });
    },

    opt: function (el) {
      var det = ui.detail; if (!det) return;
      var arr = el.dataset.kind === 'spice' ? det.spices : det.sides, name = el.dataset.name;
      if (!name) arr.length = 0;
      else { var ix = arr.indexOf(name); if (ix >= 0) arr.splice(ix, 1); else arr.push(name); }
      updateDetail();
    },
    qty: function (el) { ui.detail.qty = clamp(ui.detail.qty + parseInt(el.dataset.v, 10), 1, 99); updateDetail(); },
    thumb: function (el) { ui.detail.img = parseInt(el.dataset.i, 10) || 0; updateDetail(); },
    add: function () {
      var det = ui.detail, d = DISH_BY_ID[det.id];
      addToCart(det.id, det.spices.slice(), det.sides.slice(), det.qty);
      toast('Đã thêm ' + det.qty + ' “' + d.name + '” vào giỏ hàng');
    },
    buy: function () {
      var det = ui.detail;
      S.checkout = { items: [{ key: lineKey(det.id, det.spices, det.sides), id: det.id, spices: det.spices.slice(), sides: det.sides.slice(), qty: det.qty, sel: true }], from: 'buy', draftId: '' };
      saveNow(); go('#/checkout');
    },

    'c-sel': function (el) {
      var l = S.cart.filter(function (x) { return x.key === el.dataset.key; })[0];
      if (l) { l.sel = !l.sel; save(); rerender(); }
    },
    'c-all': function () {
      var allOn = S.cart.every(function (l) { return l.sel; });
      S.cart.forEach(function (l) { l.sel = !allOn; });
      save(); rerender();
    },
    'c-qty': function (el) {
      var l = S.cart.filter(function (x) { return x.key === el.dataset.key; })[0];
      if (l) { l.qty = clamp(l.qty + parseInt(el.dataset.v, 10), 1, 99); save(); rerender(); }
    },
    'c-del': function (el) {
      S.cart = S.cart.filter(function (x) { return x.key !== el.dataset.key; });
      save(); rerender(); toast('Đã xóa món khỏi giỏ hàng');
    },
    'c-buy': function () {
      var sel = cartSelected();
      if (!sel.length) {
        var w = $('#cart-warn'), bar = $('#cart-bar');
        if (w) { w.hidden = true; void w.offsetWidth; w.hidden = false; clearTimeout(ui.warnT); ui.warnT = setTimeout(function () { var w2 = $('#cart-warn'); if (w2) w2.hidden = true; }, 3800); }
        if (bar) { bar.classList.remove('shake'); void bar.offsetWidth; bar.classList.add('shake'); }
        return;
      }
      S.checkout = { items: cloneLines(sel), from: 'cart', draftId: '' };
      saveNow(); go('#/checkout');
    },

    pay: function (el) { S.pay = el.dataset.v; save(); markActive(el); },
    place: function () {
      var co = S.checkout;
      if (!co || !co.items.length) { go('#/cart'); return; }
      var code = newOrderCode();
      while (findOrder(code)) code = newOrderCode();
      var o = {
        id: code, createdAt: Date.now(), total: randInt(120, 240) * 1000, pay: S.pay, sum: sumLines(co.items), notified: false,
        items: co.items.map(function (it) { return { id: it.id, name: DISH_BY_ID[it.id].name, spices: it.spices.slice(), sides: it.sides.slice(), qty: it.qty, unit: unitPrice(it) }; })
      };
      S.orders.unshift(o);
      if (co.from === 'cart') { var keys = co.items.map(function (i) { return i.key; }); S.cart = S.cart.filter(function (l) { return keys.indexOf(l.key) < 0; }); }
      if (co.from === 'draft' && co.draftId) S.drafts = S.drafts.filter(function (d) { return d.id !== co.draftId; });
      S.checkout = null; saveNow();
      toast('Đặt hàng thành công! Mã đơn ' + o.id);
      replaceTo('#/track/' + encodeURIComponent(o.id));
    },
    'draft-save': function () {
      var co = S.checkout; if (!co) return;
      S.drafts = S.drafts.filter(function (d) { return d.id !== co.draftId; });
      S.drafts.unshift({ id: uid('d'), t: Date.now(), items: cloneLines(co.items) });
      S.checkout = null; ui.tab = 'draft'; saveNow();
      toast('Đã lưu vào Đơn nháp');
      replaceTo('#/orders');
    },

    tab: function (el) {
      ui.tab = el.dataset.v;
      var t = $('#o-tabs'), l = $('#orders-list');
      if (t) t.innerHTML = tabsHtml();
      if (l) l.innerHTML = ordersListHtml();
    },
    'o-view': function (el) { go('#/track/' + encodeURIComponent(el.dataset.id)); },
    'o-copy': function (el) {
      var o = findOrder(el.dataset.id); if (!o) return;
      copyText(orderText(o)).then(function () { toast('Đã sao chép đơn hàng ' + o.id); }).catch(function () { toast('Không sao chép được', 'warn'); });
    },
    'o-share': function (el) { var o = findOrder(el.dataset.id); if (o) shareOrder(o); },
    'o-rebuy': function (el) {
      var o = findOrder(el.dataset.id); if (!o) return;
      var n = 0;
      o.items.forEach(function (it) {
        if (!DISH_BY_ID[it.id]) return;
        addToCart(it.id, (it.spices || []).slice(), (it.sides || []).slice(), it.qty); n++;
      });
      if (n) { toast('Đã thêm lại ' + n + ' món vào giỏ hàng'); go('#/cart'); } else toast('Món này không còn trong thực đơn', 'warn');
    },
    'd-resume': function (el) {
      var dr = S.drafts.filter(function (d) { return d.id === el.dataset.id; })[0]; if (!dr) return;
      S.checkout = { items: cloneLines(dr.items), from: 'draft', draftId: dr.id }; saveNow(); go('#/checkout');
    },
    'd-del': function (el) {
      S.drafts = S.drafts.filter(function (d) { return d.id !== el.dataset.id; }); save();
      var t = $('#o-tabs'), l = $('#orders-list');
      if (t) t.innerHTML = tabsHtml();
      if (l) l.innerHTML = ordersListHtml();
      toast('Đã xóa đơn nháp');
    }
  };

  function onClick(e) {
    var el = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el) return;
    var act = el.dataset.act;
    if (act === 'modal-bg' && e.target !== el) return;
    var fn = ACT[act];
    if (!fn) return;
    try { fn(el, e); } catch (err) { try { console.error(err); } catch (x) { /* bỏ qua */ } }
  }

  /* ==========================================================================
     19. NHỊP 1 GIÂY: cập nhật đơn hàng tự động (đếm ngược, đổi trạng thái)
     ========================================================================== */
  function tick() {
    var now = Date.now(), changed = false, r = parseRoute();
    S.orders.forEach(function (o) {
      if (!o.notified && isDone(o, now)) {
        o.notified = true; changed = true;
        if (now - (o.createdAt + o.total) < 6000) toast('Đơn ' + o.id + ' đã giao hàng thành công! 🎉');
      }
    });
    if (changed) save();
    if (r.name === 'orders') {
      var sig = ordersSig();
      if (sig !== ui.ordSig) {
        ui.ordSig = sig;
        var t = $('#o-tabs'), l = $('#orders-list');
        if (t) t.innerHTML = tabsHtml();
        if (l) { ui.still = true; l.innerHTML = ordersListHtml(); ui.still = false; }
      } else {
        $$('[data-eta]').forEach(function (b) {
          var o = findOrder(b.dataset.eta);
          if (o) b.textContent = mmss(o.createdAt + o.total - now);
        });
      }
    }
  }

  /* ==========================================================================
     20. KHỞI ĐỘNG
     ========================================================================== */
  function buildBg() {
    var el = $('#bg-emojis');
    if (!el) return;
    var em = ['🍜', '🍚', '🍔', '🍕', '🍟', '🥤', '🍰', '🍣', '🌮', '🍩', '🥗', '🍢', '🧋', '🍡'];
    var n = window.innerWidth < 600 ? 10 : 18, h = '';
    for (var i = 0; i < n; i++) {
      h += '<span style="--x:' + randInt(0, 96) + '%;--y:' + randInt(0, 92) + '%;--s:' + (1.6 + Math.random() * 2.2).toFixed(2) + 'rem;--d:' + randInt(9, 18) + 's;--dl:-' + randInt(0, 12) + 's">' + em[i % em.length] + '</span>';
    }
    el.innerHTML = h;
  }
  function registerSW() {
    if (!('serviceWorker' in navigator) || location.protocol.indexOf('http') !== 0) return;
    try { navigator.serviceWorker.register(SELF_SRC).catch(function () { /* không bắt buộc */ }); } catch (e) { /* bỏ qua */ }
  }
  var lastSync = 0;
  function syncVisitThrottled(force) {
    var now = Date.now();
    if (!force && now - lastSync < 15000) return;
    lastSync = now; syncVisit();
  }

  function boot() {
    syncVisitThrottled(true);   // gửi yêu cầu đếm lượt truy cập NGAY, chạy song song với việc vẽ trang
    applyTheme(); applyFont(); applySize();
    buildBg();
    navStack = [location.hash || '#/']; ui.nav = 'init';
    window.addEventListener('hashchange', onHash);
    appEl.addEventListener('click', onClick);
    $('#modal-root').addEventListener('click', onClick);
    appEl.addEventListener('input', function (e) {
      if (e.target && e.target.id === 'q') { ui.q = e.target.value; updateHomeList(); }
    });
    appEl.addEventListener('keydown', function (e) {
      if (e.target && e.target.id === 'q' && e.key === 'Enter') e.target.blur();
    });
    document.addEventListener('pointerdown', ripple, { passive: true });
    document.addEventListener('keydown', function (e) {
      var back = $('.modal-back');
      if (!back) return;
      if (e.key === 'Escape') { closeModal(); return; }
      if (e.key === 'Tab') {
        var f = $$('.modal button:not([disabled]), .modal a[href]');
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    window.addEventListener('offline', function () { toast('Đang ngoại tuyến — web vẫn chạy bình thường 100%', 'warn'); });
    window.addEventListener('online', function () { toast('Đã có mạng trở lại'); syncVisitThrottled(true); cacheImagesOnline(); });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') syncVisitThrottled(false); });
    window.addEventListener('storage', function (e) {
      if (e.key === KEY && e.newValue) { try { S = normalizeState(JSON.parse(e.newValue)); syncBadges(false); } catch (x) { /* bỏ qua */ } }
    });
    setInterval(tick, 1000);
    setInterval(function () { if (!document.hidden && parseRoute().name === 'home') syncVisitThrottled(false); }, 30000);

    var started = false;
    function start() {
      if (started) return; started = true;
      render();
      registerSW();
      cacheImagesOnline();
    }
    Promise.race([warmImages(), sleep(250)]).then(start, start);
  }

  boot();
})();
