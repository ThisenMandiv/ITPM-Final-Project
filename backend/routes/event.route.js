import express from 'express';
import eventController from '../controllers/eventController.js';
const router = express.Router();

// Create a new event
router.post('/', eventController.createEvent);

// Get all events (with optional filters)
router.get('/', eventController.getEvents);

// Get a single event by ID
router.get('/:id', eventController.getEventById);

// Update an event by ID
router.put('/:id', eventController.updateEvent);

// Delete an event by ID
router.delete('/:id', eventController.deleteEvent);

export default router;
