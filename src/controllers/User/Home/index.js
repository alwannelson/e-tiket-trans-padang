

exports.getHomePage = (req, res) => {
    const userSession = req.user
    const userRole = userSession.role

    if (userRole === 'admin') {
        return res.redirect('/dashboard')
    }
    
    return res.render('HasAuth/HomePage', {
        title: 'e-Tiket Trans Padang',
        layout: 'HasAuth/Layouts/MainLayout',
        user_session: userSession,
        active_page: 'home'
    })
}