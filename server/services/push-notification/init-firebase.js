const fs = require('fs')
const path = require('path')
const admin = require('firebase-admin')

// Render mounts secret files in /etc/secrets; locally the key is in server/configs
const keyPaths = [
    '/etc/secrets/serviceAccountKey.json',
    path.join(__dirname, '../../configs/serviceAccountKey.json'),
]

module.exports = ()=>{
    const keyPath = keyPaths.find((p) => fs.existsSync(p))
    if (!keyPath) {
        console.warn('serviceAccountKey.json not found: push notifications are disabled')
        return
    }

    admin.initializeApp({
        credential:admin.credential.cert(require(keyPath)),
        databaseURL:"https://waterdrop.firebaseio.com"
    })
}
