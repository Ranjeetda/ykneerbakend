const express = require("express");
const { addEvent, getEvents, getEvent, updateEvent, deleteEvent } = require("../controllers/event/event");
const router = express.Router();


router.post("/", addEvent);
router.get("/", getEvents);
router.get("/:eventId", getEvent);
router.put("/:eventId", updateEvent);
router.delete("/:eventId", deleteEvent);

module.exports = router;