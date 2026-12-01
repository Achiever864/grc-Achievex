const prisma = require("../db.js");

class PartnerController {
  async getPublicPartners(req, res) {
    try {
      const data = await prisma.partners.findMany({
        where: { is_active: true },
        orderBy: { name: "asc" },
      });
      res.json({ success: true, data });
    } catch (error) {
      console.error("Get public partners error:", error);
      res.status(500).json({ success: false, message: "Failed to fetch partners" });
    }
  }
}

module.exports = new PartnerController();