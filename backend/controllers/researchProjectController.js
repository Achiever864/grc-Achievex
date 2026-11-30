const prisma = require("../db.js");

class ResearchProjectController {
  async getPublicResearchProjects(req, res) {
    try {
      const data = await prisma.research_projects.findMany({
        orderBy: { created_at: "desc" },
      });
      res.json({ success: true, data });
    } catch (error) {
      console.error("Get public research projects error:", error);
      res.status(500).json({ success: false, message: "Failed to fetch research projects" });
    }
  }
}

module.exports = new ResearchProjectController();