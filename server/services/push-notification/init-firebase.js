const admin = require('firebase-admin')
const serviceAccount = require("../../configs/serviceAccountKey.json")

module.exports = ()=>{
    admin.initializeApp({
        credential:admin.credential.cert(serviceAccount),
        databaseURL:"https://waterdrop.firebaseio.com"
    })
}
