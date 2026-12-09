import assert from "node:assert/strict";
import test from "node:test";
import {
  normalizeProspectEmail,
  normalizeProspectPhone,
  reviewProspectImportRows,
} from "../../.test-build/lib/prospecting/import-validation.js";

test("normalizes Indian mobile numbers without losing country code", () => {
  assert.equal(normalizeProspectPhone("98765 43210"), "+919876543210");
  assert.equal(normalizeProspectPhone("09876543210"), "+919876543210");
  assert.equal(normalizeProspectPhone("+91 98765-43210"), "+919876543210");
});

test("normalizes explicitly international phone numbers", () => {
  assert.equal(normalizeProspectPhone("+1 (415) 555-0132"), "+14155550132");
  assert.equal(normalizeProspectPhone("98765"), null);
  assert.equal(normalizeProspectPhone("1234567890"), null);
});

test("normalizes email addresses and rejects malformed values", () => {
  assert.equal(normalizeProspectEmail("  SALES@Example.COM "), "sales@example.com");
  assert.equal(normalizeProspectEmail("not-an-email"), null);
  assert.equal(normalizeProspectEmail(""), null);
});

test("requires source and purpose and never infers communication permission", () => {
  const [row] = reviewProspectImportRows([{
    companyName: "Example Pvt Ltd",
    contactName: "Asha",
    phone: "9876543210",
  }]);

  assert.equal(row.stagingEligible, false);
  assert.equal(row.communicationPermission, "unknown");
  assert.ok(row.issues.some((issue) => issue.code === "missing_source"));
  assert.ok(row.issues.some((issue) => issue.code === "missing_purpose"));
});

test("flags duplicate phone and email within a batch for review", () => {
  const rows = reviewProspectImportRows([
    { companyName: "One Ltd", contactName: "A", phone: "9876543210", email: "a@example.com", sourceName: "Trade fair", purpose: "B2B enquiry follow-up" },
    { companyName: "Two Ltd", contactName: "B", phone: "+91 98765 43210", email: "A@example.com", sourceName: "Trade fair", purpose: "B2B enquiry follow-up" },
  ]);

  assert.equal(rows[0].stagingEligible, true);
  assert.equal(rows[1].stagingEligible, true);
  assert.ok(rows[1].issues.some((issue) => issue.code === "duplicate_phone" && issue.duplicateOfRow === 2));
  assert.ok(rows[1].issues.some((issue) => issue.code === "duplicate_email" && issue.duplicateOfRow === 2));
});

test("reports malformed contact channels and keeps the row out of staging", () => {
  const [row] = reviewProspectImportRows([{
    companyName: "Example Pvt Ltd",
    contactName: "Asha",
    phone: "123",
    email: "bad",
    sourceName: "Website",
    purpose: "Respond to enquiry",
  }]);

  assert.equal(row.stagingEligible, false);
  assert.ok(row.issues.some((issue) => issue.code === "invalid_phone"));
  assert.ok(row.issues.some((issue) => issue.code === "invalid_email"));
});
