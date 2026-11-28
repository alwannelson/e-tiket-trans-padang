const JWT = require('jsonwebtoken')
require('dotenv').config()
const SECRET_KEY = process.env.SECRET_KEY

exports.tokenCheck = (req, res, next) => {
    try {
        const token = req.cookies.token

        if (!token) {
            return res.redirect('/login')
        }

        const decoded = JWT.verify(token, SECRET_KEY)
        req.user = decoded
        next()
    } catch (err) {
        req.flash('error', 'Sesi telah berakhir. Silakan login kembali')
        return res.redirect('/login')
    }
}

exports.tokenCheckByAPI = (req, res, next) => {
    try {
        const token = req.cookies.token

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Silakan login terlebih dahulu'
            })
        }

        const decoded = JWT.verify(token, SECRET_KEY)
        req.user = decoded
        next()
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: 'Sesi telah berakhir. Silakan login kembali'
        })
    }
}

exports.roleCheckByAPI = (...role) => {
    return function (req, res, next) {
        if (!role.includes(req.user.role)) {
            return res.status(403).json({
                succeess: false,
                message: 'Akses ditolak'
            })
        } else {
            next()
        }
    }
}

exports.roleCheck = (...role) => {
    return function (req, res, next) {
        if (!role.includes(req.user.role)) {
            req.flash('error', 'Akses ditolak')
            return res.redirect('/login')
        } else {
            next()
        }
    }
}