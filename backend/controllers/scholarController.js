const prisma = require("../db.js");

class ScholarController {
  async getPublicScholars(req, res) {
    try {
      const data = await prisma.scholars.findMany({
        where: { status: "active" },
        orderBy: [{ joined_date: "desc" }, { created_at: "desc" }],
      });
      res.json({ success: true, data });
    } catch (error) {
      console.error("Get public scholars error:", error);
      res.status(500).json({ success: false, message: "Failed to fetch scholars" });
    }
  }
}

module.exports = new ScholarController();