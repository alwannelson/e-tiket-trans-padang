const cron = require('node-cron')
const __DB__ = require('../../../configs/database')

const startCronTicket = () => {
    cron.schedule('* * * * *', async () => {
        try {
            const [result] = await __DB__.query(
                `UPDATE tiket SET status = 'Kadaluarsa' WHERE status = 'Belum Dipakai' AND kadaluarsa < NOW()`
            )
            
            if (result.affectedRows > 0) {
                console.log('CRON##-> :Ticket status updated')
            }
        } catch (error) {
            console.log(`CRON##-> :${error}`)
        }
    })
}

module.exports = startCronTicket