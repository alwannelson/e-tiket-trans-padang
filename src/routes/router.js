const express = require('express')
const Router = express.Router()

const controller = {
    global: {
        authController: require('../controllers/Auth/authController')
    },
    user: {
        homeController: require('../controllers/User/Home'),
        ticketController: {
            index: require('../controllers/User/Tickets'),
            order: require('../controllers/User/Tickets/order')
        },
    },
    admin: {
        dashboardController: require('../controllers/Admin/Dashboard'),
        shelterController: require('../controllers/Admin/Shelters'),
        busController: {
            index: require('../controllers/Admin/Buses'),
            busOperational: require('../controllers/Admin/Buses/operational')
        },
        corridorController: {
            index: require('../controllers/Admin/Corridors'),
            manage: require('../controllers/Admin/Corridors/manage')
        }
    }
}

const middlewares = {
    authMiddleware: require('../middlewares/MIDD_auth'),
    multerMiddleware: require('../middlewares/MIDD_multer')
}

Router.get('/', controller.global.authController.mainRoute)
Router.get('/login', controller.global.authController.getLoginPage)
Router.get('/register', controller.global.authController.getRegisterPage)
Router.post('/register', controller.global.authController.postRegister)
Router.post('/login', controller.global.authController.postLogin)
Router.get('/logout', controller.global.authController.postLogout)

Router.get('/login-bus', controller.global.authController.getBusLoginPage)
Router.post('/login-bus', controller.global.authController.postLoginForBus)

Router.get(
    '/bus-operational',
    middlewares.authMiddleware.tokenCheck,
    middlewares.authMiddleware.roleCheck('bus'),
    controller.admin.busController.busOperational.getBusOperationalPage
)

Router.post(
    '/bus-operational/check-ticket',
    middlewares.authMiddleware.tokenCheckByAPI,
    middlewares.authMiddleware.roleCheck('bus'),
    controller.admin.busController.busOperational.cekTiket
)

Router.patch(
    '/bus-operational/ticket-use',
    middlewares.authMiddleware.tokenCheckByAPI,
    middlewares.authMiddleware.roleCheck('bus'),
    controller.admin.busController.busOperational.pakaiTiket
)

//=====================================================================
// User Routes ===============================================================================>O<=================================
//=====================================================================

Router.get(
    '/home',
    middlewares.authMiddleware.tokenCheck,
    controller.user.homeController.getHomePage
)

// Ticket routes >>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>>

Router.get(
    '/tickets',
    middlewares.authMiddleware.tokenCheck,
    middlewares.authMiddleware.roleCheck('user'),
    controller.user.ticketController.index.getTicketsPage
)

Router.get(
    '/tickets/data',
    middlewares.authMiddleware.tokenCheckByAPI,
    middlewares.authMiddleware.roleCheckByAPI('user'),
    controller.user.ticketController.index.getAllTicketUser
)

Router.get(
    '/tickets/:ticketId/qr',
    middlewares.authMiddleware.tokenCheckByAPI,
    middlewares.authMiddleware.roleCheckByAPI('user'),
    controller.user.ticketController.index.getTicketById
)

// Router.get(
//     '/tickets/:id/qr',
//     middlewares.authMiddleware.tokenCheckByAPI,
//     middlewares.authMiddleware.roleCheck('user'),
//     controller.user.ticketController.index.getTicketQR
// )

Router.post(
    '/tickets/order-ticket',
    middlewares.authMiddleware.tokenCheckByAPI,
    middlewares.authMiddleware.roleCheck('user'),
    controller.user.ticketController.order.createTicket
)

Router.get(
    '/tickets/order-ticket',
    middlewares.authMiddleware.tokenCheck,
    middlewares.authMiddleware.roleCheck('user'),
    controller.user.ticketController.order.getOrderTicketPage
)

Router.get(
    '/tickets/price',
    middlewares.authMiddleware.tokenCheckByAPI,
    middlewares.authMiddleware.roleCheckByAPI('user'),
    controller.user.ticketController.order.getTicketPrice
)

// =====================================================================
// Admin Routes ==============================================================================>O<=================================
// =====================================================================

Router.get(
    '/dashboard',
    middlewares.authMiddleware.tokenCheck,
    middlewares.authMiddleware.roleCheck('admin'),
    controller.admin.dashboardController.getDashboard
)

// Shelter Routes ========================================>

Router.get(
    '/shelters',
    middlewares.authMiddleware.tokenCheck,
    middlewares.authMiddleware.roleCheck('admin'),
    controller.admin.shelterController.getSheltersPage
)

Router.get(
    '/shelters/data',
    middlewares.authMiddleware.tokenCheckByAPI,
    middlewares.authMiddleware.roleCheckByAPI('admin'),
    controller.admin.shelterController.getAllShelters
)

Router.post(
    '/shelters/new',
    middlewares.authMiddleware.tokenCheckByAPI,
    middlewares.authMiddleware.roleCheckByAPI('admin'),
    controller.admin.shelterController.createNewShelter
)

Router.put(
    '/shelters/:id',
    middlewares.authMiddleware.tokenCheckByAPI,
    middlewares.authMiddleware.roleCheckByAPI('admin'),
    controller.admin.shelterController.editShelterById
)

Router.delete(
    '/shelters/:id',
    middlewares.authMiddleware.tokenCheckByAPI,
    middlewares.authMiddleware.roleCheckByAPI('admin'),
    controller.admin.shelterController.deleteShelterById
)

Router.post(
    '/shelters/import-excel',
    middlewares.authMiddleware.tokenCheckByAPI,
    middlewares.authMiddleware.roleCheckByAPI('admin'),
    middlewares.multerMiddleware.uploadExcel.single('excel_file'),
    controller.admin.shelterController.importExcel
)

// Bus Routes ========================================>

Router.get(
    '/buses',
    middlewares.authMiddleware.tokenCheck,
    middlewares.authMiddleware.roleCheck('admin'),
    controller.admin.busController.index.getBusesPage
)

Router.get(
    '/buses/data',
    middlewares.authMiddleware.tokenCheckByAPI,
    middlewares.authMiddleware.roleCheckByAPI('admin'),
    controller.admin.busController.index.getAllBuses
)

Router.post(
    '/buses/new',
    middlewares.authMiddleware.tokenCheckByAPI,
    middlewares.authMiddleware.roleCheckByAPI('admin'),
    controller.admin.busController.index.craeteNewBus
)

Router.put(
    '/buses/:id',
    middlewares.authMiddleware.tokenCheckByAPI,
    middlewares.authMiddleware.roleCheckByAPI('admin'),
    controller.admin.busController.index.editBusById
)

Router.delete(
    '/buses/:id',
    middlewares.authMiddleware.tokenCheckByAPI,
    middlewares.authMiddleware.roleCheckByAPI('admin'),
    controller.admin.busController.index.deleteBusById
)

Router.post(
    '/buses/import-excel',
    middlewares.authMiddleware.tokenCheckByAPI,
    middlewares.authMiddleware.roleCheckByAPI('admin'),
    middlewares.multerMiddleware.uploadExcel.single('excel_file'),
    controller.admin.busController.index.createNewBusByImportExcel
)

// Corridor Routes ===================================>

Router.get(
    '/corridors',
    middlewares.authMiddleware.tokenCheck,
    middlewares.authMiddleware.roleCheck('admin'),
    controller.admin.corridorController.index.getCorridorsPage
)

Router.get(
    '/corridors/data',
    middlewares.authMiddleware.tokenCheckByAPI,
    middlewares.authMiddleware.roleCheckByAPI('admin', 'user'),
    controller.admin.corridorController.index.getCorridorsData
)

Router.post(
    '/corridors/new',
    middlewares.authMiddleware.tokenCheckByAPI,
    middlewares.authMiddleware.roleCheckByAPI('admin'),
    controller.admin.corridorController.index.createNewCorridor
)

Router.get(
    '/corridors/manage/:id',
    middlewares.authMiddleware.tokenCheck,
    middlewares.authMiddleware.roleCheck('admin'),
    controller.admin.corridorController.manage.getManageCorridorPage
)

Router.get(
    '/corridors/:id/details',
    middlewares.authMiddleware.tokenCheckByAPI,
    middlewares.authMiddleware.roleCheckByAPI('admin', 'user'),
    controller.admin.corridorController.manage.getAllDataCorridor
)

// Router.post(
//     '/corridors/assign-bus/:id',
//     middlewares.authMiddleware.tokenCheckByAPI,
//     middlewares.authMiddleware.roleCheckByAPI('admin'),
//     controller.admin.corridorController.manage.assignBusForCorridor
// )

Router.post(
    '/corridors/:id/shelters',
    middlewares.authMiddleware.tokenCheckByAPI,
    middlewares.authMiddleware.roleCheckByAPI('admin'),
    controller.admin.corridorController.manage.createShelterChild
)

Router.post(
    '/corridors/:id/buses',
    middlewares.authMiddleware.tokenCheckByAPI,
    middlewares.authMiddleware.roleCheckByAPI('admin'),
    controller.admin.corridorController.manage.assignBusForCorridor
)

Router.delete(
    '/corridors/:id/shelters/:relationId',
    middlewares.authMiddleware.tokenCheckByAPI,
    middlewares.authMiddleware.roleCheckByAPI('admin'),
    controller.admin.corridorController.manage.deleteShelterChildById
)

Router.delete(
    '/corridors/:id/buses/:detailId',
    middlewares.authMiddleware.tokenCheckByAPI,
    middlewares.authMiddleware.roleCheckByAPI('admin'),
    controller.admin.corridorController.manage.deleteBusById
)

Router.post(
    '/corridors/:id/buses/bulk',
    middlewares.authMiddleware.tokenCheckByAPI,
    middlewares.authMiddleware.roleCheckByAPI('admin'),
    controller.admin.corridorController.manage.bulkInsertBus
)

Router.delete(
    '/corridors/:id',
    middlewares.authMiddleware.tokenCheckByAPI,
    middlewares.authMiddleware.roleCheckByAPI('admin'),
    controller.admin.corridorController.manage.deleteCorridorById
)

Router.post(
    '/corridors/:id/shelters/import',
    middlewares.authMiddleware.tokenCheckByAPI,
    middlewares.authMiddleware.roleCheckByAPI('admin'),
    middlewares.multerMiddleware.uploadExcel.single('excel_file'),
    controller.admin.corridorController.manage.importShelters
)

Router.put(
    '/corridors/:id/shelters/:relationId',
    middlewares.authMiddleware.tokenCheckByAPI,
    middlewares.authMiddleware.roleCheckByAPI('admin'),
    controller.admin.corridorController.manage.editShelterChild
)

module.exports = Router