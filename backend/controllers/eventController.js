
import Event from "../models/Event.js";
import mongoose from "mongoose";

const EVENT_STATUS_SYNC_INTERVAL_MS = 60 * 1000;
let lastEventStatusSyncAt = 0;

function syncCompletedEventsIfDue() {
  const nowMs = Date.now();
  if (nowMs - lastEventStatusSyncAt < EVENT_STATUS_SYNC_INTERVAL_MS) {
    return;
  }

  lastEventStatusSyncAt = nowMs;
  const now = new Date();

  Event.updateMany(
    {
      status: "published",
      endDate: { $lt: now },
    },
    {
      $set: {
        status: "completed",
      },
    }
  ).catch(() => {
    // Ignore sync errors so read requests remain responsive.
  });
}

const createEvent = async (req, res) => {
  try {
    const event = new Event(req.body);
    const savedEvent = await event.save();
    res.status(201).json({ message: "Event created successfully", data: savedEvent });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const getEvents = async (req, res) => {
  try {
    const {
      category,
      status,
      statuses,
      submittedBy,
      city,
      search,
      page = 1,
      limit = 10,
      sortBy = "startDate",
      order = "asc",
    } = req.query;

    syncCompletedEventsIfDue();
    const now = new Date();

    const query = {};
    let statusList = [];

    if (category) query.category = category;
    if (status) query.status = status;
    if (statuses) {
      statusList = String(statuses)
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

      if (statusList.length > 0) {
        query.status = { $in: statusList };
      }
    }
    if (submittedBy) query.submittedBy = submittedBy;
    if (city) query["location.city"] = city;

    const andConditions = [];

    if (status === "published") {
      andConditions.push({ endDate: { $gte: now } });
    }

    if (statusList.length > 0 && statusList.includes("published")) {
      if (statusList.length === 1) {
        andConditions.push({ endDate: { $gte: now } });
      } else {
        andConditions.push({
          $or: [
            { status: { $ne: "published" } },
            { endDate: { $gte: now } },
          ],
        });
      }
    }

    if (search) {
      andConditions.push({
        $or: [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { organizerName: { $regex: search, $options: "i" } },
        ],
      });
    }

    if (andConditions.length > 0) {
      query.$and = andConditions;
    }

    const pageNumber = Math.max(1, Number(page) || 1);
    const limitNumber = Math.min(100, Math.max(1, Number(limit) || 10));
    const skip = (pageNumber - 1) * limitNumber;
    const sortOrder = order === "desc" ? -1 : 1;

    const [events, total] = await Promise.all([
      Event.find(query)
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(limitNumber)
        .lean(),
      Event.countDocuments(query),
    ]);

    res.json({
      data: events,
      pagination: {
        total,
        page: pageNumber,
        limit: limitNumber,
        totalPages: Math.ceil(total / limitNumber),
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getEventById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid event id" });
    }

    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    res.json({ data: event });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateEvent = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid event id" });
    }

    const updated = await Event.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: "Event not found" });
    }

    res.json({ message: "Event updated successfully", data: updated });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const deleteEvent = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid event id" });
    }

    const deleted = await Event.findByIdAndDelete(req.params.id);

    if (!deleted) {
      return res.status(404).json({ message: "Event not found" });
    }

    res.json({ message: "Event deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export default {
  createEvent,
  getEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};