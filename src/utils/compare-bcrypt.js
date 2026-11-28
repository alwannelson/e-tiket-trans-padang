const bcrypt = require('bcryptjs')

const verifyPassword = async (plainTextPassword, hashedPassword) => {
    const isMatch = await bcrypt.compare(plainTextPassword, hashedPassword);
    return isMatch; 
}

module.exports = verifyPassword