const prisma = require("../db.js");

class BoardMemberController {
  async getPublicBoardMembers(req, res) {
    try {
      const data = await prisma.board_members.findMany({
        where: { is_active: true },
        orderBy: [{ display_order: "asc" }, { name: "asc" }],
      });
      res.json({ success: true, data });
    } catch (error) {
      console.error("Get public board members error:", error);
      res.status(500).json({ success: false, message: "Failed to fetch board members" });
    }
  }
}

module.exports = new BoardMemberController();