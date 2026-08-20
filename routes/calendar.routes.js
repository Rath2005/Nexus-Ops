const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const calendarController = require('../controllers/calendar.controller');

router.use(protect);

router.route('/events')
  .get(calendarController.getEvents)
  .post(calendarController.createEvent);

router.route('/events/:id')
  .get(calendarController.getEvent)
  .put(calendarController.updateEvent)
  .delete(calendarController.deleteEvent);

router.put('/events/:id/rsvp', calendarController.rsvpEvent);

module.exports = router;
