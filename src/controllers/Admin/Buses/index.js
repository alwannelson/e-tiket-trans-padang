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
        const { bus_code, police_number, seat_capacities, stand_capacities, released_in } = req.body
        const defaultPassword = 'padangbisa'

        const [checkDuplicateBus] = await __DB__.execute(
            `SELECT * FROM armada WHERE kode_armada = ?`,
            [bus_code]
        )

        if (checkDuplicateBus.length >= 1) {
            return res.status(409).json({
                success: false,
                message: 'Kode armada sudah digunakan'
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
            `INSERT INTO armada (kode_armada, password, nomor_polisi, kapasitas_duduk, kapasitas_berdiri, tahun_rilis)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [bus_code, hashedPassword, police_number, seat_capacities, stand_capacities, released_in]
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
        const { bus_code } = req.params
        console.log(req.body)
    } catch (error) {

    }
}