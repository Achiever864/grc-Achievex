// const db = require("../config/database");
const emailService = require("../services/emailService");
const prisma = require("../db.js")

class AdminController {
  // ============================================
  // DASHBOARD STATS
  // ============================================
  async getDashboardStats(req, res) {
  try {
    const [donations, subscribers, events, partners, recentDonations] = await Promise.all([
      prisma.donations.aggregate({
        where: { payment_status: "success" },
        _count: true,
        _sum: { amount: true },
      }),
      prisma.newsletter_subscribers.count({ where: { status: "active" } }),
      prisma.events.count({ where: { status: "upcoming", start_date: { gte: new Date() } } }),
      prisma.partners.count({ where: { is_active: true } }),
      prisma.donations.findMany({
        select: {
          reference: true,
          donor_name: true,
          amount: true,
          payment_method: true,
          created_at: true,
          payment_status: true,
        },
        orderBy: { created_at: "desc" },
        take: 5,
      }),
    ]);

    res.json({
      success: true,
      stats: {
        donations: { count: donations._count, total: Number(donations._sum.amount ?? 0) },
        subscribers: { count: subscribers },
        events: { count: events },
        partners: { count: partners },
      },
      recentDonations,
    });
  } catch (error) {
    console.error("Dashboard stats error:", error);
    res.status(500).json({ success: false, message: "Failed to load dashboard statistics" });
  }
}

async getEvents(req, res) {
  try {
    const data = await prisma.events.findMany({ orderBy: { start_date: "desc" } });
    res.json({ success: true, data });
  } catch (error) {
    console.error("Get events error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch events" });
  }
}

async createEvent(req, res) {
  try {
    const { title, description, event_type, start_date, end_date, location, is_virtual, max_participants, status } = req.body;

    if (!title || !event_type || !start_date) {
      return res.status(400).json({ success: false, message: "Title, event type, and start date are required" });
    }

    const data = await prisma.events.create({
      data: {
        title,
        description,
        event_type,
        start_date: new Date(start_date),
        end_date: end_date ? new Date(end_date) : null,
        location: location || null,
        is_virtual: is_virtual || false,
        max_participants: max_participants ? Number(max_participants) : null,
        status: status || "upcoming",
      },
    });
    res.status(201).json({ success: true, message: "Event created successfully", data });
  } catch (error) {
    console.error("Create event error:", error);
    res.status(500).json({ success: false, message: "Failed to create event" });
  }
}

async updateEvent(req, res) {
  try {
    const { id } = req.params;
    const { title, description, event_type, start_date, end_date, location, is_virtual, max_participants, status } = req.body;

    if (!title || !event_type || !start_date) {
      return res.status(400).json({ success: false, message: "Title, event type, and start date are required" });
    }

    const data = await prisma.events.update({
      where: { id: Number(id) },
      data: {
        title,
        description,
        event_type,
        start_date: new Date(start_date),
        end_date: end_date ? new Date(end_date) : null,
        location: location || null,
        is_virtual: is_virtual || false,
        max_participants: max_participants ? Number(max_participants) : null,
        status,
        updated_at: new Date(),
      },
    });
    res.json({ success: true, message: "Event updated successfully", data });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ success: false, message: "Event not found" });
    }
    console.error("Update event error:", error);
    res.status(500).json({ success: false, message: "Failed to update event" });
  }
}

async deleteEvent(req, res) {
  try {
    const data = await prisma.events.delete({ where: { id: Number(req.params.id) } });
    res.json({ success: true, message: "Event deleted successfully", data });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ success: false, message: "Event not found" });
    }
    console.error("Delete event error:", error);
    res.status(500).json({ success: false, message: "Failed to delete event" });
  }
}

  // ============================================
  // PARTNERS CRUD
  // ============================================
  async getPartners(req, res) {
  try {
    const data = await prisma.partners.findMany({ orderBy: { created_at: "desc" } });
    res.json({ success: true, data });
  } catch (error) {
    console.error("Get partners error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch partners" });
  }
}

async createPartner(req, res) {
  try {
    const { name, full_name, type, description, logo_url, website_url, contact_email, contact_phone, partnership_since, partnership_focus, is_active } = req.body;

    if (!name || !type) {
      return res.status(400).json({ success: false, message: "Name and partner type are required" });
    }

    const data = await prisma.partners.create({
      data: {
        name,
        full_name: full_name || null,
        type,
        description: description || null,
        logo_url: logo_url || null,
        website_url: website_url || null,
        contact_email: contact_email || null,
        contact_phone: contact_phone || null,
        partnership_since: partnership_since ? new Date(partnership_since) : null,
        partnership_focus: partnership_focus || null,
        is_active: is_active !== undefined ? is_active : true,
      },
    });
    res.status(201).json({ success: true, message: "Partner added successfully", data });
  } catch (error) {
    console.error("Create partner error:", error);
    res.status(500).json({ success: false, message: "Failed to add partner" });
  }
}

async updatePartner(req, res) {
  try {
    const { id } = req.params;
    const { name, full_name, type, description, logo_url, website_url, contact_email, contact_phone, partnership_since, partnership_focus, is_active } = req.body;

    if (!name || !type) {
      return res.status(400).json({ success: false, message: "Name and partner type are required" });
    }

    const data = await prisma.partners.update({
      where: { id: Number(id) },
      data: {
        name,
        full_name: full_name || null,
        type,
        description: description || null,
        logo_url: logo_url || null,
        website_url: website_url || null,
        contact_email: contact_email || null,
        contact_phone: contact_phone || null,
        partnership_since: partnership_since ? new Date(partnership_since) : null,
        partnership_focus: partnership_focus || null,
        is_active: is_active !== undefined ? is_active : true,
        updated_at: new Date(),
      },
    });
    res.json({ success: true, message: "Partner updated successfully", data });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ success: false, message: "Partner not found" });
    }
    console.error("Update partner error:", error);
    res.status(500).json({ success: false, message: "Failed to update partner" });
  }
}

async deletePartner(req, res) {
  try {
    const data = await prisma.partners.delete({ where: { id: Number(req.params.id) } });
    res.json({ success: true, message: "Partner deleted successfully", data });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ success: false, message: "Partner not found" });
    }
    console.error("Delete partner error:", error);
    res.status(500).json({ success: false, message: "Failed to delete partner" });
  }
}

  // ============================================
  // BOARD MEMBERS CRUD
  // ============================================
  async getBoardMembers(req, res) {
  try {
    const data = await prisma.board_members.findMany({
      orderBy: [{ display_order: "asc" }, { name: "asc" }],
    });
    res.json({ success: true, data });
  } catch (error) {
    console.error("Get board members error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch board members" });
  }
}

async createBoardMember(req, res) {
  try {
    const { name, role, bio, affiliation, image_url, expertise, email, linkedin_url, twitter_url, display_order, is_active } = req.body;

    if (!name || !role) {
      return res.status(400).json({ success: false, message: "Name and role are required" });
    }

    const data = await prisma.board_members.create({
      data: {
        name,
        role,
        bio: bio || null,
        affiliation: affiliation || null,
        image_url: image_url || null,
        expertise: expertise || [],
        email: email || null,
        linkedin_url: linkedin_url || null,
        twitter_url: twitter_url || null,
        display_order: Number(display_order) || 0,
        is_active: is_active !== undefined ? is_active : true,
      },
    });
    res.status(201).json({ success: true, message: "Board member created successfully", data });
  } catch (error) {
    console.error("Create board member error:", error);
    res.status(500).json({ success: false, message: "Failed to add board member" });
  }
}

async updateBoardMember(req, res) {
  try {
    const { id } = req.params;
    const { name, role, bio, affiliation, image_url, expertise, email, linkedin_url, twitter_url, display_order, is_active } = req.body;

    if (!name || !role) {
      return res.status(400).json({ success: false, message: "Name and role are required" });
    }

    const data = await prisma.board_members.update({
      where: { id: Number(id) },
      data: {
        name,
        role,
        bio: bio || null,
        affiliation: affiliation || null,
        image_url: image_url || null,
        expertise: expertise || [],
        email: email || null,
        linkedin_url: linkedin_url || null,
        twitter_url: twitter_url || null,
        display_order: Number(display_order) || 0,
        is_active: is_active !== undefined ? is_active : true,
        updated_at: new Date(),
      },
    });
    res.json({ success: true, message: "Board member updated successfully", data });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ success: false, message: "Board member not found" });
    }
    console.error("Update board member error:", error);
    res.status(500).json({ success: false, message: "Failed to update board member" });
  }
}

async deleteBoardMember(req, res) {
  try {
    const data = await prisma.board_members.delete({ where: { id: Number(req.params.id) } });
    res.json({ success: true, message: "Board member deleted successfully", data });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ success: false, message: "Board member not found" });
    }
    console.error("Delete board member error:", error);
    res.status(500).json({ success: false, message: "Failed to delete board member" });
  }
}


  // ============================================
  // DONATIONS & SUBSCRIBERS
  // ============================================
  async getDonations(req, res) {
  try {
    const data = await prisma.donations.findMany({ orderBy: { created_at: "desc" } });
    res.json({ success: true, data });
  } catch (error) {
    console.error("Get donations error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch donations" });
  }
}

async getSubscribers(req, res) {
  try {
    const data = await prisma.newsletter_subscribers.findMany({ orderBy: { subscribed_at: "desc" } });
    res.json({ success: true, data });
  } catch (error) {
    console.error("Get subscribers error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch subscribers" });
  }
}
  async sendCampaign(req, res) {
    try {
      const { subject, htmlContent } = req.body;

      if (!subject || !htmlContent) {
        return res.status(400).json({ success: false, message: "Subject and htmlContent are required" });
      }

      const result = await emailService.sendNewsletterCampaign(subject, htmlContent);
      res.json({
        success: true,
        message: `Newsletter campaign dispatched successfully to ${result.sent}/${result.total} subscribers!`,
        result
      });
    } catch (error) {
      console.error("Send campaign error:", error);
      res.status(500).json({ success: false, message: "Failed to dispatch email campaign: " + error.message });
    }
  }
  // ============================================
  // PODCASTS CRUD
  // ============================================
  async getPodcasts(req, res) {
  try {
    const data = await prisma.podcasts.findMany({
      orderBy: [{ date: "desc" }, { created_at: "desc" }],
    });
    res.json({ success: true, data });
  } catch (error) {
    console.error("Get podcasts error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch podcasts" });
  }
}

async createPodcast(req, res) {
  try {
    const { title, host, description, media_url, status, date, participants_count } = req.body;
    const data = await prisma.podcasts.create({
      data: {
        title,
        host,
        description,
        media_url,
        status: status || "published",
        date: date ? new Date(date) : new Date(),
        participants_count: Number(participants_count) || 0,
      },
    });
    res.status(201).json({ success: true, message: "Podcast created", data });
  } catch (error) {
    console.error("Create podcast error:", error);
    res.status(500).json({ success: false, message: "Failed to create podcast" });
  }
}

async updatePodcast(req, res) {
  try {
    const { id } = req.params;
    const { title, host, description, media_url, status, date, participants_count } = req.body;
    const data = await prisma.podcasts.update({
      where: { id: Number(id) },
      data: {
        title,
        host,
        description,
        media_url,
        status,
        date: date ? new Date(date) : null,
        participants_count: participants_count != null ? Number(participants_count) : null,
        updated_at: new Date(),
      },
    });
    res.json({ success: true, message: "Podcast updated", data });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ success: false, message: "Podcast not found" });
    }
    console.error("Update podcast error:", error);
    res.status(500).json({ success: false, message: "Failed to update podcast" });
  }
}

async deletePodcast(req, res) {
  try {
    await prisma.podcasts.deleteMany({ where: { id: Number(req.params.id) } });
    res.json({ success: true, message: "Podcast deleted" });
  } catch (error) {
    console.error("Delete podcast error:", error);
    res.status(500).json({ success: false, message: "Failed to delete podcast" });
  }
}

  // ============================================
  // COURSES CRUD
  // ============================================
  async getCourses(req, res) {
  try {
    const data = await prisma.courses.findMany({ orderBy: { created_at: "desc" } });
    res.json({ success: true, data });
  } catch (error) {
    console.error("Get courses error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch courses" });
  }
}

async createCourse(req, res) {
  try {
    const { title, description, instructor, duration, level, skills, status } = req.body;
    const data = await prisma.courses.create({
      data: {
        title,
        description,
        instructor,
        duration,
        level,
        skills: skills || [],
        status: status || "active",
      },
    });
    res.status(201).json({ success: true, message: "Course created", data });
  } catch (error) {
    console.error("Create course error:", error);
    res.status(500).json({ success: false, message: "Failed to create course" });
  }
}

async updateCourse(req, res) {
  try {
    const { id } = req.params;
    const { title, description, instructor, duration, level, skills, status } = req.body;
    const data = await prisma.courses.update({
      where: { id: Number(id) },
      data: {
        title,
        description,
        instructor,
        duration,
        level,
        skills: skills || [],
        status,
        updated_at: new Date(),
      },
    });
    res.json({ success: true, message: "Course updated", data });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ success: false, message: "Course not found" });
    }
    console.error("Update course error:", error);
    res.status(500).json({ success: false, message: "Failed to update course" });
  }
}

async deleteCourse(req, res) {
  try {
    await prisma.courses.deleteMany({ where: { id: Number(req.params.id) } });
    res.json({ success: true, message: "Course deleted" });
  } catch (error) {
    console.error("Delete course error:", error);
    res.status(500).json({ success: false, message: "Failed to delete course" });
  }
}
  // ============================================
  // PUBLICATIONS CRUD
  // ============================================
  async getPublications(req, res) {
  try {
    const data = await prisma.publications.findMany({ orderBy: { created_at: "desc" } });
    res.json({ success: true, data });
  } catch (error) {
    console.error("Get publications error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch publications" });
  }
}

async createPublication(req, res) {
  try {
    const { title, abstract, publication_type, journal_name, publication_date, doi, url } = req.body;

    if (!title || !publication_type) {
      return res.status(400).json({ success: false, message: "Title and publication type are required" });
    }

    const data = await prisma.publications.create({
      data: {
        title,
        abstract: abstract || null,
        publication_type,
        journal_name: journal_name || null,
        publication_date: publication_date ? new Date(publication_date) : null,
        doi: doi || null,
        url: url || null,
      },
    });
    res.status(201).json({ success: true, message: "Publication added successfully", data });
  } catch (error) {
    console.error("Create publication error:", error);
    res.status(500).json({ success: false, message: "Failed to add publication" });
  }
}

async updatePublication(req, res) {
  try {
    const { id } = req.params;
    const { title, abstract, publication_type, journal_name, publication_date, doi, url } = req.body;

    if (!title || !publication_type) {
      return res.status(400).json({ success: false, message: "Title and publication type are required" });
    }

    const data = await prisma.publications.update({
      where: { id: Number(id) },
      data: {
        title,
        abstract: abstract || null,
        publication_type,
        journal_name: journal_name || null,
        publication_date: publication_date ? new Date(publication_date) : null,
        doi: doi || null,
        url: url || null,
        updated_at: new Date(),
      },
    });
    res.json({ success: true, message: "Publication updated successfully", data });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ success: false, message: "Publication not found" });
    }
    console.error("Update publication error:", error);
    res.status(500).json({ success: false, message: "Failed to update publication" });
  }
}

async deletePublication(req, res) {
  try {
    const data = await prisma.publications.delete({ where: { id: Number(req.params.id) } });
    res.json({ success: true, message: "Publication deleted successfully", data });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ success: false, message: "Publication not found" });
    }
    console.error("Delete publication error:", error);
    res.status(500).json({ success: false, message: "Failed to delete publication" });
  }
}
  // ============================================
  // RESEARCH PROJECTS CRUD
  // ============================================
  async getResearchProjects(req, res) {
  try {
    const data = await prisma.research_projects.findMany({ orderBy: { created_at: "desc" } });
    res.json({ success: true, data });
  } catch (error) {
    console.error("Get research projects error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch research projects" });
  }
}

async createResearchProject(req, res) {
  try {
    const { title, description, lead_scholar_id, status, start_date, end_date, funding_amount } = req.body;

    if (!title) {
      return res.status(400).json({ success: false, message: "Title is required" });
    }

    const data = await prisma.research_projects.create({
      data: {
        title,
        description: description || null,
        lead_scholar_id: lead_scholar_id ? Number(lead_scholar_id) : null,
        status: status || "ongoing",
        start_date: start_date ? new Date(start_date) : null,
        end_date: end_date ? new Date(end_date) : null,
        funding_amount: funding_amount || null,
      },
    });
    res.status(201).json({ success: true, message: "Research project added successfully", data });
  } catch (error) {
    console.error("Create research project error:", error);
    res.status(500).json({ success: false, message: "Failed to add research project" });
  }
}

async updateResearchProject(req, res) {
  try {
    const { id } = req.params;
    const { title, description, lead_scholar_id, status, start_date, end_date, funding_amount } = req.body;

    if (!title) {
      return res.status(400).json({ success: false, message: "Title is required" });
    }

    const data = await prisma.research_projects.update({
      where: { id: Number(id) },
      data: {
        title,
        description: description || null,
        lead_scholar_id: lead_scholar_id ? Number(lead_scholar_id) : null,
        status: status || "ongoing",
        start_date: start_date ? new Date(start_date) : null,
        end_date: end_date ? new Date(end_date) : null,
        funding_amount: funding_amount || null,
        updated_at: new Date(),
      },
    });
    res.json({ success: true, message: "Research project updated successfully", data });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ success: false, message: "Research project not found" });
    }
    console.error("Update research project error:", error);
    res.status(500).json({ success: false, message: "Failed to update research project" });
  }
}

async deleteResearchProject(req, res) {
  try {
    const data = await prisma.research_projects.delete({ where: { id: Number(req.params.id) } });
    res.json({ success: true, message: "Research project deleted successfully", data });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ success: false, message: "Research project not found" });
    }
    console.error("Delete research project error:", error);
    res.status(500).json({ success: false, message: "Failed to delete research project" });
  }
}
  // ============================================
  // SCHOLARS CRUD
  // ============================================
  async getScholars(req, res) {
  try {
    const data = await prisma.scholars.findMany({ orderBy: { created_at: "desc" } });
    res.json({ success: true, data });
  } catch (error) {
    console.error("Get scholars error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch scholars" });
  }
}

async createScholar(req, res) {
  try {
    const { first_name, last_name, institution, degree_level, field_of_study, country, phone, bio, profile_image_url, research_interests, linkedin_url, twitter_url, website_url, status } = req.body;

    if (!first_name || !last_name) {
      return res.status(400).json({ success: false, message: "First name and last name are required" });
    }

    const data = await prisma.scholars.create({
      data: {
        first_name,
        last_name,
        institution: institution || null,
        degree_level: degree_level || null,
        field_of_study: field_of_study || null,
        country: country || null,
        phone: phone || null,
        bio: bio || null,
        profile_image_url: profile_image_url || null,
        research_interests: research_interests || [],
        linkedin_url: linkedin_url || null,
        twitter_url: twitter_url || null,
        website_url: website_url || null,
        status: status || "active",
      },
    });
    res.status(201).json({ success: true, message: "Scholar added successfully", data });
  } catch (error) {
    console.error("Create scholar error:", error);
    res.status(500).json({ success: false, message: "Failed to add scholar" });
  }
}

async updateScholar(req, res) {
  try {
    const { id } = req.params;
    const { first_name, last_name, institution, degree_level, field_of_study, country, phone, bio, profile_image_url, research_interests, linkedin_url, twitter_url, website_url, status } = req.body;

    if (!first_name || !last_name) {
      return res.status(400).json({ success: false, message: "First name and last name are required" });
    }

    const data = await prisma.scholars.update({
      where: { id: Number(id) },
      data: {
        first_name,
        last_name,
        institution: institution || null,
        degree_level: degree_level || null,
        field_of_study: field_of_study || null,
        country: country || null,
        phone: phone || null,
        bio: bio || null,
        profile_image_url: profile_image_url || null,
        research_interests: research_interests || [],
        linkedin_url: linkedin_url || null,
        twitter_url: twitter_url || null,
        website_url: website_url || null,
        status: status || "active",
        updated_at: new Date(),
      },
    });
    res.json({ success: true, message: "Scholar updated successfully", data });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ success: false, message: "Scholar not found" });
    }
    console.error("Update scholar error:", error);
    res.status(500).json({ success: false, message: "Failed to update scholar" });
  }
}

async deleteScholar(req, res) {
  try {
    const data = await prisma.scholars.delete({ where: { id: Number(req.params.id) } });
    res.json({ success: true, message: "Scholar deleted successfully", data });
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ success: false, message: "Scholar not found" });
    }
    console.error("Delete scholar error:", error);
    res.status(500).json({ success: false, message: "Failed to delete scholar" });
  }
}

async getApplications(req, res) {
    try {
      const applications = await prisma.membership_applications.findMany({
        orderBy: {
          created_at: "desc"
        }
      });

      return res.status(200).json({
        success: true,
        count: applications.length,
        data: applications
      });

    } catch (error) {
      console.error("Get Membership Applications:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to retrieve membership applications."
      });
    }
  }

  async deleteApplication(req, res) {
    try {
      const data = await prisma.membership_applications.delete({
        where: { id: Number(req.params.id) },
      });
      res.json({ success: true, message: "Application deleted successfully", data });
    } catch (error) {
      if (error.code === "P2025") {
        return res.status(404).json({ success: false, message: "Application not found" });
      }
      console.error("Delete application error:", error);
      res.status(500).json({ success: false, message: "Failed to delete application" });
    }
  }
}

module.exports = new AdminController();
