const pagaService = require("../services/pagaService");
const emailService = require("../services/emailService");
const prisma = require("../db.js");

class DonationController {
  // Initialize Paga payment
  async initializePaga(req, res) {
    try {
      const { amount, email, phoneNumber, donorName } = req.body;

      // Validate input
      if (!amount || !email) {
        return res.status(400).json({
          success: false,
          message: "Amount and email are required",
        });
      }

      if (!phoneNumber) {
        return res.status(400).json({
          success: false,
          message: "Phone number is required for Paga payments",
        });
      }

      // Generate unique reference
      const reference = `GRC-${Date.now()}`;

      console.log("Initializing Paga payment:", {
        amount,
        email,
        phoneNumber,
        reference,
      });

      // Initialize payment with Paga first
      const result = await pagaService.initializePayment({
        amount,
        email,
        phoneNumber,
        reference,
        donorName,
      });

      // Save pending donation to DB
      await prisma.donations.create({
        data: {
          reference,
          donor_name: donorName || "Anonymous",
          donor_email: email,
          amount,
          currency: "NGN",
          payment_method: "paga",
          payment_status: "pending",
          metadata: { phoneNumber },
        },
      });

      console.log(`💾 Donation ${reference} saved to DB as pending`);

      // Return payment instructions (ONE response only)
      res.json({
        success: true,
        message: "Payment initialized successfully",
        data: {
          reference,
          amount,
          accountNumber: result.data?.accountNumber,
          merchantPublicId: result.data?.merchantPublicId,
          paymentUrl: result.data?.paymentUrl || result.paymentUrl || result.data?.redirectUrl,
          instructions: {
            step1: "Open your Paga app or dial *242#",
            step2: 'Select "Send Money"',
            step3: `Send ₦${amount.toLocaleString()} to: ${result.data?.accountNumber || "Graduate Research Clinic"}`,
            step4: `Use reference: ${reference}`,
          },
        },
      });
    } catch (error) {
      console.error("Initialize Paga payment error:", error);
      res.status(500).json({
        success: false,
        message: error.message || "Failed to initialize payment",
      });
    }
  }

  // Verify Paga payment
  async verifyPayment(req, res) {
    try {
      const { reference } = req.params;

      if (!reference) {
        return res.status(400).json({
          success: false,
          message: "Reference is required",
        });
      }

      console.log("Verifying payment:", reference);

      // Just check the DB — webhook already updated it
      const donation = await prisma.donations.findUnique({
        where: { reference },
      });

      if (!donation) {
        return res.status(404).json({
          success: false,
          message: "Donation record not found",
        });
      }

      if (donation.payment_status === "success") {
        // Send thank you email if not sent already
        try {
          const receiptCheck = await prisma.donation_receipts.findFirst({
            where: { donation_id: donation.id },
          });

          if (!receiptCheck) {
            await emailService.sendDonationReceipt(
              donation.donor_email,
              donation.donor_name,
              donation.amount.toFixed(2),
              donation.reference
            );
            // Record that receipt was sent
            await prisma.donation_receipts.create({
              data: {
                donation_id: donation.id,
                receipt_number: `REC-${donation.reference}`,
                sent_at: new Date(),
              },
            });
            console.log(`✉️ Donation receipt sent and recorded for ${donation.reference}`);
          }
        } catch (emailError) {
          console.error("❌ Failed to send donation receipt email:", emailError.message);
        }

        return res.json({
          success: true,
          message: "Payment verified successfully",
          isPaid: true,
          data: {
            reference: donation.reference,
            amount: donation.amount.toFixed(2),
            donorName: donation.donor_name,
            email: donation.donor_email,
            paidAt: donation.completed_at,
          },
        });
      } else {
        return res.json({
          success: false,
          message: "Payment not completed yet",
          isPaid: false,
          status: donation.payment_status, // pending, failed, cancelled
        });
      }
    } catch (error) {
      console.error("Verify payment error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to verify payment",
        error: process.env.NODE_ENV === "development" ? error.message : undefined,
      });
    }
  }

  // Record bank transfer donation
  async recordBankTransfer(req, res) {
    try {
      const { amount, email, donorName, reference } = req.body;

      if (!amount || !email || !reference) {
        return res.status(400).json({
          success: false,
          message: "Amount, email, and reference are required",
        });
      }

      // Save bank transfer to DB as pending
      await prisma.donations.create({
        data: {
          reference,
          donor_name: donorName || "Anonymous",
          donor_email: email,
          amount,
          currency: "NGN",
          payment_method: "bank_transfer",
          payment_status: "pending",
        },
      });

      // TODO: Send admin notification
      // await emailService.sendBankTransferNotification({ amount, email, donorName, reference });

      res.json({
        success: true,
        message: "Bank transfer recorded. We will confirm and send you a receipt.",
        data: { reference },
      });
    } catch (error) {
      console.error("Record bank transfer error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to record bank transfer",
        error: process.env.NODE_ENV === "development" ? error.message : undefined,
      });
    }
  }

  // Get donation by reference
  async getDonation(req, res) {
    try {
      const { reference } = req.params;

      const donation = await prisma.donations.findUnique({
        where: { reference },
      });

      if (!donation) {
        return res.status(404).json({
          success: false,
          message: "Donation not found",
        });
      }

      res.json({
        success: true,
        data: donation,
      });
    } catch (error) {
      console.error("Get donation error:", error);
      res.status(500).json({
        success: false,
        message: "Failed to get donation",
      });
    }
  }
}

module.exports = new DonationController();