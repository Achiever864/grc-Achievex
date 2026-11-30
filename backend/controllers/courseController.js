const prisma = require("../db.js");

class CourseController {
  async getPublicCourses(req, res) {
    try {
      const { limit } = req.query;
      const data = await prisma.courses.findMany({
        where: { status: "active" },
        orderBy: { created_at: "desc" },
        ...(limit && { take: parseInt(limit, 10) }),
      });
      res.json({ success: true, data });
    } catch (error) {
      console.error("Get public courses error:", error);
      res.status(500).json({ success: false, message: "Failed to fetch courses" });
    }
  }

  async getCourseById(req, res) {
    try {
      const { id } = req.params;
      const data = await prisma.courses.findFirst({
        where: { id: Number(id), status: "active" },
      });

      if (!data) {
        return res.status(404).json({ success: false, message: "Course not found" });
      }

      res.json({ success: true, data });
    } catch (error) {
      console.error("Get single course error:", error);
      res.status(500).json({ success: false, message: "Failed to fetch course" });
    }
  }
}

module.exports = new CourseController();