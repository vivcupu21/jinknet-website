/* JINK.NET tools-extra.js — QR Code generator + JPG-to-PDF, 100% client-side,
   tanpa CDN/library. QR: mode byte (UTF-8), ECC level M, mask 0,
   versi otomatis 1-10 (kapasitas maks 213 byte, cukup URL pendek-menengah).
   Algoritma QR mengikuti spesifikasi publik QR Code (Reed-Solomon GF(256),
   BCH format/version info) — implementasi ringkas ditulis untuk file ini. */
(function () {
  "use strict";

  /* ---------- QR encoder ---------- */
  // Tabel per versi 1..10 (indeks 0 tidak dipakai), ECC level M.
  var ECC_PER_BLOCK = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
  var NUM_BLOCKS    = [0,  1,  1,  1,  2,  2,  4,  4,  4,  5,  5];
  var ALIGN_CENTERS = [[], [], [6,18], [6,22], [6,26], [6,30], [6,34],
                       [6,22,38], [6,24,42], [6,26,46], [6,28,50]];
  var REMAINDER_BITS = [0, 0, 7, 7, 7, 7, 7, 0, 0, 0, 0];
  var MAX_VERSION = 10;

  // GF(256) dengan polinom primitif 0x11D.
  var GF_EXP = new Array(512), GF_LOG = new Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      GF_EXP[i] = x; GF_LOG[x] = i;
      x <<= 1; if (x & 0x100) x ^= 0x11D;
    }
    for (var j = 255; j < 512; j++) GF_EXP[j] = GF_EXP[j - 255];
  })();
  function gfMul(a, b) { return (a && b) ? GF_EXP[GF_LOG[a] + GF_LOG[b]] : 0; }

  // Sisa Reed-Solomon: data dibagi polinom generator prod_{i=0}^{deg-1}(x - a^i).
  function rsEcc(data, deg) {
    var gen = [1], i, j;
    for (i = 0; i < deg; i++) {
      var next = new Array(gen.length + 1).fill(0);
      for (j = 0; j < gen.length; j++) {
        next[j] ^= gen[j];
        next[j + 1] ^= gfMul(gen[j], GF_EXP[i]);
      }
      gen = next;
    }
    var res = data.concat(new Array(deg).fill(0));
    for (i = 0; i < data.length; i++) {
      var coef = res[i];
      if (coef) for (j = 0; j < gen.length; j++) res[i + j] ^= gfMul(gen[j], coef);
    }
    return res.slice(data.length);
  }

  function rawDataModules(ver) {
    var result = (16 * ver + 128) * ver + 64;
    if (ver >= 2) {
      var numAlign = Math.floor(ver / 7) + 2;
      result -= (25 * numAlign - 10) * numAlign - 55;
      if (ver >= 7) result -= 36;
    }
    return result;
  }
  function dataCodewords(ver) {
    return Math.floor(rawDataModules(ver) / 8) - ECC_PER_BLOCK[ver] * NUM_BLOCKS[ver];
  }

  function utf8Bytes(str) {
    if (typeof TextEncoder !== "undefined") return Array.from(new TextEncoder().encode(str));
    var s = unescape(encodeURIComponent(str)), out = [];
    for (var i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
    return out;
  }

  // Mengembalikan matriks modul: array baris, tiap sel 1 (hitam) / 0 (putih),
  // tanpa quiet zone.
  function qrMatrix(text) {
    var bytes = utf8Bytes(String(text));
    var ver = 0, i, j;
    for (i = 1; i <= MAX_VERSION; i++) {
      var countBits = i <= 9 ? 8 : 16;
      if (4 + countBits + bytes.length * 8 <= dataCodewords(i) * 8) { ver = i; break; }
    }
    if (!ver) throw new Error("Teks terlalu panjang untuk QR (maks 213 byte)");

    // Bitstream: mode byte 0100, panjang, data, terminator, padding EC/11.
    var bits = [];
    function pushBits(val, len) {
      for (var k = len - 1; k >= 0; k--) bits.push((val >>> k) & 1);
    }
    pushBits(0x4, 4);
    pushBits(bytes.length, ver <= 9 ? 8 : 16);
    bytes.forEach(function (b) { pushBits(b, 8); });
    var capBits = dataCodewords(ver) * 8;
    pushBits(0, Math.min(4, capBits - bits.length));
    while (bits.length % 8) bits.push(0);
    for (var pad = 0xEC; bits.length < capBits; pad ^= 0xEC ^ 0x11) pushBits(pad, 8);

    var data = [];
    for (i = 0; i < bits.length; i += 8) {
      var byte = 0;
      for (j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
      data.push(byte);
    }

    // Bagi ke blok (blok pendek dulu, lalu blok panjang +1), hitung ECC,
    // lalu interleave data dan ECC.
    var numBlocks = NUM_BLOCKS[ver], eccLen = ECC_PER_BLOCK[ver];
    var shortLen = Math.floor(data.length / numBlocks);
    var longCount = data.length % numBlocks;
    var blocks = [], pos = 0;
    for (i = 0; i < numBlocks; i++) {
      var len = shortLen + (i >= numBlocks - longCount ? 1 : 0);
      var block = data.slice(pos, pos + len); pos += len;
      blocks.push({ data: block, ecc: rsEcc(block, eccLen) });
    }
    var finalBytes = [];
    var maxData = Math.max.apply(null, blocks.map(function (b) { return b.data.length; }));
    for (i = 0; i < maxData; i++)
      blocks.forEach(function (b) { if (i < b.data.length) finalBytes.push(b.data[i]); });
    for (i = 0; i < eccLen; i++)
      blocks.forEach(function (b) { finalBytes.push(b.ecc[i]); });

    var finalBits = [];
    finalBytes.forEach(function (b) {
      for (var k = 7; k >= 0; k--) finalBits.push((b >>> k) & 1);
    });
    for (i = 0; i < REMAINDER_BITS[ver]; i++) finalBits.push(0);

    // Matriks + modul fungsi.
    var size = ver * 4 + 17;
    var mod = [], func = [];
    for (i = 0; i < size; i++) {
      mod.push(new Array(size).fill(0));
      func.push(new Array(size).fill(false));
    }
    function set(x, y, v) {
      if (0 <= x && x < size && 0 <= y && y < size) { mod[y][x] = v ? 1 : 0; func[y][x] = true; }
    }
    function getBit(v, k) { return (v >>> k) & 1; }

    for (i = 0; i < size; i++) { set(i, 6, i % 2 === 0); set(6, i, i % 2 === 0); }

    function finder(cx, cy) {
      for (var dy = -4; dy <= 4; dy++)
        for (var dx = -4; dx <= 4; dx++) {
          var dist = Math.max(Math.abs(dx), Math.abs(dy));
          set(cx + dx, cy + dy, dist !== 2 && dist !== 4);
        }
    }
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);

    var centers = ALIGN_CENTERS[ver];
    centers.forEach(function (cy, yi) {
      centers.forEach(function (cx, xi) {
        var corner = (xi === 0 && yi === 0) ||
                     (xi === 0 && yi === centers.length - 1) ||
                     (xi === centers.length - 1 && yi === 0);
        if (corner) return;
        for (var dy = -2; dy <= 2; dy++)
          for (var dx = -2; dx <= 2; dx++)
            set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      });
    });

    // Format info: ECC M = 00, mask 0 -> data 00000, BCH + mask 0x5412.
    (function drawFormat() {
      var data5 = 0, rem = data5, k;
      for (k = 0; k < 10; k++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      var fbits = ((data5 << 10) | rem) ^ 0x5412;
      for (k = 0; k <= 5; k++) set(8, k, getBit(fbits, k));
      set(8, 7, getBit(fbits, 6));
      set(8, 8, getBit(fbits, 7));
      set(7, 8, getBit(fbits, 8));
      for (k = 9; k < 15; k++) set(14 - k, 8, getBit(fbits, k));
      for (k = 0; k < 8; k++) set(size - 1 - k, 8, getBit(fbits, k));
      for (k = 8; k < 15; k++) set(8, size - 15 + k, getBit(fbits, k));
      set(8, size - 8, 1); // dark module
    })();

    // Version info (versi >= 7): BCH generator 0x1F25.
    if (ver >= 7) {
      var vrem = ver;
      for (i = 0; i < 12; i++) vrem = (vrem << 1) ^ ((vrem >>> 11) * 0x1F25);
      var vbits = (ver << 12) | vrem;
      for (i = 0; i < 18; i++) {
        var bit = getBit(vbits, i);
        set(size - 11 + (i % 3), Math.floor(i / 3), bit);
        set(Math.floor(i / 3), size - 11 + (i % 3), bit);
      }
    }

    // Penempatan data zig-zag dari kanan bawah, mask 0: (x+y) genap dibalik.
    var idx = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) {
        for (j = 0; j < 2; j++) {
          var x = right - j;
          var upward = ((right + 1) & 2) === 0;
          var y = upward ? size - 1 - vert : vert;
          if (!func[y][x]) {
            var bit = idx < finalBits.length ? finalBits[idx] : 0;
            if ((x + y) % 2 === 0) bit ^= 1;
            mod[y][x] = bit;
            idx++;
          }
        }
      }
    }
    return mod;
  }

  window.JinkQR = {
    // Gambar QR `text` ke `canvas` ukuran size x size px (default 256),
    // termasuk quiet zone 4 modul. Mengembalikan canvas yang sama.
    toCanvas: function (text, canvas, size) {
      if (!canvas || typeof canvas.getContext !== "function")
        throw new Error("JinkQR.toCanvas: canvas tidak valid");
      size = Math.max(1, Math.round(size || 256));
      var matrix = qrMatrix(text);
      var n = matrix.length, total = n + 8;
      canvas.width = size; canvas.height = size;
      var ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = "#000000";
      for (var y = 0; y < n; y++)
        for (var x = 0; x < n; x++)
          if (matrix[y][x]) {
            var x0 = Math.round((x + 4) * size / total);
            var x1 = Math.round((x + 5) * size / total);
            var y0 = Math.round((y + 4) * size / total);
            var y1 = Math.round((y + 5) * size / total);
            ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
          }
      return canvas;
    }
  };

  /* ---------- JPG -> PDF ---------- */
  function toBytes(input) {
    if (typeof input === "string") { // data URL base64
      var comma = input.indexOf(",");
      var b64 = comma >= 0 ? input.slice(comma + 1) : input;
      var bin = atob(b64), out = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }
    if (input instanceof ArrayBuffer) return new Uint8Array(input);
    if (ArrayBuffer.isView(input))
      return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
    throw new Error("JinkPdf: input harus data URL atau ArrayBuffer");
  }

  // Baca dimensi dari marker SOF JPEG bila width/height tidak diberikan.
  function jpegSize(b) {
    if (b.length < 4 || b[0] !== 0xFF || b[1] !== 0xD8) return null;
    var i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xFF) { i++; continue; }
      var marker = b[i + 1];
      if (marker === 0xD9 || marker === 0xDA) break;
      var len = (b[i + 2] << 8) | b[i + 3];
      var isSOF = marker >= 0xC0 && marker <= 0xCF &&
                  marker !== 0xC4 && marker !== 0xC8 && marker !== 0xCC;
      if (isSOF)
        return { height: (b[i + 5] << 8) | b[i + 6],
                 width:  (b[i + 7] << 8) | b[i + 8] };
      i += 2 + len;
    }
    return null;
  }

  window.JinkPdf = {
    // Blob PDF 1 halaman berisi JPEG (DCTDecode, tanpa re-encode).
    // Halaman diskalakan pas A4 (595x842 pt) mengikuti rasio gambar.
    // width/height = dimensi piksel gambar; boleh dikosongkan (dibaca
    // dari header JPEG). Asumsi JPEG RGB 8-bit (hasil canvas.toDataURL).
    jpgToPdfBlob: function (dataUrlOrArrayBuffer, width, height) {
      var jpeg = toBytes(dataUrlOrArrayBuffer);
      if (!width || !height) {
        var dim = jpegSize(jpeg);
        if (!dim) throw new Error("JinkPdf: dimensi JPEG tidak diketahui");
        width = dim.width; height = dim.height;
      }
      var scale = Math.min(595 / width, 842 / height);
      var pageW = Math.max(1, Math.round(width * scale * 100) / 100);
      var pageH = Math.max(1, Math.round(height * scale * 100) / 100);

      var enc = new TextEncoder();
      var parts = [], offsets = [0], length = 0;
      function add(chunk) {
        var bytes = typeof chunk === "string" ? enc.encode(chunk) : chunk;
        parts.push(bytes); length += bytes.length;
      }
      function obj(num, body) { offsets[num] = length; add(num + " 0 obj\n" + body + "\nendobj\n"); }

      add("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
      obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
      obj(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
      obj(3, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + pageW + " " + pageH +
             "] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>");
      offsets[4] = length;
      add("4 0 obj\n<< /Type /XObject /Subtype /Image /Width " + width +
          " /Height " + height + " /ColorSpace /DeviceRGB /BitsPerComponent 8" +
          " /Filter /DCTDecode /Length " + jpeg.length + " >>\nstream\n");
      add(jpeg);
      add("\nendstream\nendobj\n");
      var content = "q " + pageW + " 0 0 " + pageH + " 0 0 cm /Im0 Do Q";
      obj(5, "<< /Length " + content.length + " >>\nstream\n" + content + "\nendstream");

      var xrefPos = length;
      var xref = "xref\n0 6\n0000000000 65535 f \n";
      for (var i = 1; i <= 5; i++)
        xref += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
      add(xref + "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" + xrefPos + "\n%%EOF\n");

      return new Blob(parts, { type: "application/pdf" });
    }
  };
})();
