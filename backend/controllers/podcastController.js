const prisma = require("../db.js");

class PodcastController {
  async getPublicPodcasts(req, res) {
    try {
      const { status, limit } = req.query;
      const data = await prisma.podcasts.findMany({
        where: status ? { status } : { status: { not: "archived" } },
        orderBy: [{ date: "desc" }, { created_at: "desc" }],
        ...(limit && { take: parseInt(limit, 10) }),
      });
      res.json({ success: true, data });
    } catch (error) {
      console.error("Get public podcasts error:", error);
      res.status(500).json({ success: false, message: "Failed to fetch podcasts" });
    }
  }

  async getPodcastById(req, res) {
    try {
      const { id } = req.params;
      const data = await prisma.podcasts.findUnique({ where: { id: Number(id) } });

      if (!data) {
        return res.status(404).json({ success: false, message: "Podcast not found" });
      }

      res.json({ success: true, data });
    } catch (error) {
      console.error("Get single podcast error:", error);
      res.status(500).json({ success: false, message: "Failed to fetch podcast" });
    }
  }
}

module.exports = new PodcastController();