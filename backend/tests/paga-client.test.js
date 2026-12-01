const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const axios = require("axios");

const pagaClient = require("../paga");
const pagaService = require("../services/pagaService");

test("=== Paga Direct Client & Service Unit Tests ===", async (t) => {
  const originalAxiosPost = axios.post;
  const originalEnv = {
    PAGA_BASE_URL: process.env.PAGA_BASE_URL,
    PAGA_PRINCIPAL: process.env.PAGA_PRINCIPAL,
    PAGA_CREDENTIALS: process.env.PAGA_CREDENTIALS,
    PAGA_HMAC_KEY: process.env.PAGA_HMAC_KEY,
  };

  t.afterEach(() => {
    axios.post = originalAxiosPost;
    process.env.PAGA_BASE_URL = originalEnv.PAGA_BASE_URL;
    process.env.PAGA_PRINCIPAL = originalEnv.PAGA_PRINCIPAL;
    process.env.PAGA_CREDENTIALS = originalEnv.PAGA_CREDENTIALS;
    process.env.PAGA_HMAC_KEY = originalEnv.PAGA_HMAC_KEY;
  });

  await t.test("1. Uses PAGA_BASE_URL directly and computes Basic Auth + SHA-512 hash", async () => {
    process.env.PAGA_BASE_URL = "https://beta-collect.paga.com/";
    process.env.PAGA_PRINCIPAL = "test-principal";
    process.env.PAGA_CREDENTIALS = "test-secret";
    process.env.PAGA_HMAC_KEY = "test-hmac-key";

    let capturedUrl = null;
    let capturedBody = null;
    let capturedConfig = null;

    axios.post = async (url, body, config) => {
      capturedUrl = url;
      capturedBody = body;
      capturedConfig = config;
      return {
        data: {
          referenceNumber: "GRC-123",
          statusCode: "0",
          statusMessage: "success",
          paymentMethods: [
            {
              name: "BANK_TRANSFER",
              properties: { AccountNumber: "9988776655" },
            },
          ],
        },
      };
    };

    const result = await pagaService.initializePayment({
      amount: 5000,
      email: "donor@example.com",
      phoneNumber: "08012345678",
      reference: "GRC-123",
      donorName: "Ada Lovelace",
    });

    assert.strictEqual(capturedUrl, "https://beta-collect.paga.com/paymentRequest");
    assert.strictEqual(capturedBody.referenceNumber, "GRC-123");
    assert.strictEqual(capturedBody.amount, 5000);
    assert.strictEqual(capturedBody.currency, "NGN");

    const expectedAuth =
      "Basic " + Buffer.from("test-principal:test-secret").toString("base64");
    const expectedHashInput = "GRC-1235000NGN08012345678donor@example.comtest-hmac-key";
    const expectedHash = crypto
      .createHash("sha512")
      .update(expectedHashInput, "utf-8")
      .digest("hex");

    assert.strictEqual(capturedConfig.headers.Authorization, expectedAuth);
    assert.strictEqual(capturedConfig.headers.hash, expectedHash);
    assert.strictEqual(result.success, true);
    assert.strictEqual(result.data.accountNumber, "9988776655");
  });

  await t.test("2. Throws clear error when PAGA_BASE_URL is empty", async () => {
    process.env.PAGA_BASE_URL = "";

    await assert.rejects(
      () =>
        pagaClient.paymentRequest({
          referenceNumber: "GRC-ERR",
          amount: 1000,
          payer: { name: "Test", email: "a@b.com" },
          payee: { name: "GRC" },
        }),
      /PAGA_BASE_URL is not configured/
    );
  });

  await t.test("3. Supports paymentStatus against PAGA_BASE_URL/status", async () => {
    process.env.PAGA_BASE_URL = "https://beta-collect.paga.com";
    process.env.PAGA_PRINCIPAL = "p";
    process.env.PAGA_CREDENTIALS = "c";
    process.env.PAGA_HMAC_KEY = "k";

    let capturedUrl = null;
    let capturedHash = null;
    axios.post = async (url, body, config) => {
      capturedUrl = url;
      capturedHash = config.headers.hash;
      return { data: { referenceNumber: "GRC-999", statusCode: "0" } };
    };

    const res = await pagaClient.paymentStatus({ referenceNumber: "GRC-999" });
    assert.strictEqual(capturedUrl, "https://beta-collect.paga.com/status");
    assert.strictEqual(
      capturedHash,
      crypto.createHash("sha512").update("GRC-999k", "utf-8").digest("hex")
    );
    assert.strictEqual(res.statusCode, "0");
  });
});
