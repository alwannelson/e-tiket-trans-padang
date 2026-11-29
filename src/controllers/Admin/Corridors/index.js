


exports.getCorridorsPage = (req, res) => {
    const userSession = req.user

    res.status(200).render('HasAuth/Admin/Corridors', {
        title: 'Koridor | e-Tiket Trans Padang',
        layout: 'HasAuth/Layouts/MainLayout',
        user_session: userSession,
        active_page: 'corridors'
    })
}