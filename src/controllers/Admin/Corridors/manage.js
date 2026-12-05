const __DB__ = require("../../../configs/database")


exports.getManageCorridorPage = async (req, res) => {
    const userSession = req.user
    const { id } = req.params

    const [rows] = await __DB__.execute(
        `SELECT * FROM koridor WHERE id_koridor = ?`,
        [id]
    )
    console.log(rows)

    res.status(200).render('HasAuth/Admin/Corridors.Manage.ejs', {
        title: 'Kelola Koridor | e-Tiket Trans Padang',
        layout: 'HasAuth/Layouts/MainLayout',
        active_page: 'corridors',
        user_session: userSession,
        rows: rows[0]
    })
}

exports.getAllDataCorridor = async (req, res) => {
    const { id } = req.params
    try {
        const [corridorRows] = await __DB__.execute(
            'SELECT id_koridor, nomor_koridor, label_koridor FROM koridor WHERE id_koridor = ?',
            [id]
        )

        if (corridorRows.length === 0) {
            return res.status(404).json({ success: false, message: 'Corridor not found.' })
        }

        const [shelters] = await __DB__.execute(
            `SELECT
                kh.id_koridor_halte as id_relasi, kh.urutan, h.id_halte, h.nama_halte, h.alamat
            FROM koridor_halte kh
            JOIN halte h ON kh.id_halte = h.id_halte
            WHERE kh.id_koridor = ?
            ORDER BY kh.urutan ASC
            `, [id]
        )

        const [buses] = await __DB__.execute(
            `SELECT
                dk.id AS id_detail, a.kode_armada, a.nomor_polisi
            FROM detail_koridor dk
            JOIN armada a ON dk.kode_armada = a.kode_armada
            WHERE dk.id_koridor = ?
            `, [id]
        )

        res.status(200).json({
            success: true,
            message: 'Berikut detail koridor',
            data: {
                shelters,
                buses
            }
        })
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan pada server'
        })
    }
}

exports.assignBusForCorridor = async (req, res) => {
    const { id } = req.params
    const { bus_code } = req.body

    if (!bus_code) {
        return res.status(400).json({ success: false, message: 'Kode armada wajib diisi.' })
    }

    try {
        const [corridorCheck] = await __DB__.execute(
            'SELECT id_koridor FROM koridor WHERE id_koridor = ?',
            [id]
        )
        if (corridorCheck.length === 0) {
            return res.status(404).json({ success: false, message: 'Koridor tidak ditemukan.' })
        }

        const [busCheck] = await __DB__.execute(
            'SELECT kode_armada FROM armada WHERE kode_armada = ?',
            [bus_code]
        )
        if (busCheck.length === 0) {
            return res.status(404).json({ success: false, message: 'Armada tidak ditemukan.' })
        }

        const [duplicateCheck] = await __DB__.execute(
            'SELECT id FROM detail_koridor WHERE id_koridor = ? AND kode_armada = ?',
            [id, bus_code]
        )
        if (duplicateCheck.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Armada ini sudah ditugaskan di koridor tersebut.'
            })
        }

        await __DB__.execute(
            'INSERT INTO detail_koridor (id_koridor, kode_armada) VALUES (?, ?)',
            [id, bus_code]
        )

        res.json({ success: true, message: 'Armada berhasil ditugaskan ke koridor.' })
    } catch (error) {
        console.error('POST /corridors/:id/buses:', error)
        res.status(500).json({ success: false, message: 'Gagal menugaskan armada ke koridor.' })
    }
}

exports.createShelterChild = async (req, res) => {
    const { id } = req.params
    const { shelter_id, order } = req.body

    if (!shelter_id || !order) {
        return res.status(400).json({
            success: false,
            message: 'Halte dan urutan wajib diisi.'
        })
    }

    try {
        const [corridorCheck] = await __DB__.execute(
            'SELECT id_koridor FROM koridor WHERE id_koridor = ?',
            [id]
        )
        if (corridorCheck.length === 0) {
            return res.status(404).json({ success: false, message: 'Koridor tidak ditemukan.' })
        }

        const [shelterCheck] = await __DB__.execute(
            'SELECT id_halte FROM halte WHERE id_halte = ?',
            [shelter_id]
        )
        if (shelterCheck.length === 0) {
            return res.status(404).json({ success: false, message: 'Halte tidak ditemukan.' })
        }

        const [duplicateShelter] = await __DB__.execute(
            'SELECT id_koridor_halte FROM koridor_halte WHERE id_koridor = ? AND id_halte = ?',
            [id, shelter_id]
        )
        if (duplicateShelter.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Halte ini sudah ada di dalam koridor.'
            })
        }

        const [duplicateOrder] = await __DB__.execute(
            'SELECT id_koridor_halte FROM koridor_halte WHERE id_koridor = ? AND urutan = ?',
            [id, order]
        )
        if (duplicateOrder.length > 0) {
            return res.status(409).json({
                success: false,
                message: `Urutan ke-${order} sudah dipakai di koridor ini.`
            })
        }

        await __DB__.execute(
            'INSERT INTO koridor_halte (id_koridor, id_halte, urutan) VALUES (?, ?, ?)',
            [id, shelter_id, order]
        )

        res.json({ success: true, message: 'Halte berhasil ditambahkan ke koridor.' })
    } catch (error) {
        console.error('POST /corridors/:id/shelters:', error)
        res.status(500).json({ success: false, message: 'Gagal menambahkan halte ke koridor.' })
    }
}

exports.deleteShelterChildById = async (req, res) => {
    const { id, relationId } = req.params

    try {
        const [result] = await __DB__.execute(
            'DELETE FROM koridor_halte WHERE id = ? AND id_koridor = ?',
            [relationId, id]
        )

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Relasi halte tidak ditemukan di koridor ini.'
            })
        }

        res.json({ success: true, message: 'Halte berhasil dihapus dari koridor.' })
    } catch (error) {
        console.error('DELETE /corridors/:id/shelters/:relationId:', error)
        res.status(500).json({ success: false, message: 'Gagal menghapus halte dari koridor.' })
    }
}

exports.deleteBusById = async (req, res) => {
    const { id, detailId } = req.params
    console.log("id " + id)
    console.log("det" + detailId)
    try {
        const [result] = await __DB__.execute(
            'DELETE FROM detail_koridor WHERE id = ? AND id_koridor = ?',
            [detailId, id]
        )

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Penugasan armada tidak ditemukan di koridor ini.'
            })
        }

        res.json({ success: true, message: 'Armada berhasil dilepas dari koridor.' })
    } catch (error) {
        console.error('DELETE /corridors/:id/buses/:detailId:', error)
        res.status(500).json({ success: false, message: 'Gagal melepas armada dari koridor.' })
    }
}

exports.bulkInsertBus = async (req, res) => {
    const { id } = req.params
    const { bus_codes } = req.body

    // 1. Validate input
    if (!Array.isArray(bus_codes) || bus_codes.length === 0) {
        return res.status(400).json({
            success: false,
            message: 'Pilih minimal satu armada.'
        })
    }

    try {
        // 2. Verify corridor exists
        const [corridorCheck] = await __DB__.execute(
            'SELECT id_koridor FROM koridor WHERE id_koridor = ?',
            [id]
        )
        if (corridorCheck.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Koridor tidak ditemukan.'
            })
        }

        // 3. Filter out buses that are already assigned to this corridor
        const [existing] = await __DB__.execute(
            `SELECT kode_armada FROM detail_koridor WHERE id_koridor = ? AND kode_armada IN (${bus_codes.map(() => '?').join(',')})`,
            [id, ...bus_codes]
        )
        const existingCodes = existing.map(e => e.kode_armada)
        const newCodes = bus_codes.filter(code => !existingCodes.includes(code))

        if (newCodes.length === 0) {
            return res.status(409).json({
                success: false,
                message: 'Semua armada yang dipilih sudah ditugaskan di koridor ini.'
            })
        }

        // 4. Validate that all new buses actually exist
        const [validBuses] = await __DB__.execute(
            `SELECT kode_armada FROM armada WHERE kode_armada IN (${newCodes.map(() => '?').join(',')})`,
            newCodes
        )
        if (validBuses.length !== newCodes.length) {
            return res.status(400).json({
                success: false,
                message: 'Beberapa kode armada tidak ditemukan di master.'
            })
        }

        // 5. Bulk insert using a single query for performance
        const values = newCodes.map(() => `(?, ?)`).join(', ')
        const params = []
        newCodes.forEach(code => {
            params.push(id, code)
        })

        await __DB__.execute(
            `INSERT INTO detail_koridor (id_koridor, kode_armada) VALUES ${values}`,
            params
        )

        // 6. Build response message
        let message = `${newCodes.length} armada berhasil ditugaskan.`
        if (existingCodes.length > 0) {
            message += ` ${existingCodes.length} armada dilewati karena sudah ada.`
        }

        res.json({ success: true, message })

    } catch (error) {
        console.error('POST /corridors/:id/buses/bulk:', error)
        res.status(500).json({
            success: false,
            message: 'Gagal menugaskan armada.'
        })
    }
}

