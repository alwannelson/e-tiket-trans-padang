const __DB__ = require("../../../configs/database")



exports.getCorridorsPage = (req, res) => {
    const userSession = req.user

    res.status(200).render('HasAuth/Admin/Corridors', {
        title: 'Koridor | e-Tiket Trans Padang',
        layout: 'HasAuth/Layouts/MainLayout',
        user_session: userSession,
        active_page: 'corridors'
    })
}

exports.getCorridorsData = async (req, res) => {
    try {
        const [getAllCorridors] = await __DB__.execute(
            `SELECT
                k.id_koridor,
                k.nomor_koridor,
                k.label_koridor,
                k.halte_awal_id,
                k.halte_akhir_id,
                k.deleted_at,
                ha.nama_halte AS nama_halte_awal,
                hb.nama_halte AS nama_halte_akhir
            FROM koridor k
            LEFT JOIN halte ha ON k.halte_awal_id = ha.id_halte
            LEFT JOIN halte hb ON k.halte_akhir_id = hb.id_halte
            WHERE k.deleted_at IS NULL
            ORDER BY k.nomor_koridor ASC
            `
        )

        res.status(200).json({
            success: true,
            message: 'Berikut data koridor',
            data: getAllCorridors
        })
    } catch (error) {
        console.log(error)
        res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan pada server'
        })
    }
}

exports.createNewCorridor = async (req, res) => {
    try {
        const { nomor_koridor, label_koridor, halte_awal_id, halte_akhir_id } = req.body

        const [checkShelters] = await __DB__.execute(
            `SELECT id_halte FROM halte WHERE id_halte IN (?, ?)`,
            [halte_awal_id, halte_akhir_id]
        )

        if (checkShelters.length !== 2) {
            return res.status(400).json({
                success: false,
                message: 'Halte yang dipilih tidak tersedia'
            })
        }

        const [pushCorridor] = await __DB__.execute(
            `INSERT INTO koridor (nomor_koridor, halte_awal_id, halte_akhir_id, label_koridor) VALUES (?, ?, ?, ?)`,
            [nomor_koridor, halte_awal_id, halte_akhir_id, label_koridor]
        )

        if (pushCorridor.affectedRows >= 1) {
            return res.status(201).json({
                success: true,
                message: `Koridor ${nomor_koridor} berhasil ditambah`
            })
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan pada server'
        })
    }
}