const __DB__ = require("../../../configs/database")
const xlsx = require('xlsx')


exports.getSheltersPage = (req, res) => {
    const userSession = req.user

    return res.render('HasAuth/Admin/Shelters', {
        title: 'Halte | e-Tiket Trans Padang',
        active_page: 'shelters',
        layout: 'HasAuth/Layouts/MainLayout',
        user_session: userSession,
        error: req.flash('error')[0],
    })
}

exports.getAllShelters = async (req, res) => {
    try {
        const [selectAllShelters] = await __DB__.query(
            `SELECT * FROM halte ORDER BY nama_halte ASC`
        )

        return res.status(200).json({
            success: true,
            message: 'Berikut semua data halte',
            shelters: selectAllShelters
        })
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan pada server'
        })
    }
}

exports.createNewShelter = async (req, res) => {
    try {
        const { shelter_name, shelter_address } = req.body

        if (!shelter_name || !shelter_address) {
            return res.status(400).json({
                success: false,
                message: 'Semua kolom wajib diisi',
            })
        }

        const [checkDuplicateShelter] = await __DB__.execute(
            `SELECT * FROM halte WHERE nama_halte = ?`, [shelter_name]
        )

        if (checkDuplicateShelter.length >= 1) {
            return res.status(409).json({
                success: false,
                message: 'Nama halte sudah digunakan sebelumnya'
            })
        }

        const [insertShelter] = await __DB__.execute(
            `INSERT INTO halte (nama_halte, alamat) VALUES (?, ?)`,
            [shelter_name, shelter_address]
        )

        if (insertShelter.affectedRows > 0) {
            return res.status(201).json({
                success: true,
                message: `Halte ${shelter_name} berhasil ditambahkan`
            })
        }
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan pada server'
        })
    }
}

exports.editShelterById = async (req, res) => {
    try {
        const { id } = req.params
        const { edit_name, edit_address } = req.body

        if (edit_name.length < 2 || edit_address.length < 5) {
            return res.status(400).json({
                success: false,
                message: 'Panjang karakter tidak memenuhi syarat'
            })
        }

        const [updateShelter] = await __DB__.execute(
            `UPDATE halte SET nama_halte = ?, alamat = ? WHERE id_halte = ?`,
            [edit_name, edit_address, id]
        )

        if (updateShelter.affectedRows >= 1) {
            return res.status(200).json({
                success: true,
                message: 'Berhasil memperbarui halte'
            })
        }
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan pada server'
        })
    }
}

exports.deleteShelterById = async (req, res) => {
    try {
        const { id } = req.params

        const [getShelterName] = await __DB__.execute(
            `SELECT nama_halte FROM halte WHERE id_halte = ?`,
            [id]
        )
        const shelterName = getShelterName[[0]].nama_halte
        const [deleteShelter] = await __DB__.execute(
            `DELETE FROM halte WHERE id_halte = ?`,
            [id]
        )

        if (deleteShelter.affectedRows >= 1) {
            return res.status(200).json({
                success: true,
                message: `Halte ${shelterName} berhasil dihapus`
            })
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan pada server'
        })
    }
}

exports.importExcel = async (req, res) => {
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

            const name = row['Shelter Name'] ? String(row['Shelter Name']).trim() : ''
            const address = row['Shelter Address'] ? String(row['Shelter Address']).trim() : ''

            if (!name || !address) {
                failedCount++
                errors.push(`WARN: Baris ${rowNumber} memiliki data yang kosong`)
                continue
            }

            try {
                const [checkDuplicateShelter] = await __DB__.execute(
                    `SELECT * FROM halte WHERE nama_halte = ?`,
                    [name]
                )

                if (checkDuplicateShelter.length >= 1) {
                    failedCount++
                    errors.push(`ERR: Halte ${name} sudah dibuat sebelumnya`)
                    continue
                } else {
                    await __DB__.execute(
                        `INSERT INTO halte (nama_halte, alamat) VALUES (?, ?)`,
                        [name, address]
                    )
                    successCount++
                }

            } catch (dbError) {
                failedCount++
                errors.push(`Gagal menyimpan baris ke-${rowNumber}. (${dbError.code})`)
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