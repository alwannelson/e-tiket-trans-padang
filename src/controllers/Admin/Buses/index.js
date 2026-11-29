const __DB__ = require("../../../configs/database")
const bcrypt = require('bcryptjs')

exports.getBusesPage = (req, res) => {
    const userSession = req.user

    return res.status(200).render('HasAuth/Admin/Buses', {
        title: 'Armada | e-Tiket Trans Padang',
        layout: 'HasAuth/Layouts/MainLayout',
        user_session: userSession,
        active_page: 'buses'
    })
}

exports.getAllBuses = async (req, res) => {
    try {
        const [getBuses] = await __DB__.query(
            `SELECT * FROM armada ORDER BY kode_armada DESC`
        )

        return res.status(200).json({
            success: true,
            message: 'Berhasil mendapatkan data bus',
            data: getBuses
        })
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan pada server'
        })
    }
}


exports.craeteNewBus = async (req, res) => {
    try {
        const { bus_code, police_number, seat_capacities, stand_capacities, is_active, released_in } = req.body
        const defaultPassword = 'padangbisa'

        const [checkDuplicateBusByCode] = await __DB__.execute(
            `SELECT * FROM armada WHERE kode_armada = ?`,
            [bus_code]
        )

        if (checkDuplicateBusByCode.length >= 1) {
            return res.status(409).json({
                success: false,
                message: 'Kode armada telah digunakan oleh armada lain'
            })
        }

        const [checkDuplicateBusByPoliceNumber] = await __DB__.execute(
            `SELECT * FROM armada WHERE nomor_polisi = ?`,
            [police_number]
        )

        if (checkDuplicateBusByPoliceNumber.length >= 1) {
            return res.status(409).json({
                success: false,
                message: 'Nomor polisi telah digunakan oleh armada lain'
            })
        }

        if (seat_capacities > 50 || stand_capacities > 50) {
            return res.status(400).json({
                success: false,
                message: 'Kapasitas armada tidak valid'
            })
        }

        const hashedPassword = await bcrypt.hash(defaultPassword, 8)

        const [pushBus] = await __DB__.execute(
            `INSERT INTO armada (kode_armada, password, nomor_polisi, kapasitas_duduk, kapasitas_berdiri, tahun_rilis, status)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [bus_code, hashedPassword, police_number, seat_capacities, stand_capacities, released_in, is_active]
        )

        if (pushBus.affectedRows >= 1) {
            return res.status(201).json({
                success: true,
                message: 'Armada berhasil ditambahkan'
            })
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan pada server'
        })
    }
}


exports.editBusById = async (req, res) => {
    try {
        const { id } = req.params
        const { edit_polisi, edit_kapasitas_duduk, edit_kapasitas_berdiri, edit_tahun, edit_is_active } = req.body

        if (edit_kapasitas_berdiri > 50 || edit_kapasitas_duduk > 50) {
            return res.status(400).json({
                success: false,
                message: 'Kapasitas armada tidak valid'
            })
        }

        const [checkDuplicateBusByPoliceNumber] = await __DB__.execute(
            `SELECT * FROM armada WHERE nomor_polisi = ?`,
            [edit_polisi]
        )

        if (checkDuplicateBusByPoliceNumber.length >= 1) {
            return res.status(400).json({
                success: false,
                message: 'Nomor polisi telah digunakan oleh armada lain'
            })
        }

        const [updateBus] = await __DB__.execute(
            'UPDATE armada SET nomor_polisi = ?, kapasitas_berdiri = ?, kapasitas_duduk = ?, tahun_rilis = ?, updated_at = NOW(), status = ? WHERE kode_armada = ?',
            [edit_polisi, edit_kapasitas_berdiri, edit_kapasitas_duduk, edit_tahun, edit_is_active, id]
        )

        if (updateBus.affectedRows >= 1) {
            return res.status(200).json({
                success: true,
                message: 'Berhasil memperbarui bus'
            })
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan pada server' + error
        })
    }
}

exports.deleteBusById = async (req, res) => {
    try {
        const { id } = req.params
        const [deleteBus] = await __DB__.execute(
            `DELETE FROM armada WHERE kode_armada = ?`,
            [id]
        )

        if (deleteBus.affectedRows >= 1) {
            return res.status(200).json({
                success: true,
                message: 'Bus berhasil dihapus'
            })
        } else {
            res.status(500).json({
                success: false,
                messaeg: 'Gagal menghapus'
            })
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan pada server'
        })
    }
}