const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const config = require('./env');
const path = require('path');

try {
  let credential;

  if (config.FIREBASE_SERVICE_ACCOUNT_PATH) {
    const serviceAccount = require(path.resolve(process.cwd(), config.FIREBASE_SERVICE_ACCOUNT_PATH));
    credential = cert(serviceAccount);
  } else {
    credential = cert({
      projectId: config.FIREBASE.PROJECT_ID,
      clientEmail: config.FIREBASE.CLIENT_EMAIL,
      privateKey: config.FIREBASE.PRIVATE_KEY ? config.FIREBASE.PRIVATE_KEY.replace(/\\n/g, '\n') : undefined,
    });
  }

  initializeApp({
    credential
  });
  console.log('Firebase Admin SDK initialized successfully.');
} catch (error) {
  // Ignore "already exists" errors caused by nodemon reloads
  if (!/already exists/.test(error.message)) {
    console.error('Firebase Admin initialization error:', error.message);
  }
}

const db = getFirestore();
const auth = getAuth();

module.exports = { db, auth };
