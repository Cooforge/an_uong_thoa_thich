/* ============================================================================
   🍔 Ăn Uống Thỏa Thích | Dopamine Sites  —  script.js
   ----------------------------------------------------------------------------
   ► BƯỚC DUY NHẤT BẠN CẦN LÀM: dán đường link Google Apps Script vào dòng dưới.
     (Lấy ở Apps Script → Triển khai → URL ứng dụng web, kết thúc bằng /exec)
     Để trống / giữ nguyên chữ DÁN... thì web vẫn chạy bình thường, chỉ đếm lượt
     truy cập ngay trong trình duyệt này.
   ============================================================================ */
const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzoPzgSz_TrGoAI9_GLlwC_W-F3B0ovyAL4acsb19cAE9X8FM2rEqPkwLZ00g4Fl5SD/exec';

/* ----------------------------------------------------------------------------
   ➕ MUỐN THÊM MÓN ĂN MỚI?  Tìm danh sách DISHES bên dưới, copy 1 khối { ... },
   dán thêm vào cuối danh sách rồi sửa: id (không trùng), cat (mã nhóm trong CATS:
   noodle, rice, bread, bun, salad, seafood, hotpot, snack, region, dessert, other),
   name, price, rating, img (link ảnh — để '' nếu
   muốn dùng ảnh minh họa tự động), spices (Gia vị), sides (Ăn kèm),
   sizes (Kích thước — ghi sizes: DISH_SIZES để món có 3 cỡ Nhỏ/Vừa/Lớn, bỏ dòng này nếu món không có cỡ),
   sold (số lượt đánh giá, hiện cạnh ngôi sao dạng 5,2K+ — ví dụ sold: 5200).
   Mọi thứ khác (tìm kiếm, sắp xếp, giỏ hàng…) tự cập nhật theo.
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
    var CACHE = 'aut-cache-v2';
    var CORE = ['./', 'index.html', 'style.css', 'script.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];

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

  /* 11 nhóm món (thứ tự hiển thị ở Trang chủ). kw = từ khóa phụ để tìm kiếm theo nhóm (không dấu cũng được).
     h = màu (độ 0–360) của nút nhóm khi được chọn. */
  var CATS = {
    noodle:  { title: 'Món phở và món nước',              emoji: '🍜',  h: 16, kw: 'pho nuoc' },
    rice:    { title: 'Món cơm và xôi',                   emoji: '🍚',  h: 155, kw: 'com xoi' },
    bread:   { title: 'Món bánh mì và bánh Việt Nam',     emoji: '🥖',  h: 38, kw: 'banh mi banh' },
    bun:     { title: 'Món bún và món cuốn',              emoji: '🍝',  h: 95, kw: 'bun cuon' },
    salad:   { title: 'Món gỏi, nộm và món khai vị',      emoji: '🥗',  h: 275, kw: 'goi nom khai vi' },
    seafood: { title: 'Món hải sản và món nướng',         emoji: '🦐',  h: 200, kw: 'hai san nuong' },
    hotpot:  { title: 'Món lẩu và món gia đình',          emoji: '🍲',  h: 355, kw: 'lau gia dinh' },
    snack:   { title: 'Món ăn vặt và thức ăn đường phố',  emoji: '🍢',  h: 320, kw: 'an vat duong pho' },
    region:  { title: 'Món đặc sản vùng miền',            emoji: '🗺️', h: 230, kw: 'dac san vung mien' },
    dessert: { title: 'Món tráng miệng và chè Việt Nam',  emoji: '🍧',  h: 300, kw: 'trang mieng che' },
    other:   { title: 'Các món ăn phổ biến khác',         emoji: '🍽️', h: 60, kw: '' }
  };
  var CAT_ORDER = ['noodle', 'rice', 'bread', 'bun', 'salad', 'seafood', 'hotpot', 'snack', 'region', 'dessert', 'other'];

  /* Kích thước dùng chung cho các món phở / bún / mì nước: [tên, tiền cộng thêm]. Hiện chưa chênh giá (0 đ);
     muốn tính thêm tiền cho cỡ Lớn thì sửa số 0 ở dòng 'Lớn (L)' (ví dụ ['Lớn (L)', 10000]). Mặc định chọn 'Vừa (M)'. */
  var DISH_SIZES = [['Nhỏ (S)', 0], ['Vừa (M)', 0], ['Lớn (L)', 0]];
  var DEF_SIZE = 'Vừa (M)';   /* cỡ được chọn sẵn */

  var DISHES = [
    /* ================= Món phở và món nước (10 món, đúng theo yêu cầu của bạn) ================= */
    {
      id: 'pho-bo', sold: 5200, cat: 'noodle', name: 'Phở bò', price: 65000, rating: 4.9,
      img: 'https://i.ibb.co/VYgJY9mw/8ce5f8f6be5bef52542fd1aa5a12aca3-1.jpg',
      emoji: '🍜', hue: 18,
      spices: [['Tương đen', 5000], ['Tương ớt', 5000], ['Chanh', 3000], ['Giấm tỏi', 3000], ['Sa tế', 5000]],
      sides:  [['Quẩy', 10000], ['Trứng chần', 10000], ['Bò viên', 15000], ['Rau thơm', 5000]],
      sizes: DISH_SIZES
    },
    {
      id: 'pho-ga', sold: 3100, cat: 'noodle', name: 'Phở gà', price: 60000, rating: 4.8,
      img: 'https://i.ibb.co/9k1vFmyG/fb47d4bc5d4026195d47d5796f8db36c.jpg',
      emoji: '🍜', hue: 48,
      spices: [['Chanh', 3000], ['Tương ớt', 5000], ['Tiêu đen', 2000], ['Giấm tỏi', 3000]],
      sides:  [['Trứng non', 15000], ['Quẩy', 10000], ['Lá chanh', 3000], ['Rau thơm', 5000]],
      sizes: DISH_SIZES
    },
    {
      id: 'bun-bo-hue', sold: 4700, cat: 'noodle', name: 'Bún bò Huế', price: 65000, rating: 4.9,
      img: 'https://i.ibb.co/spv2ryVN/e46416da2f062d39468d6e448aac39e5.jpg',
      emoji: '🍜', hue: 8,
      spices: [['Sa tế', 5000], ['Mắm ruốc', 5000], ['Chanh', 3000], ['Ớt tươi', 3000]],
      sides:  [['Chả Huế', 15000], ['Giò heo', 20000], ['Huyết', 10000], ['Rau sống', 5000]],
      sizes: DISH_SIZES
    },
    {
      id: 'hu-tieu', sold: 2600, cat: 'noodle', name: 'Hủ tiếu Nam Vang', price: 60000, rating: 4.8,
      img: 'https://i.ibb.co/0jJzKz45/c7cc7e1f51fe68fac7fe95ae4c55afd7-2.jpg',
      emoji: '🍜', hue: 200,
      spices: [['Tương đen', 5000], ['Tương ớt', 5000], ['Giấm ớt', 3000], ['Tiêu', 2000]],
      sides:  [['Tôm', 15000], ['Trứng cút', 10000], ['Thịt băm', 15000], ['Hẹ', 5000]],
      sizes: DISH_SIZES
    },
    {
      id: 'bun-rieu-cua', sold: 3400, cat: 'noodle', name: 'Bún riêu cua', price: 55000, rating: 4.8,
      img: 'https://i.ibb.co/HLSx54hm/c7753a4b47c0bae15945d482f8875f5b.jpg',
      emoji: '🍜', hue: 14,
      spices: [['Mắm tôm', 5000], ['Mắm me', 5000], ['Chanh', 3000], ['Ớt chưng', 5000]],
      sides:  [['Đậu phụ', 10000], ['Huyết', 10000], ['Chả lụa', 15000], ['Rau muống', 5000]],
      sizes: DISH_SIZES
    },
    {
      id: 'bun-mam', sold: 1800, cat: 'noodle', name: 'Bún mắm', price: 65000, rating: 4.8,
      img: 'https://i.ibb.co/fzyMdCBr/22257db3ed183e5f5bd9f02368f7cf8c.jpg',
      emoji: '🍜', hue: 36,
      spices: [['Ớt tươi', 3000], ['Chanh', 3000], ['Nước mắm', 3000], ['Sa tế', 5000]],
      sides:  [['Tôm', 15000], ['Mực', 20000], ['Heo quay', 20000], ['Rau sống', 5000]],
      sizes: DISH_SIZES
    },
    {
      id: 'bun-cha', sold: 4100, cat: 'noodle', name: 'Bún chả Hà Nội', price: 60000, rating: 4.9,
      img: 'https://i.ibb.co/mrvjqBz4/2f31148eb0fc332cbc552e720ad9bbfd-3.jpg',
      emoji: '🍜', hue: 28,
      spices: [['Nước mắm chua ngọt', 5000], ['Giấm', 3000], ['Tỏi', 2000], ['Ớt', 3000]],
      sides:  [['Nem rán', 15000], ['Bún thêm', 10000], ['Rau sống', 5000], ['Đu đủ ngâm', 5000]],
      sizes: DISH_SIZES
    },
    {
      id: 'bun-thit-nuong', sold: 2900, cat: 'noodle', name: 'Bún thịt nướng', price: 55000, rating: 4.8,
      img: 'https://i.ibb.co/RGD1vBmz/251e6f0ecdba7037153961953d545924.jpg',
      emoji: '🍜', hue: 24,
      spices: [['Nước mắm', 5000], ['Mỡ hành', 5000], ['Đậu phộng rang', 5000], ['Ớt', 3000]],
      sides:  [['Chả giò', 12000], ['Nem nướng', 15000], ['Rau sống', 5000], ['Dưa leo', 3000]],
      sizes: DISH_SIZES
    },
    {
      id: 'banh-canh-cua', sold: 2200, cat: 'noodle', name: 'Bánh canh cua', price: 65000, rating: 4.8,
      img: 'https://i.ibb.co/YBd2fJHX/4adcbcc4a2d60b1af9b4263fcbcb996e.jpg',
      emoji: '🍜', hue: 32,
      spices: [['Tiêu', 2000], ['Nước mắm', 3000], ['Ớt sa tế', 5000], ['Chanh', 3000]],
      sides:  [['Cua thêm', 30000], ['Trứng cút', 10000], ['Chả cá', 15000], ['Quẩy', 10000]],
      sizes: DISH_SIZES
    },
    {
      id: 'mi-quang', sold: 3600, cat: 'noodle', name: 'Mì Quảng', price: 60000, rating: 4.9,
      img: 'https://i.ibb.co/zVDQD6wZ/fa2154fc7678e0cd086958c2a2012f01-2.jpg',
      emoji: '🍜', hue: 46,
      spices: [['Ớt xanh', 3000], ['Nước mắm', 3000], ['Chanh', 3000], ['Đậu phộng', 5000]],
      sides:  [['Bánh tráng mè', 8000], ['Trứng cút', 10000], ['Thịt heo', 15000], ['Rau sống', 5000]],
      sizes: DISH_SIZES
    },

    /* ---- Các món mẫu thêm vào để các trang nhóm món có nội dung.
            Ảnh minh họa được vẽ tự động; bạn có thể thay bằng link ảnh thật ở mục img. ---- */
    {
      id: 'com-tam', sold: 6300, cat: 'rice', name: 'Cơm tấm sườn bì chả', price: 40000, rating: 4.9, img: '', emoji: '🍚', hue: 340,
      spices: [['Ớt tươi', 1000], ['Tương ớt', 2000], ['Mỡ hành', 3000], ['Nước mắm pha thêm', 2000]],
      sides:  [['Trứng ốp la', 8000], ['Chả trứng', 10000], ['Bì', 8000], ['Đồ chua', 4000]]
    },
    {
      id: 'com-ga-hoi-an', sold: 1500, cat: 'rice', name: 'Cơm gà Hội An', price: 36000, rating: 4.7, img: '', emoji: '🍚', hue: 52,
      spices: [['Muối tiêu chanh', 2000], ['Ớt tươi', 1000], ['Tương ớt', 2000], ['Nước mắm gừng', 3000]],
      sides:  [['Rau răm', 3000], ['Gỏi gà', 12000], ['Canh', 8000], ['Đùi gà thêm', 20000]]
    },
    {
      id: 'com-chien', sold: 1200, cat: 'rice', name: 'Cơm chiên Dương Châu', price: 34000, rating: 4.5, img: '', emoji: '🍚', hue: 90,
      spices: [['Tương ớt', 2000], ['Tương cà', 2000], ['Ớt tươi', 1000]],
      sides:  [['Trứng ốp la', 8000], ['Canh rong biển', 10000], ['Dưa leo', 3000], ['Xúc xích', 8000]]
    },
    {
      id: 'com-dua-bo', sold: 900, cat: 'rice', name: 'Cơm rang dưa bò', price: 38000, rating: 4.6, img: '', emoji: '🍚', hue: 130,
      spices: [['Ớt tươi', 1000], ['Tương ớt', 2000], ['Chanh', 2000]],
      sides:  [['Trứng ốp la', 8000], ['Dưa chuột muối', 4000], ['Canh', 8000], ['Bò thêm', 20000]]
    },
    {
      id: 'com-thit-kho', sold: 2100, cat: 'rice', name: 'Cơm thịt kho trứng', price: 33000, rating: 4.8, img: '', emoji: '🍚', hue: 24,
      spices: [['Ớt tươi', 1000], ['Nước mắm tỏi ớt', 2000], ['Tiêu', 1000]],
      sides:  [['Trứng kho thêm', 6000], ['Canh chua', 10000], ['Dưa cải', 4000], ['Thịt kho thêm', 15000]]
    },
    {
      id: 'banh-mi', sold: 7800, cat: 'bread', name: 'Bánh mì thịt nướng', price: 18000, rating: 4.7, img: '', emoji: '🥖', hue: 40,
      spices: [['Ớt tươi', 1000], ['Tương ớt', 2000], ['Pate thêm', 3000]],
      sides:  [['Trứng ốp la', 8000], ['Chả lụa thêm', 10000], ['Dưa leo', 2000], ['Đồ chua', 3000]]
    },
    {
      id: 'goi-cuon', sold: 2400, cat: 'bun', name: 'Gỏi cuốn tôm thịt', price: 30000, rating: 4.8, img: '', emoji: '🥗', hue: 150,
      spices: [['Tương đậu phộng', 3000], ['Mắm nêm', 3000], ['Ớt tươi', 1000]],
      sides:  [['Rau thơm', 4000], ['Bún', 5000], ['Tôm thêm', 15000]]
    }
  ];

  /* Gắn thêm dữ liệu chuẩn hóa cho từng món */
  var DISH_BY_ID = {};
  DISHES.forEach(function (d) {
    d.spices = (d.spices || []).map(function (o) { return { name: o[0], price: o[1] }; });
    d.sides = (d.sides || []).map(function (o) { return { name: o[0], price: o[1] }; });
    d.sizes = (d.sizes || []).map(function (o) { return { name: o[0], price: o[1] }; });
    d._n = norm(d.name);
    DISH_BY_ID[d.id] = d;
  });

  var PAYMENTS = [
    { id: 'cod',       name: 'Thanh toán khi nhận hàng', sub: 'Trả tiền mặt cho shipper',      c: '#00a85a', ic: 'cash' },
    { id: 'visa',      name: 'Thẻ Visa / Mastercard',    sub: 'Mô phỏng — không dùng số thẻ thật', c: '#1a1f71', ic: 'card' },
    /* Đã bỏ khỏi màn Thanh toán (hide). Giữ lại chỉ để đơn hàng cũ vẫn hiện đúng tên phương thức. */
    { id: 'momo',      name: 'Ví MoMo',                  hide: true },
    { id: 'zalopay',   name: 'ZaloPay',                  hide: true },
    { id: 'vnpay',     name: 'VNPAY-QR',                 hide: true },
    { id: 'shopeepay', name: 'ShopeePay',                hide: true },
    { id: 'atm',       name: 'Thẻ ATM nội địa',          hide: true },
    { id: 'bank',      name: 'Chuyển khoản ngân hàng',   hide: true }
  ];
  /* thẻ mô phỏng hiển thị khi chọn Visa / Mastercard (số giả, không phải thẻ thật) */
  var CARD_DEF = '9494949494949494';


  /* ==========================================================================
     2b. DỮ LIỆU GAME: SHIPPER EMOJI · LEVEL · CHUỖI NGÀY · NHIỆM VỤ · THÀNH TÍCH
         Mỗi emoji là MỘT Shipper riêng (đã lọc trùng). Mỗi Shipper chỉ mở khóa 1 lần.
     ========================================================================== */
  var SHIPPERS = [
    ['🍓', 'Dâu tây', 0],
    ['🍒', 'Anh đào', 0],
    ['🍎', 'Táo đỏ', 0],
    ['🍅', 'Cà chua', 0],
    ['🌶️', 'Ớt cay', 1],
    ['🍉', 'Dưa hấu', 0],
    ['🍑', 'Đào', 0],
    ['🍊', 'Cam', 0],
    ['🥕', 'Cà rốt', 1],
    ['🥭', 'Xoài', 0],
    ['🍍', 'Dứa', 0],
    ['🍌', 'Chuối', 0],
    ['🌽', 'Ngô', 1],
    ['🍋', 'Chanh vàng', 0],
    ['🍋‍🟩', 'Chanh xanh', 0],
    ['🍈', 'Dưa lưới', 0],
    ['🍐', 'Lê', 0],
    ['🫛', 'Đậu Hà Lan', 1],
    ['🥬', 'Cải xanh', 1],
    ['🫑', 'Ớt chuông', 1],
    ['🍏', 'Táo xanh', 0],
    ['🥝', 'Kiwi', 0],
    ['🥑', 'Bơ', 0],
    ['🫒', 'Ô liu', 0],
    ['🥦', 'Bông cải xanh', 1],
    ['🥒', 'Dưa leo', 1],
    ['🫐', 'Việt quất', 0],
    ['🍇', 'Nho', 0],
    ['🍆', 'Cà tím', 1],
    ['🍠', 'Khoai lang', 1],
    ['🫜', 'Củ cải', 1],
    ['🥥', 'Dừa', 0],
    ['🥔', 'Khoai tây', 1],
    ['🍄‍🟫', 'Nấm nâu', 1],
    ['🧅', 'Hành tây', 1],
    ['🫚', 'Gừng', 1],
    ['🧄', 'Tỏi', 1],
    ['🫘', 'Đậu đỏ', 1],
    ['🌰', 'Hạt dẻ', 1],
    ['🥜', 'Đậu phộng', 1],
    ['🍞', 'Bánh mì lát', 2],
    ['🫓', 'Bánh mì dẹt', 2],
    ['🥐', 'Bánh sừng bò', 2],
    ['🥖', 'Bánh mì baguette', 2],
    ['🥯', 'Bánh bagel', 2],
    ['🧇', 'Bánh waffle', 2],
    ['🥞', 'Bánh kếp', 2],
    ['🍳', 'Trứng chiên', 2],
    ['🥚', 'Trứng gà', 2],
    ['🧀', 'Phô mai', 2],
    ['🥓', 'Thịt xông khói', 2],
    ['🥩', 'Bít tết', 2],
    ['🍗', 'Đùi gà', 2],
    ['🍖', 'Thịt nướng xương', 2],
    ['🍔', 'Hamburger', 2],
    ['🌭', 'Xúc xích kẹp', 2],
    ['🥪', 'Sandwich', 2],
    ['🥨', 'Bánh pretzel', 2],
    ['🍟', 'Khoai tây chiên', 2],
    ['🍕', 'Pizza', 2],
    ['🫔', 'Bánh tamale', 2],
    ['🌮', 'Taco', 2],
    ['🌯', 'Burrito', 2],
    ['🥙', 'Bánh pita nhồi', 2],
    ['🧆', 'Falafel', 2],
    ['🥘', 'Chảo hầm', 2],
    ['🍝', 'Mì Ý', 2],
    ['🥫', 'Đồ hộp', 2],
    ['🫕', 'Lẩu phô mai', 2],
    ['🥣', 'Bát ngũ cốc', 2],
    ['🥗', 'Salad', 2],
    ['🍲', 'Nồi súp', 2],
    ['🍛', 'Cà ri', 2],
    ['🍜', 'Mì ramen', 2],
    ['🦪', 'Hàu', 9],
    ['🦞', 'Tôm hùm', 9],
    ['🍣', 'Sushi', 2],
    ['🍤', 'Tôm chiên giòn', 2],
    ['🥡', 'Hộp mang đi', 2],
    ['🍚', 'Cơm trắng', 2],
    ['🍱', 'Cơm hộp bento', 2],
    ['🥟', 'Sủi cảo', 2],
    ['🍢', 'Oden xiên', 2],
    ['🍙', 'Cơm nắm', 2],
    ['🍘', 'Bánh gạo giòn', 2],
    ['🍥', 'Chả cá xoắn', 2],
    ['🍡', 'Bánh dango', 2],
    ['🥠', 'Bánh quy may mắn', 3],
    ['🥮', 'Bánh trung thu', 3],
    ['🍧', 'Kem bào', 3],
    ['🍨', 'Kem ly', 3],
    ['🍦', 'Kem ốc quế', 3],
    ['🥧', 'Bánh pie', 3],
    ['🍰', 'Bánh kem miếng', 3],
    ['🍮', 'Bánh flan', 3],
    ['🎂', 'Bánh sinh nhật', 3],
    ['🧁', 'Bánh cupcake', 3],
    ['🍭', 'Kẹo mút', 3],
    ['🍬', 'Kẹo ngọt', 3],
    ['🍫', 'Sô cô la', 3],
    ['🍩', 'Bánh donut', 3],
    ['🍪', 'Bánh quy', 3],
    ['🍯', 'Mật ong', 3],
    ['🧂', 'Muối', 2],
    ['🧈', 'Bơ lạt', 2],
    ['🍿', 'Bắp rang bơ', 2],
    ['🧊', 'Đá viên', 4],
    ['🫙', 'Hũ thủy tinh', 11],
    ['🥤', 'Nước ngọt', 4],
    ['🧋', 'Trà sữa trân châu', 4],
    ['🧃', 'Nước trái cây hộp', 4],
    ['🥛', 'Ly sữa', 4],
    ['🍼', 'Bình sữa', 4],
    ['🍵', 'Trà xanh', 4],
    ['☕', 'Cà phê', 4],
    ['🫖', 'Ấm trà', 4],
    ['🧉', 'Trà mate', 4],
    ['🍺', 'Bia', 4],
    ['🍻', 'Cụng bia', 4],
    ['🥂', 'Cụng ly', 4],
    ['🍾', 'Sâm panh', 4],
    ['🍷', 'Rượu vang', 4],
    ['🥃', 'Rượu whisky', 4],
    ['🫗', 'Rót nước', 4],
    ['🍸', 'Cocktail', 4],
    ['🍹', 'Cocktail nhiệt đới', 4],
    ['🍶', 'Rượu sake', 4],
    ['🥢', 'Đôi đũa', 11],
    ['🍴', 'Dao nĩa', 11],
    ['🥄', 'Muỗng', 11],
    ['🔪', 'Dao bếp', 11],
    ['🍽️', 'Đĩa ăn', 11],
    ['🐵', 'Khỉ con', 7],
    ['🦁', 'Sư tử', 7],
    ['🐯', 'Hổ con', 7],
    ['🐱', 'Mèo con', 6],
    ['🐶', 'Cún con', 6],
    ['🐺', 'Sói', 7],
    ['🐻', 'Gấu nâu', 7],
    ['🐻‍❄️', 'Gấu Bắc Cực', 7],
    ['🐨', 'Koala', 7],
    ['🐼', 'Gấu trúc', 7],
    ['🐹', 'Chuột hamster', 6],
    ['🐭', 'Chuột', 6],
    ['🐰', 'Thỏ con', 6],
    ['🦊', 'Cáo', 7],
    ['🐮', 'Bò sữa', 5],
    ['🐷', 'Heo con', 5],
    ['🐽', 'Mũi heo', 5],
    ['🐗', 'Lợn rừng', 7],
    ['🦄', 'Kỳ lân', 11],
    ['🐴', 'Ngựa', 5],
    ['🫎', 'Nai sừng tấm', 7],
    ['🐲', 'Mặt rồng', 11],
    ['🦎', 'Thằn lằn', 7],
    ['🐉', 'Rồng', 11],
    ['🦖', 'Khủng long T-Rex', 7],
    ['🦕', 'Khủng long cổ dài', 7],
    ['🐢', 'Rùa', 6],
    ['🐊', 'Cá sấu', 7],
    ['🐍', 'Rắn', 7],
    ['🐸', 'Ếch', 7],
    ['🐇', 'Thỏ', 6],
    ['🐁', 'Chuột nhắt', 6],
    ['🐀', 'Chuột cống', 7],
    ['🐈', 'Mèo mướp', 6],
    ['🐈‍⬛', 'Mèo đen', 6],
    ['🐩', 'Chó poodle', 6],
    ['🐕', 'Chó', 6],
    ['🦮', 'Chó dẫn đường', 6],
    ['🐕‍🦺', 'Chó nghiệp vụ', 6],
    ['🐖', 'Lợn', 5],
    ['🐎', 'Ngựa phi', 5],
    ['🫏', 'Lừa', 5],
    ['🐄', 'Bò cái', 5],
    ['🐂', 'Bò đực', 5],
    ['🐃', 'Trâu', 5],
    ['🦬', 'Bò rừng', 7],
    ['🐏', 'Cừu đực', 5],
    ['🐑', 'Cừu', 5],
    ['🐐', 'Dê', 5],
    ['🦌', 'Hươu', 7],
    ['🦙', 'Lạc đà llama', 5],
    ['🦥', 'Con lười', 7],
    ['🦘', 'Kangaroo', 7],
    ['🦓', 'Ngựa vằn', 7],
    ['🐘', 'Voi', 7],
    ['🦣', 'Voi ma mút', 7],
    ['🦏', 'Tê giác', 7],
    ['🦛', 'Hà mã', 7],
    ['🦒', 'Hươu cao cổ', 7],
    ['🐆', 'Báo đốm', 7],
    ['🐅', 'Hổ vằn', 7],
    ['🐒', 'Khỉ', 7],
    ['🦍', 'Khỉ đột', 7],
    ['🦧', 'Đười ươi', 7],
    ['🐪', 'Lạc đà một bướu', 5],
    ['🐫', 'Lạc đà hai bướu', 5],
    ['🐿️', 'Sóc', 7],
    ['🦫', 'Hải ly', 7],
    ['🦝', 'Gấu mèo', 7],
    ['🦨', 'Chồn hôi', 7],
    ['🦡', 'Lửng mật', 7],
    ['🦔', 'Nhím', 7],
    ['🦦', 'Rái cá', 7],
    ['🦇', 'Dơi', 7],
    ['🪽', 'Đôi cánh', 8],
    ['🪶', 'Lông vũ', 8],
    ['🐦', 'Chim nhỏ', 8],
    ['🐦‍⬛', 'Quạ đen', 8],
    ['🐓', 'Gà trống', 8],
    ['🐔', 'Gà mái', 8],
    ['🐣', 'Gà nở trứng', 8],
    ['🐤', 'Gà con', 8],
    ['🐥', 'Gà con quay mặt', 8],
    ['🦅', 'Đại bàng', 8],
    ['🦉', 'Cú mèo', 8],
    ['🦜', 'Vẹt', 8],
    ['🕊️', 'Bồ câu hòa bình', 8],
    ['🦤', 'Chim dodo', 8],
    ['🦢', 'Thiên nga', 8],
    ['🦆', 'Vịt', 8],
    ['🪿', 'Ngỗng', 8],
    ['🦩', 'Hồng hạc', 8],
    ['🦚', 'Công', 8],
    ['🐦‍🔥', 'Phượng hoàng', 8],
    ['🦃', 'Gà tây', 8],
    ['🐧', 'Chim cánh cụt', 8],
    ['🦭', 'Hải cẩu', 9],
    ['🦈', 'Cá mập', 9],
    ['🫍', 'Cá voi sát thủ', 9],
    ['🐬', 'Cá heo', 9],
    ['🐋', 'Cá voi', 9],
    ['🐳', 'Cá voi phun nước', 9],
    ['🐟', 'Cá', 9],
    ['🐠', 'Cá nhiệt đới', 9],
    ['🐡', 'Cá nóc', 9],
    ['🦐', 'Tôm', 9],
    ['🦀', 'Cua', 9],
    ['🦑', 'Mực', 9],
    ['🐙', 'Bạch tuộc', 9],
    ['🪼', 'Sứa', 9],
    ['🪸', 'San hô', 9],
    ['🫧', 'Bong bóng', 11],
    ['🦂', 'Bọ cạp', 10],
    ['🕷️', 'Nhện', 10],
    ['🕸️', 'Mạng nhện', 10],
    ['🐚', 'Vỏ ốc biển', 9],
    ['🐌', 'Ốc sên', 10],
    ['🐜', 'Kiến', 10],
    ['🦗', 'Dế', 10],
    ['🪲', 'Bọ cánh cứng', 10],
    ['🦟', 'Muỗi', 10],
    ['🪳', 'Gián', 10],
    ['🪰', 'Ruồi', 10],
    ['🐝', 'Ong mật', 10],
    ['🐞', 'Bọ rùa', 10],
    ['🦋', 'Bướm', 10],
    ['🐛', 'Sâu bướm', 10],
    ['🪱', 'Giun đất', 10],
    ['🦠', 'Vi sinh vật', 11],
    ['🐾', 'Dấu chân', 11]
  ];

  var SH_GROUPS = ['Trái cây', 'Rau củ', 'Đồ ăn', 'Bánh ngọt', 'Đồ uống', 'Động vật', 'Thú cưng', 'Động vật hoang dã', 'Chim', 'Sinh vật biển', 'Côn trùng', 'Các emoji khác'];
  var SH_ICONS = ['🍓', '🥕', '🍔', '🍰', '🥤', '🐮', '🐱', '🦁', '🐦', '🐠', '🐝', '✨'];
  function shKey(e) { return String(e).replace(/️/g, ''); }
  var SH_BY = {};
  var SH_LIST = SHIPPERS.map(function (r, i) {
    var o = { e: r[0], n: r[1], g: r[2], i: i, k: shKey(r[0]), nn: '' };
    SH_BY[o.k] = o;
    return o;
  });
  var SH_TOTAL = SH_LIST.length;
  var SH_GTOTAL = SH_GROUPS.map(function (n, gi) { return SH_LIST.filter(function (s) { return s.g === gi; }).length; });
  var STARTER = { e: '🛵', n: 'Shipper tập sự' };

  /* Level: cần 100 + 25·(cấp − 1) XP để lên cấp kế tiếp */
  var MAX_LV = 50;
  var LV_TITLES = [[1, 'Thực khách mới'], [3, 'Người thích ăn'], [5, 'Tín đồ ăn vặt'], [8, 'Thợ săn món ngon'], [12, 'Người sành ăn'],
    [18, 'Đầu bếp tập sự'], [25, 'Bậc thầy ẩm thực'], [35, 'Vua đồ ăn'], [45, 'Huyền thoại ẩm thực'], [50, 'Thần Ẩm Thực']];
  function xpNeed(lv) { return 100 + 25 * (lv - 1); }
  function lvInfo(xp) {
    var lv = 1, rest = Math.max(0, xp);
    while (lv < MAX_LV && rest >= xpNeed(lv)) { rest -= xpNeed(lv); lv++; }
    return { lv: lv, into: lv >= MAX_LV ? 0 : rest, need: lv >= MAX_LV ? 0 : xpNeed(lv), max: lv >= MAX_LV };
  }
  function titleOf(lv) {
    var t = LV_TITLES[0][1];
    for (var i = 0; i < LV_TITLES.length; i++) if (lv >= LV_TITLES[i][0]) t = LV_TITLES[i][1];
    return t;
  }
  function lvReward(lv) { return 20 + 5 * lv; }   // xu nhận khi đạt cấp lv

  /* Mốc thưởng chuỗi: [số ngày, XP, xu] */
  var MILES = {
    login: [[3, 30, 15], [7, 70, 35], [14, 120, 60], [30, 300, 150], [60, 500, 250], [100, 800, 400], [200, 1500, 700], [365, 3000, 1500]],
    order: [[2, 20, 10], [3, 40, 20], [5, 80, 40], [7, 120, 60], [14, 250, 120], [30, 600, 300], [60, 1000, 500], [100, 2000, 1000]]
  };
  var STREAK_NAME = { login: 'Chuỗi đăng nhập', order: 'Chuỗi đặt đơn' };
  var DAILY_LOGIN = { xp: 10, coins: 5 };

  var TASKS = [
    { id: 'view',    t: 'Xem chi tiết 3 món ăn',        goal: 3, xp: 20, coins: 5,  ev: 'view', uniq: true },
    { id: 'cart',    t: 'Thêm 2 món vào giỏ hàng',      goal: 2, xp: 20, coins: 5,  ev: 'cart' },
    { id: 'place',   t: 'Đặt 1 đơn hàng',               goal: 1, xp: 30, coins: 8,  ev: 'place' },
    { id: 'deliver', t: 'Nhận 1 đơn hàng giao thành công', goal: 1, xp: 40, coins: 10, ev: 'deliver' },
    { id: 'style',   t: 'Đổi giao diện hoặc phông chữ 1 lần', goal: 1, xp: 15, coins: 4, ev: 'style' },
    { id: 'search',  t: 'Tìm kiếm 1 món ăn',            goal: 1, xp: 15, coins: 4,  ev: 'search' },
    { id: 'share',   t: 'Chia sẻ website cho bạn bè',   goal: 1, xp: 25, coins: 6,  ev: 'share' }
  ];
  var TASK_BY = {};
  TASKS.forEach(function (t) { TASK_BY[t.id] = t; });

  var ACHS = [];
  function addAch(id, icon, name, desc, goal, xp, coins, val) {
    ACHS.push({ id: id, ic: icon, name: name, desc: desc, goal: goal, xp: xp, coins: coins, val: val });
  }
  var ACH_BY = {};
  (function buildAchs() {
    var ordN = [1, 5, 20, 50];
    ordN.forEach(function (n, i) {
      addAch('ord' + n, ['🧾', '🛍️', '🏅', '👑'][i], ['Đơn đầu tiên', 'Khách quen', 'Thực khách VIP', 'Ông hoàng đặt món'][i],
        'Hoàn thành ' + n + ' đơn hàng', n, [50, 100, 300, 800][i], [20, 40, 120, 300][i], function () { return S.game.stats.orders; });
    });
    var ownN = [5, 25, 50, 100, SH_TOTAL];
    ownN.forEach(function (n, i) {
      addAch('own' + n, ['🧩', '🎒', '📚', '💎', '🏆'][i], ['Nhà sưu tầm nhí', 'Nhà sưu tầm', 'Nhà sưu tầm giỏi', 'Bậc thầy sưu tầm', 'Hoàn thành bộ sưu tập'][i],
        'Sở hữu ' + (i === 4 ? 'đủ ' + n : n) + ' Shipper', n, [60, 200, 400, 800, 3000][i], [25, 80, 150, 300, 1000][i], function () { return ownedCount(); });
    });
    SH_GROUPS.forEach(function (g, gi) {
      addAch('grp' + gi, SH_ICONS[gi], 'Trọn bộ ' + g, 'Sở hữu cả ' + SH_GTOTAL[gi] + ' Shipper nhóm ' + g, SH_GTOTAL[gi], 120, 40, function () { return groupOwned(gi); });
    });
    [3, 7, 30].forEach(function (n, i) {
      addAch('log' + n, '🔥', 'Điểm danh ' + n + ' ngày', 'Chuỗi đăng nhập đạt ' + n + ' ngày liên tiếp', n, [50, 120, 500][i], [20, 50, 200][i], function () { return streakInfo('login').best; });
    });
    [3, 7].forEach(function (n, i) {
      addAch('ost' + n, '🚚', 'Đặt đơn ' + n + ' ngày liền', 'Chuỗi đặt đơn đạt ' + n + ' ngày liên tiếp', n, [80, 250][i], [30, 100][i], function () { return streakInfo('order').best; });
    });
    [5, 10, 20, 30].forEach(function (n, i) {
      addAch('lv' + n, '⭐', 'Đạt cấp ' + n, 'Lên đến cấp ' + n, n, [0, 0, 0, 0][i], [30, 60, 120, 250][i], function () { return lvInfo(S.game.xp).lv; });
    });
    [10, 30].forEach(function (n, i) {
      addAch('tsk' + n, '✅', 'Chăm chỉ ' + n, 'Nhận thưởng ' + n + ' nhiệm vụ', n, [100, 300][i], [40, 120][i], function () { return S.game.tasksDone; });
    });
    ACHS.forEach(function (a) { ACH_BY[a.id] = a; });
  })();

  function defaultStreak() { return { days: {}, best: 0, claimed: {} }; }
  function defaultGame() {
    return {
      xp: 0, coins: 0,
      levelLog: [],          // [{lv, t, xp}] lịch sử lên cấp (mới nhất trước)
      shipper: '',           // khóa Shipper hiện tại ('' = Shipper tập sự)
      owned: {},             // {khóa: {t: ngày mở khóa, o: mã đơn mở khóa}}
      history: [],           // [{k, t, o, f}] lịch sử Shipper (mới nhất trước)
      done: {},              // {mã đơn: thời điểm giao xong} — đơn đã nhận thưởng
      stats: { orders: 0 },
      tasksDone: 0,
      login: defaultStreak(), order: defaultStreak(),
      tasks: { date: '', list: [] },
      ach: {},               // {id: thời điểm đạt}
      vch: { date: '', got: {} }   // voucher đã nhận trong ngày
    };
  }
  function numOr(x, d) { x = Number(x); return isFinite(x) ? x : d; }
  function normStreak(r) {
    var s = defaultStreak();
    if (!isObj(r)) return s;
    if (isObj(r.days)) {
      var keys = Object.keys(r.days).filter(function (k) { return /^\d{4}-\d{2}-\d{2}$/.test(k); }).sort();
      if (keys.length > 800) keys = keys.slice(keys.length - 800);
      keys.forEach(function (k) { s.days[k] = 1; });
    }
    s.best = Math.max(0, Math.floor(numOr(r.best, 0)));
    if (isObj(r.claimed)) Object.keys(r.claimed).slice(0, 400).forEach(function (k) { if (/^\d+@\d+$/.test(k)) s.claimed[k] = 1; });
    return s;
  }
  function normalizeGame(r) {
    var g = defaultGame();
    if (!isObj(r)) return g;
    g.xp = Math.max(0, Math.floor(numOr(r.xp, 0)));
    g.coins = Math.max(0, Math.floor(numOr(r.coins, 0)));
    if (isObj(r.owned)) {
      Object.keys(r.owned).forEach(function (k) {
        var kk = shKey(k), v = r.owned[k];
        if (SH_BY[kk] && !g.owned[kk]) g.owned[kk] = { t: isObj(v) && typeof v.t === 'number' ? v.t : Date.now(), o: isObj(v) && typeof v.o === 'string' ? v.o.slice(0, 40) : '' };
      });
    }
    var sk = typeof r.shipper === 'string' ? shKey(r.shipper) : '';
    g.shipper = g.owned[sk] ? sk : '';
    if (Array.isArray(r.history)) {
      g.history = r.history.filter(function (h) { return isObj(h) && SH_BY[shKey(h.k || '')] && g.owned[shKey(h.k)]; })
        .map(function (h) { return { k: shKey(h.k), t: typeof h.t === 'number' ? h.t : Date.now(), o: typeof h.o === 'string' ? h.o.slice(0, 40) : '', f: typeof h.f === 'string' && SH_BY[shKey(h.f)] ? shKey(h.f) : '' }; })
        .slice(0, 400);
    }
    // bảo đảm mọi Shipper đang sở hữu đều có trong lịch sử
    Object.keys(g.owned).forEach(function (k) {
      if (!g.history.some(function (h) { return h.k === k; })) g.history.push({ k: k, t: g.owned[k].t, o: g.owned[k].o, f: '' });
    });
    if (isObj(r.done)) Object.keys(r.done).slice(0, 1500).forEach(function (id) { if (typeof r.done[id] === 'number') g.done[id] = r.done[id]; });
    if (isObj(r.stats)) g.stats.orders = Math.max(0, Math.floor(numOr(r.stats.orders, 0)));
    g.tasksDone = Math.max(0, Math.floor(numOr(r.tasksDone, 0)));
    g.login = normStreak(r.login); g.order = normStreak(r.order);
    if (Array.isArray(r.levelLog)) {
      g.levelLog = r.levelLog.filter(function (l) { return isObj(l) && typeof l.lv === 'number' && typeof l.t === 'number'; })
        .map(function (l) { return { lv: Math.floor(l.lv), t: l.t, xp: Math.max(0, Math.floor(numOr(l.xp, 0))) }; }).slice(0, 120);
    }
    if (isObj(r.tasks) && /^\d{4}-\d{2}-\d{2}$/.test(r.tasks.date || '') && Array.isArray(r.tasks.list)) {
      g.tasks.date = r.tasks.date;
      g.tasks.list = r.tasks.list.filter(function (it) { return isObj(it) && TASK_BY[it.id]; }).slice(0, 3).map(function (it) {
        var t = TASK_BY[it.id];
        return { id: it.id, p: clamp(Math.floor(numOr(it.p, 0)), 0, t.goal), k: (Array.isArray(it.k) ? it.k : []).filter(function (x) { return typeof x === 'string'; }).slice(0, 12), c: it.c ? 1 : 0 };
      });
    }
    if (isObj(r.ach)) Object.keys(r.ach).forEach(function (id) { if (ACH_BY[id] && typeof r.ach[id] === 'number') g.ach[id] = r.ach[id]; });
    if (isObj(r.vch) && /^\d{4}-\d{2}-\d{2}$/.test(r.vch.date || '') && isObj(r.vch.got)) {
      g.vch.date = r.vch.date;
      Object.keys(r.vch.got).slice(0, 12).forEach(function (id) { if (/^v\d{1,2}$/.test(id) && r.vch.got[id]) g.vch.got[id] = 1; });
    }
    return g;
  }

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

  /* ---- Mã giảm giá (nhận ở banner trang chủ, nhập ở bước Thanh toán) ---- */
  var COUPON_CODE = 'AUT15';
  var COUPONS = {};
  COUPONS[COUPON_CODE] = { pct: 15, max: 15000 };
  function couponOf(v) { var c = String(v || '').replace(/\s+/g, '').toUpperCase(); return COUPONS[c] ? c : ''; }
  function couponDisc(total, code) { var c = COUPONS[code]; return c ? Math.min(Math.round(total * c.pct / 100), c.max) : 0; }

  function defaultState() {
    return {
      v: 1,
      settings: { theme: 'system', font: 'system', fontCss: FONTS[0].css, size: SIZE_DEFAULT, volume: 60, volLast: 60 },
      cart: [],          // [{key, id, spices:[tên], sides:[tên], qty, sel}]
      recent: [],        // [{id, t}]
      orders: [],        // đơn đã đặt
      drafts: [],        // đơn nháp
      checkout: null,    // phiên thanh toán đang mở {items:[], from:'cart'|'buy'|'draft', draftId}
      pay: 'cod',
      sort: '',          // '' | 'desc' | 'asc'
      vid: '',           // mã ngẫu nhiên của trình duyệt (đếm lượt truy cập)
      visit: { done: false, total: 0 },
      pillOff: {},       // {mã đơn: 1} — đơn đã bấm ✕ trên thanh theo dõi nổi
      fav: {},           // món yêu thích {mã món: 1}
      seen: { o: {}, t: '', sh: {} },   // đã xem: đơn đã giao {mã: 1} · ngày đã xem Hồ sơ · Shipper đã xem (để tắt chấm đỏ)
      game: defaultGame()   // XP · xu · Shipper · chuỗi ngày · nhiệm vụ · thành tích
    };
  }

  function isObj(x) { return x && typeof x === 'object' && !Array.isArray(x); }

  function sanitizeLine(l) {
    if (!isObj(l) || !DISH_BY_ID[l.id]) return null;
    var d = DISH_BY_ID[l.id];
    var spices = (Array.isArray(l.spices) ? l.spices : []).filter(function (n) { return d.spices.some(function (o) { return o.name === n; }); });
    var sides = (Array.isArray(l.sides) ? l.sides : []).filter(function (n) { return d.sides.some(function (o) { return o.name === n; }); });
    var size = sizeFor(d, l.size);
    var qty = clamp(parseInt(l.qty, 10) || 1, 1, 99);
    return { key: lineKey(d.id, spices, sides, size), id: d.id, spices: spices, sides: sides, size: size, qty: qty };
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
      if (typeof st.volume === 'number' && isFinite(st.volume)) s.settings.volume = clamp(Math.round(st.volume), 0, 100);
      if (typeof st.volLast === 'number' && st.volLast >= 1 && st.volLast <= 100) s.settings.volLast = Math.round(st.volLast);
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
      if (ci.length) s.checkout = { items: ci, from: raw.checkout.from || 'cart', draftId: raw.checkout.draftId || '', coupon: couponOf(raw.checkout.coupon) };
    }
    if (PAYMENTS.some(function (p) { return p.id === raw.pay && !p.hide; })) s.pay = raw.pay;
    if (raw.sort === 'asc' || raw.sort === 'desc') s.sort = raw.sort;
    if (typeof raw.vid === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(raw.vid)) s.vid = raw.vid;
    if (isObj(raw.visit)) s.visit = { done: !!raw.visit.done, total: Math.max(0, parseInt(raw.visit.total, 10) || 0) };
    if (isObj(raw.pillOff)) s.orders.forEach(function (o) { if (raw.pillOff[o.id]) s.pillOff[o.id] = 1; });
    s.game = normalizeGame(raw.game);
    if (isObj(raw.fav)) Object.keys(raw.fav).forEach(function (k) { if (DISH_BY_ID[k] && raw.fav[k]) s.fav[k] = 1; });
    var sn = raw.seen, now0 = Date.now();
    if (isObj(sn)) {
      if (isObj(sn.o)) s.orders.forEach(function (o) { if (sn.o[o.id]) s.seen.o[o.id] = 1; });
      if (typeof sn.t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(sn.t)) s.seen.t = sn.t;
      if (isObj(sn.sh)) Object.keys(s.game.owned).forEach(function (k) { if (sn.sh[k]) s.seen.sh[k] = 1; });
    } else {
      /* dữ liệu cũ (chưa có mục "đã xem"): coi mọi thứ đang có là đã xem để không hiện hàng loạt chấm đỏ */
      s.orders.forEach(function (o) { if (isDone(o, now0)) s.seen.o[o.id] = 1; });
      Object.keys(s.game.owned).forEach(function (k) { s.seen.sh[k] = 1; });
    }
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
    var h2 = (h + 38) % 360;
    var em = d.emoji || '🍽️';
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600">' +
      '<defs>' +
      '<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(' + h + ' 96% 60%)"/><stop offset="1" stop-color="hsl(' + h2 + ' 90% 46%)"/></linearGradient>' +
      '<radialGradient id="p" cx=".42" cy=".36" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#fff"/><stop offset="1" stop-color="#e9e7e4"/></radialGradient>' +
      '<pattern id="s" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="13" height="26" fill="#fff" opacity=".07"/></pattern>' +
      '<filter id="b" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>' +
      '</defs>' +
      '<rect width="800" height="600" fill="url(#g)"/><rect width="800" height="600" fill="url(#s)"/>' +
      '<circle cx="90" cy="90" r="150" fill="#fff" opacity=".12"/><circle cx="730" cy="560" r="190" fill="#000" opacity=".1"/>' +
      '<ellipse cx="400" cy="498" rx="262" ry="46" fill="#000" opacity=".3" filter="url(#b)"/>' +
      '<circle cx="400" cy="316" r="226" fill="url(#p)"/>' +
      '<circle cx="400" cy="316" r="226" fill="none" stroke="hsl(' + h + ' 70% 40%)" stroke-opacity=".16" stroke-width="3"/>' +
      '<circle cx="400" cy="316" r="176" fill="none" stroke="hsl(' + h + ' 85% 55%)" stroke-opacity=".5" stroke-width="5" stroke-dasharray="2 15" stroke-linecap="round"/>' +
      '<circle cx="400" cy="316" r="146" fill="hsl(' + h + ' 90% 96%)"/>' +
      '<text x="400" y="392" font-size="212" text-anchor="middle" font-family="Apple Color Emoji,Segoe UI Emoji,Noto Color Emoji,sans-serif">' + em + '</text>' +
      '<g fill="none" stroke="#fff" stroke-linecap="round" stroke-width="9" opacity=".8">' +
      '<path d="M338 74c-17 21 17 36 0 58"/><path d="M400 56c-17 21 17 36 0 58"/><path d="M462 74c-17 21 17 36 0 58"/></g>' +
      '<g fill="#fff" opacity=".9"><path d="M96 330l9 24 24 9-24 9-9 24-9-24-24-9 24-9z"/><path d="M702 150l7 18 18 7-18 7-7 18-7-18-18-7 18-7z"/><path d="M660 430l5 12 12 5-12 5-5 12-5-12-12-5 12-5z"/></g>' +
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
    volOff: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9.5 5 5"/><path d="m21 9.5-5 5"/>',
    volLow: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 9.5a3.5 3.5 0 0 1 0 5"/>',
    volMid: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>',
    volHigh: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>',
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
    heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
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
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    chevL: '<path d="m15 18-6-6 6-6"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    trophy: '<path d="M8 21h8M12 17v4"/><path d="M7 4h10v6a5 5 0 0 1-10 0z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/>',
    coin: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.2"/><path d="M12 9.6v4.8"/>',
    pause: '<path d="M8.5 5.5v13M15.5 5.5v13"/>',
    play: '<path d="m7.5 5 11 7-11 7z"/>'
  };
  /* icon có sẵn width/height: nếu CSS chưa kịp tải hoặc bị lưu cũ thì icon vẫn nhỏ gọn, không phình to */
  function icSz(name, cls, sw, px) {
    return ic(name, cls, sw).replace('<svg ', '<svg width="' + (px || 20) + '" height="' + (px || 20) + '" ');
  }
  function ic(name, cls, sw) {
    return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 2.2) +
      '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (P[name] || '') + '</svg>';
  }

  /* ==========================================================================
     7. GIỎ HÀNG · GIÁ · TRẠNG THÁI ĐƠN
     ========================================================================== */
  function lineKey(id, spices, sides, size) {
    return id + '|' + spices.slice().sort().join(',') + '|' + sides.slice().sort().join(',') + (size ? '|' + size : '');
  }
  /* Kích thước: món có sizes thì luôn có 1 cỡ được chọn (mặc định 'Vừa (M)'); món không có cỡ thì size = '' */
  function defSize(d) {
    var z = d && d.sizes || [];
    if (!z.length) return '';
    return z.some(function (o) { return o.name === DEF_SIZE; }) ? DEF_SIZE : z[0].name;
  }
  function sizeFor(d, name) {
    var z = d && d.sizes || [];
    return typeof name === 'string' && z.some(function (o) { return o.name === name; }) ? name : defSize(d);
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
    return d.price + optPrice(d.spices, line.spices) + optPrice(d.sides, line.sides) + optPrice(d.sizes, line.size ? [line.size] : []);
  }
  function lineTotal(line) { return unitPrice(line) * line.qty; }
  function sumLines(lines) { return lines.reduce(function (s, l) { return s + lineTotal(l); }, 0); }
  function qtyOf(lines) { return lines.reduce(function (s, l) { return s + l.qty; }, 0); }
  function optText(line) {
    var p = [];
    if (line.size) p.push('Kích thước: ' + line.size);
    if (line.spices && line.spices.length) p.push('Gia vị: ' + line.spices.join(', '));
    if (line.sides && line.sides.length) p.push('Ăn kèm: ' + line.sides.join(', '));
    return p.join(' · ');
  }
  function dishOf(it) {
    return DISH_BY_ID[it.id] || { id: it.id, name: it.name || 'Món ăn', price: it.unit || 0, rating: 0, img: '', emoji: '🍽️', hue: 200, spices: [], sides: [], sizes: [] };
  }
  function cartQty() { return qtyOf(S.cart); }

  function addToCart(id, spices, sides, qty, size) {
    var d = DISH_BY_ID[id];
    /* chỉ giữ các lựa chọn còn tồn tại trên món (đơn cũ có thể ghi tên gia vị / ăn kèm đã đổi) */
    if (d) {
      spices = spices.filter(function (n) { return d.spices.some(function (o) { return o.name === n; }); });
      sides = sides.filter(function (n) { return d.sides.some(function (o) { return o.name === n; }); });
    }
    size = sizeFor(d, size);
    var key = lineKey(id, spices, sides, size);
    var hit = S.cart.filter(function (l) { return l.key === key; })[0];
    if (hit) hit.qty = clamp(hit.qty + qty, 1, 99);
    else S.cart.push({ key: key, id: id, spices: spices, sides: sides, size: size, qty: clamp(qty, 1, 99) });
    save();
    syncBadges(true);
    taskEvent('cart');
  }
  function syncBadges(bump) {
    var n = cartQty();
    $$('.cart-badge').forEach(function (b) {
      b.textContent = n > 99 ? '99+' : String(n);
      if (bump) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
    });
    syncCartDock(bump);
  }
  function touchRecent(id) {
    S.recent = S.recent.filter(function (r) { return r.id !== id; });
    S.recent.unshift({ id: id, t: Date.now() });
    if (S.recent.length > 30) S.recent.length = 30;
    save();
    taskEvent('view', id);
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
      'Shipper: ' + shipperOf(o).e + ' ' + shipperOf(o).n,
      '', 'Món đã đặt:'];
    o.items.forEach(function (it, i) {
      var d = dishOf(it);
      var ot = optText(it);
      lines.push((i + 1) + '. ' + d.name + ' x' + it.qty + ' — ' + money(it.unit * it.qty) + (ot ? '\n   (' + ot + ')' : ''));
    });
    lines.push('', 'Phương thức thanh toán: ' + payOf(o.pay).name, 'Phí giao hàng: Miễn phí (Free Ship toàn quốc)');
    if (o.disc > 0) lines.push('Mã giảm giá ' + (o.code || '') + ': -' + money(o.disc));
    lines.push('Tổng cộng: ' + money(o.sum));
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
    if (m) m.setAttribute('content', dark ? '#000000' : '#ffffff');
  }
  function applyFont() {
    root.style.setProperty('--font', S.settings.fontCss);
    root.setAttribute('data-font', /^[a-z]{2,20}$/.test(S.settings.font) ? S.settings.font : 'system');
  }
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
    var cols = ['#ff3b2f', '#ff8a1f', '#ffe047', '#19b86b', '#35b4ff', '#7c5cff'];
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
  var ui = { open: {}, q: '', cat: 'all', tab: 'run', detail: null, nav: 'init', qrOpen: false, still: false, cardEdit: false, cardDraft: '', cardNo: CARD_DEF };
  var appEl = $('#app');

  function cartBtn() {
    return '<button type="button" class="icon-btn" data-act="go" data-go="#/cart" aria-label="Giỏ hàng">' + ic('cart') +
      '<span class="badge cart-badge">' + cartQty() + '</span></button>';
  }
  function menuBtn() {
    return '<button type="button" class="icon-btn menu-btn" data-act="menu" aria-haspopup="dialog" aria-label="Mục lục" title="Mục lục">' +
      '<span class="bars" aria-hidden="true"><i></i><i></i><i></i></span><span class="mb-t">Mục lục</span></button>';
  }
  function pghead(title, sub, noCart) {
    return '<div class="pghead"><button type="button" class="btn back" data-act="back">' + ic('back') + '<span>Quay lại</span></button>' +
      '<h1 class="pgtitle">' + title + (sub ? '<small>' + sub + '</small>' : '') + '</h1>' + (noCart ? '' : cartBtn()) + '</div>';
  }
  function rateHtml(r) { return '<span class="rate">' + ic('star') + '<span>' + rate1(r) + '</span></span>'; }
  /* 5200 → "5,2K+"; 900 → "900+" */
  function kText(n) {
    n = Math.max(0, parseInt(n, 10) || 0);
    if (n < 1000) return n + '+';
    var v = Math.floor(n / 100) / 10;
    return String(v % 1 === 0 ? v : v.toFixed(1)).replace('.', ',') + 'K+';
  }
  /* Hàng dưới tên món: ★ điểm (số lượt đánh giá K+) · Free ship */
  function metaHtml(d, cls) {
    return '<div class="dish-meta' + (cls ? ' ' + cls : '') + '"><span class="rate">' + ic('star') + '<span class="rv">' + rate1(d.rating) + '</span><span class="sold">(' + kText(d.sold) + ')</span></span>' +
      '<span class="fship">' + ic('truck') + '<span>Free ship</span></span></div>';
  }
  /* Nút Yêu thích: trắng khi chưa bấm, đỏ khi đã bấm. cls 'big' = dạng có chữ (trang chi tiết) */
  function favBtn(id, cls) {
    var on = !!S.fav[id], d = DISH_BY_ID[id];
    return '<button type="button" class="fav' + (cls ? ' ' + cls : '') + (on ? ' on' : '') + '" data-act="fav" data-id="' + esc(id) + '" aria-pressed="' + on + '" aria-label="Yêu thích: ' + esc(d.name) + '" title="Yêu thích">' +
      ic('heart') + (cls === 'big' ? '<span>Yêu thích</span>' : '') + '</button>';
  }

  function tbtn(id, icon, label) {
    var open = !!ui.open[id];
    return '<button type="button" class="btn tbtn" data-act="panel" data-p="' + id + '" aria-expanded="' + open + '" aria-controls="p-' + id + '">' +
      ic(icon) + '<span>' + label + '</span>' + ic('chevD', 'chev') + '</button>';
  }
  function collapse(id, inner) {
    return '<div class="collapse' + (ui.open[id] ? ' open' : '') + '" id="p-' + id + '"><div class="inner">' + inner + '</div></div>';
  }

  /* ---- Các nút chọn (có ô tích màu) ---- */
  function pnClose(id) {
    return '<button type="button" class="icon-btn sm pn-x" data-act="panel-close" data-p="' + id + '" aria-label="Đóng">' + ic('x') + '</button>';
  }
  function themePanel() {
    var opts = [['light', 'Sáng', 'sun'], ['dark', 'Tối', 'moon'], ['system', 'Hệ thống', 'monitor']].map(function (o) {
      var on = S.settings.theme === o[0];
      return '<button type="button" class="opt round' + (on ? ' active' : '') + '" role="radio" aria-checked="' + on + '" data-act="theme" data-v="' + o[0] + '">' +
        '<span class="tick">' + ic('check') + '</span>' + ic(o[2], 'ic') + '<span>' + o[1] + '</span></button>';
    }).join('');
    return '<div class="panel"><div class="group"><div class="group-title">' + ic('sun') + 'Giao diện' + pnClose('settings') + '</div><div class="chips" role="radiogroup" aria-label="Giao diện">' + opts + '</div></div></div>';
  }
  function fontPanel() {
    var opts = FONTS.map(function (f) {
      var on = S.settings.font === f.id;
      return '<button type="button" class="opt round' + (on ? ' active' : '') + '" role="radio" aria-checked="' + on + '" data-act="font" data-v="' + f.id +
        '" style="font-family:' + esc(f.css) + '"><span class="tick">' + ic('check') + '</span><span>' + esc(f.name) + '</span></button>';
    }).join('');
    return '<div class="panel"><div class="group"><div class="group-title">' + ic('type') + 'Phông chữ' + pnClose('font') + '</div><div class="fontlist" role="radiogroup" aria-label="Phông chữ">' + opts + '</div></div>' +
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
      var hay = d._n + ' ' + norm(CATS[d.cat] ? CATS[d.cat].kw : '');
      return words.every(function (w) { return hay.indexOf(w) !== -1; });
    });
  }
  function dishCard(d, i) {
    return '<article class="dish">' +
      '<button type="button" class="thumb" data-act="open" data-id="' + esc(d.id) + '" aria-label="Xem ' + esc(d.name) + '">' + imgTag(d) + '</button>' + favBtn(d.id) +
      '<div class="dish-body">' +
      '<button type="button" class="dish-name" data-act="open" data-id="' + esc(d.id) + '">' + esc(d.name) + '</button>' + metaHtml(d) +
      '<span class="price">' + money(d.price) + '</span>' +
      '<div class="add-wrap">' + addBtnHtml(d) + '</div></div></article>';
  }
  function gridInner(list) {
    if (!list.length) return '<div class="no-result" style="grid-column:1/-1"><span class="big">🔍</span>Không tìm thấy món nào phù hợp.' +
      (ui.cat !== 'all' ? '<br><button type="button" class="btn btn-pink" data-act="home-cat" data-c="all"><span>Tìm trong All</span></button>' : '') + '</div>';
    return list.map(dishCard).join('');
  }
  /* Trang chủ: món xếp theo từng nhóm, mỗi nhóm có tiêu đề chữ lớn (Emoji · tên nhóm · số món).
     Khi đang tìm kiếm thì hiện một danh sách phẳng "Kết quả cho …". */
  /* tên nhóm + số món; từ cuối dính liền với số món để số món không bị rớt xuống một dòng riêng */
  function titleWithCount(title, n) {
    var m = /^(.*?)(\S+)$/.exec(title);
    var pill = '<span class="count-pill">' + n + '</span>';
    return m ? '<span class="grp-t">' + esc(m[1]) + '<span class="nb">' + esc(m[2]) + pill + '</span></span>' : '<span class="grp-t">' + esc(title) + '</span>' + pill;
  }
  function emptyCat() {
    return '<div class="no-result"><span class="big">🍽️</span>Nhóm này chưa có món nào, sắp ra mắt. Bạn xem thử các nhóm khác nhé!' +
      '<br><button type="button" class="btn btn-pink" data-act="home-cat" data-c="all"><span>Xem tất cả món</span></button></div>';
  }
  function groupSection(c, items) {
    return '<section class="grp" id="grp-' + c + '" aria-labelledby="grp-t-' + c + '">' +
      '<h2 class="grp-title" id="grp-t-' + c + '"><span class="grp-e" aria-hidden="true">' + CATS[c].emoji + '</span>' +
      titleWithCount(CATS[c].title, items.length) + '</h2>' +
      (items.length ? '<div class="grid">' + items.map(dishCard).join('') + '</div>' : emptyCat()) + '</section>';
  }
  /* All → mọi nhóm có món, mỗi nhóm một tiêu đề lớn; chọn một nhóm → chỉ tiêu đề + món của nhóm đó (nhóm trống vẫn hiện tiêu đề với số 0) */
  function groupsHtml(list) {
    if (ui.cat !== 'all') return groupSection(ui.cat, list);
    return CAT_ORDER.map(function (c) {
      var items = list.filter(function (d) { return d.cat === c; });
      return items.length ? groupSection(c, items) : '';
    }).join('');
  }
  function homeGrid(list) {
    return ui.q.trim() ? '<div class="grid">' + gridInner(list) + '</div>' : groupsHtml(list);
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
  function catCount(c) { return DISHES.filter(function (d) { return d.cat === c; }).length; }
  /* Thanh nhóm món vuốt ngang: nút "All" + 11 nhóm, mỗi nút có Emoji · tên · số món.
     Bấm nhóm nào thì nút đó đổi màu và món của nhóm hiện ngay bên dưới (không chuyển trang). */
  function homeList() {
    var list = filterDishes(DISHES, ui.q);
    if (ui.cat !== 'all') list = list.filter(function (d) { return d.cat === ui.cat; });
    return sortedDishes(list);
  }
  function chipHtml(c) {
    var all = c === 'all', n = all ? DISHES.length : catCount(c), on = ui.cat === c;
    return '<button type="button" class="chip' + (on ? ' on' : '') + (n ? '' : ' zero') + '" data-act="home-cat" data-c="' + c + '" aria-pressed="' + on + '" style="--h:' + (all ? 50 : CATS[c].h) + '">' +
      '<span class="chip-e" aria-hidden="true">' + (all ? '✨' : CATS[c].emoji) + '</span>' +
      '<span class="chip-t">' + (all ? 'All' : esc(CATS[c].title)) + '</span><span class="chip-n">' + n + '</span></button>';
  }
  function catbarHtml() {
    return '<div class="catbar" id="catbar">' +
      '<button type="button" class="cb-arrow cb-l" data-act="catbar-go" data-d="-1" tabindex="-1" aria-hidden="true">' + ic('chevL', '', 2.6) + '</button>' +
      '<div class="cb-scroll" id="cb-scroll" role="group" aria-label="Nhóm món ăn. Vuốt ngang để xem thêm nhóm">' + ['all'].concat(CAT_ORDER).map(chipHtml).join('') + '</div>' +
      '<button type="button" class="cb-arrow cb-r" data-act="catbar-go" data-d="1" tabindex="-1" aria-hidden="true">' + ic('chevR', '', 2.6) + '</button></div>';
  }
  /* các hàm phụ của thanh nhóm món */
  function cbState() {
    var sc = $('#cb-scroll'), bar = $('#catbar');
    if (!sc || !bar) return;
    var max = sc.scrollWidth - sc.clientWidth;
    bar.classList.toggle('can-l', sc.scrollLeft > 2);
    bar.classList.toggle('can-r', sc.scrollLeft < max - 2);
  }
  function cbCenter(smooth) {
    var sc = $('#cb-scroll'), c = sc && sc.querySelector('.chip.on');
    if (!c) return;
    var left = Math.max(0, c.offsetLeft - (sc.clientWidth - c.offsetWidth) / 2);
    try { sc.scrollTo({ left: left, behavior: smooth && !reduceMotion ? 'smooth' : 'auto' }); } catch (e) { sc.scrollLeft = left; }
  }
  function cbTop() {   /* thanh nhóm dính ngay dưới thanh tìm kiếm */
    var tb = $('.topbar');
    if (!tb) return;
    var t = parseFloat(getComputedStyle(tb).top) || 0;
    document.documentElement.style.setProperty('--cb-top', Math.round(t + tb.offsetHeight + 8) + 'px');
    cbState();
  }
  function cbInit() {
    var sc = $('#cb-scroll');
    if (!sc) return;
    cbTop(); cbCenter(false); cbState();
    var raf = 0;
    sc.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; cbState(); }); }, { passive: true });
    if (ui.cbRO) { try { ui.cbRO.disconnect(); } catch (e) { /* bỏ qua */ } ui.cbRO = null; }
    if (window.ResizeObserver) {
      try { ui.cbRO = new ResizeObserver(cbTop); ui.cbRO.observe($('.topbar')); ui.cbRO.observe(sc); } catch (e) { ui.cbRO = null; }
    }
    /* chuột: kéo để cuộn ngang (cảm ứng đã vuốt được sẵn) */
    sc.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      var x0 = e.clientX, l0 = sc.scrollLeft, moved = false;
      function mv(ev) {
        var dx = ev.clientX - x0;
        if (!moved && Math.abs(dx) > 5) { moved = true; sc.classList.add('drag'); }
        if (moved) sc.scrollLeft = l0 - dx;
      }
      function up() {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
        sc.classList.remove('drag');
        if (moved) ui.cbDragT = Date.now() + 250;   // kéo xong không tính là bấm nút
      }
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    });
  }
  function cbSelect(c) {
    if (c !== 'all' && !CATS[c]) c = 'all';
    ui.cat = c;
    updateHomeList(); cbCenter(true);
    var m = $('#home-menu'), bar = $('#catbar');
    if (m && bar) {   /* đang cuộn sâu trong danh sách → đưa về đầu danh sách của nhóm vừa chọn */
      var top = m.getBoundingClientRect().top + window.pageYOffset - (parseFloat(getComputedStyle(bar).top) || 0);
      if (window.pageYOffset > top + 2) window.scrollTo(0, Math.max(0, top));
    }
    var live = $('#cat-live');
    if (live) live.textContent = (c === 'all' ? 'All' : CATS[c].title) + ': ' + (c === 'all' ? DISHES.length : catCount(c)) + ' món';
  }
  function viewHome() {
    var list = homeList();
    var rec = S.recent.slice(0, 4);
    return '<section class="page' + (ui.still ? ' still' : '') + '" id="home">' +
      '<div class="topbar">' + menuBtn() + '<label class="search">' + ic('search') +
      '<input id="q" type="search" placeholder="Tìm kiếm" aria-label="Tìm kiếm" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" value="' + esc(ui.q) + '">' +
      '<button type="button" class="clear" id="q-clear" data-act="clear-q" aria-label="Xóa tìm kiếm"' + (ui.q ? '' : ' hidden') + '>' + ic('x') + '</button></label></div>' +
      bannerHtml() +
      '<header class="hero">' +
      '<div class="stickers" aria-hidden="true"><span class="stk s1">🍔</span><span class="stk s2">🍜</span><span class="stk s3">🍚</span><span class="stk s4">🌶️</span></div>' +
      '<div class="hero-text">' +
      '<h1 class="hero-title"><span class="t1">Ăn Uống Thỏa Thích</span> <span class="t2"><span class="sep">|</span><span>Dopamine Sites</span></span></h1>' +
      '<p class="lead"><b>Ăn Uống Thỏa Thích</b> là một website đặt đồ ăn giả lập (<i>Fake Food Ordering Website</i>), được xây dựng theo phong cách <b>Dopamine Sites</b> – nơi hội tụ của màu sắc rực rỡ, giao diện sáng tạo, hiệu ứng bắt mắt và trải nghiệm tương tác đầy thú vị.</p>' +
      '<p class="lead">Website tái hiện một nền tảng đặt món ăn trực tuyến với thế giới ẩm thực phong phú. Người dùng có thể tự do khám phá thực đơn, lựa chọn món yêu thích, thêm vào giỏ hàng, đặt món và trải nghiệm quy trình thanh toán mô phỏng.</p>' +
      '<div class="visit" id="visit">' + ic('eye') + '<span>Lượt truy cập:</span><span class="num" id="visit-num">' + visitText() + '</span></div>' +
      '</div>' +
      '</header>' +
      '<section class="player" id="player" aria-label="Thông tin người chơi">' + playerHtml() + '</section>' +
      '<div class="toolbar">' + tbtn('sort', 'sort', 'Sắp xếp') + tbtn('share', 'share', 'Chia sẻ') + '</div>' +
      collapse('settings', themePanel()) + collapse('font', fontPanel()) + collapse('sort', sortPanel()) + collapse('share', sharePanel()) +
      '<section class="home-menu" id="home-menu" aria-label="Thực đơn">' + catbarHtml() +
      '<p class="sr-only" id="cat-live" role="status" aria-live="polite"></p>' +
      '<div class="sec-head" id="list-head"' + (ui.q.trim() ? '' : ' hidden') + '><h2 class="sec-title" id="list-title">' + listTitle(list.length) + '</h2></div>' +
      '<div class="groups" id="dish-grid">' + homeGrid(list) + '</div></section>' +
      '<section class="sec recent-sec"><div class="sec-head"><h2 class="sec-title">Xem gần đây</h2>' +
      '<button type="button" class="link-more" data-act="go" data-go="#/recent"><span>Xem thêm</span>' + ic('chevR') + '</button></div>' +
      (rec.length ? '<div class="recent-list">' + rec.map(function (r) { return recentCard(r, false); }).join('') + '</div>'
        : emptyBlock('👀', 'Bạn chưa xem món nào. Hãy bấm vào một món ở thực đơn nhé!')) + '</section>' +
      '<div class="dock" id="dock">' + (cartQty() ? cartDock() : ordersDock()) + '</div></section>';
  }
  /* Thanh đỏ DUY NHẤT dính đáy Trang chủ: giỏ trống → "N đơn đã đặt · Xem đơn hàng"; giỏ có món → "N món trong giỏ · tổng tiền · Xem giỏ hàng" */
  function cartDock() {
    var n = cartQty();
    return '<button type="button" class="cdock" id="cdock" data-act="go" data-go="#/cart">' +
      '<span class="cd-l"><span class="cd-n">' + n + '</span><span class="cd-t"><small>món trong giỏ</small><b class="cd-sum">' + money(sumLines(S.cart)) + '</b></span></span>' +
      '<span class="od-r"><span>Xem giỏ hàng</span><span class="od-e" aria-hidden="true">🛒</span>' + ic('chevR') + '</span></button>';
  }
  /* đo chiều cao cụm thanh đáy → --dock-h, để thông báo và thanh theo dõi đơn luôn nằm ngay trên cụm thanh (kể cả khi chữ lớn làm thanh cao hơn) */
  var dockRO = null;
  function measureDock() {
    var d = $('#dock');
    document.documentElement.style.setProperty('--dock-h', d ? Math.ceil(d.getBoundingClientRect().height) + 'px' : '0px');
  }
  function watchDock() {
    var d = $('#dock');
    if (dockRO) { try { dockRO.disconnect(); } catch (e) { /* bỏ qua */ } dockRO = null; }
    measureDock();
    if (d && window.ResizeObserver) { try { dockRO = new ResizeObserver(measureDock); dockRO.observe(d); } catch (e) { dockRO = null; } }
  }
  window.addEventListener('resize', measureDock);
  /* đổi nội dung thanh đáy tại chỗ khi giỏ đổi (thêm món ở khung ADD +, bấm −, đồng bộ giữa các tab…): có món → thanh giỏ, hết món → thanh đơn hàng */
  function syncCartDock(bump) {
    var dock = $('#dock');
    if (!dock) return;
    var n = cartQty(), c = $('#cdock'), swap = false;
    if (n && !c) { dock.innerHTML = cartDock(); swap = true; }
    else if (!n && !$('#odock')) { dock.innerHTML = ordersDock(); swap = true; }
    else if (n && c) {
      var cn = $('.cd-n', c), cs = $('.cd-sum', c), sum = money(sumLines(S.cart));
      if (cn.textContent !== String(n)) cn.textContent = String(n);
      if (cs.textContent !== sum) cs.textContent = sum;
    }
    var cur = dock.firstElementChild;
    if (swap && cur && !reduceMotion) { cur.classList.add('in'); }
    measureDock();
    if (bump && n) { var b = $('.cd-n', dock); if (b) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } }
  }
  /* Thanh dính đáy Trang chủ: số đơn đã đặt + "Xem đơn hàng" (thay cho ô Đơn hàng cũ) */
  function ordersDock() {
    return '<button type="button" class="odock" id="odock" data-act="go" data-go="#/orders">' +
      '<span class="od-l"><span class="od-n">' + S.orders.length + '</span><span class="od-t">đơn đã đặt</span></span>' +
      '<span class="od-r"><span>Xem đơn hàng</span><span class="od-e" aria-hidden="true">📜</span>' + ic('chevR') + '</span>' +
      dotHtml('orders', 'rd-a rd-od') + '</button>';
  }
  function listTitle(n) {
    return ui.q.trim() ? 'Kết quả cho “' + esc(ui.q.trim()) + '” <span class="count-pill">' + n + '</span>' : '';
  }
  function updateHomeList() {
    var list = homeList();
    var g = $('#dish-grid'), t = $('#list-title'), h = $('#list-head');
    $$('.chip').forEach(function (b) { var on = b.dataset.c === ui.cat; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    if (g) { g.innerHTML = homeGrid(list); }
    if (t) t.innerHTML = listTitle(list.length);
    if (h) h.hidden = !ui.q.trim();
    var c = $('#q-clear'); if (c) c.hidden = !ui.q;
  }

  function viewRecent() {
    var items = S.recent.filter(function (r) { return DISH_BY_ID[r.id]; });
    return '<section class="page">' + pghead('Xem gần đây', items.length + ' món đã xem') +
      (items.length ? '<div class="recent-list">' + items.map(function (r) { return recentCard(r, true); }).join('') + '</div>'
        : emptyBlock('👀', 'Bạn chưa xem món nào.', '<button type="button" class="btn btn-pink" data-act="go" data-go="#/">' + ic('home') + 'Khám phá món ăn</button>')) + '</section>';
  }

  /* ---- Chi tiết món ---- */
  function optBtn(kind, name, price, on, act) {
    return '<button type="button" class="opt' + (on ? ' active' : '') + '" role="checkbox" aria-checked="' + on + '" data-act="' + (act || 'opt') + '" data-kind="' + kind + '" data-name="' + esc(name) + '">' +
      '<span class="tick">' + ic('check') + '</span><span>' + (name ? esc(name) : 'Không có') + ' <span class="sub">– ' + money(price) + '</span></span></button>';
  }
  function optGroup(title, kind, list, chosen, act) {
    if (!list.length) return '';
    return '<div class="opt-group" id="g-' + (act ? act + '-' : '') + kind + '"><h3>' + title + '</h3><div class="chips">' + optBtn(kind, '', 0, chosen.length === 0, act) +
      list.map(function (o) { return optBtn(kind, o.name, o.price, chosen.indexOf(o.name) >= 0, act); }).join('') + '</div></div>';
  }
  /* Nhóm "Kích thước": chọn đúng 1 cỡ (nút tròn), luôn có một cỡ đang chọn */
  function sizeGroup(title, list, chosen, act) {
    if (!list.length) return '';
    return '<div class="opt-group" id="g-' + (act ? act + '-' : '') + 'size"><h3>' + title + '</h3><div class="chips" role="radiogroup" aria-label="Kích thước">' +
      list.map(function (o) {
        var on = o.name === chosen;
        return '<button type="button" class="opt round' + (on ? ' active' : '') + '" role="radio" aria-checked="' + on + '" data-act="' + (act || 'opt') + '" data-kind="size" data-name="' + esc(o.name) + '">' +
          '<span class="tick">' + ic('check') + '</span><span>' + esc(o.name) + (o.price ? ' <span class="sub">+ ' + money(o.price) + '</span>' : '') + '</span></button>';
      }).join('') + '</div></div>';
  }
  /* bật / tắt một lựa chọn trên mảng đang chọn; kind 'size' thì đổi cỡ */
  function pickOpt(sel, el) {
    var kind = el.dataset.kind, name = el.dataset.name;
    if (kind === 'size') { if (name) sel.size = name; return; }
    var arr = kind === 'spice' ? sel.spices : sel.sides;
    if (!name) arr.length = 0;
    else { var ix = arr.indexOf(name); if (ix >= 0) arr.splice(ix, 1); else arr.push(name); }
  }
  function optOn(sel, b) {
    var kind = b.dataset.kind, name = b.dataset.name;
    if (kind === 'size') return sel.size === name;
    var arr = kind === 'spice' ? sel.spices : sel.sides;
    return name ? arr.indexOf(name) >= 0 : arr.length === 0;
  }
  function detailUnit() {
    var det = ui.detail, d = DISH_BY_ID[det.id];
    return d.price + optPrice(d.spices, det.spices) + optPrice(d.sides, det.sides) + optPrice(d.sizes, det.size ? [det.size] : []);
  }
  function viewDish(id) {
    var d = DISH_BY_ID[id];
    if (ui.nav !== 'back' || !ui.detail || ui.detail.id !== id) ui.detail = { id: id, spices: [], sides: [], size: defSize(d), qty: 1 };
    touchRecent(id);
    var det = ui.detail;
    return '<section class="page">' + pghead('Chi tiết món', '') +
      '<div class="detail"><div class="gallery"><div class="stage">' +
      '<img id="stage-img" src="' + esc(imgSrc(d)) + '" data-art="' + esc(dishArt(d)) + '" alt="' + esc(d.name) + '" decoding="async" draggable="false">' +
      favBtn(d.id, 'big') + '</div></div>' +
      '<div class="info"><h1>' + esc(d.name) + '</h1>' +
      metaHtml(d, 'big') +
      '<div class="big-price">' + money(d.price) + '</div>' +
      optGroup('🌶️ Gia vị:', 'spice', d.spices, det.spices) + optGroup('🥬 Ăn kèm:', 'side', d.sides, det.sides) + sizeGroup('📏 Kích thước:', d.sizes, det.size) +
      '<div class="qty-row"><span class="lbl">Số lượng</span><div class="qty"><button type="button" data-act="qty" data-v="-1" aria-label="Giảm số lượng"' + (det.qty <= 1 ? ' disabled' : '') + '>' + ic('minus') + '</button>' +
      '<output id="d-qty" aria-live="polite">' + det.qty + '</output><button type="button" data-act="qty" data-v="1" aria-label="Tăng số lượng">' + ic('plus') + '</button></div></div>' +
      '<div class="buybar"><div class="total-line"><span>Tạm tính</span><span class="v" id="d-total">' + money(detailUnit() * det.qty) + '</span></div>' +
      '<div class="actions"><button type="button" class="btn btn-big btn-pink" data-act="add">' + ic('plus') + '<span>Thêm vào Giỏ hàng</span></button>' +
      '<button type="button" class="btn btn-big btn-yellow" data-act="buy"><span>Mua ngay</span></button></div></div></div></div></section>';
  }
  function updateDetail() {
    var det = ui.detail; if (!det) return;
    var d = DISH_BY_ID[det.id];
    $$('.opt[data-act="opt"]').forEach(function (b) {
      var on = optOn(det, b);
      b.classList.toggle('active', on); b.setAttribute('aria-checked', String(on));
    });
    var q = $('#d-qty'); if (q) q.textContent = det.qty;
    var minus = $('[data-act="qty"][data-v="-1"]'); if (minus) minus.disabled = det.qty <= 1;
    var t = $('#d-total'); if (t) { t.textContent = money(detailUnit() * det.qty); t.classList.remove('bump'); }
  }

  /* ---- Giỏ hàng ---- */
  function cartLine(l, i) {
    var d = DISH_BY_ID[l.id], ot = optText(l);
    return '<li class="ci" style="--i:' + Math.min(i, 12) + '">' +
      '<button type="button" class="pic" data-act="open" data-id="' + esc(d.id) + '" aria-label="Xem ' + esc(d.name) + '">' + imgTag(d) + '</button>' +
      '<div class="meta"><button type="button" class="nm" data-act="open" data-id="' + esc(d.id) + '">' + esc(d.name) + '</button>' +
      (ot ? '<span class="opts">' + esc(ot) + '</span>' : '') + '<span class="unit">' + money(unitPrice(l)) + '</span></div>' +
      '<div class="ci-side"><div class="qty sm"><button type="button" data-act="c-qty" data-key="' + esc(l.key) + '" data-v="-1" aria-label="' + (l.qty <= 1 ? 'Xóa món khỏi giỏ hàng' : 'Giảm') + '">' + ic('minus') + '</button>' +
      '<output>' + l.qty + '</output><button type="button" data-act="c-qty" data-key="' + esc(l.key) + '" data-v="1" aria-label="Tăng">' + ic('plus') + '</button></div>' +
      '<span class="line-total">' + money(lineTotal(l)) + '</span></div></li>';
  }
  function viewCart() {
    var n = cartQty();
    return '<section class="page' + (ui.still ? ' still' : '') + '">' + pghead('Giỏ hàng (' + n + ')', '', true) +
      (S.cart.length
        ? '<ul class="cart-list">' + S.cart.map(cartLine).join('') + '</ul>' +
          '<div class="bar" id="cart-bar">' +
          '<div class="sum"><small>Tạm tính (' + n + ' món)</small><b>' + money(sumLines(S.cart)) + '</b></div>' +
          '<button type="button" class="btn btn-pink btn-big" data-act="c-buy">' + ic('bag') + '<span>Mua hàng (' + n + ')</span></button></div>'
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
  /* ---- thẻ: bên ngoài luôn che số; bấm "Thay đổi" mới hiện đủ để sửa (tự cắt nhóm 4 số) ---- */
  function cardFmt(d) { return d.replace(/(\d{4})(?=\d)/g, '$1 '); }
  function cardMaskHtml(d) {
    var g = [d.slice(0, 4), d.slice(4, 8), d.slice(8, 12), d.slice(12, 16)], t = [g[0], g[1].slice(0, 2) + '**', '****', g[3]];
    return t.map(function (x) { return '<span class="vc-g">' + x + '</span>'; }).join(' ');   /* dấu cách thật: đọc/sao chép ra "9494 94** **** 9494" */
  }
  function cardInner() {
    var chip = '<span class="vc-chip" aria-hidden="true"></span>';
    if (ui.cardEdit) {
      return '<div class="vc-top">' + chip + '</div>' +
        '<input id="vc-in" class="vc-in" type="text" inputmode="numeric" pattern="[0-9 ]*" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="19" placeholder="XXXX XXXX XXXX XXXX" aria-label="Số thẻ" aria-describedby="vc-msg" value="' + cardFmt(ui.cardDraft) + '">' +
        '<p class="vc-msg" id="vc-msg" role="alert"></p>' +
        '<div class="vc-act"><button type="button" class="vc-chg vc-ghost" data-act="card-cancel">Hủy</button><button type="button" class="vc-chg" data-act="card-save">Lưu</button></div>';
    }
    return '<div class="vc-top">' + chip + '<button type="button" class="vc-chg" id="vc-btn" data-act="card-edit" aria-label="Thay đổi số thẻ">Thay đổi</button></div>' +
      '<p class="vc-num" id="vc-num">' + cardMaskHtml(ui.cardNo) + '</p>';
  }
  function cardBox() {
    var on = S.pay === 'visa';
    return '<div class="cardbox' + (on ? ' open' : '') + '" id="cardbox"' + (on ? '' : ' inert aria-hidden="true"') + '><div class="cardbox-in"><div class="vcard" id="vcard" role="group" aria-label="Số thẻ">' + cardInner() + '</div></div></div>';
  }
  function paintCard(focus, anim) {
    var v = $('#vcard'), el;
    if (!v) return;
    v.innerHTML = cardInner();
    el = $('#vc-in') || $('#vc-num');
    if (anim && el) el.classList.add('pop');
    if (focus) {
      var f = $('#vc-in') || $('#vc-btn');
      if (f) { try { f.focus({ preventScroll: true }); if (f.id === 'vc-in') f.setSelectionRange(f.value.length, f.value.length); } catch (x) {} }
    }
  }
  function cardTyped(e) {
    var el = e.target, raw = el.value, pos = el.selectionStart == null ? raw.length : el.selectionStart,
        before = raw.slice(0, pos).replace(/\D/g, '').length, d = raw.replace(/\D/g, ''), m = $('#vc-msg'), f, np = 0, n = 0;
    /* xóa lùi qua dấu cách: chỉ mất dấu cách → xóa luôn chữ số đứng trước */
    if (e.inputType === 'deleteContentBackward' && d.length === (ui.cardDraft || '').length && before > 0) { d = d.slice(0, before - 1) + d.slice(before); before--; }
    d = d.slice(0, 16);
    if (before > d.length) before = d.length;
    f = cardFmt(d); el.value = f;
    while (np < f.length && n < before) { if (f.charAt(np) !== ' ') n++; np++; }
    try { el.setSelectionRange(np, np); } catch (x) {}
    ui.cardDraft = d;
    if (el.hasAttribute('aria-invalid')) { el.removeAttribute('aria-invalid'); if (m) m.textContent = ''; }
  }
  function syncCardBox() {
    var bx = $('#cardbox'), on = S.pay === 'visa';
    if (!bx) return;
    bx.classList.toggle('open', on);
    if (on) { bx.removeAttribute('inert'); bx.removeAttribute('aria-hidden'); } else { bx.setAttribute('inert', ''); bx.setAttribute('aria-hidden', 'true'); }
    if (!on && ui.cardEdit) { ui.cardEdit = false; ui.cardDraft = ''; paintCard(false, false); }   /* đổi sang cách khác → bỏ sửa dở */
  }
  function couponBox(cp, disc) {
    var body;
    if (cp) {
      body = '<div class="cpn cpn-on"><span class="cpn-ic">' + icSz('check', '', 2.8, 20) + '</span><span class="cpn-t"><b>' + esc(cp) + '</b><small>' + (disc ? 'Giảm 15% · tiết kiệm ' + money(disc) : 'Đã áp dụng') + '</small></span>' +
        '<button type="button" class="icon-btn cpn-x" data-act="cpn-off" aria-label="Gỡ mã giảm giá">' + icSz('x', '', 2.4, 18) + '</button></div>';
    } else {
      body = '<div class="cpn"><div class="cpn-row"><input id="cpn-in" class="cpn-in" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20" aria-label="Mã giảm giá" placeholder="Nhập mã giảm giá" aria-describedby="cpn-msg">' +
        '<button type="button" class="btn btn-sm btn-yellow" data-act="cpn-apply">Áp dụng</button></div>' +
        '<p class="cpn-msg" id="cpn-msg" role="status"></p></div>';
    }
    return '<div class="box box-cpn"><h2>' + ic('hash') + 'Mã giảm giá</h2>' + body + '</div>';
  }
  function viewCheckout() {
    var items = S.checkout.items, total = sumLines(items), cp = couponOf(S.checkout.coupon), disc = couponDisc(total, cp);
    var pays = PAYMENTS.filter(function (p) { return !p.hide; }).map(function (p) {
      var on = S.pay === p.id;
      return '<button type="button" class="opt round' + (on ? ' active' : '') + '" role="radio" aria-checked="' + on + '" data-act="pay" data-v="' + p.id + '">' +
        '<span class="tick">' + ic('check') + '</span>' + payBadge(p) + '<span class="tx"><span>' + esc(p.name) + '</span><small>' + esc(p.sub) + '</small></span></button>';
    }).join('');
    return '<section class="page">' + pghead('Thanh toán', '', true) + '<div class="co"><div class="stack">' +
      '<div class="box"><h2>' + ic('pin') + 'Địa chỉ giao hàng:</h2><div class="addr"><span class="pin">' + ic('home') + '</span><span>Nhà mình<small>Giao tận nơi · Miễn phí giao hàng</small></span></div></div>' +
      '<div class="box"><h2>' + ic('bag') + 'Món đã chọn</h2>' + items.map(liRow).join('') + '</div>' +
      couponBox(cp, disc) +
      '<div class="box"><h2>' + ic('card') + 'Phương thức thanh toán</h2><div class="pay-list" role="radiogroup" aria-label="Phương thức thanh toán">' + pays + '</div>' + cardBox() +
      '<p class="note" style="margin-top:.8rem">' + ic('info') + '<span>Đây là website giả lập: không có giao dịch thật, vui lòng không nhập số thẻ thật.</span></p></div></div>' +
      '<aside class="box sum-box"><h2>' + ic('receipt') + 'Tóm tắt</h2>' +
      '<div class="total-line"><span>Tạm tính (' + qtyOf(items) + ' món)</span><span>' + money(total) + '</span></div>' +
      (disc ? '<div class="total-line" style="margin-top:.3rem"><span>Mã giảm giá (' + esc(cp) + ')</span><span style="color:var(--ok)">−' + money(disc) + '</span></div>' : '') +
      '<div class="total-line" style="margin-top:.3rem"><span>Phí giao hàng <small class="fs-tag">Free Ship toàn quốc</small></span><span style="color:var(--ok)">Miễn phí</span></div>' +
      '<hr class="rule">' +
      '<div class="grand"><span>Tổng cộng</span><span class="v">' + money(total - disc) + '</span></div>' +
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
        '<span>' + t[1] + '</span><span class="n">' + n + '</span>' + ((t[0] === 'deal' || t[0] === 'history') ? dotHtml('o-new', 'rd-i rd-w') : '') + '</button>';
    }).join('');
  }
  function orderCard(o, i, now) {
    var done = isDone(o, now), st = stageOf(o, now);
    var chip = done ? '<span class="chip ok">' + ic('check') + 'Đã giao</span>' : '<span class="chip run">' + ic('truck') + '<span data-stage="' + esc(o.id) + '">' + STAGE_NAME[st] + '</span></span>';
    var shown = o.items.slice(0, 2), more = o.items.length - shown.length;
    var fresh = done && !S.seen.o[o.id];   /* vừa giao xong, chưa xem */
    return '<article class="oc' + (fresh ? ' is-new' : '') + '" style="--i:' + Math.min(i, 10) + '"><div class="oc-head"><span class="code">' + esc(o.id) + (fresh ? '<span class="rd rd-i rd-s" role="img" aria-label="Đơn mới giao xong"></span>' : '') + '</span>' + chip + '</div>' +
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
      '<path d="M0 0C-13-13-17-22-17-29a17 17 0 1 1 34 0C17-22 13-13 0 0z" fill="' + color + '" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/>' +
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

  function buildCity(seed, vehicle) {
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
        s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="5" fill="#ff8a1f"/>';
        for (t = 0; t < 6; t++) s += '<rect x="' + (x + 1 + t * (w - 2) / 6) + '" y="' + (y + 1) + '" width="' + ((w - 2) / 6) + '" height="10" fill="' + (t % 2 ? '#fff' : '#ff3b2f') + '"/>';
        s += '<rect x="' + (x + w / 2 - 6) + '" y="' + (y + h - 12) + '" width="12" height="11" rx="2" fill="#fff" opacity=".85"/>';
      } else {
        s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="5" fill="#7c5cff"/>' +
          '<rect class="m-roof" x="' + (x + 4) + '" y="' + (y + 4) + '" width="' + (w - 8) + '" height="' + (h - 8) + '" rx="3"/>' +
          '<rect x="' + (x + w / 2 - 5) + '" y="' + (y + h - 12) + '" width="10" height="11" rx="2" fill="#ffe047"/>';
      }
      pins += pinSvg(x + w / 2, y + 6, kind === 'shop' ? '#ff8a1f' : '#19b86b', kind === 'shop' ? '🍜' : '🏠');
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
            '<rect style="fill:var(--' + BCOL[Math.floor(R() * BCOL.length)] + ')" x="' + x0.toFixed(1) + '" y="' + y0.toFixed(1) + '" width="' + w0.toFixed(1) + '" height="' + h0.toFixed(1) + '" rx="3"/>' +
            '<rect class="m-roof" x="' + (x0 + 3).toFixed(1) + '" y="' + (y0 + 3).toFixed(1) + '" width="' + (w0 - 6).toFixed(1) + '" height="' + (h0 - 6).toFixed(1) + '" rx="2"/>';
          if (R() < 0.45) blocks += '<rect x="' + (x0 + w0 * 0.55).toFixed(1) + '" y="' + (y0 + h0 * 0.5).toFixed(1) + '" width="7" height="6" rx="1" fill="#000" opacity=".14"/>';
        }
      }
    }

    /* xe cộ chạy nền */
    var cars = '';
    if (!reduceMotion) {
      var CC = ['#ff3b2f', '#ffe047', '#35b4ff', '#7c5cff', '#ffffff', '#19b86b'];
      for (k = 0; k < 6; k++) {
        var horiz = k % 2 === 0, dur = (14 + R() * 14).toFixed(1), col = CC[Math.floor(R() * CC.length)], fwd = R() < 0.5, p;
        if (horiz) {
          var yy = ys[Math.floor(R() * nr)] + (fwd ? 5 : -5);
          p = fwd ? 'M-30 ' + yy + 'H830' : 'M830 ' + yy + 'H-30';
          cars += '<rect x="-7" y="-3.5" width="14" height="7" rx="3" fill="' + col + '" stroke="rgba(0,0,0,.35)" stroke-width="1"><animateMotion dur="' + dur + 's" begin="-' + (R() * 14).toFixed(1) + 's" repeatCount="indefinite" path="' + p + '"/></rect>';
        } else {
          var xx = xs[Math.floor(R() * nc)] + (fwd ? 5 : -5);
          p = fwd ? 'M' + xx + ' -30V550' : 'M' + xx + ' 550V-30';
          cars += '<rect x="-3.5" y="-7" width="7" height="14" rx="3" fill="' + col + '" stroke="rgba(0,0,0,.35)" stroke-width="1"><animateMotion dur="' + dur + 's" begin="-' + (R() * 14).toFixed(1) + 's" repeatCount="indefinite" path="' + p + '"/></rect>';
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
      '<g id="veh" transform="translate(' + pts[0][0] + ' ' + pts[0][1] + ')" style="opacity:0"><circle class="m-pulse" r="16" fill="#ff3b2f" opacity=".5"/>' +
      '<circle r="15.5" fill="#fff" stroke="#ff3b2f" stroke-width="3.2"/><text class="m-bob" y="6.5" font-size="19" text-anchor="middle">' + (vehicle || STARTER.e) + '</text></g></svg>';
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
    var city = buildCity(hashStr(o.id), shipperOf(o).e);
    return '<section class="page">' + pghead('Theo dõi đơn hàng', '') + '<div class="track"><div class="left"><div class="map-wrap">' + city.svg +
      '<div class="map-eta' + (done ? ' done' : '') + '" id="t-eta"><small id="t-eta-l">' + (done ? 'Hoàn tất' : 'Giao tới nhà sau') + '</small><b id="t-eta-v">' + (done ? 'Đã giao' : mmss(o.createdAt + o.total - now)) + '</b></div>' +
      '<div class="map-ban">' + ic('truck') + '<span id="t-ban">' + BAN[st] + '</span></div></div></div>' +
      '<div class="right stack"><div class="code-row"><span class="code-badge">' + ic('hash') + '<span>' + esc(o.id) + '</span></span>' +
      '<span class="sh-badge" title="Shipper giao đơn này"><span class="e">' + shipperOf(o).e + '</span><span>' + esc(shipperOf(o).n) + '</span></span></div>' +
      '<div class="unlock-line" id="t-unlock"' + (unlockLineHtml(o) ? '' : ' hidden') + '>' + unlockLineHtml(o) + '</div>' +
      '<div class="success" id="t-success"' + (done ? '' : ' hidden') + '>' + ic('okc') + '<span>Đã giao hàng thành công!</span></div>' +
      '<div class="box"><div class="steps" id="t-steps">' + stepsHtml(o, now) + '</div></div>' +
      '<div class="box"><h2>' + ic('bag') + 'Đơn hàng của bạn</h2>' + o.items.map(liRow).join('') +
      '<div class="total-line" style="margin-top:.6rem"><span>' + ic('pin', '') + ' Giao tới: <b>Nhà mình</b></span></div>' +
      '<div class="total-line"><span>Thanh toán: <b>' + esc(payOf(o.pay).name) + '</b></span></div>' +
      (o.disc > 0 ? '<div class="total-line"><span>Mã giảm giá (' + esc(o.code || '') + ')</span><b style="color:var(--ok)">−' + money(o.disc) + '</b></div>' : '') +
      '<div class="total-line"><span>Phí giao hàng: <b>Miễn phí</b> <small class="fs-tag">Free Ship toàn quốc</small></span></div>' +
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
    ctx.fillStyle = '#0a0a0a'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffe047'; ctx.fillRect(0, 0, W, 14);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#fff'; ctx.font = '900 56px ' + ff; ctx.fillText('🍔 Ăn Uống Thỏa Thích', W / 2, 92);
    ctx.font = '700 28px ' + ff; ctx.fillStyle = '#ffe047'; ctx.fillText('Dopamine Sites', W / 2, 136);

    var cx = 44, cy = 170, cw = W - 88, ch = H - cy - 96;
    ctx.fillStyle = '#fff'; rrPath(ctx, cx, cy, cw, ch, 44); ctx.fill();

    var x = cx + 44, iw = cw - 88, y = cy + 44, right = x + iw;
    ctx.save(); rrPath(ctx, x, y, iw, 470, 34); ctx.clip();
    var sc = Math.max(iw / img.width, 470 / img.height), w2 = img.width * sc, h2 = img.height * sc;
    ctx.drawImage(img, x + (iw - w2) / 2, y + (470 - h2) / 2, w2, h2); ctx.restore();
    y += 470 + 44;

    var label = done ? '✓ Đã giao hàng thành công' : shipperOf(o).e + ' ' + STAGE_NAME[st];
    ctx.font = '800 32px ' + ff; ctx.textAlign = 'left';
    var tw = ctx.measureText(label).width + 56;
    ctx.fillStyle = done ? '#19b86b' : '#ff8a1f'; rrPath(ctx, x, y, tw, 60, 30); ctx.fill();
    ctx.fillStyle = '#0a0a0a'; ctx.textBaseline = 'middle'; ctx.fillText(label, x + 28, y + 31);
    ctx.textBaseline = 'alphabetic'; y += 60 + 50;

    ctx.fillStyle = '#65656f'; ctx.font = '700 26px ' + ff; ctx.fillText('Mã đơn hàng', x, y); y += 58;
    ctx.fillStyle = '#0a0a0a'; ctx.font = '900 56px ' + ff; ctx.fillText(o.id, x, y); y += 50;
    ctx.fillStyle = '#65656f'; ctx.font = '600 27px ' + ff;
    ctx.fillText('Thời gian đặt: ' + whenText(o.createdAt), x, y); y += 40;
    ctx.fillText('Địa chỉ giao hàng: Nhà mình', x, y); y += 40;
    ctx.fillText('Thanh toán: ' + payOf(o.pay).name, x, y); y += 36;

    function divider() {
      ctx.save(); ctx.strokeStyle = 'rgba(10,10,10,.28)'; ctx.lineWidth = 3; ctx.setLineDash([10, 10]);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(right, y); ctx.stroke(); ctx.restore(); y += 40;
    }
    divider();
    var shown = o.items.slice(0, 6);
    shown.forEach(function (it) {
      var dd = dishOf(it), price = money(it.unit * it.qty);
      ctx.font = '800 33px ' + ff; ctx.fillStyle = '#d52a19'; ctx.textAlign = 'right'; ctx.fillText(price, right, y);
      var pw = ctx.measureText(price).width;
      ctx.fillStyle = '#0a0a0a'; ctx.textAlign = 'left'; ctx.fillText(fitText(ctx, dd.name + ' x' + it.qty, iw - pw - 24), x, y);
      var ot = optText(it);
      if (ot) { y += 36; ctx.font = '600 24px ' + ff; ctx.fillStyle = '#65656f'; ctx.fillText(fitText(ctx, ot, iw), x, y); }
      y += 52;
    });
    if (o.items.length > shown.length) {
      ctx.font = '700 26px ' + ff; ctx.fillStyle = '#65656f'; ctx.fillText('+ ' + (o.items.length - shown.length) + ' món khác', x, y); y += 46;
    }
    divider();
    ctx.font = '900 38px ' + ff; ctx.fillStyle = '#0a0a0a'; ctx.textAlign = 'left'; ctx.fillText('Tổng cộng', x, y + 6);
    ctx.fillStyle = '#d52a19'; ctx.font = '900 52px ' + ff; ctx.textAlign = 'right'; ctx.fillText(money(o.sum), right, y + 6);
    y += 40;
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffe047'; ctx.font = '800 30px ' + ff;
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
     16b. LÕI GAME: XP · LEVEL · SHIPPER · CHUỖI NGÀY · NHIỆM VỤ · THÀNH TÍCH
     ========================================================================== */
  var G = { evt: null, mq: [], day: '' };
  function evt() {
    return G.evt || (G.evt = { orders: [], xp: 0, coins: 0, levels: [], ach: [], streaks: [], ups: [], login: false, full: false });
  }
  function ownedCount() { return Object.keys(S.game.owned).length; }
  function groupOwned(gi) { return SH_LIST.filter(function (s) { return s.g === gi && S.game.owned[s.k]; }).length; }
  function shEmoji(k) { return SH_BY[k] ? SH_BY[k].e : STARTER.e; }
  function curShipper() {
    var s = SH_BY[S.game.shipper];
    return s ? { e: s.e, n: s.n, k: s.k, g: s.g } : { e: STARTER.e, n: STARTER.n, k: '', g: -1 };
  }

  /* --- ngày (theo giờ máy) --- */
  function dkey(ts) { var d = new Date(ts); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function dnum(k) { var p = k.split('-'); return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000); }

  /* --- chuỗi ngày: tính lại từ danh sách ngày đã hoàn thành (không bị lệch) --- */
  function streakInfo(kind) {
    var st = S.game[kind], nums = Object.keys(st.days).map(dnum).sort(function (a, b) { return a - b; });
    var best = 0, run = 0, prev = null, has = {};
    nums.forEach(function (n) {
      has[n] = 1; run = (prev !== null && n === prev + 1) ? run + 1 : 1;
      if (run > best) best = run;
      prev = n;
    });
    var tn = dnum(dkey(Date.now())), cur = 0, start = 0, c = has[tn] ? tn : (has[tn - 1] ? tn - 1 : null);
    if (c !== null) { while (has[c]) { c--; cur++; } start = c + 1; }
    return { cur: cur, best: Math.max(best, st.best || 0), start: start, today: !!has[tn], total: nums.length };
  }
  function markDay(kind, key) {
    var st = S.game[kind];
    if (st.days[key]) return false;
    st.days[key] = 1;
    var keys = Object.keys(st.days);
    if (keys.length > 800) { keys.sort(); delete st.days[keys[0]]; }
    var info = streakInfo(kind);
    if (info.best > st.best) st.best = info.best;
    evt().ups.push({ kind: kind, cur: info.cur });
    return true;
  }
  function checkMilestones(kind) {
    var st = S.game[kind], info = streakInfo(kind);
    if (info.best > st.best) st.best = info.best;
    if (!info.cur) return;
    MILES[kind].forEach(function (m) {
      if (info.cur < m[0]) return;
      var key = m[0] + '@' + info.start;
      if (st.claimed[key]) return;
      st.claimed[key] = 1;
      addXp(m[1], m[2]);
      evt().streaks.push({ kind: kind, days: m[0], xp: m[1], coins: m[2] });
    });
  }

  /* --- XP · xu · lên cấp --- */
  function addXp(n, coins) {
    var g = S.game, before = lvInfo(g.xp).lv, e = evt();
    g.xp += n; g.coins += coins || 0; e.xp += n; e.coins += coins || 0;
    var after = lvInfo(g.xp).lv;
    for (var l = before + 1; l <= after; l++) {
      var rc = lvReward(l);
      g.coins += rc; e.coins += rc;
      g.levelLog.unshift({ lv: l, t: Date.now(), xp: g.xp });
      e.levels.push({ lv: l, title: titleOf(l), newTitle: titleOf(l) !== titleOf(l - 1), coins: rc });
    }
    if (g.levelLog.length > 120) g.levelLog.length = 120;
  }

  /* --- mở khóa Shipper: chỉ chọn trong số Shipper CHƯA sở hữu, không bao giờ cấp lại --- */
  function unlockShipper(orderId, ts) {
    var g = S.game, free = SH_LIST.filter(function (s) { return !g.owned[s.k]; });
    if (!free.length) { evt().full = true; return null; }
    var s = free[Math.floor(Math.random() * free.length)], from = g.shipper;
    g.owned[s.k] = { t: ts, o: orderId };
    g.history.unshift({ k: s.k, t: ts, o: orderId, f: from });
    g.shipper = s.k;
    return { s: s, from: from };
  }

  /* --- hoàn thành đơn hàng (kể cả đơn giao xong lúc bạn đóng trang) --- */
  function processOrders() {
    var g = S.game, now = Date.now(), list = S.orders.filter(function (o) { return isDone(o, now) && !g.done[o.id]; });
    if (!list.length) return false;
    list.sort(function (a, b) { return (a.createdAt + a.total) - (b.createdAt + b.total); });
    list.forEach(function (o) {
      var ts = o.createdAt + o.total, q = qtyOf(o.items || []);
      g.done[o.id] = ts;
      var un = unlockShipper(o.id, ts);
      g.stats.orders++;
      var xp = 50 + Math.min(q, 10) * 5, co = 10 + Math.min(q, 10) * 2;
      addXp(xp, co);
      evt().orders.push({ id: o.id, xp: xp, coins: co, from: un ? un.from : g.shipper, to: un ? un.s.k : '' });
      markDay('order', dkey(ts));
      if (dkey(ts) === dkey(now)) taskEvent('deliver');
    });
    return true;
  }

  /* --- nhiệm vụ mỗi ngày (3 nhiệm vụ, đổi theo ngày) --- */
  function ensureTasks() {
    var g = S.game, today = dkey(Date.now()), same = g.tasks.date === today;
    if (same && g.tasks.list.length >= 3) return false;
    var r = rng(hashStr('aut-tasks-' + today)), pool = TASKS.slice();
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1)), t = pool[i]; pool[i] = pool[j]; pool[j] = t;
    }
    var list = same ? g.tasks.list.slice() : [];   // cùng ngày mà thiếu nhiệm vụ → bổ sung, giữ tiến độ cũ
    pool.forEach(function (t) {
      if (list.length < 3 && !list.some(function (x) { return x.id === t.id; })) list.push({ id: t.id, p: 0, k: [], c: 0 });
    });
    g.tasks = { date: today, list: list };
    return true;
  }
  function taskEvent(ev, key) {
    ensureTasks();
    var hit = false;
    S.game.tasks.list.forEach(function (it) {
      var t = TASK_BY[it.id];
      if (!t || t.ev !== ev || it.p >= t.goal) return;
      if (t.uniq) { if (it.k.indexOf(String(key)) >= 0) return; it.k.push(String(key)); }
      it.p = Math.min(t.goal, it.p + 1); hit = true;
      if (it.p >= t.goal) toast('Hoàn thành nhiệm vụ: ' + t.t + '. Vào Hồ sơ để nhận thưởng');
    });
    if (hit) { save(); if (parseRoute().name === 'profile') rerender(); }
  }
  function claimTask(id) {
    var g = S.game, it = g.tasks.list.filter(function (x) { return x.id === id; })[0], t = TASK_BY[id];
    if (!it || !t || it.c || it.p < t.goal) return;
    it.c = 1; g.tasksDone++;
    toast('Nhận thưởng: +' + t.xp + ' XP, +' + t.coins + ' xu');
    sfx('coin');
    addXp(t.xp, t.coins);
    afterGain();
  }

  /* --- thành tích --- */
  function checkAch() {
    var g = S.game, again = true, guard = 0;
    while (again && guard++ < 12) {
      again = false;
      ACHS.forEach(function (a) {
        if (g.ach[a.id] || a.val() < a.goal) return;
        g.ach[a.id] = Date.now();
        addXp(a.xp, a.coins);
        evt().ach.push(a);
        again = true;
      });
    }
  }

  function loginToday() {
    if (!markDay('login', dkey(Date.now()))) return false;
    addXp(DAILY_LOGIN.xp, DAILY_LOGIN.coins);
    evt().login = true;
    return true;
  }
  function afterGain() {
    checkMilestones('login'); checkMilestones('order'); checkAch();
    saveNow();   // ghi ngay (không chờ) để 2 tab không cùng nhận thưởng một đơn
    flush();
    refreshGameUI();
    refreshDots();
  }
  // Nhịp chạy mỗi giây + lúc mở trang: qua ngày mới → điểm danh; có đơn vừa giao → nhận thưởng
  function gameTick() {
    var today = dkey(Date.now()), did = false;
    if (G.day !== today) { G.day = today; did = loginToday() || did; ensureTasks(); did = true; }
    did = processOrders() || did;
    if (did) afterGain();
    pumpModals();
  }

  /* --- hàng đợi hộp thoại chúc mừng (không đè lên hộp thoại đang mở) --- */
  function queueModal(html, kind) { G.mq.push({ html: html, kind: kind }); }
  function pumpModals() {
    if (!G.mq.length || document.hidden || $('.modal-back')) return;
    var m = G.mq.shift();
    openModal(m.html, function () { setTimeout(pumpModals, 320); });
    if (m.kind === 'big') { confetti(); sfx('win'); }
  }
  function flush() {
    var e = G.evt;
    if (!e) return;
    G.evt = null;
    if (e.login) {
      var up = e.ups.filter(function (u) { return u.kind === 'login'; })[0];
      toast('Điểm danh hôm nay: +' + DAILY_LOGIN.xp + ' XP, +' + DAILY_LOGIN.coins + ' xu' + (up && up.cur >= 2 ? ' · 🔥 Chuỗi ' + up.cur + ' ngày' : ''));
    }
    if (e.orders.length) queueModal(orderModalHtml(e), 'big');
    else if (e.streaks.length || e.ach.length) queueModal(rewardModalHtml(e), 'big');
    if (e.levels.length) queueModal(levelModalHtml(e), 'big');
  }
  function refreshGameUI() {
    var r = parseRoute(), p = $('#player');
    if (p) p.innerHTML = playerHtml();
    if (r.name === 'profile' || r.name === 'shippers' || r.name === 'streak') rerender();
    else if (r.name === 'track') {
      var o = findOrder(r.arg), u = $('#t-unlock');
      if (o && u) { u.innerHTML = unlockLineHtml(o); u.hidden = !u.innerHTML; }
    }
  }

  /* ==========================================================================
     16c. GIAO DIỆN GAME: THẺ NGƯỜI CHƠI · HỒ SƠ · BỘ SƯU TẬP SHIPPER · CHUỖI NGÀY · HỘP THOẠI
     ========================================================================== */
  SH_LIST.forEach(function (x) { x.nn = norm(x.n + ' ' + SH_GROUPS[x.g]); });
  ui.sh = { q: '', g: -1, s: 'all' };
  ui.cal = null;

  function num(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function dateText(ts) { var d = new Date(ts); return pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + clock(ts); }
  function rwHtml(xp, coins) {
    return (xp > 0 ? '<span class="rw">+' + num(xp) + ' XP</span>' : '') + (coins > 0 ? '<span class="rw">+' + num(coins) + ' xu</span>' : '');
  }
  function xpBar(L) {
    var p = L.max ? 100 : Math.round(L.into / L.need * 100);
    return '<span class="xpbar" role="progressbar" aria-label="Tiến độ lên cấp" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p + '"><i style="width:' + p + '%"></i></span>';
  }
  function xpText(L) {
    return L.max ? 'Đã đạt cấp tối đa' : num(L.into) + ' / ' + num(L.need) + ' XP · còn ' + num(L.need - L.into) + ' XP để lên cấp ' + (L.lv + 1);
  }
  function plural0(n, w) { return n + ' ' + w; }

  /* ---- Thẻ người chơi trên trang chủ ---- */
  function plChip(go, icon, val, lbl, off, dot) {
    return '<button type="button" class="pl-chip' + (off ? ' off' : '') + '" data-act="go" data-go="' + go + '"><span class="i">' + icon + (dot ? dotHtml(dot, 'rd-a rd-ch') : '') + '</span>' +
      '<span class="t"><b>' + val + '</b><small>' + lbl + '</small></span></button>';
  }
  function playerHtml() {
    var g = S.game, L = lvInfo(g.xp), sh = curShipper(), lg = streakInfo('login'), od = streakInfo('order');
    return '<button type="button" class="pl-main" data-act="go" data-go="#/profile" aria-label="Mở hồ sơ của bạn">' +
      '<span class="pl-av"><span class="pl-emo">' + sh.e + '</span><span class="pl-lv">Cấp ' + L.lv + '</span>' + dotHtml('profile', 'rd-a rd-av') + '</span>' +
      '<span class="pl-info"><span class="pl-title">' + esc(titleOf(L.lv)) + '</span>' +
      '<span class="pl-meta">Shipper hiện tại: <b>' + esc(sh.n) + '</b></span>' + xpBar(L) +
      '<span class="pl-xp">' + xpText(L) + '</span></span>' + ic('chevR', 'pl-go') + '</button>' +
      '<div class="pl-stats">' +
      plChip('#/profile', ic('coin'), num(g.coins), 'Xu') +
      plChip('#/streak/login', '🔥', plural0(lg.cur, 'ngày'), 'Chuỗi đăng nhập', !lg.cur) +
      plChip('#/streak/order', '🚚', plural0(od.cur, 'ngày'), 'Chuỗi đặt đơn', !od.cur, 'st-order') +
      plChip('#/shippers', '🧩', ownedCount() + '/' + SH_TOTAL, 'Shipper', false, 'shipper') + '</div>';
  }

  /* ---- Trang Hồ sơ ---- */
  function taskRows() {
    if (ensureTasks()) save();
    return S.game.tasks.list.map(function (it) {
      var t = TASK_BY[it.id], ready = it.p >= t.goal, p = Math.round(it.p / t.goal * 100);
      var act = it.c ? '<span class="chip ok">' + ic('check') + 'Đã nhận</span>'
        : (ready ? '<button type="button" class="btn btn-sm btn-green" data-act="q-claim" data-id="' + esc(it.id) + '">' + ic('check') + 'Nhận thưởng</button>'
          : '');
      return '<li class="task' + (it.c ? ' got' : (ready ? ' ready' : '')) + '"><span class="tk-ic">' + (ready ? ic('check') : ic('clip')) + '</span>' +
        '<div class="tk-body"><b>' + esc(t.t) + '</b><span class="tk-bar"><i style="width:' + p + '%"></i></span>' +
        '<span class="rws"><span class="tk-n">' + it.p + '/' + t.goal + '</span>' + rwHtml(t.xp, t.coins) + '</span></div>' + (act ? '<div class="tk-act">' + act + '</div>' : '') + '</li>';
    }).join('');
  }
  function achRows() {
    var g = S.game, list = ACHS.map(function (a) {
      var v = Math.min(a.goal, a.val()), got = !!g.ach[a.id];
      return { a: a, v: v, got: got, p: got ? 1 : v / a.goal };
    });
    list.sort(function (x, y) { return (x.got - y.got) || (y.p - x.p); });
    var shown = ui.achAll ? list : list.slice(0, 6);
    return { n: list.filter(function (x) { return x.got; }).length, html: shown.map(function (r) {
      return '<li class="ach' + (r.got ? ' got' : '') + '"><span class="ach-ic">' + r.a.ic + '</span><div class="ach-b"><b>' + esc(r.a.name) + '</b><small>' + esc(r.a.desc) + '</small>' +
        (r.got ? '<span class="rws"><span class="rw ok">' + ic('check') + 'Đã đạt · ' + esc(dateText(g.ach[r.a.id])) + '</span></span>'
          : '<span class="tk-bar"><i style="width:' + Math.round(r.p * 100) + '%"></i></span><span class="rws"><span class="tk-n">' + num(r.v) + '/' + num(r.a.goal) + '</span>' + rwHtml(r.a.xp, r.a.coins) + '</span>') +
        '</div></li>';
    }).join('') };
  }
  function viewProfile() {
    var g = S.game, L = lvInfo(g.xp), sh = curShipper(), nx = L.lv + 1, lg = streakInfo('login'), od = streakInfo('order');
    var nextRw = L.max ? 'Bạn đã đạt cấp cao nhất. Tuyệt vời!'
      : 'Cấp ' + nx + ': +' + num(lvReward(nx)) + ' xu' + (titleOf(nx) !== titleOf(L.lv) ? ' và danh hiệu “' + titleOf(nx) + '”' : '');
    var ach = achRows(), log = g.levelLog, logShown = ui.lvAll ? log : log.slice(0, 5);
    return '<section class="page' + (ui.still ? ' still' : '') + '" id="profile">' + pghead('Hồ sơ của bạn', 'Cấp ' + L.lv + ' · ' + esc(titleOf(L.lv))) +
      '<div class="pf-hero"><div class="pf-av"><span class="pf-emo">' + sh.e + '</span></div><div class="pf-info">' +
      '<span class="pf-lv">Cấp ' + L.lv + '</span><h2 class="pf-title">' + esc(titleOf(L.lv)) + '</h2>' +
      '<span class="pf-sh">Shipper hiện tại: <b>' + esc(sh.n) + '</b></span>' + xpBar(L) + '<span class="pf-xp">' + xpText(L) + '</span>' +
      '<span class="pf-next">' + ic('star') + '<span><b>Phần thưởng kế tiếp</b> ' + esc(nextRw) + '</span></span></div></div>' +
      '<div class="pf-stats">' +
      '<div class="pf-st"><span class="i">' + ic('coin') + '</span><b>' + num(g.coins) + '</b><small>Xu</small></div>' +
      '<div class="pf-st"><span class="i">⚡</span><b>' + num(g.xp) + '</b><small>Tổng XP</small></div>' +
      '<div class="pf-st"><span class="i">🧾</span><b>' + num(g.stats.orders) + '</b><small>Đơn đã giao</small></div>' +
      '<div class="pf-st"><span class="i">🧩</span><b>' + ownedCount() + '/' + SH_TOTAL + '</b><small>Shipper</small></div></div>' +
      '<div class="pf-links">' +
      '<button type="button" class="btn btn-pink" data-act="go" data-go="#/shippers">' + ic('trophy') + '<span>Bộ sưu tập Shipper</span>' + dotHtml('shipper', 'rd-i rd-w') + '</button>' +
      '<button type="button" class="btn btn-yellow" data-act="go" data-go="#/streak/login"><span>🔥</span><span>Chuỗi đăng nhập: ' + lg.cur + ' ngày</span></button>' +
      '<button type="button" class="btn btn-orange" data-act="go" data-go="#/streak/order"><span>🚚</span><span>Chuỗi đặt đơn: ' + od.cur + ' ngày</span>' + dotHtml('st-order', 'rd-i rd-w') + '</button></div>' +
      '<section class="sec sm"><div class="sec-head"><h2 class="sec-title">Nhiệm vụ hôm nay' + dotHtml('tasks', 'rd-i rd-t') + '</h2></div><ul class="tasks">' + taskRows() + '</ul>' +
      '<p class="hint">Nhiệm vụ đổi mới mỗi ngày. Hoàn thành rồi bấm “Nhận thưởng” để cộng XP và xu.</p></section>' +
      '<section class="sec sm"><div class="sec-head"><h2 class="sec-title">Thành tích <span class="count-pill">' + ach.n + '/' + ACHS.length + '</span></h2>' +
      '<button type="button" class="link-more" data-act="tog" data-k="achAll"><span>' + (ui.achAll ? 'Thu gọn' : 'Xem tất cả') + '</span>' + ic(ui.achAll ? 'chevD' : 'chevR') + '</button></div>' +
      '<ul class="ach-grid">' + ach.html + '</ul></section>' +
      '<section class="sec sm"><div class="sec-head"><h2 class="sec-title">Lịch sử lên cấp</h2>' +
      (log.length > 5 ? '<button type="button" class="link-more" data-act="tog" data-k="lvAll"><span>' + (ui.lvAll ? 'Thu gọn' : 'Xem tất cả (' + log.length + ')') + '</span>' + ic(ui.lvAll ? 'chevD' : 'chevR') + '</button>' : '') + '</div>' +
      (log.length ? '<ul class="lvlog">' + logShown.map(function (l) {
        return '<li><span class="n">' + l.lv + '</span><span class="tx"><b>Lên cấp ' + l.lv + ' · ' + esc(titleOf(l.lv)) + '</b><small>' + esc(dateText(l.t)) + ' · tổng ' + num(l.xp) + ' XP</small></span></li>';
      }).join('') + '</ul>' : emptyBlock('⭐', 'Chưa lên cấp lần nào. Hoàn thành đơn hàng để nhận XP nhé!')) + '</section></section>';
  }

  /* ---- Trang Bộ sưu tập Shipper ---- */
  function shFiltered() {
    var q = norm(ui.sh.q), raw = ui.sh.q.trim(), own = S.game.owned, g = ui.sh.g, s = ui.sh.s;
    return SH_LIST.filter(function (x) {
      if (g >= 0 && x.g !== g) return false;
      if (s === 'own' && !own[x.k]) return false;
      if (s === 'lock' && own[x.k]) return false;
      if (q && x.nn.indexOf(q) < 0 && x.e.indexOf(raw) < 0) return false;
      return true;
    });
  }
  function shCell(x) {
    var o = S.game.owned[x.k], cur = S.game.shipper === x.k;
    return '<button type="button" class="shc ' + (o ? 'own' : 'lock') + (cur ? ' cur' : '') + '" data-act="sh-info" data-k="' + esc(x.k) + '" aria-label="' + esc(x.n) + (o ? ', đã sở hữu' : ', chưa sở hữu') + '">' +
      '<span class="e">' + x.e + '</span><span class="n">' + esc(x.n) + '</span>' +
      (cur ? '<span class="tag">Đang dùng</span>' : (o ? '' : '<span class="lk">' + ic('lock') + '</span>')) +
      (ui.shNew && ui.shNew[x.k] ? '<span class="rd rd-a rd-ch" role="img" aria-label="Shipper mới"></span>' : '') + '</button>';
  }
  function shGridHtml() {
    var list = shFiltered();
    if (!list.length) return '<div style="grid-column:1/-1">' + emptyBlock('🔍', 'Không tìm thấy Shipper nào phù hợp.') + '</div>';
    return list.map(shCell).join('');
  }
  function shFilterHtml() {
    var o = ownedCount(), sts = [['all', 'Tất cả', SH_TOTAL], ['own', 'Đã sở hữu', o], ['lock', 'Chưa sở hữu', SH_TOTAL - o]];
    var a = sts.map(function (s) {
      var on = ui.sh.s === s[0];
      return '<button type="button" class="fch' + (on ? ' on' : '') + '" role="radio" aria-checked="' + on + '" data-act="sh-st" data-v="' + s[0] + '"><span>' + s[1] + '</span><em>' + s[2] + '</em></button>';
    }).join('');
    var gs = '<button type="button" class="fch' + (ui.sh.g < 0 ? ' on' : '') + '" role="radio" aria-checked="' + (ui.sh.g < 0) + '" data-act="sh-grp" data-v="-1"><span>Tất cả nhóm</span></button>' +
      SH_GROUPS.map(function (n, gi) {
        var on = ui.sh.g === gi;
        return '<button type="button" class="fch' + (on ? ' on' : '') + '" role="radio" aria-checked="' + on + '" data-act="sh-grp" data-v="' + gi + '"><span class="fe">' + SH_ICONS[gi] + '</span><span>' + esc(n) + '</span><em>' + groupOwned(gi) + '/' + SH_GTOTAL[gi] + '</em></button>';
      }).join('');
    return '<div class="fch-row" role="radiogroup" aria-label="Lọc theo trạng thái">' + a + '</div><div class="fch-row" role="radiogroup" aria-label="Lọc theo nhóm">' + gs + '</div>';
  }
  function histRows() {
    var h = S.game.history, shown = ui.histAll ? h : h.slice(0, 8);
    return shown.map(function (r) {
      var s = SH_BY[r.k], f = r.f && SH_BY[r.f] ? SH_BY[r.f] : null;
      if (!s) return '';
      return '<li class="hi"><span class="hi-e">' + s.e + '</span><span class="hi-t"><b>' + esc(s.n) + '</b><small>' + esc(dateText(r.t)) + (r.o ? ' · đơn ' + esc(r.o) : '') + '</small></span>' +
        (f ? '<span class="hi-f">thay ' + f.e + '</span>' : '') + '</li>';
    }).join('');
  }
  function viewShippers() {
    var g = S.game, sh = curShipper(), n = ownedCount(), raw = n / SH_TOTAL * 100, pct = n >= SH_TOTAL ? 100 : (raw < 10 ? Math.floor(raw * 10) / 10 : Math.floor(raw)), full = n >= SH_TOTAL, h = g.history;
    var grp = sh.g >= 0 ? SH_GROUPS[sh.g] : 'Khởi đầu';
    return '<section class="page' + (ui.still ? ' still' : '') + '" id="shippers">' + pghead('Bộ sưu tập Shipper', n + '/' + SH_TOTAL + ' đã sở hữu') +
      '<div class="sh-top"><div class="sh-cur"><span class="sh-cur-e">' + sh.e + '</span><span class="sh-cur-t"><small>Shipper hiện tại</small><b>' + esc(sh.n) + '</b><em>Nhóm ' + esc(grp) + '</em></span></div>' +
      '<div class="sh-prog"><div class="sh-nums"><span><b>' + n + '</b> đã sở hữu</span><span><b>' + (SH_TOTAL - n) + '</b> chưa sở hữu</span><span><b>' + String(pct).replace('.', ',') + '%</b> hoàn thành</span></div>' +
      '<span class="xpbar" role="progressbar" aria-label="Tiến độ sưu tập" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(raw) + '"><i style="width:' + (n ? Math.max(2, raw) : 0) + '%"></i></span>' +
      '<p class="hint">Mỗi đơn giao thành công mở khóa 1 Shipper mới, ngẫu nhiên và không bao giờ trùng.</p></div></div>' +
      (full ? '<div class="sh-full"><span>🏆</span><div><b>Chúc mừng! Bạn đã hoàn thành bộ sưu tập</b><small>Bạn sở hữu đủ ' + SH_TOTAL + ' Shipper. Không còn Shipper mới để mở khóa.</small></div></div>' : '') +
      '<div class="topbar"><label class="search">' + ic('search') +
      '<input id="sq" type="search" placeholder="Tìm Shipper theo tên hoặc emoji" aria-label="Tìm Shipper" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" value="' + esc(ui.sh.q) + '">' +
      '<button type="button" class="clear" id="sq-clear" data-act="sh-clear" aria-label="Xóa tìm kiếm"' + (ui.sh.q ? '' : ' hidden') + '>' + ic('x') + '</button></label></div>' +
      '<div class="fchips" id="sh-filters">' + shFilterHtml() + '</div>' +
      '<p class="hint" id="sh-count">' + shCountText() + '</p>' +
      '<div class="sh-grid" id="sh-grid">' + shGridHtml() + '</div>' +
      '<section class="sec sm"><div class="sec-head"><h2 class="sec-title">Lịch sử Shipper</h2>' +
      (h.length > 8 ? '<button type="button" class="link-more" data-act="tog" data-k="histAll"><span>' + (ui.histAll ? 'Thu gọn' : 'Xem tất cả (' + h.length + ')') + '</span>' + ic(ui.histAll ? 'chevD' : 'chevR') + '</button>' : '') + '</div>' +
      (h.length ? '<ul class="hist">' + histRows() + '</ul>' : emptyBlock('🛵', 'Chưa mở khóa Shipper nào. Hoàn thành một đơn hàng để nhận Shipper đầu tiên!')) + '</section></section>';
  }
  function shCountText() { return 'Hiển thị ' + shFiltered().length + ' / ' + SH_TOTAL + ' Shipper'; }
  function updateShGrid() {
    var f = $('#sh-filters'), g = $('#sh-grid'), c = $('#sh-count'), x = $('#sq-clear');
    if (f) f.innerHTML = shFilterHtml();
    if (g) g.innerHTML = shGridHtml();
    if (c) c.textContent = shCountText();
    if (x) x.hidden = !ui.sh.q;
  }
  function shInfoHtml(k) {
    var s = SH_BY[k]; if (!s) return '';
    var o = S.game.owned[k], cur = S.game.shipper === k, ord = o && o.o ? findOrder(o.o) : null;
    var rows = '<div class="kv"><span>Nhóm</span><b>' + esc(SH_GROUPS[s.g]) + '</b></div>' +
      '<div class="kv"><span>Trạng thái</span><b>' + (o ? 'Đã sở hữu' : 'Chưa sở hữu') + '</b></div>' +
      (o ? '<div class="kv"><span>Ngày mở khóa</span><b>' + esc(dateText(o.t)) + '</b></div>' : '') +
      (o && o.o ? '<div class="kv"><span>Mở khóa ở đơn</span><b>' + esc(o.o) + '</b></div>' : '');
    var acts = o
      ? (cur ? '<span class="chip ok">' + ic('check') + 'Đang là Shipper hiện tại</span>'
        : '<button type="button" class="btn btn-pink" data-act="sh-use" data-k="' + esc(k) + '">' + ic('check') + '<span>Dùng Shipper này</span></button>') +
      (ord ? '<button type="button" class="btn" data-act="go-close" data-go="#/track/' + encodeURIComponent(ord.id) + '">' + ic('receipt') + '<span>Xem đơn đã mở khóa</span></button>' : '')
      : '<p class="hint">Hoàn thành đơn hàng để có cơ hội mở khóa Shipper này.</p>';
    return '<button type="button" class="icon-btn x" data-act="close" aria-label="Đóng">' + ic('x') + '</button>' +
      '<div class="sh-big' + (o ? '' : ' lock') + '"><span>' + s.e + '</span></div><h2 class="sh-h">' + esc(s.n) + '</h2>' +
      '<div class="kvs">' + rows + '</div><div class="actions">' + acts + '</div>';
  }

  /* ---- Trang Chuỗi ngày ---- */
  var WD = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  function calHtml(kind) {
    var st = S.game[kind], now = new Date(), tk = dkey(now.getTime()), info = streakInfo(kind), i, d;
    var c = ui.cal && ui.cal.kind === kind ? ui.cal : (ui.cal = { kind: kind, y: now.getFullYear(), m: now.getMonth() });
    var keys = Object.keys(st.days).sort(), firstKey = keys.length ? keys[0] : tk, fn = dnum(firstKey);
    var fy = +firstKey.slice(0, 4), fm = +firstKey.slice(5, 7) - 1, cm = c.y * 12 + c.m, nm = now.getFullYear() * 12 + now.getMonth();
    var lead = (new Date(c.y, c.m, 1).getDay() + 6) % 7, dim = new Date(c.y, c.m + 1, 0).getDate(), cells = '';
    for (i = 0; i < lead; i++) cells += '<li class="cd blank" aria-hidden="true"></li>';
    for (d = 1; d <= dim; d++) {
      var key = c.y + '-' + pad2(c.m + 1) + '-' + pad2(d), n = dnum(key), cls = 'cd', mark = '', lab = d + '/' + (c.m + 1);
      if (st.days[key]) {
        var run = info.cur > 0 && n >= info.start && n < info.start + info.cur;
        cls += ' done' + (run ? ' run' : ''); mark = run ? '🔥' : ic('check'); lab += ': đã hoàn thành';
      } else if (key === tk) { cls += ' today'; lab += ': hôm nay, chưa hoàn thành'; }
      else if (key < tk && n >= fn) { cls += ' miss'; mark = ic('x'); lab += ': chưa hoàn thành'; }
      else if (key > tk) cls += ' future';
      if (key === tk) cls += ' now';
      cells += '<li class="' + cls + '" aria-label="' + lab + '"><b>' + d + '</b><span class="mk">' + mark + '</span></li>';
    }
    return '<div class="cal-head"><button type="button" class="icon-btn sm" data-act="cal-nav" data-v="-1" aria-label="Tháng trước"' + (cm > fy * 12 + fm ? '' : ' disabled') + '>' + ic('chevL') + '</button>' +
      '<h3>Tháng ' + (c.m + 1) + ' / ' + c.y + '</h3>' +
      '<button type="button" class="icon-btn sm" data-act="cal-nav" data-v="1" aria-label="Tháng sau"' + (cm < nm ? '' : ' disabled') + '>' + ic('chevR') + '</button></div>' +
      '<ol class="cal-wd" aria-hidden="true">' + WD.map(function (w) { return '<li>' + w + '</li>'; }).join('') + '</ol><ol class="cal-grid">' + cells + '</ol>' +
      '<div class="cal-legend"><span><i class="lg run">🔥</i>Trong chuỗi hiện tại</span><span><i class="lg done">' + ic('check') + '</i>Đã hoàn thành</span><span><i class="lg miss">' + ic('x') + '</i>Chưa hoàn thành</span></div>';
  }
  function milesHtml(kind, info) {
    var firstNext = MILES[kind].filter(function (m) { return info.cur < m[0]; })[0];
    return MILES[kind].map(function (m) {
      var got = info.cur >= m[0], p = Math.min(100, Math.round(info.cur / m[0] * 100));
      return '<li class="ms' + (got ? ' got' : '') + (m === firstNext ? ' next' : '') + '"><span class="ms-d"><b>' + m[0] + '</b><small>ngày</small></span>' +
        '<div class="ms-b"><b>Chuỗi ' + m[0] + ' ngày liên tiếp</b><span class="rws">' + (got ? '' : '<span class="tk-n">' + info.cur + '/' + m[0] + '</span>') + rwHtml(m[1], m[2]) + '</span>' +
        (got ? '' : '<span class="tk-bar"><i style="width:' + p + '%"></i></span>') + '</div>' +
        (got ? '<span class="ms-s"><span class="chip ok">' + ic('check') + 'Đã nhận</span></span>' : '') + '</li>';
    }).join('');
  }
  function viewStreak(kind) {
    var info = streakInfo(kind), isL = kind === 'login', f = Math.min(1, info.cur / 30);
    var tabs = ['login', 'order'].map(function (k) {
      var on = k === kind;
      return '<button type="button" class="tab' + (on ? ' active' : '') + '" role="tab" aria-selected="' + on + '" data-act="st-tab" data-v="' + k + '" data-n="0" style="--sel:' + (k === 'login' ? 'var(--yellow)' : 'var(--orange)') + '">' +
        '<span>' + (k === 'login' ? '🔥' : '🚚') + ' ' + STREAK_NAME[k] + '</span>' + (k === 'order' ? dotHtml('st-order', 'rd-i rd-w') : '') + '</button>';
    }).join('');
    var note;
    if (isL) note = 'Bạn đã điểm danh hôm nay. Mỗi ngày mở trang web là một ngày trong chuỗi. Hãy quay lại vào ngày mai để giữ chuỗi!';
    else if (info.today) note = 'Hôm nay bạn đã có đơn giao thành công. Quay lại vào ngày mai để giữ chuỗi nhé!';
    else if (info.cur) note = 'Chuỗi ' + info.cur + ' ngày đang chờ bạn! Hoàn thành thêm 1 đơn hôm nay để giữ chuỗi.';
    else note = 'Một ngày được tính khi có ít nhất 1 đơn hàng giao thành công. Hoàn thành 1 đơn để bắt đầu chuỗi!';
    var sparks = '<i></i><i></i><i></i><i></i><i></i><i></i>';
    return '<section class="page' + (ui.still ? ' still' : '') + '" id="streak">' + pghead(STREAK_NAME[kind], info.cur + ' ngày liên tiếp') +
      '<div class="tabs" role="tablist">' + tabs + '</div>' +
      '<div class="fire-card' + (info.cur ? '' : ' cold') + '" style="--f:' + f.toFixed(2) + '"><div class="flame-wrap"><span class="flame" aria-hidden="true">🔥</span><span class="sparks" aria-hidden="true">' + sparks + '</span></div>' +
      '<div class="fire-body"><div class="fire-num"><b>' + info.cur + '</b><span>ngày liên tiếp</span></div>' +
      '<div class="fire-kv"><span>Chuỗi dài nhất <b>' + info.best + '</b></span><span>Tổng số ngày <b>' + info.total + '</b></span></div>' +
      '<p class="fire-note">' + note + '</p>' +
      (!isL && !info.today ? '<button type="button" class="btn btn-pink" data-act="go" data-go="#/">' + ic('bag') + '<span>Đặt món ngay</span></button>' : '') + '</div></div>' +
      '<div class="st-grid"><section class="sec sm"><div class="sec-head"><h2 class="sec-title">Lịch theo dõi</h2></div><div class="cal" id="cal">' + calHtml(kind) + '</div></section>' +
      '<section class="sec sm"><div class="sec-head"><h2 class="sec-title">Phần thưởng chuỗi</h2></div><ul class="miles">' + milesHtml(kind, info) + '</ul>' +
      '<p class="hint">Mỗi mốc được thưởng 1 lần cho mỗi chuỗi. Nếu chuỗi bị đứt, bạn có thể nhận lại các mốc ở chuỗi mới.</p></section></div></section>';
  }

  /* ---- Hộp thoại chúc mừng ---- */
  function xBtn() { return '<button type="button" class="icon-btn x" data-act="close" aria-label="Đóng">' + ic('x') + '</button>'; }
  function extrasHtml(e) {
    var out = [];
    ['login', 'order'].forEach(function (k) {
      var u = e.ups.filter(function (x) { return x.kind === k; }).pop();
      if (u && u.cur >= 2) out.push('<li><span class="ex-i">🔥</span><span class="ex-t"><b>' + STREAK_NAME[k] + ': ' + u.cur + ' ngày liên tiếp</b></span></li>');
    });
    e.streaks.forEach(function (s) {
      out.push('<li><span class="ex-i">🎁</span><span class="ex-t"><b>Mốc ' + s.days + ' ngày · ' + STREAK_NAME[s.kind] + '</b><small>+' + num(s.xp) + ' XP · +' + num(s.coins) + ' xu</small></span></li>');
    });
    e.ach.slice(0, 8).forEach(function (a) {
      out.push('<li><span class="ex-i">' + a.ic + '</span><span class="ex-t"><b>Thành tích: ' + esc(a.name) + '</b><small>+' + num(a.xp) + ' XP · +' + num(a.coins) + ' xu</small></span></li>');
    });
    if (e.ach.length > 8) out.push('<li><span class="ex-i">✨</span><span class="ex-t"><b>và ' + (e.ach.length - 8) + ' thành tích khác</b></span></li>');
    return out.length ? '<ul class="ex-list">' + out.join('') + '</ul>' : '';
  }
  function orderModalHtml(e) {
    var n = e.orders.length, news = e.orders.filter(function (o) { return o.to; }), full = ownedCount() >= SH_TOTAL, body, sub;
    sub = n === 1 ? 'Mã đơn: ' + esc(e.orders[0].id) : n + ' đơn hàng vừa giao xong';
    if (news.length) {
      var last = news[news.length - 1], s = SH_BY[last.to], old = last.from && SH_BY[last.from] ? SH_BY[last.from] : STARTER;
      body = '<div class="cel-stage"><span class="cel-rays" aria-hidden="true"></span><span class="cel-old" aria-hidden="true">' + old.e + '</span>' +
        '<span class="cel-arrow" aria-hidden="true">' + ic('chevR') + '</span><span class="cel-new">' + s.e + '</span></div>' +
        '<div class="cel-unlock">' + ic('check') + '<span>Mở khóa Shipper thành công!</span></div>' +
        '<div class="cel-name">' + esc(s.n) + '</div><div class="cel-sub">Nhóm ' + esc(SH_GROUPS[s.g]) + ' · ' + (old === STARTER || !last.from ? 'thay cho ' + STARTER.e + ' ' + esc(STARTER.n) : 'thay cho ' + old.e + ' ' + esc(old.n)) + '</div>';
      if (news.length > 1) {
        body += '<div class="cel-multi"><small>Bạn nhận được ' + news.length + ' Shipper mới</small><div>' + news.slice(0, 40).map(function (o) { return '<span title="' + esc(SH_BY[o.to].n) + '">' + SH_BY[o.to].e + '</span>'; }).join('') +
          (news.length > 40 ? '<em>+' + (news.length - 40) + '</em>' : '') + '</div></div>';
      }
      if (full) body += '<div class="cel-full">🏆 Bạn đã sưu tầm đủ ' + SH_TOTAL + ' Shipper. Bộ sưu tập hoàn tất!</div>';
    } else {
      body = '<div class="cel-stage cel-done"><span class="cel-rays" aria-hidden="true"></span><span class="cel-new">🏆</span></div>' +
        '<div class="cel-name">Bộ sưu tập đã hoàn tất!</div><div class="cel-sub">Bạn đã sở hữu đủ ' + SH_TOTAL + ' Shipper nên không còn Shipper mới để mở khóa. Cảm ơn bạn đã đồng hành!</div>';
    }
    return xBtn() + '<h2 class="cel-h">' + ic('okc') + ' Giao hàng thành công!</h2><p class="cel-p">' + sub + '</p>' + body +
      '<div class="cel-rw"><small>Tổng thưởng</small><div>' + rwHtml(e.xp, e.coins) + '</div></div>' + extrasHtml(e) +
      '<div class="actions"><button type="button" class="btn btn-pink" data-act="go-close" data-go="#/shippers">' + ic('trophy') + '<span>Xem bộ sưu tập</span></button>' +
      '<button type="button" class="btn btn-yellow" data-act="close"><span>Tuyệt vời!</span></button></div>';
  }
  function rewardModalHtml(e) {
    var u = e.ups.filter(function (x) { return x.kind === 'login' || x.kind === 'order'; }).pop();
    return xBtn() + '<h2 class="cel-h">🎉 Chúc mừng bạn!</h2><div class="cel-stage cel-small"><span class="cel-rays" aria-hidden="true"></span><span class="cel-new fire">' + (e.streaks.length ? '🔥' : '🏅') + '</span></div>' +
      (u && e.streaks.length ? '<div class="cel-name">Chuỗi ' + u.cur + ' ngày</div>' : '') +
      '<div class="cel-rw"><small>Tổng thưởng</small><div>' + rwHtml(e.xp, e.coins) + '</div></div>' + extrasHtml(e) +
      '<div class="actions"><button type="button" class="btn btn-yellow" data-act="close"><span>Tuyệt vời!</span></button></div>';
  }
  function levelModalHtml(e) {
    var lv = e.levels, a = lv[0], b = lv[lv.length - 1], coins = lv.reduce(function (s, x) { return s + x.coins; }, 0);
    var nt = lv.filter(function (x) { return x.newTitle; }).pop(), L = lvInfo(S.game.xp);
    return xBtn() + '<h2 class="cel-h">⭐ Lên cấp!</h2><div class="cel-stage cel-small"><span class="cel-rays" aria-hidden="true"></span><span class="lvl-num">' + b.lv + '</span></div>' +
      '<div class="cel-name">' + (lv.length > 1 ? 'Cấp ' + (a.lv - 1) + ' → Cấp ' + b.lv : 'Cấp ' + b.lv) + '</div><div class="cel-sub">' + esc(b.title) + '</div>' +
      (nt ? '<div class="cel-unlock">' + ic('star') + '<span>Danh hiệu mới: ' + esc(nt.title) + '</span></div>' : '') +
      '<div class="cel-rw"><small>Thưởng lên cấp</small><div><span class="rw">+' + num(coins) + ' xu</span></div></div>' +
      '<p class="cel-p">' + (L.max ? 'Bạn đã đạt cấp cao nhất!' : xpText(L)) + '</p>' +
      '<div class="actions"><button type="button" class="btn btn-pink" data-act="go-close" data-go="#/profile"><span>Xem hồ sơ</span></button>' +
      '<button type="button" class="btn btn-yellow" data-act="close"><span>Tiếp tục</span></button></div>';
  }
  function unlockLineHtml(o) {
    var h = S.game.history.filter(function (r) { return r.o === o.id; })[0], s = h && SH_BY[h.k];
    if (!s) return '';
    return '<span class="unl-e">' + s.e + '</span><span><b>Đã mở khóa Shipper mới: ' + esc(s.n) + '</b><small>Nhóm ' + esc(SH_GROUPS[s.g]) + '</small></span>';
  }
  function shipperOf(o) { return o && o.sh && SH_BY[o.sh] ? SH_BY[o.sh] : { e: STARTER.e, n: STARTER.n, k: '' }; }

  /* ==========================================================================
     16e. ÂM THANH · ÂM LƯỢNG 0–100 · NÚT "ADD +"
     Âm thanh được tạo trực tiếp bằng Web Audio (không cần file, chạy được khi ngoại tuyến).
     ========================================================================== */
  var AU = { ctx: null, master: null, played: false, gesture: false, lastBlip: 0 };
  function getVol() {
    var v = S && S.settings ? S.settings.volume : 60;
    return typeof v === 'number' && isFinite(v) ? clamp(Math.round(v), 0, 100) : 60;
  }
  function audioCtx() {
    if (AU.ctx) return AU.ctx;
    try {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      AU.ctx = new C();
      AU.master = AU.ctx.createGain();
      AU.master.connect(AU.ctx.destination);
    } catch (e) { AU.ctx = null; }
    return AU.ctx;
  }
  function wakeAudio(c) {
    try { if (c.state === 'suspended') { var p = c.resume(); if (p && p.catch) p.catch(function () { /* chưa được phép phát */ }); } } catch (e) { /* bỏ qua */ }
  }
  // [tần số đầu, tần số cuối, độ dài (s), kiểu sóng, độ lớn, độ trễ (s)]
  var SFX = {
    tick:  [[1500, 1000, 0.035, 'triangle', 0.2]],
    add:   [[520, 780, 0.09, 'sine', 0.55], [780, 1170, 0.13, 'sine', 0.45, 0.07]],
    minus: [[620, 380, 0.1, 'sine', 0.45]],
    vol:   [[880, 880, 0.09, 'sine', 0.5]],
    coin:  [[988, 988, 0.07, 'square', 0.16], [1319, 1319, 0.24, 'square', 0.16, 0.07]],
    ok:    [[523, 523, 0.1, 'triangle', 0.45], [659, 659, 0.1, 'triangle', 0.45, 0.09], [784, 784, 0.1, 'triangle', 0.45, 0.18], [1047, 1047, 0.32, 'triangle', 0.5, 0.27]],
    win:   [[784, 784, 0.12, 'triangle', 0.5], [988, 988, 0.12, 'triangle', 0.5, 0.1], [1175, 1175, 0.12, 'triangle', 0.5, 0.2], [1568, 1568, 0.42, 'triangle', 0.55, 0.3], [2093, 2093, 0.26, 'sine', 0.22, 0.4]]
  };
  function tone(c, t0, n) {
    var o = c.createOscillator(), g = c.createGain(), dur = n[2];
    o.type = n[3];
    o.frequency.setValueAtTime(n[0], t0);
    if (n[1] !== n[0]) o.frequency.exponentialRampToValueAtTime(n[1], t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(n[4], t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(AU.master);
    o.start(t0); o.stop(t0 + dur + 0.03);
  }
  function sfx(name) {
    AU.played = true;                       // đã có âm riêng → không phát thêm tiếng "tách" chung
    var v = getVol(), seq = SFX[name];
    if (!v || !seq || !AU.gesture) return;  // chưa chạm vào trang thì trình duyệt không cho phát tiếng
    var c = audioCtx();
    if (!c) return;
    try {
      wakeAudio(c);
      AU.master.gain.setValueAtTime(Math.pow(v / 100, 1.7) * 0.9, c.currentTime);
      var t0 = c.currentTime + 0.01;
      seq.forEach(function (n) { tone(c, t0 + (n[5] || 0), n); });
    } catch (e) { /* bỏ qua */ }
  }

  function volIcon(v) { return v === 0 ? 'volOff' : v <= 33 ? 'volLow' : v <= 66 ? 'volMid' : 'volHigh'; }
  function syncVol() {
    var box = $('#vol');
    if (!box) return;
    var v = getVol(), n = $('#vol-n'), r = $('#vol-r'), i = $('#vol-i'), m = $('#vol-minus'), p = $('#vol-plus');
    box.style.setProperty('--p', v + '%');
    box.classList.toggle('is-mute', v === 0);
    if (n) n.textContent = String(v);
    if (r) { if (+r.value !== v) r.value = String(v); r.setAttribute('aria-valuetext', v ? v + ' trên 100' : 'Tắt tiếng'); }
    if (i) { i.innerHTML = ic(volIcon(v)); i.setAttribute('aria-label', v ? 'Tắt tiếng' : 'Bật âm thanh'); }
    if (m) m.setAttribute('aria-disabled', String(v <= 0));
    if (p) p.setAttribute('aria-disabled', String(v >= 100));
  }
  function setVol(v, quiet) {
    v = clamp(Math.round(v), 0, 100);
    S.settings.volume = v;
    if (v > 0) S.settings.volLast = v;
    save();
    syncVol();
    if (!quiet && v > 0) {
      var now = Date.now();
      if (now - AU.lastBlip > 90) { AU.lastBlip = now; sfx('vol'); }
    }
  }
  var holdT = 0, holdI = 0;
  function stopHold() { clearTimeout(holdT); clearInterval(holdI); holdT = holdI = 0; }
  function volStep(d) {
    var v = getVol(), n = clamp(v + d, 0, 100);
    if (!$('#vol') || n === v) { stopHold(); return; }
    setVol(n);
  }
  function volHtml() {
    var v = getVol();
    return '<li class="mn-vol-li"><div class="mn-vol' + (v ? '' : ' is-mute') + '" id="vol" style="--p:' + v + '%" role="group" aria-labelledby="vol-t">' +
      '<div class="vol-top"><button type="button" class="vol-i" id="vol-i" data-act="vol-mute" aria-label="' + (v ? 'Tắt tiếng' : 'Bật âm thanh') + '">' + ic(volIcon(v)) + '</button>' +
      '<span class="vol-t" id="vol-t">Âm lượng</span>' +
      '<span class="vol-num"><output id="vol-n" for="vol-r">' + v + '</output><small>/100</small></span></div>' +
      '<div class="vol-row">' +
      '<button type="button" class="vol-b" id="vol-minus" data-act="vol" data-v="-5" aria-label="Giảm âm lượng" aria-disabled="' + (v <= 0) + '">' + ic('minus') + '</button>' +
      '<input type="range" id="vol-r" min="0" max="100" step="1" value="' + v + '" aria-label="Âm lượng" aria-valuetext="' + (v ? v + ' trên 100' : 'Tắt tiếng') + '">' +
      '<button type="button" class="vol-b" id="vol-plus" data-act="vol" data-v="5" aria-label="Tăng âm lượng" aria-disabled="' + (v >= 100) + '">' + ic('plus') + '</button>' +
      '</div></div></li>';
  }

  /* ---- Nút "ADD +" trên thẻ món: mở khung thêm nhanh (ảnh · tên · sao · giá · gia vị · ăn kèm · số lượng · tạm tính) ---- */
  function addBtnHtml(d) {
    return '<button type="button" class="btn btn-violet add-btn" data-act="quick-add" data-id="' + esc(d.id) + '" aria-haspopup="dialog" aria-label="Thêm ' + esc(d.name) + ' vào giỏ hàng"><span>ADD</span>' + ic('plus', '', 3.2) + '</button>';
  }
  function qaUnit() {
    var q = ui.qa, d = DISH_BY_ID[q.id];
    return d.price + optPrice(d.spices, q.spices) + optPrice(d.sides, q.sides) + optPrice(d.sizes, q.size ? [q.size] : []);
  }
  function qaHtml() {
    var q = ui.qa, d = DISH_BY_ID[q.id];
    return '<button type="button" class="icon-btn x" data-act="close" aria-label="Đóng">' + ic('x') + '</button>' +
      '<div class="qa-top"><span class="qa-pic">' + imgTag(d) + '</span><div class="qa-info"><h2 class="qa-name">' + esc(d.name) + '</h2>' +
      metaHtml(d) +
      '<div class="qa-price">' + money(d.price) + '</div></div></div>' +
      '<div class="qa-scroll">' +
      optGroup('🌶️ Gia vị:', 'spice', d.spices, q.spices, 'qa-opt') + optGroup('🥬 Ăn kèm:', 'side', d.sides, q.sides, 'qa-opt') + sizeGroup('📏 Kích thước:', d.sizes, q.size, 'qa-opt') +
      '<div class="qty-row"><span class="lbl">Số lượng</span><div class="qty"><button type="button" data-act="qa-qty" data-v="-1" aria-label="Giảm số lượng"' + (q.qty <= 1 ? ' disabled' : '') + '>' + ic('minus') + '</button>' +
      '<output id="qa-qty" aria-live="polite">' + q.qty + '</output><button type="button" data-act="qa-qty" data-v="1" aria-label="Tăng số lượng">' + ic('plus') + '</button></div></div></div>' +
      '<div class="qa-foot"><div class="total-line"><span>Tạm tính</span><span class="v" id="qa-total">' + money(qaUnit() * q.qty) + '</span></div>' +
      '<button type="button" class="btn btn-big btn-pink" data-act="qa-add">' + ic('plus') + '<span>Thêm vào Giỏ hàng</span></button></div>';
  }
  function openQuick(id) {
    if (!DISH_BY_ID[id]) return;
    ui.qa = { id: id, spices: [], sides: [], size: defSize(DISH_BY_ID[id]), qty: 1 };
    openModal(qaHtml(), function () { ui.qa = null; });
    var back = $('#modal-root .modal-back'), box = $('#modal-root .modal');
    if (back) back.classList.add('sheet');
    if (box) box.setAttribute('aria-label', 'Thêm ' + DISH_BY_ID[id].name + ' vào giỏ hàng');
  }
  function updateQuick() {
    var q = ui.qa; if (!q) return;
    $$('.opt[data-act="qa-opt"]').forEach(function (b) {
      var on = optOn(q, b);
      b.classList.toggle('active', on); b.setAttribute('aria-checked', String(on));
    });
    var n = $('#qa-qty'); if (n) n.textContent = q.qty;
    var m = $('[data-act="qa-qty"][data-v="-1"]'); if (m) m.disabled = q.qty <= 1;
    var t = $('#qa-total'); if (t) t.textContent = money(qaUnit() * q.qty);
  }

  /* ==========================================================================
     16f. THANH THEO DÕI ĐƠN NỔI (emoji Shipper · đếm ngược · trạng thái · chạm để theo dõi)
     ========================================================================== */
  var OTP_TXT = ['', 'Chờ quán xác nhận', 'Quán đang chuẩn bị', 'Đang giao'];
  var otpEl = null, otpSig = '';
  // đơn đang chạy sắp tới nơi nhất (bỏ đơn đã ẩn và đơn đang mở trang theo dõi)
  function otpPick(now, skipId) {
    var best = null, n = 0, off = S.pillOff || {};
    S.orders.forEach(function (o) {
      if (typeof o.total !== 'number' || isDone(o, now) || off[o.id] || o.id === skipId) return;
      n++;
      if (!best || o.createdAt + o.total < best.createdAt + best.total) best = o;
    });
    return { o: best, n: n };
  }
  function otpHtml(o, st, n) {
    var sh = shipperOf(o);
    return '<button type="button" class="otp-main" data-act="otp-open" data-id="' + esc(o.id) + '" aria-label="Theo dõi đơn hàng ' + esc(o.id) + ': ' + OTP_TXT[st] + '">' +
      '<span class="otp-e" aria-hidden="true">' + sh.e + (n > 1 ? '<i class="otp-n">' + n + '</i>' : '') + '</span>' +
      '<span class="otp-t"><b class="otp-time" id="otp-time">' + mmss(o.createdAt + o.total - Date.now()) + '</b>' +
      '<span class="otp-s">' + OTP_TXT[st] + ' — chạm để theo dõi</span></span></button>' +
      '<button type="button" class="otp-x" data-act="otp-x" data-id="' + esc(o.id) + '" aria-label="Ẩn thanh theo dõi đơn hàng">' + ic('x', '', 3) + '</button>';
  }
  function otpUpdate() {
    var r = parseRoute(), now = Date.now();
    var pk = otpPick(now, r.name === 'track' ? r.arg : ''), o = pk.o;
    var hide = !o || r.name === 'dish' || r.name === 'cart' || r.name === 'checkout';   // các trang này đã có thanh nút ở đáy
    if (!otpEl) {
      if (hide) return;
      otpEl = document.createElement('div');
      otpEl.id = 'otp'; otpEl.className = 'otp'; otpEl.setAttribute('role', 'region'); otpEl.setAttribute('aria-label', 'Đơn hàng đang giao');
      otpEl.hidden = true;
      otpEl.addEventListener('click', onClick);
      document.body.appendChild(otpEl);
    }
    if (hide) {
      if (!otpEl.hidden) { otpEl.hidden = true; otpSig = ''; document.body.classList.remove('has-otp'); }
      return;
    }
    var st = stageOf(o, now), sig = o.id + '|' + st + '|' + pk.n;
    if (sig !== otpSig || otpEl.hidden) { otpSig = sig; otpEl.innerHTML = otpHtml(o, st, pk.n); }
    var t = $('#otp-time'); if (t) t.textContent = mmss(o.createdAt + o.total - now);
    if (otpEl.hidden) { otpEl.hidden = false; document.body.classList.add('has-otp'); }
  }

  /* ==========================================================================
     16d. MỤC LỤC (MENU 3 GẠCH)
     ========================================================================== */
  function mnIcon(i) { return '<span class="mn-i" aria-hidden="true">' + (/^[a-zA-Z]+$/.test(i) ? ic(i) : i) + '</span>'; }
  function mnGo(hash, icon, label, meta) {
    var cur = (location.hash || '#/') === hash;
    return '<li><button type="button" class="mn-item' + (cur ? ' cur' : '') + '" data-act="go-close" data-go="' + hash + '"' + (cur ? ' aria-current="page"' : '') + '>' +
      mnIcon(icon) + '<span class="mn-t">' + label + '</span>' + (meta ? '<span class="mn-m">' + meta + '</span>' : '') + ic('chevR', 'mn-go') + '</button></li>';
  }
  function mnAct(act, data, icon, label, meta) {
    return '<li><button type="button" class="mn-item" data-act="' + act + '"' + data + '>' + mnIcon(icon) + '<span class="mn-t">' + label + '</span>' +
      (meta ? '<span class="mn-m">' + meta + '</span>' : '') + ic('chevR', 'mn-go') + '</button></li>';
  }
  function mnGroup(title, items) { return '<div class="mn-group"><p class="mn-cap">' + title + '</p><ul class="mn-list">' + items.join('') + '</ul></div>'; }
  function menuHtml() {
    return '<button type="button" class="icon-btn x" data-act="close" aria-label="Đóng mục lục">' + ic('x') + '</button>' +
      '<h2 class="mn-title"><span class="bars" aria-hidden="true"><i></i><i></i><i></i></span>Mục lục</h2>' +
      '<ul class="mn-list mn-top">' + mnGo('#/', 'home', 'Trang chủ', '') +
        mnGo('#/orders', '📜', 'Đơn hàng', (S.orders.length ? S.orders.length + ' đơn' : '') + dotHtml('orders', 'rd-i')) + '</ul>' +
      installCard() +
      mnGroup('Tùy chỉnh', [
        mnAct('menu-panel', ' data-p="settings"', 'gear', 'Cài đặt', ''),
        mnAct('menu-panel', ' data-p="font"', 'type', 'Đổi phông chữ', ''),
        volHtml()
      ]) +
      mnGroup('Thông tin', [
        mnGo('#/guide', 'info', 'Hướng dẫn', ''),
        mnGo('#/privacy', 'lock', 'Quyền riêng tư', ''),
        mnGo('#/terms', 'file', 'Điều khoản', '')
      ]);
  }
  function openMenu() {
    openModal(menuHtml());
    var back = $('#modal-root .modal-back'), box = $('#modal-root .modal');
    if (back) back.classList.add('drawer');
    if (box) box.setAttribute('aria-label', 'Mục lục');
  }
  function syncPanels() {
    $$('.toolbar .tbtn').forEach(function (b) { b.setAttribute('aria-expanded', String(!!ui.open[b.dataset.p])); });
    $$('.collapse[id^="p-"]').forEach(function (c) { c.classList.toggle('open', !!ui.open[c.id.slice(2)]); });
  }
  function scrollToToolbar() {
    var t = $('.toolbar');
    if (t) t.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }

  /* ==========================================================================
     16g. BANNER SLIDER QUẢNG CÁO (tranh món ăn vẽ bằng SVG · hoạt động offline)
     ========================================================================== */
  var bnSeed = 7;
  function bnRnd() { bnSeed = (bnSeed * 16807) % 2147483647; return (bnSeed - 1) / 2147483646; }
  function bnR(x) { return Math.round(x * 10) / 10; }
  function bnU(p, n) { return 'url(#' + p + n + ')'; }
  function bnG(x, y, rot, s, inner) {
    return '<g transform="translate(' + bnR(x) + ' ' + bnR(y) + ')' + (rot ? ' rotate(' + rot + ')' : '') + (s && s !== 1 ? ' scale(' + s + ')' : '') + '">' + inner + '</g>';
  }
  function bnStop(o, c, a) { return '<stop offset="' + o + '" stop-color="' + c + '"' + (a != null ? ' stop-opacity="' + a + '"' : '') + '/>'; }
  function bnLin(id, x1, y1, x2, y2, stops) {
    return '<linearGradient id="' + id + '" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '">' + stops + '</linearGradient>';
  }
  function bnRad(id, cx, cy, r, stops) {
    return '<radialGradient id="' + id + '" cx="' + cx + '" cy="' + cy + '" r="' + r + '">' + stops + '</radialGradient>';
  }

  /* gradient + bộ lọc dùng chung cho mọi tranh (id có tiền tố p để không trùng giữa các slide) */
  function bnDefs(p, extra) {
    return '<defs>' +
      '<filter id="' + p + 'bl" x="-40%" y="-80%" width="180%" height="260%"><feGaussianBlur stdDeviation="9"/></filter>' +
      '<filter id="' + p + 'b2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.4"/></filter>' +
      bnLin(p + 'lf', 0, 0, 1, 1, bnStop(0, '#a6ea62') + bnStop(1, '#1d9a40')) +
      bnLin(p + 'wd', 0, 0, 0, 1, bnStop(0, '#f6cf8c') + bnStop(.5, '#cf9244') + bnStop(1, '#8c5622')) +
      bnLin(p + 'pb', 0, 0, 1, 0, bnStop(0, '#b9c5da') + bnStop(.17, '#ffffff') + bnStop(.58, '#eef2f8') + bnStop(1, '#a3b1c9')) +
      bnLin(p + 'pr', 0, 0, 0, 1, bnStop(0, '#ffffff') + bnStop(1, '#d3dcec')) +
      bnRad(p + 'bf', .4, .4, .75, bnStop(0, '#f6a193') + bnStop(.65, '#d0675a') + bnStop(1, '#a14436')) +
      (extra || '') + '</defs>';
  }

  /* chiếc lá thơm (húng quế, rau thơm) hướng sang phải từ gốc */
  function bnLeaf(p, x, y, rot, s) {
    return bnG(x, y, rot, s,
      '<path d="M0 0C10-24 42-30 70-6C44 20 12 24 0 0Z" fill="' + bnU(p, 'lf') + '"/>' +
      '<path d="M3 0C24-4 46-6 66-6" stroke="rgba(0,70,20,.5)" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
      '<path d="M16-3C22-14 30-17 38-17M30-4C36-12 44-14 50-13M16 3C22 12 30 14 38 13" stroke="rgba(255,255,255,.38)" stroke-width="1.2" fill="none" stroke-linecap="round"/>');
  }

  /* sợi bún / mì / phở cuộn trong nước dùng */
  function bnStrands(sx, sy, ax, ay, n, w, c1, c2) {
    var s = '', i, k, x, y, d, a;
    for (i = 0; i < n; i++) {
      x = sx + (bnRnd() * 2 - 1) * ax * .9; y = sy + (bnRnd() * 2 - 1) * ay * .85;
      d = 'M' + bnR(x) + ' ' + bnR(y);
      for (k = 0; k < 3; k++) {
        a = (bnRnd() * 2 - 1) * 54;
        d += 'q' + bnR(a * .55) + ' ' + bnR(-13 + bnRnd() * 26) + ' ' + bnR(a * 1.3) + ' ' + bnR(-5 + bnRnd() * 10);
      }
      s += '<path d="' + d + '" stroke="' + c2 + '" stroke-width="' + (w + 1.6) + '" opacity=".42" transform="translate(0 1.8)"/>' +
        '<path d="' + d + '" stroke="' + c1 + '" stroke-width="' + w + '"/>' +
        '<path d="' + d + '" stroke="#fff" stroke-width="' + bnR(w * .28) + '" opacity=".7" transform="translate(0 -.9)"/>';
    }
    return '<g fill="none" stroke-linecap="round" stroke-linejoin="round">' + s + '</g>';
  }

  /* lát hành lá */
  function bnScallions(sx, sy, ax, ay, n) {
    var s = '', i, x, y;
    for (i = 0; i < n; i++) {
      x = sx + (bnRnd() * 2 - 1) * ax * .88; y = sy + (bnRnd() * 2 - 1) * ay * .8;
      s += '<ellipse cx="' + bnR(x) + '" cy="' + bnR(y) + '" rx="5.2" ry="3" fill="#2fae4c"/><ellipse cx="' + bnR(x) + '" cy="' + bnR(y - .4) + '" rx="2.6" ry="1.4" fill="#c7f08a"/>';
    }
    return s;
  }

  /* hơi nóng bốc lên (có hoạt ảnh bằng CSS) */
  function bnSteam(p, xs, y0, h) {
    var s = '', i;
    for (i = 0; i < xs.length; i++) {
      s += '<path class="bn-st" style="animation-delay:' + (i * .9) + 's" d="M' + xs[i] + ' ' + y0 + 'c-22-' + bnR(h * .18) + ' 22-' + bnR(h * .38) + ' 0-' + bnR(h * .55) + 'c-20-' + bnR(h * .17) + ' 18-' + bnR(h * .3) + ' -2-' + bnR(h * .45) + '" />';
    }
    return '<g fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".5" filter="' + bnU(p, 'b2') + '">' + s + '</g>';
  }

  /* đôi đũa gác xiên */
  function bnChop(p, x1, y1, x2, y2, gap) {
    var dx = x2 - x1, dy = y2 - y1, L = Math.sqrt(dx * dx + dy * dy), nx = -dy / L, ny = dx / L, s = '', k, o;
    for (k = 0; k < 2; k++) {
      o = (k ? gap : 0);
      s += '<line x1="' + bnR(x1 + nx * o) + '" y1="' + bnR(y1 + ny * o) + '" x2="' + bnR(x2 + nx * o * 1.15) + '" y2="' + bnR(y2 + ny * o * 1.15) + '" stroke="rgba(0,0,0,.22)" stroke-width="8" stroke-linecap="round" transform="translate(5 8)" filter="' + bnU(p, 'b2') + '"/>' +
        '<line x1="' + bnR(x1 + nx * o) + '" y1="' + bnR(y1 + ny * o) + '" x2="' + bnR(x2 + nx * o * 1.15) + '" y2="' + bnR(y2 + ny * o * 1.15) + '" stroke="#b97a33" stroke-width="7.4" stroke-linecap="round"/>' +
        '<line x1="' + bnR(x1 + nx * (o - 1.4)) + '" y1="' + bnR(y1 + ny * (o - 1.4)) + '" x2="' + bnR(x2 + nx * (o - 1.4) * 1.15) + '" y2="' + bnR(y2 + ny * (o - 1.4) * 1.15) + '" stroke="#f3cf8e" stroke-width="3" stroke-linecap="round" opacity=".9"/>';
    }
    return s;
  }

  /* nửa quả chanh */
  function bnLime(p, x, y, rot, s) {
    var seg = '', i;
    for (i = 0; i < 6; i++) seg += '<path d="M0 0L' + bnR(Math.cos((i - 2.5) * .5) * 22) + ' ' + bnR(Math.sin((i - 2.5) * .5) * 22) + '" stroke="#e9f6a8" stroke-width="2.2"/>';
    return bnG(x, y, rot, s,
      '<ellipse cx="3" cy="7" rx="30" ry="9" fill="#000" opacity=".25" filter="' + bnU(p, 'b2') + '"/>' +
      '<path d="M-28 0A28 28 0 0 0 28 0Z" fill="#1d9a40"/>' +
      '<path d="M-24 0A24 24 0 0 0 24 0Z" fill="#c9ec6a"/>' +
      '<path d="M-24 0A24 24 0 0 0 24 0Z" fill="none" stroke="#e7f7a0" stroke-width="1.5"/>' +
      '<g transform="translate(0 0)" fill="none">' + seg + '</g>' +
      '<path d="M-28 0H28" stroke="#e6f6a3" stroke-width="2"/>' +
      '<path d="M-17 7A17 17 0 0 0-4 18" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".6"/>');
  }

  /* trái ớt */
  function bnChili(x, y, rot, s) {
    return bnG(x, y, rot, s,
      '<path d="M0 0C14 -6 40 -4 52 8C58 14 50 18 42 14C28 8 12 8 0 5Z" fill="#e0211b"/>' +
      '<path d="M0 0C14 -6 40 -4 52 8C46 3 20 -1 3 1Z" fill="#ff6a58" opacity=".85"/>' +
      '<path d="M0 0C-5-2-8-8-6-12C-3-8 0-6 3 0Z" fill="#2b8a3e"/>');
  }

  /* lát ớt khoanh */
  function bnChiliRing(x, y, r) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#ee3a2c"/><circle cx="' + x + '" cy="' + y + '" r="' + bnR(r * .55) + '" fill="#ffd9a8"/><circle cx="' + (x - r * .15) + '" cy="' + y + '" r="' + bnR(r * .2) + '" fill="#fff6dc"/>';
  }

  /* BÁT SỨ: p tiền tố id; o = {cx, cy, rx, ry, d, band, band2, soupA, soupB}; inner = nội dung trong mặt nước */
  function bnBowl(p, o, inner) {
    var cx = o.cx, cy = o.cy, rx = o.rx, ry = o.ry, d = o.d, fx = rx * .36, by = cy + d, s = '';
    var body = 'M' + (cx - rx) + ' ' + cy + 'C' + (cx - rx) + ' ' + bnR(cy + d * .62) + ' ' + bnR(cx - fx - rx * .3) + ' ' + by + ' ' + bnR(cx - fx) + ' ' + by +
      'A' + bnR(fx) + ' ' + bnR(ry * .36) + ' 0 0 0 ' + bnR(cx + fx) + ' ' + by +
      'C' + bnR(cx + fx + rx * .3) + ' ' + by + ' ' + (cx + rx) + ' ' + bnR(cy + d * .62) + ' ' + (cx + rx) + ' ' + cy + 'Z';
    var bandY = cy + d * .34, sag = ry * 1.7;
    var curve = 'M' + (cx - rx - 14) + ' ' + bnR(bandY) + 'Q' + cx + ' ' + bnR(bandY + sag) + ' ' + (cx + rx + 14) + ' ' + bnR(bandY);
    var curve2 = 'M' + (cx - rx - 14) + ' ' + bnR(bandY + d * .17) + 'Q' + cx + ' ' + bnR(bandY + d * .17 + sag * .86) + ' ' + (cx + rx + 14) + ' ' + bnR(bandY + d * .17);
    var sy = cy + 5, sax = rx - 17, say = ry - 11;
    s += '<ellipse cx="' + cx + '" cy="' + (by + 10) + '" rx="' + bnR(rx * 1.08) + '" ry="' + bnR(ry * .72) + '" fill="#000" opacity=".34" filter="' + bnU(p, 'bl') + '" transform="translate(16 6)"/>';
    s += '<clipPath id="' + p + 'bc"><path d="' + body + '"/></clipPath>';
    s += '<path d="' + body + '" fill="' + bnU(p, 'pb') + '"/>';
    s += '<g clip-path="' + bnU(p, 'bc') + '">' +
      '<path d="' + curve + '" stroke="' + o.band + '" stroke-width="' + bnR(d * .14) + '" fill="none"/>' +
      '<path d="' + curve + '" stroke="#fff" stroke-width="3" stroke-dasharray="1 15" stroke-linecap="round" fill="none" opacity=".85"/>' +
      '<path d="' + curve2 + '" stroke="' + o.band + '" stroke-width="3.4" fill="none"/>' +
      '<path d="M' + (cx - rx * .8) + ' ' + bnR(cy + d * .2) + 'Q' + bnR(cx - rx * .66) + ' ' + bnR(cy + d * .78) + ' ' + bnR(cx - rx * .34) + ' ' + bnR(by - 8) + '" stroke="#fff" stroke-width="10" stroke-linecap="round" fill="none" opacity=".75" filter="' + bnU(p, 'b2') + '"/>' +
      '<rect x="' + bnR(cx + rx * .5) + '" y="' + cy + '" width="' + bnR(rx * .6) + '" height="' + d + '" fill="rgba(40,60,110,.22)" filter="' + bnU(p, 'bl') + '"/>' +
      '</g>';
    s += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + bnU(p, 'pr') + '"/>';
    s += '<ellipse cx="' + cx + '" cy="' + (cy + 1) + '" rx="' + (rx - 7) + '" ry="' + (ry - 5) + '" fill="#dfe6f2"/>';
    s += '<ellipse cx="' + cx + '" cy="' + (cy - 1) + '" rx="' + (rx - 1.5) + '" ry="' + (ry - 1) + '" fill="none" stroke="#fff" stroke-width="2.4" opacity=".9"/>';
    s += '<clipPath id="' + p + 'sc"><ellipse cx="' + cx + '" cy="' + sy + '" rx="' + sax + '" ry="' + say + '"/></clipPath>';
    s += '<ellipse cx="' + cx + '" cy="' + sy + '" rx="' + sax + '" ry="' + say + '" fill="' + bnU(p, 'sp') + '"/>';
    s += '<g clip-path="' + bnU(p, 'sc') + '">' + inner +
      '<ellipse cx="' + bnR(cx - sax * .35) + '" cy="' + bnR(sy - say * .25) + '" rx="' + bnR(sax * .42) + '" ry="' + bnR(say * .2) + '" fill="#fff" opacity=".2" transform="rotate(-8 ' + cx + ' ' + sy + ')"/>' +
      '<ellipse cx="' + cx + '" cy="' + sy + '" rx="' + sax + '" ry="' + say + '" fill="none" stroke="rgba(50,15,0,.5)" stroke-width="9" filter="' + bnU(p, 'b2') + '"/>' +
      '</g>';
    return s;
  }

  var BN_VB = 'viewBox="0 0 560 440" preserveAspectRatio="xMidYMax meet"';

  /* ---- 4. ƯU ĐÃI · VOUCHER ---- */
  function bnCoin(p, x, y, r, rot) {
    return bnG(x, y, rot || 0, 1,
      '<ellipse cx="' + bnR(r * .12) + '" cy="' + bnR(r * .9) + '" rx="' + bnR(r * 1.05) + '" ry="' + bnR(r * .3) + '" fill="#000" opacity=".28" filter="' + bnU(p, 'b2') + '"/>' +
      '<circle r="' + r + '" fill="#b7791a"/><circle r="' + bnR(r - 2.4) + '" fill="' + bnU(p, 'gd') + '"/>' +
      '<circle r="' + bnR(r * .72) + '" fill="none" stroke="#a66d12" stroke-width="2.4" opacity=".8"/>' +
      '<circle r="' + bnR(r * .72) + '" fill="none" stroke="#fff3b0" stroke-width="1.2" transform="translate(-1 -1)" opacity=".9"/>' +
      '<path d="M0 ' + bnR(-r * .42) + 'L' + bnR(r * .13) + ' ' + bnR(-r * .1) + 'L' + bnR(r * .42) + ' ' + bnR(-r * .08) + 'L' + bnR(r * .2) + ' ' + bnR(r * .12) + 'L' + bnR(r * .27) + ' ' + bnR(r * .4) + 'L0 ' + bnR(r * .24) + 'L' + bnR(-r * .27) + ' ' + bnR(r * .4) + 'L' + bnR(-r * .2) + ' ' + bnR(r * .12) + 'L' + bnR(-r * .42) + ' ' + bnR(-r * .08) + 'L' + bnR(-r * .13) + ' ' + bnR(-r * .1) + 'Z" fill="#fff0a8" stroke="#a66d12" stroke-width="1.4" stroke-linejoin="round"/>' +
      '<path d="M' + bnR(-r * .8) + ' ' + bnR(-r * .3) + 'A' + bnR(r * .86) + ' ' + bnR(r * .86) + ' 0 0 1 ' + bnR(-r * .2) + ' ' + bnR(-r * .82) + '" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".75"/>');
  }
  function bnLotus(p, x, y, s, c1, c2) {
    var o = '', i, a = [-62, -34, 34, 62, -14, 14, 0], sc = [.78, .9, .9, .78, 1.02, 1.02, 1.1];
    o += '<ellipse cx="0" cy="8" rx="64" ry="14" fill="#000" opacity=".22" filter="' + bnU(p, 'b2') + '"/>';
    for (i = 0; i < a.length; i++) o += '<g transform="rotate(' + a[i] + ') scale(' + sc[i] + ')"><path d="M0 0C-26-16-30-64 0-96C30-64 26-16 0 0Z" fill="' + (i < 4 ? c2 : c1) + '" stroke="rgba(255,255,255,.55)" stroke-width="1.6"/><path d="M0-10C-8-30-8-58 0-80" stroke="rgba(255,255,255,.55)" stroke-width="2" fill="none"/></g>';
    return bnG(x, y, 0, s, o);
  }
  function bnArtVoucher(p) {
    var s, i;
    bnSeed = 41;
    s = bnDefs(p,
      bnRad(p + 'gd', .35, .3, .85, bnStop(0, '#fff3a6') + bnStop(.55, '#ffc928') + bnStop(1, '#e08a0c')) +
      bnLin(p + 'tk', 0, 0, 1, 1, bnStop(0, '#fff7c9') + bnStop(.35, '#ffd84a') + bnStop(1, '#ff9d1c')) +
      bnLin(p + 'nl', 0, 0, 1, 1, bnStop(0, '#f6e0a6') + bnStop(.55, '#e2b867') + bnStop(1, '#a9742d')));
    /* sen phía sau */
    s += bnLotus(p, 118, 372, 1.15, '#ff7aa8', '#ff9fc2');
    /* nón lá */
    s += bnG(470, 168, 14, 1,
      '<ellipse cx="6" cy="92" rx="104" ry="20" fill="#000" opacity=".25" filter="' + bnU(p, 'bl') + '"/>' +
      '<path d="M-104 80C-90 30-40-30 0-70C40-30 90 30 104 80C60 104-60 104-104 80Z" fill="' + bnU(p, 'nl') + '"/>' +
      '<g stroke="#8b5a22" stroke-width="1.6" opacity=".55" fill="none"><path d="M-84 60C-40 80 40 80 84 60M-70 38C-30 54 30 54 70 38M-52 16C-20 28 20 28 52 16M-30-8C-10 0 10 0 30-8"/><path d="M0-70L-60 96M0-70L-24 100M0-70L24 100M0-70L60 96"/></g>' +
      '<path d="M-98 82C-60 104 60 104 98 82" stroke="#e8441f" stroke-width="7" fill="none"/>' +
      '<path d="M-60 60C-30 20-10-20 0-60" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none" opacity=".35" filter="' + bnU(p, 'b2') + '"/>');
    /* vé voucher nghiêng */
    var tk = 'M-176-86H176V-28A22 22 0 0 0 176 28V86H-176V28A22 22 0 0 0-176-28Z';
    s += bnG(268, 232, -9, 1,
      '<path d="' + tk + '" fill="#000" opacity=".3" filter="' + bnU(p, 'bl') + '" transform="translate(12 24)"/>' +
      '<path d="' + tk + '" fill="#d9780d" transform="translate(0 7)"/>' +
      '<path d="' + tk + '" fill="' + bnU(p, 'tk') + '"/>' +
      '<path d="M-160-72H160V-24A12 12 0 0 0 160 24V72H-160V24A12 12 0 0 0-160-24Z" fill="none" stroke="#e8441f" stroke-width="3" stroke-dasharray="9 7" stroke-linecap="round"/>' +
      '<path d="M104-70V70" stroke="#e8441f" stroke-width="3" stroke-dasharray="3 9" stroke-linecap="round"/>' +
      '<path d="M-168-70C-110-84-30-86 60-78" stroke="#fff" stroke-width="8" stroke-linecap="round" fill="none" opacity=".6" filter="' + bnU(p, 'b2') + '"/>' +
      '<text x="-8" y="16" text-anchor="middle" class="bn-vt" font-size="54" fill="#c8230e">VOUCHER</text>' +
      '<text x="-8" y="48" text-anchor="middle" class="bn-vs" font-size="18" fill="#7a2a08">Ưu đãi mỗi ngày</text>' +
      '<text x="-8" y="-40" text-anchor="middle" class="bn-vs" font-size="16" fill="#7a2a08">Ăn Uống Thỏa Thích</text>' +
      '<g transform="translate(140 0)"><circle r="31" fill="#e8441f"/><circle r="26" fill="none" stroke="#fff" stroke-width="1.6" stroke-dasharray="2 5" stroke-linecap="round"/><path d="M0-17L5-5L18-4L8 4L11 17L0 10L-11 17L-8 4L-18-4L-5-5Z" fill="#fff0a8"/></g>');
    /* xu vàng */
    s += bnCoin(p, 82, 388, 36, -10) + bnCoin(p, 132, 410, 30, 6) + bnCoin(p, 462, 392, 40, 12) + bnCoin(p, 512, 360, 26, -14) + bnCoin(p, 420, 114, 28, -18);
    for (i = 0; i < 16; i++) s += '<circle cx="' + Math.round(20 + bnRnd() * 520) + '" cy="' + Math.round(14 + bnRnd() * 150) + '" r="' + bnR(3 + bnRnd() * 4) + '" fill="' + ['#fff0a8', '#ff7aa8', '#7ee0ff', '#fff'][i % 4] + '" opacity=".9"/>';
    return '<svg class="bn-art" ' + BN_VB + ' aria-hidden="true" focusable="false">' + s + '</svg>';
  }

  /* ---- 1. MÃ GIẢM GIÁ ---- */
  function bnArtCoupon(p) {
    var s, i, x, y, inner, cx = 140, cy = 340, rx = 104, ry = 32, d = 80, star = '';
    bnSeed = 83;
    inner = bnStrands(cx, cy + 5, rx - 20, ry - 12, 14, 3, '#fff0cc', '#a8681f');
    for (i = 0; i < 3; i++) inner += bnG(cx - 34 + i * 34, cy + 2 + (i % 2) * 5, i * 9 - 9, 1, '<ellipse rx="17" ry="7" fill="#8a3629"/><ellipse cx="-1" cy="-1" rx="13.5" ry="5" fill="' + bnU(p, 'bf') + '"/>');
    inner += bnScallions(cx, cy + 5, rx - 20, ry - 12, 9);
    for (i = 0; i < 20; i++) { var a = i * Math.PI / 10; star += (i ? 'L' : 'M') + bnR(Math.cos(a) * (i % 2 ? 56 : 70)) + ' ' + bnR(Math.sin(a) * (i % 2 ? 56 : 70)); }
    s = bnDefs(p, bnRad(p + 'sp', .4, .35, .8, bnStop(0, '#fbd27a') + bnStop(.6, '#e79b3d') + bnStop(1, '#b8651c')) +
      bnLin(p + 'tk', 0, 0, 1, 1, bnStop(0, '#ffffff') + bnStop(.55, '#fff3dc') + bnStop(1, '#ffd9a6')) +
      bnLin(p + 'bg', 0, 0, 1, 1, bnStop(0, '#ff6a3d') + bnStop(1, '#c4160f')) +
      bnRad(p + 'gd', .35, .3, .85, bnStop(0, '#fff3a6') + bnStop(.55, '#ffc928') + bnStop(1, '#e08a0c')));
    var tk = 'M-176-86H176V-28A22 22 0 0 0 176 28V86H-176V28A22 22 0 0 0-176-28Z';
    s += bnG(292, 178, -7, 1,
      '<path d="' + tk + '" fill="#000" opacity=".32" filter="' + bnU(p, 'bl') + '" transform="translate(12 24)"/>' +
      '<path d="' + tk + '" fill="#d98f6a" transform="translate(0 7)"/>' +
      '<path d="' + tk + '" fill="' + bnU(p, 'tk') + '"/>' +
      '<path d="M-176-86H176V-52H-176Z" fill="' + bnU(p, 'bg') + '"/><path d="M-176-52H176" stroke="#fff" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round" opacity=".9"/>' +
      '<path d="M-160-72H160V-24A12 12 0 0 0 160 24V72H-160V24A12 12 0 0 0-160-24Z" fill="none" stroke="#e8441f" stroke-width="2" stroke-dasharray="9 7" stroke-linecap="round" opacity=".55"/>' +
      '<path d="M-168-78C-110-90-30-92 60-84" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".6" filter="' + bnU(p, 'b2') + '"/>' +
      '<text x="0" y="-60" text-anchor="middle" class="bn-vs" font-size="17" fill="#fff">MÃ GIẢM GIÁ</text>' +
      '<text x="0" y="16" text-anchor="middle" class="bn-vt" font-size="64" fill="#c8230e">GIẢM 15%</text>' +
      '<rect x="-70" y="30" width="140" height="36" rx="10" fill="#fff" stroke="#e8441f" stroke-width="2.4" stroke-dasharray="7 5"/>' +
      '<text x="0" y="56" text-anchor="middle" class="bn-vs" font-size="23" fill="#7a2a08" letter-spacing="4">AUT15</text>');
    /* huy hiệu hình sao răng cưa */
    s += bnG(470, 108, 8, 1,
      '<circle cy="16" r="64" fill="#000" opacity=".28" filter="' + bnU(p, 'bl') + '"/>' +
      '<path d="' + star + 'Z" fill="#a8180c" transform="translate(0 6)"/><path d="' + star + 'Z" fill="' + bnU(p, 'gd') + '"/>' +
      '<circle r="46" fill="#e8441f"/><circle r="46" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round" opacity=".9"/>' +
      '<text y="9" text-anchor="middle" class="bn-vt" font-size="30" fill="#fff">-15%</text>' +
      '<path d="M-52-12A52 52 0 0 1-16-50" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".6"/>');
    s += bnBowl(p, { cx: cx, cy: cy, rx: rx, ry: ry, d: d, band: '#e0261a' }, inner);
    s += bnChop(p, 200, 330, 330, 262, 11);
    s += bnLeaf(p, 238, 360, -12, .7) + bnLeaf(p, 252, 372, 20, .62) + bnLime(p, 380, 390, -6, 1.1) + bnChili(420, 410, 6, 1.0) + bnLeaf(p, 330, 350, -48, .62);
    s += bnCoin(p, 480, 340, 32, 10) + bnCoin(p, 524, 392, 24, -12);
    for (i = 0; i < 14; i++) { x = Math.round(14 + bnRnd() * 530); y = Math.round(14 + bnRnd() * 120); s += '<circle cx="' + x + '" cy="' + y + '" r="' + bnR(3 + bnRnd() * 3.4) + '" fill="' + ['#fff0a8', '#ffd0b0', '#fff', '#ffe27a'][i % 4] + '" opacity=".9"/>'; }
    return '<svg class="bn-art" ' + BN_VB + ' aria-hidden="true" focusable="false">' + s + '</svg>';
  }

  /* ---- 3. FREE SHIP TOÀN QUỐC ---- */
  function bnWheel(p, x, y, r) {
    var sp = '', i;
    for (i = 0; i < 5; i++) sp += '<path d="M0 0L' + bnR(Math.cos(i * 1.2566) * r * .6) + ' ' + bnR(Math.sin(i * 1.2566) * r * .6) + '" stroke="#7d8697" stroke-width="3.6" stroke-linecap="round"/>';
    return bnG(x, y, 0, 1,
      '<circle r="' + r + '" fill="#17171e"/><circle r="' + bnR(r * .93) + '" fill="none" stroke="#2e2e38" stroke-width="3" stroke-dasharray="6 5"/>' +
      '<circle r="' + bnR(r * .68) + '" fill="' + bnU(p, 'rm') + '"/><circle r="' + bnR(r * .56) + '" fill="#2b303c"/>' + sp +
      '<circle r="' + bnR(r * .2) + '" fill="#b9c0cf"/><circle r="' + bnR(r * .09) + '" fill="#4a5160"/>' +
      '<path d="M' + bnR(-r * .78) + ' ' + bnR(-r * .5) + 'A' + bnR(r * .92) + ' ' + bnR(r * .92) + ' 0 0 1 ' + bnR(-r * .1) + ' ' + bnR(-r * .92) + '" stroke="#fff" stroke-width="3.4" stroke-linecap="round" fill="none" opacity=".28"/>');
  }
  function bnPin(x, y, s, c) {
    return bnG(x, y, 0, s, '<ellipse cx="0" cy="3" rx="13" ry="4.4" fill="#000" opacity=".25"/><path d="M0 0C-18-22-22-40 0-50C22-40 18-22 0 0Z" fill="' + c + '"/><circle cy="-32" r="8" fill="#fff"/><path d="M-9-42C-6-47 0-48 4-47" stroke="#fff" stroke-width="2.6" stroke-linecap="round" fill="none" opacity=".7"/>');
  }
  function bnArtShip(p) {
    var s, i;
    s = bnDefs(p,
      bnLin(p + 'bd', 0, 0, 0, 1, bnStop(0, '#ff7a4a') + bnStop(.55, '#f23a22') + bnStop(1, '#b3180e')) +
      bnLin(p + 'bx', 0, 0, 0, 1, bnStop(0, '#ffe56a') + bnStop(1, '#ffb01c')) +
      bnLin(p + 'st', 0, 0, 0, 1, bnStop(0, '#454552') + bnStop(1, '#17171e')) +
      bnRad(p + 'rm', .35, .3, .9, bnStop(0, '#ffffff') + bnStop(.6, '#c4ccdb') + bnStop(1, '#8a93a4')) +
      bnLin(p + 'bm', 0, 0, 1, 0, bnStop(0, '#fff6b8', .75) + bnStop(1, '#fff6b8', 0)));
    /* đường đi + ghim vị trí khắp cả nước */
    s += '<path d="M70 92C150 40 240 40 306 56S430 100 492 70" stroke="#fff" stroke-width="4" stroke-dasharray="2 11" stroke-linecap="round" fill="none" opacity=".85"/>';
    s += bnPin(70, 98, .85, '#ff4d3a') + bnPin(306, 66, 1, '#ffd23f') + bnPin(492, 80, .85, '#ff4d3a');
    /* chùm sáng đèn pha */
    s += '<path d="M452 200L574 146V274Z" fill="' + bnU(p, 'bm') + '"/>';
    /* bóng đổ + vạch tốc độ */
    s += '<ellipse cx="300" cy="396" rx="240" ry="20" fill="#000" opacity=".34" filter="' + bnU(p, 'bl') + '"/>';
    s += '<g stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".55"><path d="M8 262H52M0 290H66M14 318H48"/></g>';
    /* ống xả + bánh sau */
    s += '<path d="M104 338L58 356" stroke="#6d7586" stroke-width="12" stroke-linecap="round"/><path d="M100 334L62 350" stroke="#c4ccdb" stroke-width="4" stroke-linecap="round"/>';
    s += bnWheel(p, 150, 340, 54);
    /* thùng giao hàng */
    s += bnG(0, 0, 0, 1,
      '<path d="M70 228V122L252 122V228Z" fill="' + bnU(p, 'bx') + '"/>' +
      '<path d="M70 122L90 100H272L252 122Z" fill="#fff0a0"/>' +
      '<path d="M252 122L272 100V206L252 228Z" fill="#d98e0a"/>' +
      '<path d="M70 142H252" stroke="#c98206" stroke-width="3"/>' +
      '<rect x="70" y="160" width="182" height="44" fill="#e8301e"/><path d="M70 160H252M70 204H252" stroke="#fff" stroke-width="2.4" stroke-dasharray="2 7" stroke-linecap="round" opacity=".85"/>' +
      '<text x="161" y="194" text-anchor="middle" class="bn-vt" font-size="34" fill="#fff" letter-spacing="1.5">FREESHIP</text>' +
      '<path d="M82 132H226" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".55" filter="' + bnU(p, 'b2') + '"/>' +
      '<rect x="254" y="148" width="10" height="26" rx="4" fill="#9a6206" opacity=".8"/>');
    /* thân xe, yên, sàn để chân */
    s += '<path d="M96 322C90 266 126 244 186 240H322C346 240 354 262 348 286L338 324L300 332H210C200 302 160 296 146 326Z" fill="' + bnU(p, 'bd') + '"/>';
    s += '<path d="M112 296C124 262 156 252 196 252" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".4" filter="' + bnU(p, 'b2') + '"/>';
    s += '<rect x="142" y="212" width="196" height="34" rx="17" fill="' + bnU(p, 'st') + '"/><path d="M160 220H318" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".3"/>';
    s += '<path d="M330 324H396V344H336Z" fill="#2b2b35"/>';
    /* bánh trước + chắn bùn + cổ xe */
    s += bnWheel(p, 436, 340, 54);
    s += '<path d="M424 204L438 340" stroke="#2b2b35" stroke-width="12" stroke-linecap="round"/><path d="M422 210L434 330" stroke="#8a93a4" stroke-width="3" stroke-linecap="round" opacity=".7"/>';
    s += '<path d="M372 332C362 270 376 208 396 166L430 158C426 220 428 280 436 332Z" fill="' + bnU(p, 'bd') + '"/>';
    s += '<path d="M384 300C380 250 390 206 404 176" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".4" filter="' + bnU(p, 'b2') + '"/>';
    s += '<path d="M384 318C392 268 450 262 490 304L482 318C448 290 410 296 400 330Z" fill="' + bnU(p, 'bd') + '"/>';
    /* ghi đông, gương, đèn pha */
    s += '<path d="M392 160L446 148" stroke="#23232b" stroke-width="9" stroke-linecap="round"/><circle cx="448" cy="148" r="7" fill="#17171e"/>';
    s += '<path d="M408 154L400 122" stroke="#23232b" stroke-width="3.4" stroke-linecap="round"/><ellipse cx="398" cy="116" rx="11" ry="8" fill="#2d333f" stroke="#c4ccdb" stroke-width="2"/>';
    s += '<ellipse cx="436" cy="196" rx="24" ry="24" fill="#fff6b8" opacity=".7" filter="' + bnU(p, 'b2') + '"/><ellipse cx="434" cy="196" rx="13" ry="17" fill="#fff9d6" stroke="#c4ccdb" stroke-width="3"/>';
    /* sao vàng nền đỏ (lá cờ) trên thùng xe */
    s += bnG(58, 168, 0, 1, '<circle r="28" fill="#d8261b" stroke="#fff" stroke-width="3"/><path d="M0-17L4.8-5.6L17-5.4L7.2 2L10.6 14L0 7L-10.6 14L-7.2 2L-17-5.4L-4.8-5.6Z" fill="#ffe347"/>');
    return '<svg class="bn-art" ' + BN_VB + ' aria-hidden="true" focusable="false">' + s + '</svg>';
  }

  /* ---- hoa văn Việt: gạch bông · trống đồng · sen (rất nhạt, nằm dưới chữ) ---- */
  function bnPatTile(p) {
    return '<svg class="bn-pat" width="100%" height="100%" aria-hidden="true" focusable="false"><defs><pattern id="' + p + 'gb" width="76" height="76" patternUnits="userSpaceOnUse">' +
      '<g fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="38" cy="38" r="7"/>' +
      '<path id="' + p + 'pt" d="M38 29C28 21 28 8 38 1C48 8 48 21 38 29Z"/><use href="#' + p + 'pt" transform="rotate(90 38 38)"/><use href="#' + p + 'pt" transform="rotate(180 38 38)"/><use href="#' + p + 'pt" transform="rotate(270 38 38)"/>' +
      '<path d="M38 14L62 38L38 62L14 38Z" opacity=".8"/><path d="M0 14A14 14 0 0 0 14 0M76 14A14 14 0 0 1 62 0M0 62A14 14 0 0 1 14 76M76 62A14 14 0 0 0 62 76"/></g></pattern></defs>' +
      '<rect width="100%" height="100%" fill="url(#' + p + 'gb)"/></svg>';
  }
  function bnPatDrum() {
    var star = '', i, a, r;
    for (i = 0; i < 28; i++) {
      a = i * Math.PI / 14 - Math.PI / 2; r = i % 2 ? 22 : 56;
      star += (i ? 'L' : 'M') + bnR(Math.cos(a) * r) + ' ' + bnR(Math.sin(a) * r);
    }
    return '<svg class="bn-pat bn-drum" viewBox="-200 -200 400 400" aria-hidden="true" focusable="false"><g fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle r="192" stroke-width="3"/><circle r="176" stroke-width="12" stroke-dasharray="3 9"/><circle r="156" stroke-width="2"/>' +
      '<circle r="138" stroke-width="18" stroke-dasharray="16 9"/><circle r="118" stroke-width="2"/><circle r="104" stroke-width="10" stroke-dasharray="1 10"/>' +
      '<circle r="86" stroke-width="2"/><circle r="72" stroke-width="2"/><path d="' + star + 'Z" stroke-width="3"/><circle r="12" stroke-width="3"/></g></svg>';
  }
  function bnPatLotus() {
    var o = '', a = [-64, -34, -8, 20, 48], i;
    for (i = 0; i < a.length; i++) o += '<path transform="rotate(' + a[i] + ')" d="M0 0C-24-14-28-60 0-92C28-60 24-14 0 0Z"/>';
    return '<svg class="bn-pat bn-lotus" viewBox="-110 -110 220 150" aria-hidden="true" focusable="false"><g fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' + o +
      '<path d="M-96 18C-60 30 60 30 96 18M-70 32C-40 42 40 42 70 32"/></g></svg>';
  }

  /* ---- DỮ LIỆU CÁC BANNER (sửa chữ ở đây) ----
     ic: biểu tượng ở thẻ nhỏ · code: mã giảm có nút Sao chép · cta: nút bấm (bỏ trống nếu không cần nhấn) · note: dòng thông tin thay cho nút */
  var BANNERS = [
    { id: 'cpn', art: bnArtCoupon, pat: 'tile', ic: 'receipt', code: COUPON_CODE, c1: '#c4160f', c2: '#ff7a2b', glow: '#ffe08a', fg: '#ffffff', btn: '#ffffff', btnFg: '#a8200c',
      tag: 'Mã giảm giá', title: 'Giảm 15% Mọi Món', sub: 'Sao chép mã, dán ở bước Thanh toán để giảm 15% tổng tiền món (tối đa 15.000₫ mỗi đơn).', cta: 'Sao chép mã' },
    { id: 'vch', art: bnArtVoucher, pat: 'drum', ic: 'coin', voucher: true, c1: '#0a56cc', c2: '#1fb0ff', glow: '#c2f2ff', fg: '#ffffff', btn: '#ffd84a', btnFg: '#2b1a00',
      tag: 'Voucher mỗi ngày', title: 'Voucher Thưởng Xu', sub: 'Mỗi ngày có voucher mới. Nhận miễn phí để đổi lấy xu và XP, lên cấp nhanh hơn.', cta: 'Săn voucher ngay', extra: 'Miễn phí mỗi ngày' },
    { id: 'shp', art: bnArtShip, pat: 'lotus', ic: 'truck', c1: '#06683f', c2: '#20bf74', glow: '#d9ffb0', fg: '#ffffff',
      tag: 'Tự động áp dụng', title: 'Free Ship Toàn Quốc', sub: 'Giao hàng miễn phí mọi đơn, mọi tỉnh thành. Không cần mã, không cần nhấn gì cả.', note: 'Đã áp dụng cho mọi đơn hàng' }
  ];

  /* ---- HTML của banner ---- */
  var BN_MS = 4500;
  var bn = null;
  function bnSlideHtml(b, i, clone) {
    var p = 'b' + (clone ? 'c' : 'r') + i, n = BANNERS.length, tab = clone ? ' tabindex="-1"' : '', act = '';
    var pat = b.pat === 'tile' ? bnPatTile(p) : (b.pat === 'drum' ? bnPatDrum() : bnPatLotus());
    if (b.code) {
      act = '<button type="button" class="bn-cta bn-code" data-act="bn-copy" data-code="' + esc(b.code) + '" aria-label="' + esc(b.cta) + ' ' + esc(b.code) + '"' + tab + '><span class="bn-code-v">' + esc(b.code) + '</span>' +
        '<span class="bn-code-b">' + icSz('copy', '', 2.2, 18) + '<span class="bn-code-t">' + esc(b.cta) + '</span></span></button>';
    } else if (b.cta) {
      act = '<button type="button" class="bn-cta" ' + (b.voucher ? 'data-act="vouchers"' : 'data-act="go" data-go="' + esc(b.to) + '"') + tab + '><span>' + esc(b.cta) + '</span>' + (b.voucher ? dotHtml('vouchers', 'rd-i rd-b') : '') + ic('chevR') + '</button>';
    } else if (b.note) {
      act = '<span class="bn-note">' + icSz('okc', '', 2.2, 22) + '<span>' + esc(b.note) + '</span></span>';
    }
    return '<div class="bn-slide pat-' + b.pat + (clone ? ' is-clone' : '') + '" role="group" aria-roledescription="slide" aria-label="' + (i + 1) + ' / ' + n + ': ' + esc(b.title) + '"' + (clone ? ' aria-hidden="true"' : '') +
      ' style="--c1:' + b.c1 + ';--c2:' + b.c2 + ';--glow:' + b.glow + ';--fg:' + b.fg + ';--cb:' + (b.btn || '#fff') + ';--cf:' + (b.btnFg || '#111') + '">' +
      pat +
      '<div class="bn-copy"><span class="bn-tag">' + ic(b.ic || 'pin') + '<span>' + esc(b.tag) + '</span></span>' +
      '<h2 class="bn-title">' + esc(b.title) + '</h2><p class="bn-sub">' + esc(b.sub) + '</p>' +
      (act || b.extra ? '<div class="bn-act">' + act + (b.extra ? '<span class="bn-from">' + esc(b.extra) + '</span>' : '') + '</div>' : '') + '</div>' +
      '<div class="bn-pic">' + b.art(p) + '</div></div>';
  }
  function bannerHtml() {
    var n = BANNERS.length, i, s = '', dots = '', paused = !!ui.bnPaused, cur = clamp(ui.bn || 0, 0, n - 1);
    s += bnSlideHtml(BANNERS[n - 1], n - 1, true);
    for (i = 0; i < n; i++) {
      s += bnSlideHtml(BANNERS[i], i, false);
      dots += '<button type="button" class="bn-dot' + (i === cur ? ' on' : '') + '" data-act="bn-dot" data-i="' + i + '" aria-label="Xem banner ' + (i + 1) + ': ' + esc(BANNERS[i].title) + '"' + (i === cur ? ' aria-current="true"' : '') + '><i></i></button>';
    }
    s += bnSlideHtml(BANNERS[0], 0, true);
    return '<section class="bn" id="bn" aria-roledescription="carousel" aria-label="Banner quảng cáo ẩm thực Việt Nam">' +
      '<div class="bn-view" id="bn-view"><div class="bn-track" id="bn-track" aria-live="off">' + s + '</div>' +
      '<button type="button" class="bn-arrow bn-prev" data-act="bn-prev" aria-label="Banner trước">' + ic('chevL', '', 2.6) + '</button>' +
      '<button type="button" class="bn-arrow bn-next" data-act="bn-next" aria-label="Banner sau">' + ic('chevR', '', 2.6) + '</button></div>' +
      '<div class="bn-bar"><div class="bn-dots" role="group" aria-label="Chọn banner">' + dots + '</div>' +
      '<button type="button" class="bn-pause" data-act="bn-toggle" aria-pressed="' + paused + '" aria-label="' + (paused ? 'Bật tự động chuyển banner' : 'Tạm dừng tự động chuyển banner') + '">' + ic(paused ? 'play' : 'pause', '', 2.4) + '</button></div></section>';
  }

  /* ---- ĐIỀU KHIỂN SLIDER ---- */
  function bnIdx() { return ((bn.pos - 1) % bn.n + bn.n) % bn.n; }
  function bnApply(animate, dx) {
    var t = bn.track;
    t.style.transition = (animate && !reduceMotion) ? 'transform .62s cubic-bezier(.22,.8,.22,1)' : 'none';
    t.style.transform = 'translate3d(' + (dx ? 'calc(' + (-bn.pos * 100) + '% + ' + dx + 'px)' : (-bn.pos * 100) + '%') + ',0,0)';
  }
  function bnCur() {
    var n = bn.n, p = bn.pos, twin = p === 0 ? n : (p === n + 1 ? 1 : (p === 1 ? n + 1 : (p === n ? 0 : -1)));
    bn.slides.forEach(function (s, k) { s.classList.toggle('on', k === p || k === twin); });
  }
  function bnMark() {
    bn.slides.forEach(function (s, k) {
      var on = k === bn.pos;
      if (on) s.removeAttribute('inert'); else s.setAttribute('inert', '');
      $$('button', s).forEach(function (b) { if (on) b.removeAttribute('tabindex'); else b.setAttribute('tabindex', '-1'); });
    });
  }
  function bnDots() {
    var i = bnIdx();
    bn.dots.forEach(function (d, k) {
      d.classList.toggle('on', k === i);
      if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
      d.style.setProperty('--p', '0');
    });
    ui.bn = i; bn.shown = -1;
  }
  function bnSettle() {
    if (!bn) return;
    if (bn.busy) { clearTimeout(bn.busy); bn.busy = 0; }
    if (bn.pos <= 0) bn.pos = bn.n; else if (bn.pos >= bn.n + 1) bn.pos = 1;
    bnApply(false); bnCur(); bnMark(); bnDots();
  }
  function bnGoto(pos, user) {
    if (!bn) return;
    if (bn.busy) bnSettle();
    bn.pos = pos; bn.el = 0;
    bn.root.classList.add('live');
    bnCur(); bnApply(true); bnDots();
    if (user) bn.touched = true;
    if (reduceMotion) bnSettle();
    else bn.busy = setTimeout(bnSettle, 680);
  }
  function bnStep(dir, user) {
    if (!bn) return;
    if (bn.busy) bnSettle();            /* thu về vị trí thật trước, rồi mới cộng bước: bấm nhanh không bị lệch */
    bnGoto(bn.pos + dir, user);
  }
  function bnRunning() { return bn && !bn.user && !bn.hover && !bn.focusIn && !bn.drag && !bn.busy && bn.vis && !document.hidden; }
  function bnLoop(t) {
    if (!bn) return;
    bn.raf = requestAnimationFrame(bnLoop);
    var dt = bn.last ? Math.min(t - bn.last, 120) : 0, a = bn.dots[bnIdx()], v;
    bn.last = t;
    if (bnRunning()) {
      bn.el += dt;
      if (bn.el >= BN_MS) { bn.el = 0; bnStep(1, false); return; }
    }
    v = bn.user ? 0 : bn.el / BN_MS;
    if (a && Math.abs(v - bn.shown) > .004) { bn.shown = v; a.style.setProperty('--p', v.toFixed(3)); }
  }
  function bnLive() { if (bn) bn.track.setAttribute('aria-live', (bn.user || bn.hover || bn.focusIn || bn.touched) ? 'polite' : 'off'); }
  function bnToggle() {
    if (!bn) return;
    bn.user = !bn.user; ui.bnPaused = bn.user;
    var b = $('.bn-pause', bn.root);
    b.setAttribute('aria-pressed', String(bn.user));
    b.setAttribute('aria-label', bn.user ? 'Bật tự động chuyển banner' : 'Tạm dừng tự động chuyển banner');
    b.innerHTML = ic(bn.user ? 'play' : 'pause', '', 2.4);
    bn.root.classList.toggle('is-paused', bn.user);
    bnLive();
  }
  function bnInit() {
    bnDestroy();
    var root = $('#bn');
    if (!root) return;
    var view = $('#bn-view', root), n = BANNERS.length;
    bn = { root: root, view: view, track: $('#bn-track', root), slides: $$('.bn-slide', root), dots: $$('.bn-dot', root), n: n,
      pos: clamp(ui.bn || 0, 0, n - 1) + 1, el: 0, shown: -1, last: 0, raf: 0, busy: 0, hover: false, focusIn: false, user: !!ui.bnPaused, vis: true, drag: null, dragged: false, touched: false, io: null };
    root.classList.toggle('is-paused', bn.user);
    bnApply(false); bnCur(); bnMark(); bnDots();

    view.addEventListener('pointerdown', function (e) {
      if (!bn || (e.pointerType === 'mouse' && e.button !== 0) || e.target.closest('.bn-arrow')) return;
      bn.drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: e.timeStamp, dx: 0, on: false, type: e.pointerType };
    });
    view.addEventListener('pointermove', function (e) {
      var d = bn && bn.drag, dx, dy;
      if (!d || e.pointerId !== d.id) return;
      dx = e.clientX - d.x0; dy = e.clientY - d.y0;
      if (!d.on) {
        if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { bn.drag = null; return; }
        if (Math.abs(dx) < 7) return;
        d.on = true;
        if (bn.busy) bnSettle();
        try { view.setPointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ }
        view.classList.add('is-drag');
      }
      d.dx = dx; bnApply(false, dx);
    });
    function endDrag(e, cancel) {
      var d = bn && bn.drag, w, v;
      if (!d || e.pointerId !== d.id) return;
      bn.drag = null;
      if (!d.on) return;
      view.classList.remove('is-drag');
      try { view.releasePointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ }
      bn.dragged = true;
      setTimeout(function () { if (bn) bn.dragged = false; }, 60);
      w = view.clientWidth || 1; v = d.dx / Math.max(1, e.timeStamp - d.t0);
      if (!cancel && (Math.abs(d.dx) > Math.max(44, w * .16) || (Math.abs(v) > .4 && Math.abs(d.dx) > 24))) bnGoto(bn.pos + (d.dx < 0 ? 1 : -1), true);
      else { bn.el = 0; bnApply(true); }
    }
    view.addEventListener('pointerup', function (e) { endDrag(e, false); });
    view.addEventListener('pointercancel', function (e) { endDrag(e, true); });
    view.addEventListener('click', function (e) { if (bn && bn.dragged) { e.preventDefault(); e.stopPropagation(); bn.dragged = false; } }, true);
    view.addEventListener('dragstart', function (e) { e.preventDefault(); });
    view.addEventListener('scroll', function () { view.scrollLeft = 0; });
    root.addEventListener('pointerenter', function (e) { if (bn && e.pointerType === 'mouse') { bn.hover = true; root.classList.add('is-hover'); bnLive(); } });
    root.addEventListener('pointerleave', function (e) { if (bn && e.pointerType === 'mouse') { bn.hover = false; root.classList.remove('is-hover'); bnLive(); } });
    root.addEventListener('focusin', function (e) { var k = false; try { k = e.target.matches(':focus-visible'); } catch (x) { k = false; } if (bn && k) { bn.focusIn = true; bnLive(); } });
    root.addEventListener('focusout', function () { if (bn) { bn.focusIn = false; bnLive(); } });
    root.addEventListener('keydown', function (e) {
      if (!bn || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); bnStep(-1, true); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); bnStep(1, true); }
    });
    if (window.IntersectionObserver) {
      bn.io = new IntersectionObserver(function (es) { if (bn) bn.vis = es[es.length - 1].isIntersecting; }, { threshold: .2 });
      bn.io.observe(root);
    }
    bn.raf = requestAnimationFrame(bnLoop);
  }
  function bnDestroy() {
    if (!bn) return;
    cancelAnimationFrame(bn.raf);
    if (bn.busy) clearTimeout(bn.busy);
    if (bn.io) { try { bn.io.disconnect(); } catch (e) { /* bỏ qua */ } }
    bn = null;
  }

  /* ---- VOUCHER NGÀY (nút "Săn voucher ngay"): mỗi ngày nhận 1 lần mỗi voucher, thưởng xu + XP ---- */
  var VCH = [
    { id: 'v1', e: '🥢', name: 'Voucher Khai Vị', desc: 'Khởi động bụng đói', xp: 5, coins: 20 },
    { id: 'v2', e: '🍜', name: 'Voucher Thực Khách', desc: 'Dành cho người sành ăn', xp: 10, coins: 35 },
    { id: 'v3', e: '🎁', name: 'Voucher Đại Tiệc', desc: 'Phần quà lớn của ngày', xp: 20, coins: 60 }
  ];
  var VCH_BY = {};
  VCH.forEach(function (v) { VCH_BY[v.id] = v; });
  function vchGot() { var v = S.game.vch; return (v && v.date === dkey(Date.now())) ? v.got : {}; }
  function vchHtml() {
    var got = vchGot(), left = VCH.filter(function (v) { return !got[v.id]; }).length;
    return '<button type="button" class="icon-btn x" data-act="close" aria-label="Đóng">' + ic('x') + '</button>' +
      '<h2>' + ic('coin') + ' Voucher hôm nay</h2>' +
      '<p class="vch-note">' + (left ? 'Nhận miễn phí để cộng xu và XP. Còn <b>' + left + '</b> voucher chưa nhận.' : 'Bạn đã nhận hết voucher hôm nay. Mai có voucher mới nhé!') + '</p>' +
      '<div class="vch-list">' + VCH.map(function (v) {
        var on = !!got[v.id];
        return '<div class="vch' + (on ? ' is-got' : '') + '"><span class="vch-e" aria-hidden="true">' + v.e + '</span>' +
          '<span class="vch-t"><b>' + esc(v.name) + '</b><small>' + esc(v.desc) + '</small><span class="vch-rw">' + rwHtml(v.xp, v.coins) + '</span></span>' +
          '<button type="button" class="btn btn-sm ' + (on ? 'btn-green' : 'btn-pink') + '" data-act="vch-get" data-id="' + v.id + '"' + (on ? ' disabled' : '') + '>' + (on ? ic('check') + '<span>Đã nhận</span>' : '<span>Nhận</span>') + '</button></div>';
      }).join('') + '</div>';
  }
  function openVouchers() { openModal(vchHtml(), function () { setTimeout(pumpModals, 320); }); }
  function claimVoucher(id) {
    var v = VCH_BY[id], g = S.game, today = dkey(Date.now()), m = $('#modal-root .modal');
    if (!v) return;
    if (!g.vch || g.vch.date !== today) g.vch = { date: today, got: {} };
    if (g.vch.got[id]) { toast('Voucher này bạn đã nhận hôm nay', 'warn'); return; }
    g.vch.got[id] = 1;
    addXp(v.xp, v.coins);
    afterGain();
    sfx('coin'); confetti();
    toast('Đã nhận ' + v.name + ': +' + v.coins + ' xu, +' + v.xp + ' XP');
    if (m) { m.innerHTML = vchHtml(); var x = $('.x', m); if (x) x.focus(); }
  }

  /* ==========================================================================
     16f2. CHẤM ĐỎ THÔNG BÁO (đơn hàng · nhiệm vụ · voucher · Shipper mới · chuỗi ngày)
           Chấm tự bật khi có việc cần xem/nhận và tự tắt khi bạn đã xem hoặc đã nhận.
     ========================================================================== */
  var DOT_TXT = {
    orders: 'Có đơn hàng đang đến hoặc vừa giao xong',
    'o-new': 'Có đơn vừa giao xong chưa xem',
    profile: 'Có nhiệm vụ mới hoặc nhiệm vụ chờ nhận thưởng',
    tasks: 'Có nhiệm vụ chờ nhận thưởng',
    shipper: 'Có Shipper mới chưa xem',
    'st-order': 'Chuỗi đặt đơn sắp đứt, hãy đặt đơn hôm nay',
    vouchers: 'Có voucher hôm nay chưa nhận'
  };
  function dotState() {
    var now = Date.now(), g = S.game, today = dkey(now), sn = S.seen, c = {}, run = 0, fresh = 0, ready = 0, nsh = 0;
    S.orders.forEach(function (o) { if (!isDone(o, now)) run++; else if (!sn.o[o.id]) fresh++; });
    if (g.tasks.date === today) g.tasks.list.forEach(function (it) { var t = TASK_BY[it.id]; if (t && !it.c && it.p >= t.goal) ready++; });
    Object.keys(g.owned).forEach(function (k) { if (!sn.sh[k]) nsh++; });
    var od = streakInfo('order'), got = vchGot();
    c.orders = run + fresh;
    c['o-new'] = fresh;
    c.tasks = ready;
    c.profile = ready + (sn.t === today ? 0 : 1);
    c.shipper = nsh;
    c['st-order'] = (od.cur > 0 && !od.today) ? 1 : 0;
    c.vouchers = VCH.filter(function (v) { return !got[v.id]; }).length;
    return c;
  }
  /* ô chấm đỏ: luôn có sẵn trong HTML, chỉ ẩn/hiện (cls: rd-a = góc ngoài · rd-i = nằm trong dòng) */
  function dotHtml(key, cls) {
    var on = dotState()[key] > 0;
    return '<span class="rd ' + (cls || 'rd-i') + '" data-dot="' + key + '"' + (on ? ' role="img" aria-label="' + DOT_TXT[key] + '"' : ' hidden') + '></span>';
  }
  var badgeLast = -1;
  function setAppBadge(n) {
    if (n === badgeLast) return;
    badgeLast = n;
    try {
      var pr = null;
      if (n > 0 && navigator.setAppBadge) pr = navigator.setAppBadge(n);
      else if (!n && navigator.clearAppBadge) pr = navigator.clearAppBadge();
      if (pr && pr.catch) pr.catch(function () { /* bỏ qua */ });
    } catch (e) { /* bỏ qua */ }
  }
  function refreshDots() {
    var c = dotState();
    $$('[data-dot]').forEach(function (el) {
      var k = el.getAttribute('data-dot'), on = (c[k] || 0) > 0;
      if (on) {
        if (el.hidden) el.hidden = false;
        if (el.getAttribute('aria-label') !== DOT_TXT[k]) { el.setAttribute('role', 'img'); el.setAttribute('aria-label', DOT_TXT[k]); }
      } else if (!el.hidden) {
        el.hidden = true; el.removeAttribute('role'); el.removeAttribute('aria-label');
      }
    });
    setAppBadge(c.orders + c.tasks + c.vouchers);
  }
  /* đánh dấu "đã xem" đúng những gì đang hiện trên màn hình (không tính khi tab đang ẩn) */
  function autoSee() {
    if (document.hidden) return;
    var r = parseRoute(), now = Date.now(), sn = S.seen, ch = false;
    var see = function (o) { if (isDone(o, now) && !sn.o[o.id]) { sn.o[o.id] = 1; ch = true; } };
    if (r.name === 'track') { var o = findOrder(r.arg); if (o) see(o); }
    else if (r.name === 'orders' && (ui.tab === 'deal' || ui.tab === 'history')) S.orders.forEach(see);
    else if (r.name === 'profile') { var td = dkey(now); if (sn.t !== td) { sn.t = td; ch = true; } }
    else if (r.name === 'shippers') Object.keys(S.game.owned).forEach(function (k) { if (!sn.sh[k]) { sn.sh[k] = 1; ch = true; } });
    if (ch) save();
  }

  /* ==========================================================================
     16h. CÀI ĐẶT ỨNG DỤNG (PWA: ứng dụng web thật, trên Android là WebAPK — không phải lối tắt)
     ========================================================================== */
  var inst = { evt: null, done: false, brave: false };
  function isStandalone() {
    try {
      if (window.navigator.standalone === true) return true;
      if (!window.matchMedia) return false;
      return ['standalone', 'fullscreen', 'minimal-ui', 'window-controls-overlay'].some(function (m) { return matchMedia('(display-mode: ' + m + ')').matches; });
    } catch (e) { return false; }
  }
  function envInfo() {
    var ua = navigator.userAgent || '', pf = navigator.platform || '';
    var ios = /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(pf) && navigator.maxTouchPoints > 1);
    var android = /Android/i.test(ua);
    var br = 'chrome';
    if (/Edg(e|A|iOS)?\//.test(ua)) br = 'edge';
    else if (/OPR\/|OPT\/|OPiOS/.test(ua)) br = 'opera';
    else if (/SamsungBrowser/.test(ua)) br = 'samsung';
    else if (/Firefox|FxiOS/.test(ua)) br = 'firefox';
    else if (/Safari\//.test(ua) && !/Chrome|CriOS|Chromium|Android/.test(ua)) br = 'safari';
    else if (!/Chrome|CriOS|Chromium/.test(ua)) br = 'other';
    var inapp = /FBAN|FBAV|FB_IAB|Instagram|Zalo|Line\/|MicroMessenger|TikTok|musical_ly|Bytedance|Snapchat|Twitter/i.test(ua) ||
      (android && /; wv\)/.test(ua)) || (ios && !/Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua));
    return { ios: ios, android: android, br: br, inapp: inapp, file: location.protocol === 'file:' };
  }
  function installCard() {
    if (isStandalone()) {
      return '<div class="mn-install done" id="mn-install" role="status">' + mnIcon('okc') +
        '<span class="mn-t"><b>Đã cài đặt ứng dụng</b><small>Bạn đang dùng bản ứng dụng trên thiết bị này.</small></span></div>';
    }
    return '<button type="button" class="mn-install' + (inst.done ? ' done' : '') + '" id="mn-install" data-act="install">' + mnIcon(inst.done ? 'okc' : 'download') +
      '<span class="mn-t"><b>' + (inst.done ? 'Đã cài đặt ứng dụng' : 'Cài đặt ứng dụng') + '</b><small>' +
      (inst.done ? 'Mở từ màn hình chính. Lỡ xóa rồi? Bấm để cài đặt lại.' : 'Dùng như app thật, mở nhanh, chạy cả khi mất mạng.') + '</small></span>' + ic('chevR', 'mn-go') + '</button>';
  }
  function paintInstall() {
    var el = document.getElementById('mn-install');
    if (el) el.outerHTML = installCard();
  }
  function chromeIntentUrl() {
    var u = location.href.split('#')[0], m = u.match(/^(https?):\/\/(.*)$/);
    return m ? 'intent://' + m[2] + '#Intent;scheme=' + m[1] + ';package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(u) + ';end' : '';
  }
  function dStep(list) { return '<ol class="doc-steps">' + list.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ol>'; }
  function installHelpHtml() {
    var e = envInfo(), lead = '', steps = [], note = '', chrome = false;
    if (e.file) {
      lead = 'Ứng dụng web chỉ cài đặt được khi trang chạy trên https.';
      steps = ['Mở trang bằng đường link <b>https://</b> (ví dụ trang GitHub của bạn), không mở trực tiếp file trong máy.', 'Bấm lại <b>Cài đặt ứng dụng</b> trong Mục lục.'];
    } else if (e.inapp) {
      lead = 'Bạn đang mở trang bên trong một ứng dụng khác (Facebook, Zalo, TikTok…). Nơi này không cho cài đặt.';
      steps = ['Bấm nút <b>⋮</b> hoặc <b>Mở bằng trình duyệt</b>, rồi chọn Chrome, Edge hoặc Safari.', 'Khi trang mở trong trình duyệt, vào Mục lục và bấm <b>Cài đặt ứng dụng</b>.'];
      chrome = e.android;
    } else if (e.ios) {
      lead = 'Trên iPhone và iPad, ứng dụng web được thêm từ nút Chia sẻ của trình duyệt.';
      steps = ['Bấm nút <b>Chia sẻ</b> (ô vuông có mũi tên hướng lên) ở thanh công cụ.', 'Cuộn xuống và chọn <b>Thêm vào Màn hình chính</b>.', 'Nếu có công tắc <b>Mở dưới dạng ứng dụng web</b>, hãy bật, rồi bấm <b>Thêm</b>.'];
      note = e.br === 'safari' ? '' : 'Cần iOS 16.4 trở lên. Nếu không thấy mục này, hãy mở trang bằng Safari.';
    } else if (e.android) {
      if (inst.brave) {
        lead = 'Brave trên Android hiện chỉ tạo lối tắt, không cài đặt được ứng dụng web APK thật.';
        steps = ['Bấm <b>Mở bằng Chrome</b> bên dưới (hoặc mở trang này bằng Chrome, Edge).', 'Trong Chrome: bấm <b>⋮</b> → <b>Cài đặt ứng dụng</b> → <b>Cài đặt</b>.'];
        note = 'Vẫn muốn lối tắt? Menu ⋮ của Brave → Thêm vào màn hình chính.';
        chrome = true;
      } else if (e.br === 'firefox') {
        lead = 'Firefox có thể chỉ tạo lối tắt hoặc ứng dụng riêng của Firefox, không phải ứng dụng web APK thật.';
        steps = ['Để có ứng dụng thật, bấm <b>Mở bằng Chrome</b> bên dưới (hoặc dùng Edge).', 'Trong Chrome: bấm <b>⋮</b> → <b>Cài đặt ứng dụng</b> → <b>Cài đặt</b>.'];
        note = 'Vẫn muốn dùng Firefox? Menu ⋮ → Cài đặt.';
        chrome = true;
      } else {
        lead = 'Trình duyệt sẽ tạo ứng dụng web thật (WebAPK), có biểu tượng riêng trong danh sách ứng dụng.';
        steps = ['Bấm nút menu của trình duyệt (<b>⋮</b> hoặc <b>≡</b>).', 'Chọn <b>Cài đặt ứng dụng</b> (Install app). Nếu có cả mục “Thêm vào màn hình chính” thì đừng chọn mục đó, vì chỉ tạo lối tắt.', 'Bấm <b>Cài đặt</b> để xác nhận.'];
        note = 'Không thấy “Cài đặt ứng dụng”? Có thể ứng dụng đã được cài (hãy mở từ màn hình chính), hoặc trang chưa tải xong. Hãy tải lại trang rồi thử lại. Đã lỡ xóa ứng dụng thì cài lại bình thường theo các bước này.';
        chrome = e.br === 'opera' || e.br === 'other';
      }
    } else if (e.br === 'safari') {
      lead = 'Safari trên máy tính (macOS Sonoma trở lên) thêm ứng dụng web vào Dock.';
      steps = ['Trên thanh menu, chọn <b>Tệp</b> → <b>Thêm vào Dock</b>.', 'Bấm <b>Thêm</b>.'];
    } else if (e.br === 'firefox') {
      lead = 'Firefox trên máy tính chưa hỗ trợ cài đặt ứng dụng web.';
      steps = ['Mở trang này bằng Chrome hoặc Edge.', 'Bấm biểu tượng cài đặt ở cuối thanh địa chỉ, hoặc vào Mục lục → <b>Cài đặt ứng dụng</b>.'];
    } else {
      lead = 'Trình duyệt sẽ tạo một ứng dụng riêng có cửa sổ và biểu tượng của nó.';
      steps = ['Bấm biểu tượng <b>Cài đặt</b> (màn hình có mũi tên xuống) ở bên phải thanh địa chỉ.', 'Hoặc dùng menu: Chrome → <b>⋮</b> → Truyền, lưu và chia sẻ → <b>Cài đặt trang dưới dạng ứng dụng</b>; Edge → <b>⋯</b> → Ứng dụng → <b>Cài đặt trang web này dưới dạng ứng dụng</b>.', 'Bấm <b>Cài đặt</b> để xác nhận.'];
      note = 'Không thấy biểu tượng? Có thể ứng dụng đã được cài đặt, hoặc trang chưa tải xong. Tải lại trang rồi thử lại.';
    }
    return '<button type="button" class="icon-btn x" data-act="close" aria-label="Đóng">' + ic('x') + '</button>' +
      '<h2>' + ic('download') + ' Cài đặt ứng dụng</h2>' +
      '<div class="doc doc-modal"><p>' + lead + '</p>' + dStep(steps) + (note ? '<p class="doc-note">' + note + '</p>' : '') +
      (chrome ? '<button type="button" class="btn btn-pink" data-act="open-chrome">' + ic('share') + '<span>Mở bằng Chrome</span></button>' : '') + '</div>';
  }
  function openInstallHelp() { openModal(installHelpHtml()); }
  function initInstall() {
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault(); inst.evt = e; inst.done = false; paintInstall();
    });
    window.addEventListener('appinstalled', function () {
      inst.evt = null; inst.done = true; paintInstall(); sfx('ok'); confetti();
      toast('Đã cài đặt ứng dụng! Mở từ màn hình chính hoặc danh sách ứng dụng.');
    });
    try {
      var mq = window.matchMedia && matchMedia('(display-mode: standalone)');
      if (mq && mq.addEventListener) mq.addEventListener('change', paintInstall);
    } catch (e) { /* bỏ qua */ }
    try {
      if (navigator.brave && typeof navigator.brave.isBrave === 'function') navigator.brave.isBrave().then(function (b) { inst.brave = !!b; }, function () { /* bỏ qua */ });
    } catch (e) { /* bỏ qua */ }
  }

  /* ==========================================================================
     16i. TRANG THÔNG TIN: HƯỚNG DẪN · QUYỀN RIÊNG TƯ · ĐIỀU KHOẢN
     ========================================================================== */
  var DOC_DATE = '11/12/2026';
  function dP(t) { return '<p>' + t + '</p>'; }
  function dUl(list) { return '<ul>' + list.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>'; }
  function dNote(t) { return '<p class="doc-note">' + t + '</p>'; }
  function dTbl(head, rows) {
    return '<div class="doc-tw"><table class="doc-tbl"><thead><tr>' + head.map(function (h) { return '<th scope="col">' + h + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return i ? '<td>' + c + '</td>' : '<th scope="row">' + c + '</th>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  var DOCS = {
    guide: {
      title: 'Hướng dẫn', sub: 'Cách dùng Ăn Uống Thỏa Thích', num: false,
      lead: 'Ăn Uống Thỏa Thích là website đặt đồ ăn <b>giả lập</b>: bạn chọn món, đặt hàng và theo dõi shipper như thật, nhưng không có món ăn, tiền hay giao hàng thật. Trang chạy được cả khi không có mạng.',
      s: [
        { id: 'start', h: 'Bắt đầu nhanh', b: dStep([
          'Ở <b>Trang chủ</b>, bấm vào một món (hoặc bấm <b>ADD +</b> để thêm nhanh).',
          'Bấm thanh đỏ <b>Xem giỏ hàng</b> ở cuối Trang chủ (hiện khi giỏ có món, thay cho thanh Xem đơn hàng), kiểm tra món rồi sang bước <b>Thanh toán</b>.',
          'Chọn cách thanh toán và bấm <b>Đặt hàng</b>.',
          'Theo dõi shipper trên bản đồ đến khi đơn giao thành công, rồi nhận thưởng.'
        ]) },
        { id: 'menu', h: 'Tìm và chọn món', b: dUl([
          '<b>Tìm kiếm</b>: gõ tên món ở ô tìm kiếm trên Trang chủ, không cần gõ dấu. Khi bắt đầu gõ, trang tìm trong tất cả các nhóm.',
          '<b>Nhóm món</b>: thanh nhóm món nằm phía trên danh sách món, vuốt ngang sang trái hoặc phải để xem hết (máy tính: kéo chuột hoặc bấm mũi tên hai đầu). Có nút <b>All</b> (tất cả món) và 11 nhóm như Món phở và món nước, Món cơm và xôi, Món bánh mì và bánh Việt Nam…; mỗi nút có Emoji và số món. Bấm vào nhóm nào thì nút đó tự đổi màu và các món của nhóm hiện ngay bên dưới, không chuyển sang trang khác; tiêu đề chữ lớn đổi theo tên nhóm kèm số món. Nhóm chưa có món sẽ hiện 0. Bấm <b>All</b> để xem lại tất cả, các món được xếp theo từng nhóm.',
          '<b>Sắp xếp</b>: theo giá Cao đến Thấp hoặc Thấp đến Cao. Bấm lại mục đang chọn để bỏ sắp xếp.',
          '<b>Chi tiết món</b>: chọn Gia vị và Ăn kèm (chọn được nhiều), chọn Kích thước Nhỏ (S), Vừa (M) hoặc Lớn (L) nếu món có cỡ (mặc định Vừa (M)), chỉnh số lượng rồi bấm Thêm vào giỏ hàng hoặc Mua ngay. Cùng một món nhưng khác kích thước sẽ nằm ở hai dòng riêng trong giỏ. Dưới tên món có ngôi sao điểm đánh giá kèm số lượt đánh giá (ví dụ 5,2K+) và chữ Free ship.',
          '<b>Yêu thích</b>: nút trái tim màu trắng ở góc phải trên ảnh món. Bấm vào thì nút chuyển sang màu đỏ (đã yêu thích), bấm lại để bỏ. Món yêu thích được lưu trên máy của bạn.',
          '<b>ADD +</b> trên thẻ món mở khung thêm nhanh: chọn gia vị, ăn kèm, kích thước, số lượng rồi bấm Thêm vào giỏ hàng.',
          '<b>Xem gần đây</b>: nằm ở cuối Trang chủ, liệt kê các món bạn vừa mở.'
        ]) },
        { id: 'pay', h: 'Giỏ hàng và Thanh toán', b: dUl([
          '<b>Giỏ hàng</b>: bấm + hoặc − để đổi số lượng. Khi món chỉ còn 1, bấm − thì món tự động bị xóa khỏi giỏ. Bấm Mua hàng để thanh toán toàn bộ món trong giỏ.',
          '<b>Mã giảm giá</b>: bấm Sao chép mã ở banner “Giảm 15% Mọi Món” trên Trang chủ (mã <b>AUT15</b>), dán vào thẻ Mã giảm giá ở bước Thanh toán rồi bấm Áp dụng. Mã giảm 15% tiền món, tối đa ₫15.000 mỗi đơn. Bấm dấu × để gỡ mã.',
          '<b>Free Ship</b>: phí giao hàng luôn miễn phí cho mọi đơn, không cần nhập mã.',
          '<b>Cách thanh toán</b>: Thanh toán khi nhận hàng, hoặc Thẻ Visa / Mastercard. Với thẻ, số thẻ luôn bị che; bấm <b>Thay đổi</b> để xem đầy đủ và nhập số mới (số tự chia nhóm 4 chữ số), rồi bấm <b>Lưu</b> hoặc <b>Hủy</b>.',
          '<b>Lưu đơn nháp</b>: chưa muốn đặt ngay thì bấm Lưu đơn nháp, đơn nằm trong tab Đơn nháp.'
        ]) + dNote('Thanh toán chỉ là mô phỏng. Vui lòng không nhập số thẻ thật.') },
        { id: 'track', h: 'Theo dõi đơn hàng', b: dUl([
          'Sau khi đặt, trang <b>Theo dõi đơn hàng</b> hiện bản đồ, shipper và đồng hồ đếm ngược.',
          'Khi có đơn đang giao, một thanh nổi ở cuối màn hình báo thời gian còn lại. Bấm vào thanh để mở lại trang theo dõi, bấm × để ẩn.',
          'Thanh đỏ <b>Xem đơn hàng</b> dính ở cuối màn hình Trang chủ cho biết số đơn bạn đã đặt. Bấm vào để mở trang Đơn hàng có 4 tab: Đang đến, Deal đã mua, Lịch sử và Đơn nháp. Khi giỏ có món, thanh này đổi thành <b>Xem giỏ hàng</b>; bạn vẫn vào Đơn hàng được từ <b>Mục lục</b>.',
          'Ở trang theo dõi, bấm <b>Sao chép đơn hàng</b> để lấy toàn bộ thông tin đơn. Khi đơn giao thành công còn có nút Chia sẻ đơn hàng kèm hình ảnh.'
        ]) },
        { id: 'banner', h: 'Banner, Voucher và Free Ship', b: dUl([
          'Banner đầu Trang chủ tự chuyển. Vuốt, kéo chuột, bấm mũi tên hoặc bấm chấm tròn để đổi banner. Đưa chuột vào banner hoặc bấm nút tạm dừng để dừng lại.',
          '<b>Giảm 15% Mọi Món</b>: bấm Sao chép mã.',
          '<b>Voucher Thưởng Xu</b>: bấm Săn voucher ngay. Mỗi ngày có voucher mới, nhận miễn phí để cộng xu và XP (mỗi voucher nhận một lần mỗi ngày).',
          '<b>Free Ship Toàn Quốc</b>: chỉ để thông báo, không cần bấm.'
        ]) },
        { id: 'game', h: 'Cấp độ, XP, Xu, chuỗi ngày và Shipper', b: dUl([
          'Bấm vào thanh cấp độ ở Trang chủ để mở <b>Hồ sơ</b>: cấp độ, XP, xu, Nhiệm vụ hôm nay, Thành tích và Lịch sử lên cấp.',
          'XP giúp bạn lên cấp, mỗi lần lên cấp được thêm xu. Xu là điểm thưởng để sưu tầm, không đổi được ra tiền hay hàng thật.',
          'Kiếm XP và xu bằng cách: mở trang mỗi ngày, hoàn thành Nhiệm vụ hôm nay (bấm Nhận thưởng), đặt đơn, nhận đơn giao thành công, nhận voucher và đạt thành tích.',
          '<b>Chuỗi ngày</b>: chuỗi đăng nhập (mỗi ngày mở trang) và chuỗi đặt đơn (mỗi ngày có ít nhất 1 đơn giao thành công). Đạt mốc chuỗi sẽ được thưởng.',
          '<b>Shipper</b>: mỗi đơn giao thành công mở khóa 1 Shipper emoji mới, ngẫu nhiên và không trùng. Xem bộ sưu tập trong Hồ sơ.'
        ]) },
        { id: 'dots', h: 'Chấm đỏ thông báo', b: dP('Chấm đỏ nhắc bạn có việc cần xem hoặc nhận. Xem hoặc nhận xong, chấm tự tắt.') + dUl([
          '<b>Xem đơn hàng</b> (thanh đỏ ở Trang chủ, hoặc mục Đơn hàng trong Mục lục): có đơn đang đến hoặc vừa giao xong mà bạn chưa xem. Mở đơn để xem, hoặc mở tab Deal đã mua / Lịch sử để tắt chấm.',
          '<b>Thẻ người chơi</b> (Trang chủ): có nhiệm vụ mới hôm nay hoặc nhiệm vụ đã xong đang chờ Nhận thưởng. Mở Hồ sơ để xem, bấm Nhận thưởng cho từng nhiệm vụ.',
          '<b>Voucher</b>: banner Voucher Thưởng Xu còn voucher hôm nay chưa nhận. Nhận hết là chấm tắt, hôm sau chấm quay lại.',
          '<b>Shipper</b>: bạn vừa mở khóa Shipper mới. Mở Bộ sưu tập Shipper để tắt chấm; Shipper mới được đánh dấu trong lưới.',
          '<b>Chuỗi đặt đơn</b>: chuỗi đang chạy nhưng hôm nay chưa có đơn giao thành công. Đặt một đơn để giữ chuỗi, chấm tắt khi đơn giao xong.',
          'Khi đã cài đặt ứng dụng, một số thiết bị còn hiện số trên biểu tượng ứng dụng (tùy hệ điều hành và trình duyệt).'
        ]) },
        { id: 'custom', h: 'Mục lục và Cài đặt', b: dUl([
          'Bấm biểu tượng 3 gạch ở góc trên bên trái để mở <b>Mục lục</b>. Trong đó có <b>Trang chủ</b> và <b>Đơn hàng</b> (kèm chấm đỏ khi có đơn cần xem).',
          '<b>Cài đặt</b>: chọn giao diện Sáng, Tối hoặc Hệ thống.',
          '<b>Đổi phông chữ</b>: chọn kiểu chữ và đổi cỡ chữ (nhỏ hơn, Mặc định, lớn hơn).',
          '<b>Âm lượng</b>: từ 0 đến 100 cho hiệu ứng âm thanh. 0 là tắt tiếng.',
          '<b>Chia sẻ</b> (Trang chủ): chia sẻ link, sao chép link hoặc hiện mã QR của website.'
        ]) },
        { id: 'app', h: 'Cài đặt ứng dụng và dùng khi không có mạng', b: dUl([
          'Mở Mục lục và bấm <b>Cài đặt ứng dụng</b>. Chrome, Edge và các trình duyệt tương tự hiện hộp thoại cài đặt; iPhone, iPad và các trình duyệt khác sẽ hiện hướng dẫn từng bước.',
          'Trên Android, hãy dùng Chrome hoặc Edge để cài thành ứng dụng web APK thật. Một số trình duyệt (như Brave) chỉ tạo lối tắt.',
          'Lỡ xóa ứng dụng? Mở lại trang bằng trình duyệt và bấm Cài đặt ứng dụng để cài lại.',
          'Sau lần mở đầu tiên có mạng, trang được lưu vào máy nên mở và chơi được khi không có mạng. Số lượt truy cập và ảnh món có thể cần mạng để cập nhật.'
        ]) },
        { id: 'faq', h: 'Câu hỏi thường gặp', b:
          '<dl class="doc-faq">' +
          '<dt>Tôi có nhận được món ăn thật không?</dt><dd>Không. Đây là website giả lập, không có đơn hàng, thanh toán hay giao hàng thật.</dd>' +
          '<dt>Vì sao tiến độ của tôi mất?</dt><dd>Dữ liệu chỉ lưu trong trình duyệt trên thiết bị của bạn. Xóa dữ liệu trang, đổi thiết bị hoặc dùng cửa sổ riêng tư sẽ làm mất dữ liệu.</dd>' +
          '<dt>Mã giảm giá không áp dụng được?</dt><dd>Giỏ hàng cần có món. Mã không phân biệt chữ hoa, chữ thường; mỗi đơn dùng một mã.</dd>' +
          '<dt>Vì sao ảnh món là hình vẽ?</dt><dd>Khi không có mạng hoặc ảnh chưa tải được, trang dùng ảnh minh họa vẽ sẵn.</dd></dl>' }
      ]
    },
    privacy: {
      title: 'Quyền riêng tư', sub: 'Trang lưu gì và để làm gì', num: false,
      lead: 'Trang này không yêu cầu bạn cung cấp thông tin cá nhân. Dưới đây là toàn bộ dữ liệu mà trang lưu hoặc gửi đi.',
      s: [
        { id: 'sum', h: 'Tóm tắt', b: dUl([
          'Không cần tài khoản, không đăng nhập.',
          'Không dùng cookie, không quảng cáo, không công cụ theo dõi của bên thứ ba.',
          'Giỏ hàng, đơn hàng, cài đặt và tiến độ trò chơi chỉ lưu trong trình duyệt trên thiết bị của bạn.',
          'Chỉ có một khoản được gửi ra ngoài thiết bị: bộ đếm lượt truy cập (xem mục “Dữ liệu gửi ra ngoài”).'
        ]) },
        { id: 'local', h: 'Dữ liệu lưu trên thiết bị của bạn', b:
          dTbl(['Dữ liệu', 'Dùng để'], [
            ['Cài đặt', 'Nhớ giao diện, phông chữ, cỡ chữ và âm lượng.'],
            ['Giỏ hàng và thanh toán', 'Nhớ món trong giỏ, cách thanh toán đã chọn và mã giảm giá đã áp dụng.'],
            ['Món yêu thích', 'Nhớ những món bạn đã bấm nút trái tim.'],
            ['Đơn hàng', 'Hiển thị đơn đang đến, Deal đã mua, Lịch sử, Đơn nháp và món xem gần đây.'],
            ['Tiến độ trò chơi', 'Nhớ cấp độ, XP, xu, chuỗi ngày, Shipper, nhiệm vụ, voucher đã nhận và những mục bạn đã xem (để tắt chấm đỏ).'],
            ['Mã trình duyệt ngẫu nhiên', 'Để đếm lượt truy cập một lần cho mỗi trình duyệt. Mã này không gắn với tên hay tài khoản.'],
            ['Ảnh món và tệp của trang', 'Lưu để xem được khi không có mạng và mở trang nhanh hơn.']
          ]) + dP('Các dữ liệu này nằm trong bộ nhớ của trình duyệt (localStorage, IndexedDB và Cache Storage) ngay trên máy bạn, không gửi lên máy chủ.') },
        { id: 'sent', h: 'Dữ liệu gửi ra ngoài thiết bị', b: dUl([
          '<b>Bộ đếm lượt truy cập</b>: lần đầu mở trang, trình duyệt gửi tới Google Apps Script của chủ trang một mã ngẫu nhiên, ngôn ngữ, múi giờ và loại thiết bị (điện thoại, máy tính bảng hoặc máy tính). Với mã Apps Script đi kèm trang, chỉ mã ngẫu nhiên được dùng để không đếm trùng và cộng 1 vào ô đếm trong Google Sheets. Các lần sau chỉ đọc số tổng.',
          '<b>Ảnh món ăn</b> được tải từ dịch vụ lưu ảnh ImgBB. Như mọi máy chủ web, ImgBB và Google nhìn thấy địa chỉ IP và thông tin trình duyệt cơ bản trong yêu cầu của bạn.',
          '<b>Chia sẻ</b>: khi bạn tự bấm Chia sẻ, nội dung được trao cho ứng dụng bạn chọn. Trang không gửi thêm gì.'
        ]) },
        { id: 'never', h: 'Trang không thu thập', b: dUl([
          'Họ tên, số điện thoại, email, địa chỉ thật.',
          'Vị trí của bạn: bản đồ theo dõi là hình vẽ mô phỏng, không dùng định vị.',
          'Danh bạ, ảnh, camera, micro hay tệp trong máy.',
          'Trang không bán, không cho thuê và không chia sẻ dữ liệu của bạn cho mục đích quảng cáo.'
        ]) },
        { id: 'card', h: 'Thẻ và thanh toán', b:
          dP('Thanh toán chỉ là mô phỏng. Thẻ Visa / Mastercard hiển thị một số mẫu đã che bớt. Nếu bạn bấm Thay đổi và gõ số khác, số đó chỉ nằm trong bộ nhớ tạm của trang đang mở: không lưu vào bộ nhớ trình duyệt, không đưa vào đơn hàng và không gửi đi đâu. Tải lại trang là quay về số mẫu.') +
          dNote('Dù vậy, vui lòng không nhập số thẻ thật.') },
        { id: 'rights', h: 'Kiểm soát và xóa dữ liệu', b: dUl([
          'Xóa dữ liệu trang trong cài đặt trình duyệt sẽ xóa toàn bộ dữ liệu nêu trên. Nếu đã cài đặt ứng dụng, hãy gỡ ứng dụng và xóa dữ liệu của nó.',
          'Khi dùng cửa sổ riêng tư, dữ liệu mất khi bạn đóng cửa sổ.',
          'Sau khi xóa, trình duyệt có mã ngẫu nhiên mới nên có thể được đếm thêm một lượt truy cập. Số đã cộng trong Google Sheets do chủ trang quản lý và không chứa thông tin cá nhân.',
          'Bạn không cần làm gì để từ chối thu thập, vì trang không thu thập thông tin cá nhân.'
        ]) },
        { id: 'kids', h: 'Trẻ em', b: dP('Trang không hỏi thông tin cá nhân của bất kỳ ai, kể cả trẻ em.') },
        { id: 'change', h: 'Thay đổi nội dung này', b: dP('Nếu cách trang xử lý dữ liệu thay đổi, nội dung này sẽ được cập nhật và ghi rõ ngày ở cuối trang.') }
      ]
    },
    terms: {
      title: 'Điều khoản', sub: 'Điều khoản sử dụng', num: true,
      lead: 'Khi dùng Ăn Uống Thỏa Thích, bạn đồng ý với các điều khoản dưới đây. Nếu không đồng ý, vui lòng ngừng sử dụng trang.',
      s: [
        { id: 'nature', h: 'Đây là website giả lập', b: dP('Ăn Uống Thỏa Thích là sản phẩm mô phỏng để giải trí và trình diễn. Không có món ăn thật được bán, không có shipper thật, không có giao hàng thật và không có giao dịch tiền thật. Mọi đơn hàng, thời gian giao, bản đồ và số tiền chỉ tồn tại trong trang.') },
        { id: 'reward', h: 'Mã giảm giá, voucher, xu và XP', b: dUl([
          'Mã giảm giá, voucher, xu, XP, cấp độ, chuỗi ngày và Shipper chỉ là yếu tố trò chơi. Chúng không có giá trị quy đổi ra tiền, hàng hóa hay dịch vụ.',
          'Mã <b>AUT15</b> giảm 15% tổng tiền món, tối đa ₫15.000 mỗi đơn, mỗi đơn dùng một mã. Mã chỉ có tác dụng trong trang này.',
          '“Free Ship toàn quốc” là mô phỏng: phí giao hàng được hiển thị là Miễn phí cho mọi đơn.',
          'Chủ trang có thể thay đổi hoặc gỡ các ưu đãi này bất cứ lúc nào.'
        ]) },
        { id: 'use', h: 'Quy tắc sử dụng', b: dUl([
          'Không nhập thông tin cá nhân hoặc thông tin thanh toán thật vào trang.',
          'Không dùng trang để lừa đảo, giả mạo dịch vụ thật hoặc gây hiểu nhầm cho người khác.',
          'Không tấn công, làm quá tải hay can thiệp trái phép vào trang và bộ đếm lượt truy cập.',
          'Bạn tự chịu trách nhiệm về thiết bị và trình duyệt mà bạn dùng.'
        ]) },
        { id: 'data', h: 'Dữ liệu của bạn', b: dP('Dữ liệu được lưu ngay trên thiết bị của bạn và có thể mất khi bạn xóa dữ liệu trình duyệt, gỡ ứng dụng, đổi thiết bị hoặc dùng cửa sổ riêng tư. Trang không có bản sao lưu của dữ liệu này. Cách trang xử lý dữ liệu được mô tả ở trang Quyền riêng tư.') },
        { id: 'ip', h: 'Nội dung và thương hiệu', b: dP('Tên món, hình minh họa vẽ bằng mã và giao diện thuộc về chủ trang. Ảnh món ăn được lưu trữ tại dịch vụ ImgBB. Tên và biểu tượng thương hiệu như Visa, Mastercard thuộc về chủ sở hữu của chúng và chỉ được nhắc đến để mô phỏng.') },
        { id: 'warranty', h: 'Không bảo đảm và giới hạn trách nhiệm', b: dP('Trang được cung cấp “nguyên trạng”, không có bảo đảm nào về hoạt động liên tục, không lỗi hay phù hợp cho một mục đích cụ thể. Trong phạm vi pháp luật cho phép, chủ trang không chịu trách nhiệm về thiệt hại phát sinh từ việc dùng hoặc không dùng được trang, kể cả mất dữ liệu.') },
        { id: 'change', h: 'Thay đổi và chấm dứt', b: dP('Chủ trang có thể cập nhật các điều khoản này hoặc ngừng cung cấp trang bất cứ lúc nào. Ngày cập nhật gần nhất được ghi ở cuối trang. Bạn tiếp tục dùng trang nghĩa là bạn chấp nhận nội dung mới.') },
        { id: 'contact', h: 'Liên hệ', b: dP('Nếu có thắc mắc, hãy liên hệ chủ sở hữu trang qua kho mã nguồn GitHub của trang.') }
      ]
    }
  };
  function viewDoc(kind) {
    var d = DOCS[kind] || DOCS.guide;
    var toc = d.s.map(function (x) { return '<button type="button" class="doc-chip" data-act="doc-jump" data-t="d-' + kind + '-' + x.id + '">' + x.h + '</button>'; }).join('');
    var body = d.s.map(function (x, i) {
      return '<section class="doc-sec" id="d-' + kind + '-' + x.id + '"><h2>' + (d.num ? '<span class="doc-n" aria-hidden="true">' + (i + 1) + '</span>' : '') + '<span>' + x.h + '</span></h2>' + x.b + '</section>';
    }).join('');
    var others = ['guide', 'privacy', 'terms'].filter(function (k) { return k !== kind; }).map(function (k) {
      return '<button type="button" class="doc-chip" data-act="go" data-go="#/' + k + '">' + DOCS[k].title + '</button>';
    }).join('');
    return '<section class="page' + (ui.still ? ' still' : '') + '" id="doc-' + kind + '">' + pghead(d.title, d.sub, true) +
      '<article class="doc"><p class="doc-lead">' + d.lead + '</p><nav class="doc-toc" aria-label="Các mục trong trang">' + toc + '</nav>' + body +
      '<div class="doc-foot"><p class="doc-date">Cập nhật lần cuối: ' + DOC_DATE + '</p><div class="doc-toc">' + others + '</div></div></article></section>';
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
  function parentOf(r) { return r.name === 'checkout' ? '#/cart' : (r.name === 'track' ? '#/orders' : ((r.name === 'shippers' || r.name === 'streak') ? '#/profile' : '#/')); }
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
    ui.open = {}; ui.still = false; ui.cal = null; ui.achAll = false; ui.lvAll = false; ui.histAll = false;
    var wantPanel = ui.openNext; ui.openNext = '';
    if (wantPanel) ui.open[wantPanel] = true;
    render();
    if (wantPanel) { window.scrollTo(0, 0); scrollToToolbar(); }
    else window.scrollTo(0, ui.nav === 'back' ? (scrollMem[h] || 0) : 0);
  }

  function render() {
    stopTrack(); bnDestroy();
    var r = parseRoute(), html = '';
    if (r.name !== 'shippers') ui.shNew = null;
    else if (!ui.shNew) { ui.shNew = {}; Object.keys(S.game.owned).forEach(function (k) { if (!S.seen.sh[k]) ui.shNew[k] = 1; }); }   /* nhớ Shipper mới để đánh dấu trong lưới */
    if (r.name !== 'checkout') { ui.cardEdit = false; ui.cardDraft = ''; }     /* rời trang Thanh toán → bỏ sửa dở, số thẻ luôn bị che */
    try {
      if (r.name === 'dish' && !DISH_BY_ID[r.arg]) { replaceTo('#/'); return; }
      if (r.name === 'cat') { ui.cat = CATS[r.arg] ? r.arg : 'all'; replaceTo('#/'); return; }   /* liên kết nhóm món cũ → Trang chủ, nhóm đó đang được chọn */
      if (r.name === 'checkout' && (!S.checkout || !S.checkout.items.length)) { replaceTo('#/cart'); return; }
      if (r.name === 'track' && !findOrder(r.arg)) { replaceTo('#/orders'); return; }
      switch (r.name) {
        case 'recent': html = viewRecent(); break;
        case 'orders': html = viewOrders(); break;
        case 'dish': html = viewDish(r.arg); break;
        case 'cart': html = viewCart(); break;
        case 'checkout': html = viewCheckout(); break;
        case 'track': html = viewTrack(r.arg); break;
        case 'profile': html = viewProfile(); break;
        case 'shippers': html = viewShippers(); break;
        case 'streak': html = viewStreak(r.arg === 'order' ? 'order' : 'login'); break;
        case 'guide': case 'privacy': case 'terms': html = viewDoc(r.name); break;
        default: html = viewHome();
      }
    } catch (e) { html = viewCrash(e); }
    appEl.innerHTML = html;
    ui.still = false;
    document.body.classList.toggle('has-dock', !!$('#dock'));
    watchDock();
    syncBadges(false);
    if (r.name === 'home') { renderVisit(); bnInit(); cbInit(); }
    if (r.name === 'orders') ui.ordSig = ordersSig();
    if (r.name === 'track') startTrack(findOrder(r.arg));
    otpUpdate();
    autoSee(); refreshDots();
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
  }
  function markActive(el) {
    var grp = el.closest('[role="radiogroup"]') || el.parentNode;
    $$('.opt', grp).forEach(function (b) { var on = b === el; b.classList.toggle('active', on); b.setAttribute('aria-checked', String(on)); });
  }
  function cloneLines(lines) {
    return lines.map(function (l) { return { key: l.key, id: l.id, spices: l.spices.slice(), sides: l.sides.slice(), size: l.size || '', qty: l.qty }; });
  }
  function copyLink() {
    copyText(siteUrl()).then(function () { toast('Đã sao chép link'); taskEvent('share'); }).catch(function () { toast('Không sao chép được link', 'warn'); });
  }

  /* ==========================================================================
     18. XỬ LÝ NÚT BẤM
     ========================================================================== */
  var ACT = {
    go: function (el) { go(el.dataset.go); },
    'bn-prev': function () { bnStep(-1, true); },
    'bn-next': function () { bnStep(1, true); },
    'bn-dot': function (el) { if (bn) bnGoto(clamp(parseInt(el.dataset.i, 10) || 0, 0, bn.n - 1) + 1, true); },
    'bn-toggle': function () { bnToggle(); },
    vouchers: function () { openVouchers(); },
    'bn-copy': function (el) {
      var code = el.dataset.code || COUPON_CODE, t = $('.bn-code-t', el), old = t ? t.textContent : '';
      copyText(code).then(function () {
        sfx('ok'); toast('Đã sao chép mã ' + code + '. Dán ở bước Thanh toán nhé!');
        if (t) { t.textContent = 'Đã sao chép'; el.classList.add('done'); setTimeout(function () { if (t.isConnected) { t.textContent = old; el.classList.remove('done'); } }, 1800); }
      }).catch(function () { toast('Không sao chép được. Mã của bạn: ' + code, 'warn'); });
    },
    'vch-get': function (el) { claimVoucher(el.dataset.id); },
    back: function () { goBack(); },
    reload: function () { location.reload(); },
    open: function (el) { go('#/dish/' + encodeURIComponent(el.dataset.id)); },

    panel: function (el) {
      var id = el.dataset.p, open = !ui.open[id];
      ui.open = {}; if (open) ui.open[id] = true;
      syncPanels();
    },
    menu: function () { openMenu(); },
    vol: function (el, e) { AU.played = true; if (e && e.detail === 0) volStep(parseInt(el.dataset.v, 10) || 0); },   // chuột/chạm xử lý ở pointerdown; bàn phím xử lý ở đây
    'vol-mute': function () {
      var v = getVol();
      if (v) { S.settings.volLast = v; setVol(0, true); }
      else { setVol(S.settings.volLast || 60); }
    },
    'otp-open': function (el) { go('#/track/' + encodeURIComponent(el.dataset.id)); },
    'otp-x': function (el) {
      if (!S.pillOff) S.pillOff = {};
      S.pillOff[el.dataset.id] = 1; save(); otpUpdate();
    },
    'quick-add': function (el) { openQuick(el.dataset.id); },
    'qa-opt': function (el) {
      var q = ui.qa; if (!q) return;
      pickOpt(q, el);
      updateQuick();
    },
    'qa-qty': function (el) { if (!ui.qa) return; ui.qa.qty = clamp(ui.qa.qty + (parseInt(el.dataset.v, 10) || 0), 1, 99); updateQuick(); },
    'qa-add': function () {
      var q = ui.qa; if (!q) return;
      var d = DISH_BY_ID[q.id], spices = q.spices.slice(), sides = q.sides.slice(), n = q.qty;
      ui.qa = null;   // chặn bấm đúp khi khung đang đóng
      closeModal();
      addToCart(q.id, spices, sides, n, q.size);
      sfx('add');
      toast('Đã thêm ' + n + ' “' + d.name + '” vào giỏ hàng');
    },
    install: function () {
      var e = envInfo(), ev = inst.evt;
      if (isStandalone()) { toast('Bạn đang dùng ứng dụng đã cài đặt'); return; }
      /* Brave trên Android chỉ tạo lối tắt → không gọi hộp thoại cài đặt, hướng dẫn dùng trình duyệt tạo ứng dụng thật */
      if (ev && !(e.android && inst.brave)) {
        inst.evt = null; paintInstall();
        try { ev.prompt(); } catch (x) { openInstallHelp(); return; }
        (ev.userChoice || Promise.resolve({})).then(function (c) {
          if (c && c.outcome === 'accepted') toast('Đang cài đặt ứng dụng…');
          else toast('Bạn đã hủy cài đặt. Bấm “Cài đặt ứng dụng” khi cần.', 'warn');
        }, function () { /* bỏ qua */ });
        return;
      }
      openInstallHelp();
    },
    'open-chrome': function () { var u = chromeIntentUrl(); if (u) location.href = u; },
    'doc-jump': function (el) {
      var t = document.getElementById(el.dataset.t);
      if (t) t.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    },
    'menu-panel': function (el) {
      var id = el.dataset.p;
      closeModal(true);
      if (parseRoute().name !== 'home') { ui.openNext = id; go('#/'); return; }
      if (ui.open[id]) { ui.open = {}; syncPanels(); return; }   // bấm lại mục đang mở → đóng
      ui.open = {}; ui.open[id] = true; syncPanels(); scrollToToolbar();
    },
    'panel-close': function () { ui.open = {}; syncPanels(); },
    theme: function (el) { S.settings.theme = el.dataset.v; applyTheme(); save(); markActive(el); taskEvent('style'); },
    font: function (el) {
      var f = FONTS.filter(function (x) { return x.id === el.dataset.v; })[0];
      if (!f) return;
      S.settings.font = f.id; S.settings.fontCss = f.css; applyFont(); save(); markActive(el); taskEvent('style');
    },
    size: function (el) {
      var v = parseInt(el.dataset.v, 10);
      S.settings.size = v === 0 ? SIZE_DEFAULT : clamp(S.settings.size + v, 0, SIZES.length - 1);
      applySize(); save(); taskEvent('style');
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
      if (navigator.share) navigator.share(data).then(function () { taskEvent('share'); }).catch(function (e) { if (!e || e.name !== 'AbortError') copyLink(); });
      else copyLink();
    },
    'copy-link': function () { copyLink(); },
    'home-cat': function (el) {
      if (Date.now() < (ui.cbDragT || 0)) return;   // vừa kéo chuột để cuộn thanh nhóm, không phải bấm
      cbSelect(el.dataset.c);
    },
    'catbar-go': function (el) {
      var sc = $('#cb-scroll');
      if (!sc) return;
      var d = parseInt(el.dataset.d, 10) || 1;
      try { sc.scrollBy({ left: d * sc.clientWidth * 0.8, behavior: reduceMotion ? 'auto' : 'smooth' }); } catch (e) { sc.scrollLeft += d * sc.clientWidth * 0.8; }
    },
    'clear-q': function () {
      ui.q = ''; var q = $('#q'); if (q) { q.value = ''; q.focus(); }
      updateHomeList();
    },

    close: function () { closeModal(); },
    'modal-bg': function () { closeModal(); },
    'go-close': function (el) { closeModal(true); go(el.dataset.go); },
    tog: function (el) { ui[el.dataset.k] = !ui[el.dataset.k]; rerender(); },
    'q-claim': function (el) { claimTask(el.dataset.id); },
    'sh-info': function (el) { var h = shInfoHtml(el.dataset.k); if (h) openModal(h); },
    'sh-use': function (el) {
      var k = el.dataset.k;
      if (!S.game.owned[k]) return;
      S.game.shipper = k; saveNow(); closeModal(true);
      toast('Đã chọn Shipper ' + SH_BY[k].e + ' ' + SH_BY[k].n);
      refreshGameUI();
    },
    'sh-st': function (el) { ui.sh.s = el.dataset.v; updateShGrid(); },
    'sh-grp': function (el) { ui.sh.g = parseInt(el.dataset.v, 10); updateShGrid(); },
    'sh-clear': function () { ui.sh.q = ''; var q = $('#sq'); if (q) { q.value = ''; q.focus(); } updateShGrid(); },
    'st-tab': function (el) { if (el.dataset.v !== parseRoute().arg) replaceTo('#/streak/' + el.dataset.v); },
    'cal-nav': function (el) {
      var c = ui.cal; if (!c) return;
      var m = c.m + parseInt(el.dataset.v, 10);
      c.y += Math.floor(m / 12); c.m = ((m % 12) + 12) % 12;
      var box = $('#cal'); if (box) box.innerHTML = calHtml(c.kind);
    },
    'sh-copy': function () {
      copyText(shareState.text).then(function () { toast('Đã sao chép nội dung đơn hàng'); }).catch(function () { toast('Không sao chép được', 'warn'); });
    },

    opt: function (el) {
      var det = ui.detail; if (!det) return;
      pickOpt(det, el);
      updateDetail();
    },
    qty: function (el) { ui.detail.qty = clamp(ui.detail.qty + parseInt(el.dataset.v, 10), 1, 99); updateDetail(); },
    fav: function (el) {
      var id = el.dataset.id, d = DISH_BY_ID[id];
      if (!d) return;
      var on = !S.fav[id];
      if (on) S.fav[id] = 1; else delete S.fav[id];
      save();
      $$('.fav[data-id="' + id + '"]').forEach(function (b) {
        b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
        if (on && !reduceMotion) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
      });
      if (on) sfx('ok');
      toast(on ? 'Đã thêm “' + d.name + '” vào Yêu thích' : 'Đã bỏ “' + d.name + '” khỏi Yêu thích');
    },
    add: function () {
      var det = ui.detail, d = DISH_BY_ID[det.id];
      addToCart(det.id, det.spices.slice(), det.sides.slice(), det.qty, det.size);
      sfx('add');
      toast('Đã thêm ' + det.qty + ' “' + d.name + '” vào giỏ hàng');
    },
    buy: function () {
      var det = ui.detail;
      S.checkout = { items: [{ key: lineKey(det.id, det.spices, det.sides, det.size), id: det.id, spices: det.spices.slice(), sides: det.sides.slice(), size: det.size, qty: det.qty }], from: 'buy', draftId: '' };
      saveNow(); go('#/checkout');
    },

    'c-qty': function (el) {
      var l = S.cart.filter(function (x) { return x.key === el.dataset.key; })[0];
      if (!l) return;
      var v = parseInt(el.dataset.v, 10);
      if (v < 0 && l.qty <= 1) {   /* bấm − khi chỉ còn 1: tự động xóa món khỏi giỏ */
        var nm = DISH_BY_ID[l.id].name;
        S.cart = S.cart.filter(function (x) { return x.key !== l.key; });
        save(); rerender(); sfx('minus'); toast('Đã xóa “' + nm + '” khỏi giỏ hàng');
        return;
      }
      l.qty = clamp(l.qty + v, 1, 99); save(); rerender();
    },
    'c-buy': function () {
      if (!S.cart.length) return;
      S.checkout = { items: cloneLines(S.cart), from: 'cart', draftId: '' };
      saveNow(); go('#/checkout');
    },

    pay: function (el) { S.pay = el.dataset.v; save(); markActive(el); syncCardBox(); },
    'card-edit': function () { ui.cardEdit = true; ui.cardDraft = ui.cardNo; paintCard(true, true); sfx('tick'); },
    'card-cancel': function () { ui.cardEdit = false; ui.cardDraft = ''; paintCard(true, false); },
    'card-save': function () {
      var d = ui.cardDraft || '', m = $('#vc-msg'), inp = $('#vc-in');
      if (d.length < 16) {
        if (m) m.textContent = d.length ? 'Nhập đủ 16 số (đang có ' + d.length + ' số).' : 'Nhập số thẻ gồm 16 số.';
        if (inp) { inp.setAttribute('aria-invalid', 'true'); inp.focus(); }
        sfx('minus'); return;
      }
      ui.cardNo = d; ui.cardEdit = false; ui.cardDraft = '';
      paintCard(true, true); sfx('ok');
    },
    place: function () {
      var co = S.checkout;
      if (!co || !co.items.length) { go('#/cart'); return; }
      sfx('ok');
      var code = newOrderCode();
      while (findOrder(code)) code = newOrderCode();
      var o = {
        id: code, createdAt: Date.now(), total: randInt(120, 240) * 1000, pay: S.pay, sum: sumLines(co.items) - couponDisc(sumLines(co.items), couponOf(co.coupon)), notified: false, sh: S.game.shipper,
        items: co.items.map(function (it) { return { id: it.id, name: DISH_BY_ID[it.id].name, spices: it.spices.slice(), sides: it.sides.slice(), size: it.size || '', qty: it.qty, unit: unitPrice(it) }; })
      };
      var cpn = couponOf(co.coupon), cd = couponDisc(sumLines(co.items), cpn);
      if (cd > 0) { o.code = cpn; o.disc = cd; }
      S.orders.unshift(o);
      if (co.from === 'cart') { var keys = co.items.map(function (i) { return i.key; }); S.cart = S.cart.filter(function (l) { return keys.indexOf(l.key) < 0; }); }
      if (co.from === 'draft' && co.draftId) S.drafts = S.drafts.filter(function (d) { return d.id !== co.draftId; });
      S.checkout = null; saveNow();
      taskEvent('place');
      toast('Đặt hàng thành công! Mã đơn ' + o.id);
      replaceTo('#/track/' + encodeURIComponent(o.id));
    },
    'cpn-apply': function () {
      var inp = $('#cpn-in'), v = inp ? inp.value : '', msg = $('#cpn-msg'), cp = couponOf(v);
      if (!S.checkout) return;
      if (!v.trim()) { if (msg) { msg.textContent = 'Hãy dán hoặc nhập mã giảm giá trước.'; msg.className = 'cpn-msg bad'; } if (inp) inp.focus(); return; }
      if (!cp) { sfx('minus'); if (msg) { msg.textContent = 'Mã "' + v.trim() + '" không đúng hoặc đã hết hạn.'; msg.className = 'cpn-msg bad'; } if (inp) inp.focus(); return; }
      S.checkout.coupon = cp; saveNow(); sfx('ok'); toast('Đã áp dụng mã ' + cp); rerender();
    },
    'cpn-off': function () {
      if (!S.checkout) return;
      S.checkout.coupon = ''; saveNow(); toast('Đã gỡ mã giảm giá'); rerender();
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
        addToCart(it.id, (it.spices || []).slice(), (it.sides || []).slice(), it.qty, it.size); n++;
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
    AU.played = false;
    try { fn(el, e); } catch (err) { try { console.error(err); } catch (x) { /* bỏ qua */ } }
    if (!AU.played && act !== 'modal-bg') sfx('tick');
  }

  /* ==========================================================================
     19. NHỊP 1 GIÂY: cập nhật đơn hàng tự động (đếm ngược, đổi trạng thái)
     ========================================================================== */
  function tick() {
    var now = Date.now(), changed = false, r = parseRoute();
    S.orders.forEach(function (o) {
      if (!o.notified && isDone(o, now)) {
        o.notified = true; changed = true;
      }
    });
    if (changed) save();
    try { otpUpdate(); } catch (e) { /* bỏ qua */ }
    if (ui.ready) { try { gameTick(); } catch (e) { try { console.error(e); } catch (x) { /* bỏ qua */ } } }
    try { autoSee(); refreshDots(); } catch (e) { /* bỏ qua */ }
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
  function ensureManifest() {
    /* Phòng khi index.html chưa có thẻ manifest: tự gắn vào để trình duyệt vẫn nhận ra ứng dụng cài đặt được */
    try {
      if (document.querySelector('link[rel="manifest"]')) return;
      var l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest';
      document.head.appendChild(l);
    } catch (e) { /* bỏ qua */ }
  }
  function registerSW() {
    ensureManifest();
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
    navStack = [location.hash || '#/']; ui.nav = 'init';
    window.addEventListener('hashchange', onHash);
    appEl.addEventListener('click', onClick);
    $('#modal-root').addEventListener('click', onClick);
    appEl.addEventListener('input', function (e) {
      if (!e.target) return;
      if (e.target.id === 'q') {
        var had = !!ui.q.trim();
        ui.q = e.target.value;
        if (!had && ui.q.trim()) ui.cat = 'all';   /* bắt đầu gõ tìm kiếm → tìm trong tất cả các nhóm */
        updateHomeList();
        clearTimeout(ui.sqT);
        if (ui.q.trim()) ui.sqT = setTimeout(function () { taskEvent('search'); }, 900);
      } else if (e.target.id === 'sq') { ui.sh.q = e.target.value; updateShGrid(); }
      else if (e.target.id === 'vc-in') cardTyped(e);
    });
    appEl.addEventListener('keydown', function (e) {
      if (e.target && e.target.id === 'q' && e.key === 'Enter') e.target.blur();
      if (e.target && e.target.classList && e.target.classList.contains('chip') && !e.altKey && !e.ctrlKey && !e.metaKey) {
        var chips = $$('.chip'), ix = chips.indexOf(e.target), to = -1;
        if (e.key === 'ArrowRight') to = Math.min(chips.length - 1, ix + 1);
        else if (e.key === 'ArrowLeft') to = Math.max(0, ix - 1);
        else if (e.key === 'Home') to = 0;
        else if (e.key === 'End') to = chips.length - 1;
        if (to >= 0) { e.preventDefault(); chips[to].focus(); }
      }
      if (e.target && e.target.id === 'cpn-in' && e.key === 'Enter') { e.preventDefault(); ACT['cpn-apply'](e.target); }
      if (e.target && e.target.id === 'vc-in') {
        if (e.key === 'Enter') { e.preventDefault(); ACT['card-save'](e.target); }
        else if (e.key === 'Escape') { e.preventDefault(); ACT['card-cancel'](e.target); }
      }
    });
    document.addEventListener('pointerdown', ripple, { passive: true });
    // âm lượng: chạm / bấm giữ nút − + (lặp lại khi giữ); trình duyệt chỉ cho phát tiếng sau khi người dùng chạm vào trang
    document.addEventListener('pointerdown', function (e) {
      AU.gesture = true;
      if (getVol()) { var c = audioCtx(); if (c) wakeAudio(c); }
      var b = e.target && e.target.closest ? e.target.closest('[data-act="vol"]') : null;
      if (!b || e.button > 0) return;
      var d = parseInt(b.dataset.v, 10) || 0;
      stopHold(); volStep(d);
      holdT = setTimeout(function () { holdI = setInterval(function () { volStep(d); }, 70); }, 380);
    }, { passive: true });
    ['pointerup', 'pointercancel', 'blur'].forEach(function (ev) { (ev === 'blur' ? window : document).addEventListener(ev, stopHold); });
    document.addEventListener('keydown', function () { AU.gesture = true; }, { passive: true });
    document.addEventListener('input', function (e) {
      if (e.target && e.target.id === 'vol-r') setVol(+e.target.value);
    });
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
    initInstall();
    window.addEventListener('offline', function () { toast('Đang ngoại tuyến — web vẫn chạy bình thường 100%', 'warn'); });
    window.addEventListener('online', function () { toast('Đã có mạng trở lại'); syncVisitThrottled(true); cacheImagesOnline(); });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { syncVisitThrottled(false); if (ui.ready) pumpModals(); } });
    window.addEventListener('storage', function (e) {
      if (e.key === KEY && e.newValue) { try { S = normalizeState(JSON.parse(e.newValue)); syncBadges(false); syncVol(); otpUpdate(); refreshGameUI(); } catch (x) { /* bỏ qua */ } }
    });
    setInterval(tick, 1000);
    setInterval(function () { if (!document.hidden && parseRoute().name === 'home') syncVisitThrottled(false); }, 30000);

    var started = false;
    function start() {
      if (started) return; started = true;
      render();
      ui.ready = true;
      try { gameTick(); } catch (e) { try { console.error(e); } catch (x) { /* bỏ qua */ } }
      registerSW();
      cacheImagesOnline();
    }
    Promise.race([warmImages(), sleep(250)]).then(start, start);
  }

  boot();
})();
