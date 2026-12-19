const bcrypt = require("bcryptjs");
const __DB__ = require("../../configs/database");
const JWT = require('jsonwebtoken');
const verifyPassword = require("../../utils/compare-bcrypt");
require('dotenv').config()
const SECRET_KEY = process.env.SECRET_KEY

exports.getLoginPage = (req, res) => {
    return res.status(200).render("Login", {
        layout: "Login",
        title: "Masuk | e-Tiket Trans Padang",
        registered: req.query.registered === "1",
        error: req.flash('error')[0]
    });
};

exports.getRegisterPage = (req, res) => {
    return res.status(200).render("Register", {
        layout: "Register",
        title: "Register | e-Tiket Trans Padang",
    });
};

exports.postRegister = async (req, res) => {
    try {
        let errors = {}
        let fixedRole = ''
        const {
            fullname,
            username,
            password,
            confirmPassword,
            birthdate,
            phone,
            address,
            email,
            role,
        } = req.body

        if (!role) {
            fixedRole = 'user'
        }

        if (!username || username.length < 6) {
            errors.username = 'Username harus memiliki minimal 6 karakter'
        }

        if (password !== confirmPassword) {
            errors.password = 'Password tidak cocok'
        }

        if (!fullname) {
            errors.fullname = 'Nama lengkap wajib diisi'
        }

        if (!address) {
            errors.address = 'Alamat wajib diisi'
        }

        if (!email) {
            errors.email = 'Alamat email wajib diisi'
        }

        if (!phone) {
            errors.phone = 'Nomor telepon wajib diisi'
        }

        if (!password) {
            errors.password = 'Password wajib diisi'
        }

        if (!confirmPassword) {
            errors.confirmPassword = 'Konfirmasi password harus sesuai'
        }

        if (!birthdate) {
            errors.birthdate = 'Tanggal lahir wajib diisi'
        } else {
            const birthDateObj = new Date(birthdate)
            const today = new Date()

            let age = today.getFullYear() - birthDateObj.getFullYear()
            const monthDifference = today.getMonth() - birthDateObj.getMonth()

            if (monthDifference < 0 || (monthDifference === 0 && today.getDay() < birthDateObj.getDate())) {
                age--
            }

            if (age < 10) {
                errors.birthdate = 'Maaf, umur anda tidak mencukupi'
            }
        }

        if (Object.keys(errors).length > 0) {
            return res.status(200).render("Register", {
                title: "Registrasi | e-Tiket Trans Padang",
                layout: "Register",
                errors,
                oldData: req.body,
            })
        }

        const [checkDuplicateUsername] = await __DB__.execute(
            `SELECT * FROM pengguna WHERE username = ?`,
            [username],
        )

        if (checkDuplicateUsername.length >= 1) {
            return res.status(200).render("Register", {
                title: "Registrasi | e-Tiket Trans Padang",
                layout: "Register",
                errors: { username: "Username sudah digunakan." },
                oldData: req.body,
            })
        }

        const [checkDuplicateEmail] = await __DB__.execute(
            `SELECT * FROM pengguna WHERE email = ?`,
            [email]
        )

        if (checkDuplicateEmail.length >= 1) {
            return res.status(200).render("Register", {
                title: "Registrasi | e-Tiket Trans Padang",
                layout: "Register",
                errors: { email: "Email sudah digunakan." },
                oldData: req.body,
            })
        }

        const [checkDuplicateTelphone] = await __DB__.execute(
            `SELECT * FROM pengguna WHERE telepon = ?`,
            [phone]
        )

        if (checkDuplicateTelphone.length >= 1) {
            return res.status(200).render("Register", {
                title: "Registrasi | e-Tiket Trans Padang",
                layout: "Register",
                errors: { phone: "Nomor Telpon sudah digunakan." },
                oldData: req.body,
            })
        }

        const hashed = await bcrypt.hash(confirmPassword, 12)

        const [createNewUser] = await __DB__.execute(
            `INSERT INTO pengguna (nama_pengguna, username, password, email, role, tgl_lahir, alamat, telepon) VALUE
            (?, ?, ?, ?, ?, ?, ?, ?)`,
            [fullname, username, hashed, email, fixedRole, birthdate, address, phone]
        )

        if (createNewUser.affectedRows >= 1) {
            return res.redirect('/login?registered=1')
        }
    } catch (error) {
        console.log(error)
        res.render("Register", {
            title: "Registrasi | e-Tiket Trans Padang",
            layout: "Register",
            errors: { global: "Terdapat kesalahan. Coba lagi nanti" },
            oldData: req.body,
        })
    }
};

exports.postLogin = async (req, res) => {
    try {
        let errors = {}
        const { username, password } = req.body

        if (!username || username.length < 6) {
            errors.username = 'Username harus memiliki minimal 6 karakter'
        }

        if (!password) {
            errors.password = 'Password wajib diisi'
        }

        if (Object.keys(errors).length > 0) {
            return res.render('Login', {
                title: 'Masuk | e-Tiket Trans Padang',
                layout: 'Login',
                errors,
                error: req.flash('error')[0],
                oldData: { username }
            })
        }

        const [getUser] = await __DB__.execute(
            `SELECT * FROM pengguna WHERE username = ? OR email = ?`,
            [username, username]
        )

        if (getUser.length === 0) {
            return res.render('Login', {
                title: 'Masuk | e-Tiket Trans Padang',
                layout: 'Login',
                errors: { username: 'Username atau Email tidak ditemukan' },
                error: req.flash('error')[0],
                oldData: { username }
            })
        }

        const user = getUser[0]
        const comparePassword = await verifyPassword(password, user.password)

        if (!comparePassword) {
            return res.render('Login', {
                title: 'Masuk | e-Tiket Trans Padang',
                layout: 'Login',
                errors: { password: 'Password salah' },
                error: req.flash('error')[0],
                oldData: null
            })
        }

        const SECRET_KEY = process.env.SECRET_KEY
        const payload = {
            _id: user.id_pengguna,
            fullname: user.nama_pengguna,
            role: user.role,
            gender: user.jenis_kelamin
        }
        const token = JWT.sign(payload, SECRET_KEY, { expiresIn: '12h' })

        res.cookie('token', token, {
            httpOnly: true,
            maxAge: 12 * 60 * 60 * 1000
        })

        return res.redirect('/home')
    } catch (error) {
        console.log(error)
    }
}

exports.postLogout = async (req, res) => {
    res.clearCookie('token', {
        httpOnly: true,
        secure: false,
        sameSite: 'Lax'
    })
    req.flash('success', 'Success logout. See you again')
    return res.redirect('/login')
}

exports.mainRoute = (req, res, next) => {
    try {
        const token = req.cookies.token

        if (!token) {
            return res.redirect('/login')
        }

        const decoded = JWT.verify(token, SECRET_KEY)
        req.user = decoded

        const userRole = req.user.role
        switch (userRole) {
            case 'admin':
                res.redirect('/dashboard')
                break
            default:
                res.redirect('/home')
        }
    } catch (err) {
        console.log(err)
        req.flash('error', 'Sesi telah berakhir. Silakan login kembali')
        return res.redirect('/login')
    }
}

// controller for bus account bellow

exports.getBusLoginPage = (req, res) => {
    res.status(200).render('BusLogin', {
        layout: 'BusLogin',
        title: 'Masuk Akun Armada',
        error: req.flash('error')[0]
    })
}

exports.postLoginForBus = async (req, res) => {
    let errors = {}
    try {
        const { username, password } = req.body

        if (!username) {
            errors.password = 'Kode Bus harus diisi.'
        }

        if (!password) {
            errors.password = 'Password harus diisi.'
        }

        if (Object.keys(errors).length > 0) {
            return res.render('BusLogin', {
                title: 'Masuk | e-Tiket Trans Padang',
                layout: 'BusLogin',
                errors,
                error: req.flash('error')[0],
                oldData: { username }
            })
        }

        const [getBus] = await __DB__.execute(
            `SELECT * FROM armada WHERE kode_armada = ?`,
            [username]
        )

        if (getBus.length === 0) {
            return res.render('BusLogin', {
                title: 'Masuk | e-Tiket Trans Padang',
                layout: 'BusLogin',
                errors: { username: 'Kode Bus tidak ditemukan' },
                error: req.flash('error')[0],
                oldData: { username }
            })
        }

        const bus = getBus[0]
        const comparePassword = await verifyPassword(password, bus.password)

        if (!comparePassword) {
            return res.render('BusLogin', {
                title: 'Masuk | e-Tiket Trans Padang',
                layout: 'BusLogin',
                errors: { password: 'Password salah' },
                error: req.flash('error')[0],
                oldData: null
            })
        }

        const SECRET_KEY = process.env.SECRET_KEY
        const payload = {
            _id: bus.id,
            bus_code: bus.kode_armada,
            role: 'bus',
            plate_number: bus.nomor_polisi
        }
        const token = JWT.sign(payload, SECRET_KEY, { expiresIn: '12h' })

        res.cookie('token', token, {
            httpOnly: true,
            maxAge: 12 * 60 * 60 * 1000
        })

        return res.redirect('/bus-operational')
    } catch (error) {
        console.log(error)
    }
}