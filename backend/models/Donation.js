const prisma = require("../db.js");

class Donation {
  static async create({ reference, donorName, donorEmail, amount, paymentMethod = "paga", metadata = {} }) {
    return prisma.donations.create({
      data: {
        reference,
        donor_name: donorName,
        donor_email: donorEmail,
        amount,
        payment_method: paymentMethod,
        metadata,
      },
    });
  }

  static async findByReference(reference) {
    return prisma.donations.findUnique({ where: { reference } });
  }

  static async updateStatus(reference, status, transactionData = {}) {
    const existing = await prisma.donations.findUnique({ where: { reference } });
    if (!existing) return null;

    return prisma.donations.update({
      where: { reference },
      data: {
        payment_status: status,
        paga_reference: transactionData.pagaReference || null,
        paga_transaction_id: transactionData.transactionId || null,
        ...(status === "success" && { completed_at: new Date() }),
        metadata: { ...(existing.metadata || {}), ...transactionData },
        updated_at: new Date(),
      },
    });
  }

  static async getAll(limit = 50, offset = 0) {
    return prisma.donations.findMany({
      orderBy: { created_at: "desc" },
      take: limit,
      skip: offset,
    });
  }

  static async getByEmail(email) {
    return prisma.donations.findMany({
      where: { donor_email: email },
      orderBy: { created_at: "desc" },
    });
  }

  static async getStats() {
    const [all, ok] = await Promise.all([
      prisma.donations.aggregate({ _count: true, _sum: { amount: true } }),
      prisma.donations.aggregate({
        where: { payment_status: "success" },
        _count: true,
        _sum: { amount: true },
      }),
    ]);

    return {
      total_donations: all._count,
      total_amount: all._sum.amount,
      successful_donations: ok._count,
      total_received: ok._sum.amount ?? 0,
    };
  }
}

module.exports = Donation;