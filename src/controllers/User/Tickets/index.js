const __DB__ = require('../../../configs/database')
const ticketService = require('./service')
const { decryptToken, generateQRCode } = require('../../../utils/qr-code')

exports.getTicketsPage = (req, res) => {
    const userSession = req.user

    res.status(200).render('HasAuth/Tickets', {
        title: 'e-Tiket Trans Padang',
        layout: 'HasAuth/Layouts/MainLayout',
        active_page: 'tickets',
        user_session: userSession
    })
}

exports.getTicketQR = async (req, res) => {
    try {
        const { id } = req.params
        const userId = req.user._id

        const ticket = await ticketService.getTicketQR(id, userId)
        
        return res.status(200).json({
            success: true,
            message: 'Berhasil membuat kode QR',
            data: ticket
        })
    } catch (error) {
        console.log(error)
        res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan pada server'
        })
    }
}


exports.getAllTicketUser = async (req, res) => {
    const userId = req.user._id
    try {
        const [rows] = await __DB__.execute(
            `SELECT 
                t.id_tiket, t.nama_penumpang, t.status, t.kadaluarsa, t.waktu_beli,
                h.harga, h.jenis
             FROM tiket t
             LEFT JOIN harga_tiket h ON t.id_harga_tiket = h.id_harga
             WHERE t.id_pengguna = ?
             ORDER BY t.waktu_beli DESC`,
            [userId]
        )
        res.json({ success: true, data: rows })
    } catch (error) {
        res.status(500).json({ success: false, message: 'Gagal memuat tiket.' })
    }
}

exports.getTicketById = async (req, res) => {
    const { ticketId } = req.params
    const userId = req.user._id

    try {
        // Panggil service yang sudah kita buat sebelumnya
        const result = await ticketService.getTicketQR(ticketId, userId)
        console.log(result)
        // result berisi { id_tiket, qrCode: "data:image/png;base64,...", status, expiredAt }
        res.json({ success: true, data: result })
    } catch (error) {
        console.log(error)
        if (error instanceof ticketService.TicketError) {
            return res.status(error.statusCode).json({ success: false, message: error.message })
        }
        res.status(500).json({ success: false, message: 'Gagal generate QR.' })
    }
}