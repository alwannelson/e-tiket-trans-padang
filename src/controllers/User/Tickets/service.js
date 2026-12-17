require('dotenv').config()

const crypto = require('crypto')
const __DB__ = require('../../../configs/database')

const {
    generateToken,
    hashToken,
    encryptToken,
    decryptToken,
    generateQRCode
} = require('../../../utils/qr-code')

class TicketError extends Error {
    constructor(message, statusCode = 400) {
        super(message)
        this.statusCode = statusCode
    }
}

// =========================================================
// SERVICE: Pesan Tiket (Bulk Insert + Generate QR)
// =========================================================
async function orderTickets({ userId, id_rute, id_halte_awal, id_halte_akhir, jenis, qty, passenger_names }) {
    // 1. Validasi qty
    if (qty < 1 || qty > 5) throw new TicketError('Jumlah tiket 1-5', 400)

    // 2. Cari id_harga dan harga berdasarkan jenis
    const [priceRows] = await __DB__.execute(
        'SELECT id_harga, harga FROM harga_tiket WHERE jenis = ? LIMIT 1',
        [jenis]
    )

    if (!priceRows.length) throw new TicketError('Harga tiket untuk jenis ini tidak ditemukan', 404)

    const { id_harga, harga: hargaSatuan } = priceRows[0]

    try {
        const tickets = []
        const now = new Date()
        const expiredAt = new Date(now.getTime() + (24 * 60 * 60 * 1000)) // 24 jam

        for (let i = 0; i < passenger_names.length; i++) {
            const passengerName = passenger_names[i]
            const id_tiket = `TRX-${crypto.randomUUID().toUpperCase()}`
            const token = generateToken()
            const tokenHash = hashToken(token)
            const encrypted = encryptToken(token)

            // Insert dengan nama penumpang
            await __DB__.execute(
                `INSERT INTO tiket 
                    (id_tiket, id_rute, id_pengguna, id_halte_awal, id_halte_akhir, 
                     qr_token_hash, qr_token_encrypted, qr_token_iv, qr_token_auth_tag, 
                     id_harga_tiket, nama_penumpang, waktu_beli, kadaluarsa, status)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    id_tiket, id_rute, userId, id_halte_awal, id_halte_akhir,
                    tokenHash, encrypted.encrypted, encrypted.iv, encrypted.authTag,
                    id_harga, passengerName, now, expiredAt, 'Belum Dipakai'
                ]
            )

            const qrCode = await generateQRCode(token)
            // Sertakan nama penumpang di response agar frontend bisa menampilkannya jika perlu
            tickets.push({ id_tiket, nama_penumpang: passengerName, qrCode })
        }

        return {
            tickets,
            total: hargaSatuan * qty,
            hargaSatuan,
            jenis,
            qty
        }
    } catch (error) {
        console.log(error)
    }
}

// =========================================================
// SERVICE: Ambil QR Tiket
// =========================================================
async function getTicketQR(id_tiket, userId) {
    const [rows] = await __DB__.execute(
        `SELECT id_tiket, qr_token_encrypted, qr_token_iv, qr_token_auth_tag, 
                status, kadaluarsa,
                CASE 
                    WHEN status = 'Belum Dipakai' AND kadaluarsa < NOW() THEN 'Kadaluarsa'
                    ELSE status
                END AS status_efektif
         FROM tiket
         WHERE id_tiket = ? AND id_pengguna = ? LIMIT 1`,
        [id_tiket, userId]
    )

    if (!rows.length) throw new TicketError('Tiket tidak ditemukan', 404)

    const ticket = rows[0]
    const status = ticket.status_efektif
    
    if (status === 'Terpakai') throw new TicketError('Tiket sudah digunakan', 410)
    if (status === 'Kadaluarsa') throw new TicketError('Tiket telah kadaluarsa', 410)

    // if (ticket.status !== 'Belum Dipakai') {
    //     throw new TicketError('Tiket tidak aktif atau sudah digunakan', 410)
    // }

    // if (new Date() >= new Date(ticket.kadaluarsa)) {
    //     await __DB__.execute('UPDATE tiket SET status = "Kadaluarsa" WHERE id_tiket = ?', [id_tiket])
    //     throw new TicketError('Tiket telah kadaluarsa', 410)
    // }

    const token = decryptToken({
        encrypted: ticket.qr_token_encrypted,
        iv: ticket.qr_token_iv,
        authTag: ticket.qr_token_auth_tag
    })

    return {
        id_tiket: ticket.id_tiket,
        qrCode: await generateQRCode(token),
        status: ticket.status,
        expiredAt: ticket.kadaluarsa
    }
}

module.exports = {
    TicketError,
    orderTickets,
    getTicketQR
}