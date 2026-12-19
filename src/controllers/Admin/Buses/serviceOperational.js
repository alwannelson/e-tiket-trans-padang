// Taruh di folder yang sama dengan service tiket kamu (path require di bawah
// mengikuti file service yang kamu kirim: ../../../configs/database dst).
const __DB__ = require('../../../configs/database')
const { hashToken } = require('../../../utils/qr-code')

// ASUMSI: nilai enum status. Samakan dengan database kamu.
// Catatan: getTicketQR kamu mengecek 'Terpakai', sedangkan di sini 'Dipakai'
// (sesuai penjelasanmu). Pastikan keduanya memakai nilai yang sama.
const STATUS = {
    BELUM: 'Belum Dipakai',
    DIPAKAI: 'Terpakai',
    KADALUARSA: 'Kadaluarsa'
}

// Isi QR = "TP:e-TIKET:v1:<token>". Yang di-hash di DB hanyalah <token>-nya,
// jadi prefix harus dibuang dulu sebelum hashToken().
const QR_PREFIX = 'TP:e-TIKET:v1:'

function normalizeToken(payload) {
    if (typeof payload !== 'string') return null
    const text = payload.trim()
    if (text.length > 512 || !text.startsWith(QR_PREFIX)) return null

    const token = text.slice(QR_PREFIX.length)
    // Token contoh berupa 64 karakter hex; dibuat sedikit longgar agar aman jika format token berubah
    if (!/^[A-Za-z0-9_-]{16,256}$/.test(token)) return null
    return token
}

async function findByToken(token) {
    // ASUMSI: kolom `kode_bus` ada di tabel `tiket`.
    // kadaluarsa NULL dianggap tidak punya batas waktu (tidak kadaluarsa).
    const hash = hashToken(token)
    const [rows] = await __DB__.execute(
        `SELECT t.id_tiket, t.nama_penumpang, t.status, t.kadaluarsa, t.kode_bus, t.id_harga_tiket, ht.jenis,
                (t.kadaluarsa IS NOT NULL AND t.kadaluarsa < NOW()) AS sudah_lewat
         FROM tiket t
         JOIN harga_tiket ht ON t.id_harga_tiket = ht.id_harga
         WHERE t.qr_token_hash = ?
         LIMIT 1`,
        [hash]
    )
    return rows[0] || null
}

function classify(ticket) {
    if (!ticket) return 'TIDAK_VALID'
    if (ticket.status === STATUS.DIPAKAI) return 'SUDAH_DIPAKAI'
    if (ticket.status === STATUS.KADALUARSA) return 'KADALUARSA'
    if (ticket.status === STATUS.BELUM) {
        return ticket.sudah_lewat ? 'KADALUARSA' : 'VALID'
    }
    return 'TIDAK_VALID'
}

// -------------------------------------------------------
// Cek tiket (read only)
// -------------------------------------------------------
async function checkTicket(rawToken) {
    const token = normalizeToken(rawToken)
    if (!token) return { code: 'TIDAK_VALID', ticket: null }

    const ticket = await findByToken(token)
    return { code: classify(ticket), ticket }
}

// -------------------------------------------------------
// Pakai tiket (atomik)
// Kondisi status + kadaluarsa ada di WHERE, jadi dua bus yang scan
// tiket yang sama di saat bersamaan: hanya satu yang affectedRows = 1.
// -------------------------------------------------------
async function useTicket(rawToken, busCode) {
    const token = normalizeToken(rawToken)
    if (!token) return { code: 'TIDAK_VALID', ticket: null }

    const [result] = await __DB__.execute(
        `UPDATE tiket
            SET status = ?, kode_bus = ?
          WHERE qr_token_hash = ?
            AND status = ?
            AND (kadaluarsa IS NULL OR kadaluarsa > NOW())`,
        [STATUS.DIPAKAI, busCode, hashToken(token), STATUS.BELUM]
    )

    const ticket = await findByToken(token)

    if (result.affectedRows === 1) return { code: 'BERHASIL', ticket }

    // Gagal update: cari tahu alasannya untuk dikembalikan ke operator
    const code = classify(ticket)
    // Seharusnya mustahil (VALID tapi update gagal), anggap error server
    return { code: code === 'VALID' ? 'SERVER_ERROR' : code, ticket }
}

module.exports = { STATUS, checkTicket, useTicket }