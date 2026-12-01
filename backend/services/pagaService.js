const pagaClient = require("../paga");

class PagaService {
  // Initialize payment request
  async initializePayment({ amount, email, phoneNumber, reference, donorName }) {
    try {
      const pagaBody = await pagaClient.paymentRequest({
        referenceNumber: reference,
        amount,
        currency: "NGN",
        payer: {
          email,
          name: donorName || "Anonymous",
          phoneNumber,
          bankId: null,
        },
        payee: {
          name: "The Graduate Research Clinic",
          accountNumber: process.env.PAGA_PAYEE_ACCOUNT || null,
          phoneNumber: null,
          bankId: null,
          bankAccountNumber: null,
          financialIdentificationNumber: null,
        },
        callBackUrl: (
          process.env.PAGA_CALLBACK_URL ||
          "https://graduateresearchclinic.org/webhook/paga"
        ).trim(),
        isSuppressMessages: false,
        payerCollectionFeeShare: 1.0,
        payeeCollectionFeeShare: 0.0,
        isAllowPartialPayments: false,
        paymentMethods: ["BANK_TRANSFER"],
        displayBankDetailToPayer: true,
      });

      console.log("Paga Response:", JSON.stringify(pagaBody, null, 2));

      const statusCode = String(
        pagaBody?.statusCode ?? pagaBody?.responseCode ?? ""
      );

      if (statusCode === "0") {
        const bankMethod = pagaBody?.paymentMethods?.find(
          (m) => m.name === "BANK_TRANSFER" || m.name === "AGENT_DEPOSIT"
        );
        const dynamicAccountNumber =
          bankMethod?.properties?.AccountNumber ||
          bankMethod?.properties?.accountNumber ||
          pagaBody?.accountNumber ||
          null;

        return {
          success: true,
          data: {
            ...pagaBody,
            accountNumber: dynamicAccountNumber,
          },
        };
      }

      const errMsg =
        pagaBody?.statusMessage ||
        pagaBody?.responseMessage ||
        "Payment initialization failed";
      console.error(
        `❌ Paga rejected request — statusCode: ${statusCode}, message: ${errMsg}`
      );
      throw new Error(`Paga error [${statusCode}]: ${errMsg}`);
    } catch (error) {
      console.error("Paga initialization error:", error.message);
      throw new Error(error.message || "Payment initialization failed");
    }
  }
}

module.exports = new PagaService();
