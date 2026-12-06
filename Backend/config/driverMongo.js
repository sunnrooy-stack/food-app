const mongoose = require('mongoose');

let driverConn = null;

function getDriverConnection() {
  const uri = process.env.DRIVER_MONGODB_URI;
  if (!uri || uri.includes('<db_username>')) {
    return null;
  }
  if (!driverConn) {
    driverConn = mongoose.createConnection(uri, {
      dbName: process.env.DRIVER_DB_NAME || 'TUBEMART_DRIVER_SECURE_DB',
      tls: true,
      serverSelectionTimeoutMS: 8000,
    });
  }
  return driverConn;
}

module.exports = { getDriverConnection };
