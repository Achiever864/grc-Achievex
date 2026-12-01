require("dotenv").config();
const axios = require("axios");
const crypto = require("crypto");

/**
 * Direct HTTP client for the Paga Collect API using PAGA_BASE_URL from .env.
 */
class PagaClient {
  /**
   * Read and validate required Paga configuration from environment variables.
   */
  getConfig() {
    const baseUrl = (process.env.PAGA_BASE_URL || "").trim().replace(/\/+$/, "");
    const principal = (process.env.PAGA_PRINCIPAL || "").trim();
    const credentials = (process.env.PAGA_CREDENTIALS || "").trim();
    const hmacKey = (process.env.PAGA_HMAC_KEY || "").trim();

    if (!baseUrl) {
      throw new Error("PAGA_BASE_URL is not configured in .env");
    }
    if (!principal || !credentials || !hmacKey) {
      throw new Error(
        "PAGA_PRINCIPAL, PAGA_CREDENTIALS, and PAGA_HMAC_KEY must be configured in .env"
      );
    }

    return { baseUrl, principal, credentials, hmacKey };
  }

  /**
   * Remove null/undefined properties from an object before hashing or sending.
   */
  filterOptionalFields(obj) {
    return Object.keys(obj).reduce((acc, key) => {
      if (obj[key] != null) {
        acc[key] = obj[key];
      }
      return acc;
    }, {});
  }

  /**
   * Build Basic Auth and SHA-512 hash headers required by Paga Collect.
   */
  buildHeaders(hashParams, { principal, credentials, hmacKey }) {
    const basicAuth =
      "Basic " + Buffer.from(`${principal}:${credentials}`).toString("base64");
    const hash = crypto
      .createHash("sha512")
      .update(`${hashParams}${hmacKey}`, "utf-8")
      .digest("hex");

    return {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: basicAuth,
      hash,
    };
  }

  /**
   * Send a POST request to `${PAGA_BASE_URL}/${endpoint}`.
   */
  async post(endpoint, hashParams, payload) {
    const config = this.getConfig();
    const url = `${config.baseUrl}/${endpoint}`;
    const headers = this.buildHeaders(hashParams, config);

    try {
      const response = await axios.post(url, payload, {
        headers,
        timeout: 30000,
      });
      return response.data;
    } catch (error) {
      const data = error.response?.data;
      const status = error.response?.status;
      const remoteMessage =
        data?.statusMessage ||
        data?.responseMessage ||
        data?.errorMessage ||
        data?.message;

      if (remoteMessage) {
        throw new Error(
          `Paga error [${data?.statusCode ?? status ?? "HTTP"}]: ${remoteMessage}`
        );
      }
      throw new Error(error.message || "Paga API request failed");
    }
  }

  /**
   * Initialize a Paga Collect payment request (`POST /paymentRequest`).
   */
  async paymentRequest(data) {
    const {
      referenceNumber,
      amount,
      currency = "NGN",
      payer = {},
      payee = {},
      expiryDateTimeUTC = null,
      isSuppressMessages,
      payerCollectionFeeShare,
      payeeCollectionFeeShare,
      isAllowPartialPayments = null,
      callBackUrl,
      paymentMethods,
      displayBankDetailToPayer = null,
    } = data;

    const payerDetails = {
      email: payer.email || null,
      name: payer.name,
      bankId: payer.bankId || null,
      phoneNumber: payer.phoneNumber || null,
    };

    const payeeDetails = {
      bankAccountNumber: payee.bankAccountNumber || null,
      bankId: payee.bankId || null,
      name: payee.name,
      phoneNumber: payee.phoneNumber || null,
      accountNumber: payee.accountNumber || null,
      financialIdentificationNumber:
        payee.financialIdentificationNumber || null,
    };

    const requestData = this.filterOptionalFields({
      referenceNumber,
      amount,
      currency,
      payer: payerDetails,
      payee: payeeDetails,
      expiryDateTimeUTC,
      isSuppressMessages,
      payerCollectionFeeShare,
      payeeCollectionFeeShare,
      isAllowPartialPayments,
      callBackUrl,
      paymentMethods,
      displayBankDetailToPayer,
    });

    // Hash order must match Paga Collect's /paymentRequest specification
    const hashObj = this.filterOptionalFields({
      referenceNumber,
      amount,
      currency,
      payerPhoneNumber: payerDetails.phoneNumber,
      payerEmail: payerDetails.email,
      payeeAccountNumber: payeeDetails.accountNumber,
      payeePhoneNumber: payeeDetails.phoneNumber,
      payeeBankId: payeeDetails.bankId,
      payeeBankAccountNumber: payeeDetails.bankAccountNumber,
    });
    const hashParams = Object.values(hashObj).join("");

    return this.post("paymentRequest", hashParams, requestData);
  }

  /**
   * Query the status of a Paga Collect payment request (`POST /status`).
   */
  async paymentStatus({ referenceNumber }) {
    return this.post("status", referenceNumber, { referenceNumber });
  }
}

module.exports = new PagaClient();
