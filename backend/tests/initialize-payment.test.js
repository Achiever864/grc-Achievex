// backend/tests/initialize-payment.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
require("dotenv").config();

const donationRoutes = require("../routes/donations");
const DonationController = require("../controllers/donationController");
const pagaService = require("../services/pagaService");
const db = require("../config/database");

// Helper to create mock response object
function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
  };
}

// Extract the middleware stack registered for POST /initialize-paga
const initPagaRoute = donationRoutes.stack.find(
  (layer) => layer.route && layer.route.path === "/initialize-paga" && layer.route.methods.post
);
const routeMiddlewares = initPagaRoute ? initPagaRoute.route.stack.map((s) => s.handle) : [];

// Helper to execute route middleware pipeline
async function executeRoute(req, res) {
  for (const middleware of routeMiddlewares) {
    let nextCalled = false;
    await new Promise((resolve, reject) => {
      try {
        const result = middleware(req, res, (err) => {
          if (err) return reject(err);
          nextCalled = true;
          resolve();
        });
        // If middleware is an async handler returning a promise
        if (result && typeof result.then === "function") {
          result.then(() => resolve()).catch(reject);
        } else if (!nextCalled && res.statusCode >= 400) {
          // If response was sent with error status, stop chain
          resolve();
        }
      } catch (err) {
        reject(err);
      }
    });

    if (res.statusCode >= 400 || res.body !== null) {
      break;
    }
  }
}

test("=== Donation System: Initialize Payment Unit Tests ===", async (t) => {
  const createdTestReferences = [];
  const originalInitializePayment = pagaService.initializePayment;

  t.after(async () => {
    // Restore original method
    pagaService.initializePayment = originalInitializePayment;

    // Clean up any test records created in the database
    if (createdTestReferences.length > 0) {
      await db.query(
        "DELETE FROM donations WHERE reference = ANY($1::text[])",
        [createdTestReferences]
      );
    }
    await db.end();
  });

  await t.test("1. Validation: Rejects request if amount is less than ₦100", async () => {
    const req = {
      body: {
        amount: 50, // Less than 100
        email: "donor@example.com",
        donorName: "John Doe",
        phoneNumber: "08012345678",
      },
    };
    const res = createMockRes();

    await executeRoute(req, res);

    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual(res.body.success, false);
    assert.match(res.body.message, /Amount must be at least ₦100/i);
    assert.ok(Array.isArray(res.body.errors));
    assert.strictEqual(res.body.errors[0].field, "amount");
  });

  await t.test("2. Validation: Rejects request with invalid email format", async () => {
    const req = {
      body: {
        amount: 5000,
        email: "not-an-email",
        donorName: "John Doe",
        phoneNumber: "08012345678",
      },
    };
    const res = createMockRes();

    await executeRoute(req, res);

    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual(res.body.success, false);
    assert.match(res.body.message, /Please provide a valid email address/i);
  });

  await t.test("3. Validation: Rejects non-Nigerian phone number format", async () => {
    const req = {
      body: {
        amount: 5000,
        email: "donor@example.com",
        donorName: "John Doe",
        phoneNumber: "12345", // Invalid format
      },
    };
    const res = createMockRes();

    await executeRoute(req, res);

    assert.strictEqual(res.statusCode, 400);
    assert.strictEqual(res.body.success, false);
    assert.match(res.body.message, /Please provide a valid Nigerian phone number/i);
  });

  await t.test("4. Normalization: Automatically converts +234 phone number to 0 format", async () => {
    let capturedArgs = null;
    pagaService.initializePayment = async (args) => {
      capturedArgs = args;
      return {
        success: true,
        data: {
          statusCode: "0",
          statusMessage: "success",
          accountNumber: "2043971459",
          merchantPublicId: "test-id",
          paymentUrl: "https://paga.com/test",
        },
      };
    };

    const req = {
      body: {
        amount: 2500,
        email: "normalized@example.com",
        donorName: "Test Normalizer",
        phoneNumber: "+2348012345678", // Phone with country code
      },
    };
    const res = createMockRes();

    await executeRoute(req, res);

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.success, true);
    // Verified that express-validator sanitized +234 to 0
    assert.strictEqual(capturedArgs.phoneNumber, "08012345678");
    createdTestReferences.push(res.body.data.reference);
  });

  await t.test("5. Controller & Database: Successful initialization creates pending record in DB", async () => {
    let capturedArgs = null;
    pagaService.initializePayment = async (args) => {
      capturedArgs = args;
      return {
        success: true,
        data: {
          statusCode: "0",
          statusMessage: "success",
          accountNumber: "2043971459",
          merchantPublicId: "merchant-abc",
          paymentUrl: "https://paga.com/pay/123",
        },
      };
    };

    const req = {
      body: {
        amount: 10000,
        email: "chidi.okonkwo@example.com",
        donorName: "Chidi Okonkwo",
        phoneNumber: "08022223333",
      },
    };
    const res = createMockRes();

    await executeRoute(req, res);

    // Assert HTTP response
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.success, true);
    assert.strictEqual(res.body.message, "Payment initialized successfully");
    assert.ok(res.body.data.reference.startsWith("GRC-"));
    assert.strictEqual(res.body.data.amount, 10000);
    assert.strictEqual(res.body.data.accountNumber, "2043971459");
    assert.strictEqual(res.body.data.merchantPublicId, "merchant-abc");
    assert.strictEqual(res.body.data.paymentUrl, "https://paga.com/pay/123");
    assert.ok(res.body.data.instructions);

    const ref = res.body.data.reference;
    createdTestReferences.push(ref);

    // Verify DB entry
    const dbRes = await db.query("SELECT * FROM donations WHERE reference = $1", [ref]);
    assert.strictEqual(dbRes.rows.length, 1);
    const row = dbRes.rows[0];
    assert.strictEqual(row.donor_name, "Chidi Okonkwo");
    assert.strictEqual(row.donor_email, "chidi.okonkwo@example.com");
    assert.strictEqual(Number(row.amount), 10000);
    assert.strictEqual(row.currency, "NGN");
    assert.strictEqual(row.payment_method, "paga");
    assert.strictEqual(row.payment_status, "pending");
    assert.deepStrictEqual(row.metadata, { phoneNumber: "08022223333" });
  });

  await t.test("6. Error Handling: Returns 500 when Paga API rejects payment", async () => {
    pagaService.initializePayment = async () => {
      throw new Error("Paga error [401]: invalid username or password");
    };

    const req = {
      body: {
        amount: 5000,
        email: "errorcase@example.com",
        donorName: "Error Test",
        phoneNumber: "08011112222",
      },
    };
    const res = createMockRes();

    await executeRoute(req, res);

    assert.strictEqual(res.statusCode, 500);
    assert.strictEqual(res.body.success, false);
    assert.match(res.body.message, /invalid username or password/i);
  });
});
