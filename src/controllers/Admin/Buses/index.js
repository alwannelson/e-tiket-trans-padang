const __DB__ = require("../../../configs/database")
const bcrypt = require('bcryptjs')
const xlsx = require('xlsx')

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

exports.createNewBusByImportExcel = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'File tidak ditemukan'
            })
        }

        const workBook = xlsx.read(req.file.buffer, { type: 'buffer' })
        const sheetName = workBook.SheetNames[0]
        const workSheet = workBook.Sheets[sheetName]
        let defaultPassword = 'padangbisa'

        const rows = xlsx.utils.sheet_to_json(workSheet)

        if (rows.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Tidak ada data di dalam file'
            })
        }

        let successCount = 0
        let failedCount = 0
        const errors = []

        for (let i = 0; i < rows.length; i++) {
            const row = rows[i]
            const rowNumber = i + 2

            const busCode = row['Bus Code'] ? String(row['Bus Code']).trim() : ''
            const licensePlate = row['License Plate'] ? String(row['License Plate']).trim() : ''
            const seatCapacities = row['Seat Capacities'] ? String(row['Seat Capacities']).trim() : ''
            const standCapacities = row['Stand Capacities'] ? String(row['Stand Capacities']).trim() : ''
            const releasedIn = row['Released In'] ? String(row['Released In']).trim() : ''
            const rawStatus = row['Status'] ? String(row['Status']).trim().toLowerCase() : ''

            if (!busCode || !licensePlate || !seatCapacities || !standCapacities || !releasedIn) {
                failedCount++
                errors.push(`WARN: Baris ${rowNumber} memiliki data yang kosong.`)
                continue
            }

            const fixedStatus = ['1', 'true', 'aktif', 'active', 'ya'].includes(rawStatus) ? 1 : 0

            try {
                const [checkDuplicateBusByCode] = await __DB__.execute(
                    `SELECT kode_armada FROM armada WHERE kode_armada = ?`,
                    [busCode]
                )

                if (checkDuplicateBusByCode.length >= 1) {
                    failedCount++
                    errors.push(`ERR: Armada ${busCode} sudah dibuat sebelumnya.`)
                    continue
                }

                const [checkDuplicateBusByLicensePlate] = await __DB__.execute(
                    `SELECT nomor_polisi FROM armada WHERE nomor_polisi = ?`,
                    [licensePlate]
                )

                if (checkDuplicateBusByLicensePlate.length >= 1) {
                    failedCount++
                    errors.push(`ERR: Nomor polisi ${licensePlate} sudah dibuat sebelumnya.`)
                    continue
                }

                const hashedPassword = await bcrypt.hash(defaultPassword, 8)

                await __DB__.execute(
                    `INSERT INTO armada (kode_armada, password, nomor_polisi, kapasitas_duduk, kapasitas_berdiri, status, tahun_rilis) 
                    VALUES (?, ?, ?, ?, ?, ?, ?)`,
                    [busCode, hashedPassword, licensePlate, seatCapacities, standCapacities, fixedStatus, releasedIn]
                )

                successCount++

            } catch (dbError) {
                failedCount++
                errors.push(`ERR: Baris ke-${rowNumber} gagal disimpan. (${dbError.code})`)
            }
        }

        res.json({
            success: true,
            message: `Import Excel sukses. ${successCount} berhasil, ${failedCount} gagal`,
            summary: {
                total: rows.length,
                success: successCount,
                failed: failedCount,
                errors: errors.slice(0, 100)
            }
        })
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan pada server',
        })
    }
}