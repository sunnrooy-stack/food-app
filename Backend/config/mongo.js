const dns = require('node:dns');
const mongoose = require('mongoose');

let connectPromise = null;
let connectionStatus = {
  connected: false,
  state: 'DISCONNECTED',
  lastError: null,
  lastConnectedAt: null,
  dbName: null,
};

function ensurePublicDnsForSrv(uri) {
  if (typeof uri === 'string' && uri.startsWith('mongodb+srv://')) {
    try {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    } catch {
      // Ignore if OS locks DNS resolver override
    }
  }
}

async function connectMongo() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  if (connectPromise) {
    return connectPromise;
  }

  const uri = String(process.env.MONGODB_URI || '').trim();
  if (!uri) {
    connectionStatus = {
      connected: false,
      state: 'NOT_CONFIGURED',
      lastError: 'MONGODB_URI environment variable is not configured.',
      lastConnectedAt: null,
      dbName: null,
    };
    throw new Error('MONGODB_URI is required to start the shared backend database.');
  }

  ensurePublicDnsForSrv(uri);

  mongoose.connection.on('connected', () => {
    connectionStatus = {
      connected: true,
      state: 'CONNECTED',
      lastError: null,
      lastConnectedAt: new Date().toISOString(),
      dbName: mongoose.connection.name,
    };
  });

  mongoose.connection.on('reconnected', () => {
    connectionStatus = {
      connected: true,
      state: 'CONNECTED',
      lastError: null,
      lastConnectedAt: new Date().toISOString(),
      dbName: mongoose.connection.name,
    };
  });

  mongoose.connection.on('disconnected', () => {
    connectionStatus = {
      ...connectionStatus,
      connected: false,
      state: 'DISCONNECTED',
    };
  });

  mongoose.connection.on('error', (err) => {
    connectionStatus = {
      ...connectionStatus,
      connected: false,
      state: 'ERROR',
      lastError: err.message,
    };
  });

  connectPromise = mongoose
    .connect(uri, {
      serverSelectionTimeoutMS: 12000,
      socketTimeoutMS: 45000,
      maxPoolSize: 20,
      retryWrites: true,
    })
    .then((m) => {
      connectionStatus = {
        connected: true,
        state: 'CONNECTED',
        lastError: null,
        lastConnectedAt: new Date().toISOString(),
        dbName: m.connection.name,
      };
      return m.connection;
    })
    .catch((err) => {
      connectPromise = null;
      connectionStatus = {
        connected: false,
        state: 'ERROR',
        lastError: err.message,
        lastConnectedAt: null,
        dbName: null,
      };
      throw err;
    });

  return connectPromise;
}

function getMongoStatus() {
  return {
    ...connectionStatus,
    readyState: mongoose.connection.readyState,
  };
}

module.exports = {
  connectMongo,
  getMongoStatus,
  mongoose,
};

