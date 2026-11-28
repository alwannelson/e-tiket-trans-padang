

exports.getDashboard = async (req, res) => {
    const userSession = req.user
    return res.render('HasAuth/Admin/Dashboard', {
        title: 'Dasbor | e-Tiket Trans Padang',
        active_page: 'dashboard',
        layout: 'HasAuth/Layouts/MainLayout',
        user_session: userSession
    })
}