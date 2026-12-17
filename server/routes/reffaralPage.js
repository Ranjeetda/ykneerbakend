const express = require("express");
const router = express.Router();
const {
  fetchRefferalPage,
  createRefferalPage,
  updateRefferalPage,
} = require("../controllers/refferalPage/refferalPage");

// router.post("/", createRefferalPage);
router.get("/", fetchRefferalPage);
router.put("/", updateRefferalPage);

module.exports = router;
