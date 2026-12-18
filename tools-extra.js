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

  /* ---------- PDF merge / split / compress ----------
     Parser sederhana, 100% client-side, tanpa library:
     - Hanya PDF tidak terenkripsi dengan xref klasik + objek klasik.
       PDF terenkripsi (/Encrypt), object stream (/ObjStm), dan xref
       stream ditolak dengan pesan Bahasa Indonesia.
     - Urutan halaman mengikuti pohon /Pages -> /Kids.
     - Objek disalin dengan nomor baru; semua referensi di dictionary /
       array diperbarui, isi stream tidak diubah (kecuali compressor).
     - MediaBox/Resources/Rotate diwarisi dari ancestor /Pages bila
       halaman tidak punya sendiri.
     - Hasil selalu xref klasik yang dibangun ulang.
     Batasan jujur: merge/split tidak membawa outline/metadata/info dari
     PDF sumber; link internal ke halaman yang tidak ikut diambil
     menjadi null. Compressor hanya membuang /Metadata + objek tak
     terjangkau dan mengompres stream yang belum punya /Filter. */
  function pdfFail(msg) { throw new Error(msg); }

  function latin1(bytes) {
    var s = "";
    for (var i = 0; i < bytes.length; i += 8192)
      s += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
    return s;
  }

  async function pdfInputBytes(input) {
    if (input instanceof ArrayBuffer) return new Uint8Array(input);
    if (ArrayBuffer.isView(input))
      return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
    if (input && typeof input.arrayBuffer === "function")
      return new Uint8Array(await input.arrayBuffer()); // Blob / File
    pdfFail("Input PDF harus ArrayBuffer atau File/Blob.");
  }

  /* --- parser nilai PDF (dict/array/nama/angka/referensi/string) --- */
  function pdfSkip(text, pos) {
    while (pos < text.length) {
      var c = text[pos];
      if (c === " " || c === "\t" || c === "\r" || c === "\n" ||
          c === "\f" || c === "\0") { pos++; continue; }
      if (c === "%") {
        while (pos < text.length && text[pos] !== "\n" && text[pos] !== "\r") pos++;
        continue;
      }
      break;
    }
    return pos;
  }

  var PDF_NUM_RE = /^[+-]?(\d+\.?\d*|\.\d+)/;
  var PDF_WORD_RE = /^[^\s<>\[\]{}\/%()]+/;

  function parsePdfValue(text, pos) {
    pos = pdfSkip(text, pos);
    if (pos >= text.length) pdfFail("Struktur PDF tidak valid: data terpotong.");
    var c = text[pos], m, i;

    if (text.substr(pos, 2) === "<<") {
      var entries = [];
      pos += 2;
      for (;;) {
        pos = pdfSkip(text, pos);
        if (text.substr(pos, 2) === ">>") { pos += 2; break; }
        if (text[pos] !== "/")
          pdfFail("Struktur PDF tidak valid: kunci dictionary rusak.");
        m = PDF_WORD_RE.exec(text.slice(pos + 1, pos + 256));
        if (!m) pdfFail("Struktur PDF tidak valid: nama kunci rusak.");
        var key = m[0];
        pos += 1 + key.length;
        var val = parsePdfValue(text, pos);
        pos = val.end;
        var found = null;
        for (i = 0; i < entries.length; i++)
          if (entries[i].key === key) found = entries[i];
        if (found) found.value = val.node;
        else entries.push({ key: key, value: val.node });
      }
      return { node: { type: "dict", entries: entries }, end: pos };
    }
    if (c === "[") {
      var items = [];
      pos++;
      for (;;) {
        pos = pdfSkip(text, pos);
        if (pos >= text.length) pdfFail("Struktur PDF tidak valid: array terpotong.");
        if (text[pos] === "]") { pos++; break; }
        var item = parsePdfValue(text, pos);
        items.push(item.node);
        pos = item.end;
      }
      return { node: { type: "array", items: items }, end: pos };
    }
    if (c === "/") {
      m = PDF_WORD_RE.exec(text.slice(pos + 1, pos + 256));
      if (!m) pdfFail("Struktur PDF tidak valid: nama rusak.");
      return { node: { type: "name", name: m[0], raw: "/" + m[0] },
               end: pos + 1 + m[0].length };
    }
    if (c === "(") {
      var depth = 0;
      for (i = pos; i < text.length; i++) {
        if (text[i] === "\\") { i++; continue; }
        if (text[i] === "(") depth++;
        else if (text[i] === ")" && --depth === 0) { i++; break; }
      }
      if (depth !== 0) pdfFail("Struktur PDF tidak valid: string terpotong.");
      return { node: { type: "string", raw: text.slice(pos, i) }, end: i };
    }
    if (c === "<") {
      var gt = text.indexOf(">", pos);
      if (gt < 0) pdfFail("Struktur PDF tidak valid: hex string terpotong.");
      return { node: { type: "string", raw: text.slice(pos, gt + 1) }, end: gt + 1 };
    }
    m = PDF_NUM_RE.exec(text.slice(pos, pos + 64));
    if (m) {
      var first = m[0], afterFirst = pos + first.length;
      // Referensi "N G R"?
      var p2 = pdfSkip(text, afterFirst);
      var m2 = PDF_NUM_RE.exec(text.slice(p2, p2 + 64));
      if (m2 && /^\d+$/.test(first) && /^\d+$/.test(m2[0])) {
        var p3 = pdfSkip(text, p2 + m2[0].length);
        if (text[p3] === "R" && !/[A-Za-z0-9_]/.test(text[p3 + 1] || "")) {
          return { node: { type: "ref", num: parseInt(first, 10) }, end: p3 + 1 };
        }
      }
      return { node: { type: "number", raw: first }, end: afterFirst };
    }
    m = PDF_WORD_RE.exec(text.slice(pos, pos + 256));
    if (m) return { node: { type: "keyword", raw: m[0] }, end: pos + m[0].length };
    pdfFail("Struktur PDF tidak valid di posisi " + pos + ".");
  }

  function dictGet(node, key) {
    if (!node || node.type !== "dict") return undefined;
    for (var i = 0; i < node.entries.length; i++)
      if (node.entries[i].key === key) return node.entries[i].value;
    return undefined;
  }
  function dictSet(node, key, value) {
    for (var i = 0; i < node.entries.length; i++)
      if (node.entries[i].key === key) { node.entries[i].value = value; return; }
    node.entries.push({ key: key, value: value });
  }
  function dictRemove(node, key) {
    node.entries = node.entries.filter(function (e) { return e.key !== key; });
  }
  function nameNode(name) { return { type: "name", name: name, raw: "/" + name }; }
  function refNode(num) { return { type: "ref", num: num }; }
  function nullNode() { return { type: "keyword", raw: "null" }; }
  function makeDict(pairs) {
    return { type: "dict",
             entries: pairs.map(function (p) { return { key: p[0], value: p[1] }; }) };
  }

  function serializeNode(node) {
    var i, parts;
    if (node.type === "ref") return node.num + " 0 R";
    if (node.type === "dict") {
      parts = [];
      for (i = 0; i < node.entries.length; i++)
        parts.push("/" + node.entries[i].key + " " +
                   serializeNode(node.entries[i].value));
      return parts.length ? "<< " + parts.join(" ") + " >>" : "<< >>";
    }
    if (node.type === "array") {
      parts = node.items.map(serializeNode);
      return "[" + parts.join(" ") + "]";
    }
    return node.raw;
  }

  /* --- parse dokumen: xref klasik, trailer, pohon halaman --- */
  function parsePdfDoc(bytes) {
    var text = latin1(bytes);
    var headerAt = text.indexOf("%PDF-");
    if (headerAt < 0 || headerAt > 1024)
      pdfFail("File ini bukan PDF yang valid.");
    var sx = text.lastIndexOf("startxref");
    var sxm = sx >= 0 ? /startxref\s*(\d+)/.exec(text.slice(sx, sx + 64)) : null;
    if (!sxm) pdfFail("Struktur PDF tidak valid: startxref tidak ditemukan.");

    var offsets = new Map(); // num -> {offset, gen}
    var rootNum = null, infoNum = null;
    var queue = [parseInt(sxm[1], 10)], visited = new Set(), firstTrailer = true;

    while (queue.length) {
      var pos = queue.shift();
      if (visited.has(pos)) continue;
      visited.add(pos);
      if (visited.size > 50) pdfFail("Struktur PDF tidak valid: rantai xref terlalu panjang.");
      var p = pdfSkip(text, pos);
      if (text.substr(p, 4) !== "xref" || /[A-Za-z0-9]/.test(text[p + 4] || "")) {
        if (/^\d+\s+\d+\s+obj\b/.test(text.slice(p, p + 64)))
          pdfFail("PDF dengan xref stream belum didukung. " +
                  "Simpan ulang PDF ini dengan xref klasik, lalu coba lagi.");
        pdfFail("Struktur xref PDF tidak valid atau tidak didukung.");
      }
      p += 4;
      for (;;) {
        p = pdfSkip(text, p);
        if (text.substr(p, 7) === "trailer") {
          var tr = parsePdfValue(text, p + 7);
          if (tr.node.type !== "dict")
            pdfFail("Struktur PDF tidak valid: trailer rusak.");
          if (dictGet(tr.node, "Encrypt") !== undefined)
            pdfFail("PDF terenkripsi/berpassword belum didukung. " +
                    "Buka proteksinya dulu, lalu coba lagi.");
          if (dictGet(tr.node, "XRefStm") !== undefined)
            pdfFail("PDF dengan object stream/xref stream belum didukung. " +
                    "Simpan ulang PDF ini dengan xref klasik, lalu coba lagi.");
          if (firstTrailer) {
            var root = dictGet(tr.node, "Root");
            var info = dictGet(tr.node, "Info");
            if (root && root.type === "ref") rootNum = root.num;
            if (info && info.type === "ref") infoNum = info.num;
            firstTrailer = false;
          }
          var prev = dictGet(tr.node, "Prev");
          if (prev && prev.type === "number") queue.push(parseInt(prev.raw, 10));
          break;
        }
        var head = /^(\d+)\s+(\d+)/.exec(text.slice(p, p + 64));
        if (!head) pdfFail("Struktur xref PDF tidak valid.");
        var start = parseInt(head[1], 10), count = parseInt(head[2], 10);
        p += head[0].length;
        for (var i = 0; i < count; i++) {
          p = pdfSkip(text, p);
          var ent = /^(\d+)\s+(\d+)\s+([nf])/.exec(text.slice(p, p + 64));
          if (!ent) pdfFail("Struktur xref PDF tidak valid.");
          p += ent[0].length;
          if (ent[3] === "n" && !offsets.has(start + i))
            offsets.set(start + i,
                        { offset: parseInt(ent[1], 10), gen: parseInt(ent[2], 10) });
        }
      }
    }

    var doc = { bytes: bytes, text: text, offsets: offsets,
                cache: new Map(), rootNum: rootNum, infoNum: infoNum,
                metadataNums: new Set(), pages: [], pageByNum: new Map(),
                treeNums: new Set() };

    // Tolak object stream / xref stream; catat objek /Metadata.
    offsets.forEach(function (entry, num) {
      var peek = text.slice(entry.offset, entry.offset + 16384);
      var cut = peek.search(/\bstream\b|\bendobj\b/);
      if (cut >= 0) peek = peek.slice(0, cut);
      if (/\/Type\s*\/ObjStm\b/.test(peek))
        pdfFail("PDF dengan object stream (/ObjStm) belum didukung. " +
                "Simpan ulang PDF ini dengan objek klasik, lalu coba lagi.");
      if (/\/Type\s*\/XRef\b/.test(peek))
        pdfFail("PDF dengan xref stream belum didukung. " +
                "Simpan ulang PDF ini dengan xref klasik, lalu coba lagi.");
      if (/\/Type\s*\/Metadata\b/.test(peek)) doc.metadataNums.add(num);
      if (doc.rootNum === null && /\/Type\s*\/Catalog\b/.test(peek))
        doc.rootNum = num;
    });
    if (doc.rootNum === null)
      pdfFail("Struktur PDF tidak valid: katalog (/Root) tidak ditemukan.");

    var catalog = parsePdfObject(doc, doc.rootNum);
    if (!catalog || catalog.node.type !== "dict")
      pdfFail("Struktur PDF tidak valid: katalog rusak.");
    var pagesRef = dictGet(catalog.node, "Pages");
    if (!pagesRef || pagesRef.type !== "ref")
      pdfFail("Struktur PDF tidak valid: pohon halaman (/Pages) tidak ditemukan.");
    doc.treeNums.add(doc.rootNum);
    walkPageTree(doc, pagesRef.num, {}, new Set());
    if (!doc.pages.length)
      pdfFail("PDF ini tidak punya halaman yang bisa dibaca.");
    return doc;
  }

  function walkPageTree(doc, num, inherited, path) {
    if (path.has(num))
      pdfFail("Struktur PDF tidak valid: pohon halaman berputar (cycle).");
    var obj = parsePdfObject(doc, num);
    if (!obj || obj.node.type !== "dict")
      pdfFail("Struktur PDF tidak valid: simpul halaman " + num + " rusak.");
    var type = dictGet(obj.node, "Type");
    var kids = dictGet(obj.node, "Kids");
    var isPage = (type && type.type === "name" && type.name === "Page") ||
                 !kids || kids.type !== "array";
    if (isPage) {
      var page = { num: num, inherited: inherited };
      doc.pages.push(page);
      if (!doc.pageByNum.has(num)) doc.pageByNum.set(num, page);
      return;
    }
    doc.treeNums.add(num);
    var childInherited = {};
    ["MediaBox", "Resources", "Rotate"].forEach(function (k) {
      if (inherited[k] !== undefined) childInherited[k] = inherited[k];
      var v = dictGet(obj.node, k);
      if (v !== undefined) childInherited[k] = v;
    });
    path.add(num);
    kids.items.forEach(function (kid) {
      if (!kid || kid.type !== "ref")
        pdfFail("Struktur PDF tidak valid: /Kids berisi bukan referensi.");
      walkPageTree(doc, kid.num, childInherited, path);
    });
    path.delete(num);
  }

  function parsePdfObject(doc, num) {
    if (doc.cache.has(num)) return doc.cache.get(num);
    var entry = doc.offsets.get(num);
    if (!entry) return null;
    var text = doc.text;
    var head = /^(\d+)\s+(\d+)\s+obj\b/.exec(text.slice(entry.offset, entry.offset + 64));
    if (!head)
      pdfFail("Struktur PDF tidak valid: objek " + num + " tidak ditemukan di xref.");
    var parsed = parsePdfValue(text, entry.offset + head[0].length);
    var p = pdfSkip(text, parsed.end);
    var stream = null;
    if (text.substr(p, 6) === "stream" &&
        (text[p + 6] === "\r" || text[p + 6] === "\n" || text[p + 6] === " ")) {
      var q = p + 6;
      if (text.substr(q, 2) === "\r\n") q += 2;
      else if (text[q] === "\r" || text[q] === "\n") q++;
      else { while (text[q] === " " || text[q] === "\t") q++;
             if (text.substr(q, 2) === "\r\n") q += 2;
             else if (text[q] === "\r" || text[q] === "\n") q++; }
      var lenNode = dictGet(parsed.node, "Length");
      var length = null;
      if (lenNode && lenNode.type === "number") length = parseInt(lenNode.raw, 10);
      else if (lenNode && lenNode.type === "ref") {
        var lenObj = parsePdfObject(doc, lenNode.num);
        if (lenObj && lenObj.node.type === "number")
          length = parseInt(lenObj.node.raw, 10);
      }
      if (length === null || !(length >= 0) || q + length > doc.bytes.length) {
        var endAt = text.indexOf("endstream", q);
        if (endAt < 0)
          pdfFail("Struktur PDF tidak valid: stream objek " + num + " terpotong.");
        length = endAt - q;
        if (length >= 2 && text.substr(q + length - 2, 2) === "\r\n") length -= 2;
        else if (length >= 1 && (text[q + length - 1] === "\n" ||
                                 text[q + length - 1] === "\r")) length -= 1;
      }
      stream = doc.bytes.slice(q, q + length);
    }
    var obj = { num: num, node: parsed.node, stream: stream };
    doc.cache.set(num, obj);
    return obj;
  }

  /* --- menyalin objek dengan penomoran ulang --- */
  function transformNode(node, ctx, topSkip) {
    var i;
    if (node.type === "ref") {
      var mapped = copyRef(ctx, node.num);
      return mapped === null ? nullNode() : refNode(mapped);
    }
    if (node.type === "dict") {
      var entries = [];
      for (i = 0; i < node.entries.length; i++) {
        var e = node.entries[i];
        if (topSkip && topSkip.has(e.key)) continue;
        if (ctx.dropMetadata && e.key === "Metadata") continue;
        if (ctx.dropMetadata && e.value.type === "ref" &&
            ctx.doc.metadataNums.has(e.value.num)) continue;
        entries.push({ key: e.key, value: transformNode(e.value, ctx, null) });
      }
      return { type: "dict", entries: entries };
    }
    if (node.type === "array")
      return { type: "array",
               items: node.items.map(function (it) {
                 return transformNode(it, ctx, null);
               }) };
    return node; // nama/angka/string/keyword: apa adanya
  }

  function copyRef(ctx, oldNum) {
    var doc = ctx.doc;
    if (!(oldNum > 0)) return null;
    if (ctx.dropMetadata && doc.metadataNums.has(oldNum)) return null;
    if (ctx.mode !== "compress") {
      if (oldNum === doc.rootNum) return 1;
      if (doc.treeNums.has(oldNum)) return 2;
      if (doc.pageByNum.has(oldNum)) {
        if (ctx.selected && !ctx.selected.has(oldNum)) return null;
        if (ctx.map.has(oldNum)) return ctx.map.get(oldNum);
        return copyPage(ctx, oldNum, false);
      }
    }
    if (ctx.map.has(oldNum)) return ctx.map.get(oldNum);
    return copyGeneric(ctx, oldNum);
  }

  function copyGeneric(ctx, oldNum) {
    var src = parsePdfObject(ctx.doc, oldNum);
    if (!src) return null; // referensi menggantung -> null
    var newNum = ctx.out.objects.length;
    ctx.out.objects.push(null);
    ctx.map.set(oldNum, newNum);
    var node = transformNode(src.node, ctx, null);
    ctx.out.objects[newNum] = { node: node, stream: src.stream };
    return newNum;
  }

  function copyPage(ctx, oldNum, forceNew) {
    if (!forceNew && ctx.map.has(oldNum)) return ctx.map.get(oldNum);
    var src = parsePdfObject(ctx.doc, oldNum);
    if (!src || src.node.type !== "dict")
      pdfFail("Struktur PDF tidak valid: halaman rusak.");
    var newNum = ctx.out.objects.length;
    ctx.out.objects.push(null);
    if (!ctx.map.has(oldNum)) ctx.map.set(oldNum, newNum);
    var node = transformNode(src.node, ctx, new Set(["Parent"]));
    dictSet(node, "Type", nameNode("Page"));
    dictSet(node, "Parent", refNode(2));
    var inherited = ctx.doc.pageByNum.get(oldNum).inherited;
    ["MediaBox", "Resources", "Rotate"].forEach(function (k) {
      if (dictGet(node, k) === undefined && inherited[k] !== undefined)
        dictSet(node, k, transformNode(inherited[k], ctx, null));
    });
    ctx.out.objects[newNum] = { node: node, stream: src.stream };
    return newNum;
  }

  function newCopyCtx(doc, out, mode, selected, dropMetadata) {
    return { doc: doc, out: out, mode: mode, selected: selected,
             dropMetadata: !!dropMetadata, map: new Map() };
  }

  /* --- serialisasi hasil: xref klasik dibangun ulang --- */
  function buildPdfBytes(out, rootNum, infoNum) {
    var enc = new TextEncoder();
    var parts = [], offsets = [0], length = 0, i;
    function add(chunk) {
      var b = typeof chunk === "string" ? enc.encode(chunk) : chunk;
      parts.push(b); length += b.length;
    }
    add(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2D, 0x31, 0x2E, 0x34, 0x0A,
                        0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A])); // %PDF-1.4 + biner
    for (i = 1; i < out.objects.length; i++) {
      var obj = out.objects[i] || { node: nullNode(), stream: null };
      if (obj.stream && obj.node.type === "dict")
        dictSet(obj.node, "Length",
                { type: "number", raw: String(obj.stream.length) });
      offsets[i] = length;
      add(i + " 0 obj\n" + serializeNode(obj.node) + "\n");
      if (obj.stream) {
        add("stream\n");
        add(obj.stream);
        add("\nendstream\n");
      }
      add("endobj\n");
    }
    var xrefPos = length, total = out.objects.length;
    var xref = "xref\n0 " + total + "\n0000000000 65535 f \n";
    for (i = 1; i < total; i++)
      xref += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
    var trailer = "<< /Size " + total + " /Root " + rootNum + " 0 R" +
                  (infoNum ? " /Info " + infoNum + " 0 R" : "") + " >>";
    add(xref + "trailer\n" + trailer + "\nstartxref\n" + xrefPos + "\n%%EOF\n");
    var bytes = new Uint8Array(length), at = 0;
    parts.forEach(function (part) { bytes.set(part, at); at += part.length; });
    return bytes;
  }

  function finishWithPages(out, kidNums) {
    out.objects[1] = { node: makeDict([["Type", nameNode("Catalog")],
                                       ["Pages", refNode(2)]]), stream: null };
    out.objects[2] = { node: makeDict([
      ["Type", nameNode("Pages")],
      ["Kids", { type: "array", items: kidNums.map(refNode) }],
      ["Count", { type: "number", raw: String(kidNums.length) }]
    ]), stream: null };
    return new Blob([buildPdfBytes(out, 1, null)], { type: "application/pdf" });
  }

  function collectKids(ctx, doc, pageNumsInOrder) {
    var seen = new Map(), kids = [];
    pageNumsInOrder.forEach(function (oldNum) {
      var n = seen.get(oldNum) || 0;
      seen.set(oldNum, n + 1);
      kids.push(copyPage(ctx, oldNum, n > 0)); // duplikat: objek halaman baru
    });
    return kids;
  }

  /* Gabung beberapa PDF (ArrayBuffer/File/Blob) jadi satu Blob PDF,
     urutan halaman mengikuti urutan file lalu pohon /Pages tiap file. */
  async function mergePdfs(inputs) {
    if (!Array.isArray(inputs) || !inputs.length)
      pdfFail("Pilih minimal satu file PDF untuk digabung.");
    var out = { objects: [null, null, null] }; // 1=Catalog, 2=Pages
    var kids = [];
    for (var i = 0; i < inputs.length; i++) {
      var doc = parsePdfDoc(await pdfInputBytes(inputs[i]));
      var selected = new Set(doc.pages.map(function (p) { return p.num; }));
      var ctx = newCopyCtx(doc, out, "merge", selected, false);
      kids = kids.concat(collectKids(
        ctx, doc, doc.pages.map(function (p) { return p.num; })));
    }
    return finishWithPages(out, kids);
  }

  function parsePageSpec(spec, total) {
    if (typeof spec !== "string" || !spec.trim())
      pdfFail("Tulis halaman yang mau diambil, contoh: 1,3-5.");
    var indices = [];
    spec.split(",").forEach(function (rawPart) {
      var part = rawPart.trim();
      var m = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(part);
      if (!m)
        pdfFail("Format halaman \"" + part + "\" tidak valid. Contoh: 1,3-5.");
      var start = parseInt(m[1], 10);
      var end = m[2] !== undefined ? parseInt(m[2], 10) : start;
      if (start < 1 || end < start || end > total)
        pdfFail("Halaman \"" + part + "\" tidak valid; PDF ini punya " +
                total + " halaman.");
      for (var n = start; n <= end; n++) indices.push(n - 1);
      if (indices.length > 10000)
        pdfFail("Terlalu banyak halaman yang dipilih (maks 10000).");
    });
    return indices;
  }

  /* Ambil halaman pilihan, mis. splitPdf(buf, "1,3-5") -> Blob PDF.
     Urutan dan duplikat mengikuti tulisan pengguna. */
  async function splitPdf(input, pageSpec) {
    var doc = parsePdfDoc(await pdfInputBytes(input));
    var indices = parsePageSpec(pageSpec, doc.pages.length);
    var pageNums = indices.map(function (i) { return doc.pages[i].num; });
    var out = { objects: [null, null, null] }; // 1=Catalog, 2=Pages
    var ctx = newCopyCtx(doc, out, "split", new Set(pageNums), false);
    return finishWithPages(out, collectKids(ctx, doc, pageNums));
  }

  async function deflateBytes(bytes) {
    var cs = new CompressionStream("deflate"); // zlib = FlateDecode
    var reader = cs.readable.getReader();
    var chunks = [], total = 0;
    var reading = (async function () {
      for (;;) {
        var r = await reader.read();
        if (r.done) break;
        chunks.push(r.value); total += r.value.length;
      }
    })();
    var writer = cs.writable.getWriter();
    await writer.write(bytes);
    await writer.close();
    await reading;
    var out = new Uint8Array(total), at = 0;
    chunks.forEach(function (c) { out.set(c, at); at += c.length; });
    return out;
  }

  /* Kecilkan PDF: buang /Metadata + objek tak terjangkau, kompres stream
     tanpa /Filter pakai CompressionStream('deflate') bila lebih kecil.
     Mengembalikan {blob, before, after}; bila hasil tidak lebih kecil,
     blob asli dikembalikan apa adanya (after === before, jujur). */
  async function compressPdf(input) {
    var bytes = await pdfInputBytes(input);
    var before = bytes.length;
    var doc = parsePdfDoc(bytes);
    var out = { objects: [null] };
    var ctx = newCopyCtx(doc, out, "compress", null, true);
    var rootNum = copyRef(ctx, doc.rootNum);
    var infoNum = null;
    if (doc.infoNum && !doc.metadataNums.has(doc.infoNum))
      infoNum = copyRef(ctx, doc.infoNum);

    if (typeof CompressionStream !== "undefined") {
      for (var i = 1; i < out.objects.length; i++) {
        var obj = out.objects[i];
        if (!obj || !obj.stream || obj.node.type !== "dict") continue;
        if (dictGet(obj.node, "Filter") !== undefined) continue;
        if (obj.stream.length < 64) continue;
        var squeezed = await deflateBytes(obj.stream);
        if (squeezed.length < obj.stream.length) {
          obj.stream = squeezed;
          dictSet(obj.node, "Filter", nameNode("FlateDecode"));
          dictRemove(obj.node, "DecodeParms");
          dictRemove(obj.node, "DP");
        }
      }
    }
    var result = buildPdfBytes(out, rootNum, infoNum);
    if (result.length >= before)
      return { blob: new Blob([bytes], { type: "application/pdf" }),
               before: before, after: before };
    return { blob: new Blob([result], { type: "application/pdf" }),
             before: before, after: result.length };
  }

  window.JinkPdf.mergePdfs = mergePdfs;
  window.JinkPdf.splitPdf = splitPdf;
  window.JinkPdf.compressPdf = compressPdf;
})();
