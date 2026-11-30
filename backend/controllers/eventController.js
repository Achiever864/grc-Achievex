const prisma = require("../db.js");

class EventController {
  async getPublicEvents(req, res) {
    try {
      const { status, type, limit } = req.query;
      const data = await prisma.events.findMany({
        where: {
          ...(status && { status }),
          ...(type && { event_type: type }),
        },
        orderBy: { start_date: "desc" },
        ...(limit && { take: parseInt(limit, 10) }),
      });
      res.json({ success: true, data });
    } catch (error) {
      console.error("Get public events error:", error);
      res.status(500).json({ success: false, message: "Failed to fetch events" });
    }
  }

  async getEventById(req, res) {
    try {
      const { id } = req.params;
      const data = await prisma.events.findUnique({ where: { id: Number(id) } });

      if (!data) {
        return res.status(404).json({ success: false, message: "Event not found" });
      }

      res.json({ success: true, data });
    } catch (error) {
      console.error("Get single event error:", error);
      res.status(500).json({ success: false, message: "Failed to fetch event" });
    }
  }
}

module.exports = new EventController();