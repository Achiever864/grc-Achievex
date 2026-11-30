const prisma = require("../db.js");

class PublicationController {
  async getPublicPublications(req, res) {
    try {
      const data = await prisma.publications.findMany({
        orderBy: [{ publication_date: "desc" }, { created_at: "desc" }],
      });
      res.json({ success: true, data });
    } catch (error) {
      console.error("Get public publications error:", error);
      res.status(500).json({ success: false, message: "Failed to fetch publications" });
    }
  }
}

module.exports = new PublicationController();