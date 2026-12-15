import admin from 'firebase-admin';

// Con DEMO_AUTH=true la autenticación usa JWT propio y Firebase no se inicializa.
if (process.env.DEMO_AUTH !== 'true' && !admin.apps.length) {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const serviceAccount = require('./dndauth-66d0b-firebase-adminsdk-fbsvc-af2e2e54ef.json');
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
  });
}

export default admin;
