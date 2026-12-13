const ticketService = require('./service')
const __DB__ = require('../../../configs/database')

exports.getOrderTicketPage = (req, res) => {
    const userSession = req.user

    res.status(200).render('HasAuth/Tickets_OrderTicket', {
        title: 'e-Tiket Trans Padang',
        layout: 'HasAuth/Layouts/MainLayout',
        active_page: 'Tickets',
        user_session: userSession
    })
}

exports.getTicketPrice = async (req, res) => {
    const { id_rute, jenis } = req.query
    if (!id_rute || !jenis) {
        return res.status(400).json({ success: false, message: 'id_rute dan jenis wajib diisi.' })
    }
    try {
        // Cek apakah ada tabel harga_tiket. Jika tidak, fallback ke harga default
        const [rows] = await __DB__.execute(
            'SELECT harga FROM harga_tiket WHERE jenis = ? LIMIT 1',
            [jenis]
        )
        if (!rows.length) {
            return res.json({ success: true, harga: jenis === 'Pelajar' ? 1500 : 1500 })
        }
        res.json({ success: true, harga: rows[0].harga })
    } catch (error) {
        console.error('GET /tickets/price:', error)
        res.status(500).json({ success: false, message: 'Gagal memuat harga tiket.' })
    }
}

exports.createTicket = async (req, res) => {
    const { id_rute, id_halte_awal, id_halte_akhir, jenis, qty, passenger_names } = req.body
    const userId = req.user._id

    if (!passenger_names || !Array.isArray(passenger_names) || passenger_names.length !== qty) {
        return res.status(400).json({ success: false, message: 'Jumlah nama penumpang tidak sesuai dengan jumlah tiket.' })
    }

    if (!id_rute || !id_halte_awal || !id_halte_akhir || !jenis || !qty) {
        return res.status(400).json({ success: false, message: 'Data pesanan tidak lengkap.' })
    }

    try {
        const result = await ticketService.orderTickets({
            userId,
            id_rute,
            id_halte_awal,
            id_halte_akhir,
            jenis,
            qty: parseInt(qty),
            passenger_names
        })
        res.status(201).json({
            success: true,
            message: `${result.tickets.length} tiket berhasil dipesan.`,
            data: result
        })
    } catch (error) {
        console.error('POST /tickets/order:', error)
        if (error.statusCode) {
            return res.status(error.statusCode).json({ success: false, message: error.message })
        }
        res.status(500).json({ success: false, message: 'Gagal memproses pemesanan.' })
    }
}