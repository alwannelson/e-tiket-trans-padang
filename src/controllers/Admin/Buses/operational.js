

exports.getBusOperationalPage = (req, res) => {
    res.status(200).render('BusOperational', {
        title: 'Operasional TransPadang',
        layout: 'BusOperational'
    })
}





const scanService = require('./serviceOperational')

const HTTP_STATUS = {
    VALID: 200,
    BERHASIL: 200,
    TIDAK_VALID: 404,
    SUDAH_DIPAKAI: 409,
    KADALUARSA: 410,
    AKUN_TANPA_BUS: 403,
    SERVER_ERROR: 500
}

const MESSAGE = {
    VALID: 'Tiket valid',
    BERHASIL: 'Tiket berhasil digunakan',
    TIDAK_VALID: 'Tiket tidak valid',
    SUDAH_DIPAKAI: 'Tiket sudah dipakai',
    KADALUARSA: 'Tiket kadaluarsa',
    AKUN_TANPA_BUS: 'Akun ini belum memiliki kode bus',
    SERVER_ERROR: 'Terjadi kesalahan pada server'
}

function toPublic(ticket) {
    if (!ticket) return null
    return {
        id_tiket: ticket.id_tiket,
        nama_penumpang: ticket.nama_penumpang,
        status: ticket.status,
        jenis: ticket.jenis,
        kadaluarsa: ticket.kadaluarsa,
        bus_code: ticket.bus_code
    }
}

// Bentuk response selalu sama: { success, code, message, data }
// Frontend membaca `code`, bukan HTTP status.
function respond(res, code, ticket = null) {
    return res.status(HTTP_STATUS[code] || 500).json({
        success: code === 'VALID' || code === 'BERHASIL',
        code,
        message: MESSAGE[code] || MESSAGE.SERVER_ERROR,
        data: toPublic(ticket)
    })
}

// GET /operasional/scan
exports.renderScanPage = (req, res) => {
    // layout: false karena scan.ejs adalah halaman penuh yang berdiri sendiri.
    // Kalau layout aktif secara global (express-ejs-layouts), tanpa ini HTML-nya akan terbungkus dua kali.
    // Ganti 'operasional/scan' dengan lokasi view yang kamu pakai, mis. 'HasAuth/Operasional_Scan'.
    res.status(200).render('operasional/scan', {
        title: 'Scan Tiket - Trans Padang',
        layout: false,
        user_session: req.user,
        busCode: req.user.bus_code || ''
    })
}

// POST /api/operasional/tiket/cek   body: { token }
exports.cekTiket = async (req, res) => {
    try {
        const { code, ticket } = await scanService.checkTicket(req.body && req.body.token)
        console.log(req.body)
        return respond(res, code, ticket)
    } catch (err) {
        console.error('[scan:cek]', err)
        return respond(res, 'SERVER_ERROR')
    }
}

// PATCH /api/operasional/tiket/pakai   body: { token }
exports.pakaiTiket = async (req, res) => {
    try {
        const busCode = req.user && req.user.bus_code
        if (!busCode) return respond(res, 'AKUN_TANPA_BUS')

        const { code, ticket } = await scanService.useTicket(req.body && req.body.token, busCode)
        return respond(res, code, ticket)
    } catch (err) {
        console.error('[scan:pakai]', err)
        return respond(res, 'SERVER_ERROR')
    }
}