const semver = require("semver");
const appUpdateModel = require("../../models/app-update");

module.exports.addUpdate = async (request, response) => {
  const { name, isNecessary, version } = request.body;

  try {
    const app = await appUpdateModel.create({
      name: name,
      isNecessary: isNecessary,
      version: version,
    });

    if (!app) {
      return response.status(500).json({
        success: false,
        message: "Failed to add app update!",
        data: null,
      });
    }

    return response.status(201).json({
      success: true,
      message: "App Update Added successfully!",
      data: app,
    });
  } catch (error) {
    console.log(
      "Server Error at addUpdate in addUpdate/addUpdate.js => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to add app Update!",
      data: error,
    });
  }
};

module.exports.getAppUpdate = async (request, response) => {
  const { name, installedVersion } = request.query;

  try {
    const appUpdates = await appUpdateModel
      .findOne({ name : name})
      .sort({ createdAt: -1 });
    var data = {};
    // semver.gt(update.version, installedVersion)
    // console.log(appUpdates.necessaryVersion);
    if(semver.lt(installedVersion, appUpdates.necessaryVersion) ){
      data['updateType'] = 'Necessary';
    }else if(semver.lt(installedVersion, appUpdates.latestVersion) ){
      data['updateType'] = 'Unnecessary';
    }else{
      data['updateType'] = 'NoUpdate';
    }
    return response.status(200).json({
      success: true,
      message: "App Update Found SuccessFully!",
      data: data,
    });
  } catch (error) {
    console.log(
      "Server Error at getAppUpdate in addUpdate/addUpdate.js => Error : ",
      error
    );
    return response.status(500).json({
      success: false,
      message: "Server Error! Failed to get app Update!",
      data: error,
    });
  }
};

// module.exports.getAppUpdate = async (request, response) => {
//   const { name, installedVersion } = request.query;

//   try {
//     const appUpdates = await appUpdateModel
//       .find({ name })
//       .sort({ createdAt: -1 });

//     const necessaryUpdate = appUpdates.find((update) => {
//       return (
//         update.isNecessary === true &&
//         semver.gt(update.version, installedVersion)
//       );
//     });

//     const latestUpdate = appUpdates.find((update) => {
//       return semver.gt(update.version, installedVersion);
//     });

//     const data = {
//       necessaryUpdate: null,
//       latestUpdate: null,
//     };

//     if (necessaryUpdate) {
//       data.necessaryUpdate = necessaryUpdate;
//       if (
//         latestUpdate &&
//         semver.gt(latestUpdate.version, necessaryUpdate.version)
//       ) {
//         data.latestUpdate = latestUpdate;
//       }
//     } else if (latestUpdate) {
//       data.latestUpdate = latestUpdate;
//     }

//     return response.status(200).json({
//       success: true,
//       message: "App Update Found SuccessFully!",
//       data: data,
//     });
//   } catch (error) {
//     console.log(
//       "Server Error at getAppUpdate in addUpdate/addUpdate.js => Error : ",
//       error
//     );
//     return response.status(500).json({
//       success: false,
//       message: "Server Error! Failed to get app Update!",
//       data: error,
//     });
//   }
// };
