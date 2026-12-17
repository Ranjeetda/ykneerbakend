const express = require("express");
const {
  addComplaint,
  getComplaints,
  resolveComplaint,
  getCusmerCarePhoneNumberCompanyNameAndAddress
} = require("../controllers/support/support");
const router = express.Router();

router.post("/:locationId", addComplaint);

router.post("/get-complaints", getComplaints);
//router.post("/getComplaints", getComplaints);

router.put("/:complaintId", resolveComplaint);

router.get("/customercare-company-details",getCusmerCarePhoneNumberCompanyNameAndAddress)

module.exports = router;
