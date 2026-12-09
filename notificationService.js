const admin = require('firebase-admin');

// સર્વિસ એકાઉન્ટ લોડ કરો (Environment Variable માંથી)
let serviceAccount;

if (process.env.FIREBASE_SERVICE_ACCOUNT) {
  try {
    serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
  } catch (e) {
    // જો JSON.parse ફેલ થાય, તો એ ઑબ્જેક્ટ પહેલેથી છે
    serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT;
  }
} else {
  // લોકલ ડેવલપમેન્ટ માટે ફાઇલમાંથી લોડ કરો
  serviceAccount = require('./firebase-service-account.json');
}

// એક જ વાર ઇનિશિયલાઇઝ કરો
try {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
  console.log('✅ Firebase Admin ઇનિશિયલાઇઝ થયું');
} catch (error) {
  console.log('Firebase Admin પહેલેથી ઇનિશિયલાઇઝ છે');
}

const sendNotification = async (token, title, body, data = {}) => {
  try {
    const message = {
      notification: { title, body },
      data: data,
      token: token,
    };
    const response = await admin.messaging().send(message);
    console.log('✅ Notification sent:', response);
    return true;
  } catch (error) {
    console.error('❌ Error sending notification:', error.message);
    return false;
  }
};

const sendToTopic = async (topic, title, body, data = {}) => {
  try {
    const message = {
      notification: { title, body },
      data: data,
      topic: topic,
    };
    const response = await admin.messaging().send(message);
    console.log('✅ Topic notification sent:', response);
    return true;
  } catch (error) {
    console.error('❌ Error sending topic notification:', error.message);
    return false;
  }
};

module.exports = { sendNotification, sendToTopic };