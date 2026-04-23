import mongoose from "mongoose";
import SportsItem from "../models/SportsItem.js";

export const createSportsItem = async (req, res) => {
  try {
    const item = new SportsItem(req.body);
    const saved = await item.save();
    res.status(201).json({ message: "Sports item created successfully", data: saved });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const getSportsItems = async (req, res) => {
  try {
    const {
      condition,
      status,
      statuses,
      submittedBy,
      search,
      includeImage = "true",
      page = 1,
      limit = 50,
      sortBy = "createdAt",
      order = "desc",
    } = req.query;

    const query = {};
    if (condition && condition !== "All") query.condition = condition;
    if (status) query.status = status;
    if (statuses) {
      const statusList = String(statuses)
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

      if (statusList.length > 0) {
        query.status = { $in: statusList };
      }
    }
    if (submittedBy) query.submittedBy = submittedBy;

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { seller: { $regex: search, $options: "i" } },
        { location: { $regex: search, $options: "i" } },
      ];
    }

    const pageNumber = Math.max(1, Number(page) || 1);
    const limitNumber = Math.min(12, Math.max(1, Number(limit) || 12));
    const skip = (pageNumber - 1) * limitNumber;
    const sortOrder = order === "asc" ? 1 : -1;

    let itemsQuery = SportsItem.find(query);
    if (String(includeImage).toLowerCase() === "false") {
      itemsQuery = itemsQuery.select("-image");
    }

    const [items, total] = await Promise.all([
      itemsQuery
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(limitNumber)
        .lean(),
      SportsItem.countDocuments(query),
    ]);

    res.json({
      data: items,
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

export const getSportsItemById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid sports item id" });
    }

    const item = await SportsItem.findById(req.params.id).lean();
    if (!item) {
      return res.status(404).json({ message: "Sports item not found" });
    }

    res.json({ data: item });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateSportsItem = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid sports item id" });
    }

    const updated = await SportsItem.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      return res.status(404).json({ message: "Sports item not found" });
    }

    res.json({ message: "Sports item updated successfully", data: updated });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteSportsItem = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid sports item id" });
    }

    const deleted = await SportsItem.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Sports item not found" });
    }

    res.json({ message: "Sports item deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
