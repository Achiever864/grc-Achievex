const prisma = require("../db.js");

class Subscriber {
  static async create(email, firstName = null, lastName = null, source = "website") {
    return prisma.newsletter_subscribers.create({
      data: {
        email,
        first_name: firstName,
        last_name: lastName,
        subscription_source: source,
      },
    });
  }

  static async findByEmail(email) {
    return prisma.newsletter_subscribers.findUnique({ where: { email } });
  }

  static async updateStatus(email, status) {
    return prisma.newsletter_subscribers.update({
      where: { email },
      data: {
        status,
        ...(status === "unsubscribed" && { unsubscribed_at: new Date() }),
        updated_at: new Date(),
      },
    });
  }

  static async updateBrevoContactId(email, brevoContactId) {
    return prisma.newsletter_subscribers.update({
      where: { email },
      data: {
        brevo_contact_id: String(brevoContactId),
        updated_at: new Date(),
      },
    });
  }

  static async getAllActive() {
    return prisma.newsletter_subscribers.findMany({
      where: { status: "active" },
      orderBy: { subscribed_at: "desc" },
    });
  }

  static async getCountByStatus() {
    const groups = await prisma.newsletter_subscribers.groupBy({
      by: ["status"],
      _count: { _all: true },
    });
    return groups.map((g) => ({ status: g.status, count: String(g._count._all) }));
  }

  static async logActivity(subscriberId, campaignId, eventType, eventData = {}) {
    return prisma.email_activity_log.create({
      data: {
        subscriber_id: subscriberId,
        campaign_id: campaignId,
        event_type: eventType,
        event_data: eventData,
      },
    });
  }
}

module.exports = Subscriber;