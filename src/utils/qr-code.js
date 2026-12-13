const crypto = require('crypto')
const QRCode = require('qrcode')
require('dotenv').config()

const SECRET = process.env.QR_TOKEN_SECRET

if (!SECRET) {
    throw new Error('QR Code belum dikonfigurasi')
}

const ENCRYPTION_KEY = Buffer.from(SECRET, 'base64')

if (ENCRYPTION_KEY.length !== 32) {
    throw new Error('QR Code harus 32 bytes')
}

function generateToken() {
    return crypto.randomBytes(32).toString("hex")
}

function hashToken(token) {
    return crypto.createHash('sha256').update(token).digest('hex')
}

function encryptToken(token) {
    const iv = crypto.randomBytes(12)
    const cipher = crypto.createCipheriv(
        'aes-256-gcm',
        ENCRYPTION_KEY,
        iv
    )
    const encrypted = Buffer.concat([
        cipher.update(token, 'utf-8'),
        cipher.final()
    ])

    return {
        encrypted: encrypted.toString('base64'),
        iv: iv.toString('base64'),
        authTag: cipher.getAuthTag().toString('base64')
    }
}

function decryptToken(data) {
    const decipher = crypto.createDecipheriv(
        'aes-256-gcm',
        ENCRYPTION_KEY,
        Buffer.from(data.iv, 'base64')
    )

    decipher.setAuthTag(
        Buffer.from(data.authTag, 'base64')
    )

    return Buffer.concat([
        decipher.update(
            Buffer.from(data.encrypted, 'base64')
        ),
        decipher.final()
    ]).toString('utf-8')
}

async function generateQRCode(token) {
    const payload = `TP:e-TIKET:v1:${token}`

    return QRCode.toDataURL(payload, {
        errorCorrectionLevel: 'M',
        type: 'image/png',
        width: 400,
        margin: 2
    })
}

module.exports = {
    generateToken,
    hashToken,
    encryptToken,
    decryptToken,
    generateQRCode
}