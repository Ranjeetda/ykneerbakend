const Event = require("../../models/event");


exports.addEvent = async (req, res) => {
    try {
        const { title, description, eventCode, eventType, rewardType, rewardAmount, orderAmount, imageLink, startDateTime, endDateTime } = req.body;
        if (!title || !description || !eventCode || !eventType || !rewardType || !rewardAmount || !orderAmount || !imageLink || !startDateTime || !endDateTime) {
            return res.status(404).json({ message: "Enter all required field" });
        }
        const event = await Event.create({ title, description, eventCode, eventType, rewardType, rewardAmount, orderAmount, imageLink, startDateTime, endDateTime });
        return res.status(500).json({
            success: true,
            data: event,
        });
    } catch (err) {
        console.log("Error in controller/Event/Event=> addEvent", err.message);
        return res.status(500).json({
            success: false,
            message: "Server Error! Failed to Add",
            data: null,
        });
    }
}

exports.getEvents = async (req, res) => {
    try {
        const events = await Event.find({
            isActive: true,
            endDateTime: { $gte: new Date() }
        });

        await Event.updateMany({
            endDateTime: { $lt: new Date() },
            isActive: true
        }, {
            $set: { isActive: false }
        });

        return res.status(200).json({
            success: true,
            data: events,
        });
    } catch (err) {
        console.log("Error in controller/Event/Event=> getEvents", err.message);
        return res.status(500).json({
            success: false,
            message: "Server Error! Failed to fetch events",
            data: null,
        });
    }
};


exports.getEvent = async (req, res) => {

    try {
        const { eventId } = req.params;
        // Get the event by ID
        const event = await Event.findById(eventId);

        // Check if the event is not found
        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found",
                data: null,
            });
        }

        // Check if the event is active and its endDateTime has not passed
        if (event.isActive && event.endDateTime >= new Date()) {
            return res.status(200).json({
                success: true,
                data: event,
            });
        } else {
            // If the event is not active or its endDateTime has passed, mark it as inactive
            await Event.findByIdAndUpdate(eventId, { isActive: false });

            return res.status(404).json({
                success: false,
                message: "Event not found",
                data: null,
            });
        }
    } catch (err) {
        console.log("Error in controller/Event/Event=> getEvent", err.message);
        return res.status(500).json({
            success: false,
            message: "Server Error! Failed to fetch the event",
            data: null,
        });
    }
};


exports.updateEvent = async (req, res) => {
    try {
        const { eventId } = req.params;
        const event = await Event.findByIdAndUpdate(eventId, req.body);
        return res.status(500).json({
            success: true,
            message: "Updated Successfully !",
            data: event,
        });
    } catch (err) {
        console.log("Error in controller/Event/Event=> addEvent", err.message);
        return res.status(500).json({
            success: false,
            message: "Server Error! Failed to Add",
            data: null,
        });
    }
}

exports.deleteEvent = async (req, res) => {
    try {
        const { eventId } = req.params;
        await Event.findByIdAndDelete(eventId);
        return res.status(500).json({
            success: true,
            message: "Deleted Successfully !",
            data: null,
        });
    } catch (err) {
        console.log("Error in controller/Event/Event=> addEvent", err.message);
        return res.status(500).json({
            success: false,
            message: "Server Error! Failed to Add",
            data: null,
        });
    }
}

