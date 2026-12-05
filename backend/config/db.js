const mongoose = require('mongoose')

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI)
    console.log(`MongoDB Connected: ${conn.connection.host}`.cyan.underline)
  } catch (error) {
    console.error(`MongoDB connection failed: ${error.message}`.red)
    console.error('Check that MongoDB is running and MONGO_URI is set in backend/.env'.red)
    process.exit(1)
  }
}

module.exports = connectDB
