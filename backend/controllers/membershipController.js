const prisma = require("../db.js");

const VALID_TIERS = ["Free", "Member", "Plus", "FoundingMember", "Patron"];

class MembershipController {
  async submitApplication(req, res) {
    try {
      const {
        email,
        phone,
        title,
        full_name,
        institution,
        discipline,
        research_interests,
        current_research,
        orcid_id,
        membership_type,
        development_needs,
        collaboration_areas,
        heard_about,
        outreach_interests,
        subscription,
      } = req.body;

      if (!email || !full_name) {
        return res.status(400).json({
          success: false,
          message: "Email and full name are required.",
        });
      }

      if (!subscription || !VALID_TIERS.includes(subscription)) {
        return res.status(400).json({
          success: false,
          message: "Please select a membership tier.",
        });
      }

      const normalizedEmail = email.trim().toLowerCase();

      const existingApplication = await prisma.membership_applications.findUnique({
        where: { email: normalizedEmail },
      });

      if (existingApplication) {
        return res.status(409).json({
          success: false,
          message: "An application with this email already exists.",
        });
      }

      const application = await prisma.membership_applications.create({
        data: {
          email: normalizedEmail,
          phone,
          title,
          full_name: full_name.trim(),
          institution,
          discipline,
          research_interests,
          current_research,
          orcid_id,
          membership_type,
          development_needs,
          collaboration_areas,
          heard_about,
          outreach_interests,
          subscription,
          submitted_at: new Date(),
        },
      });

      return res.status(201).json({
        success: true,
        message: "Membership application submitted successfully.",
        data: application,
      });
    } catch (error) {
      if (error.code === "P2002") {
        return res.status(409).json({
          success: false,
          message: "An application with this email already exists.",
        });
      }

      console.error("Submit membership application error:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to submit membership application.",
      });
    }
  }

  async getApplicationById(req, res) {
    try {
      const application = await prisma.membership_applications.findUnique({
        where: { id: Number(req.params.id) },
      });

      if (!application) {
        return res.status(404).json({
          success: false,
          message: "Application not found.",
        });
      }

      return res.status(200).json({ success: true, data: application });
    } catch (error) {
      console.error("Get membership application error:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to retrieve application.",
      });
    }
  }
}

module.exports = new MembershipController();