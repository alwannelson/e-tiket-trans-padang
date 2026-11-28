const multer = require('multer')

const uploadExcel = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const allowed = ['.xlsx', '.xls']
        const ext = file.originalname.toLowerCase().slice(file.originalname.lastIndexOf('.'))

        if (allowed.includes(ext)) {
            cb(null, true)
        } else {
            cb(new Error('Hanya file .xlsx atau .xls yang diizinkan'))
        }
    }
})

module.exports = { uploadExcel }