const admin = require('firebase-admin')
const fs = require('fs')

// Render mounts secret files in /etc/secrets; locally the key is in server/configs
const renderKeyPath = '/etc/secrets/serviceAccountKey.json'
const serviceAccount = require(fs.existsSync(renderKeyPath) ? renderKeyPath : "../../configs/serviceAccountKey.json")

module.exports = ()=>{
    admin.initializeApp({
        credential:admin.credential.cert(serviceAccount),
        databaseURL:"https://waterdrop.firebaseio.com"
    })
}
