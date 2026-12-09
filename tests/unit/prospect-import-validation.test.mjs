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


test("parses BOM-prefixed CSV with quoted commas and escaped quotes", async () => {
  const { parseProspectCsv } = await import("../../.test-build/lib/prospecting/import-validation.js");
  const parsed = parseProspectCsv('\uFEFFcompany_name,contact_name,notes\r\n"Example, India","Asha","Said ""call later"""\r\n');
  assert.deepEqual(parsed.headers, ["company_name", "contact_name", "notes"]);
  assert.deepEqual(parsed.rows[0], {
    company_name: "Example, India",
    contact_name: "Asha",
    notes: 'Said "call later"',
  });
});

test("preserves newlines inside quoted CSV cells", async () => {
  const { parseProspectCsv } = await import("../../.test-build/lib/prospecting/import-validation.js");
  const parsed = parseProspectCsv('company_name,contact_name,notes\n"Example Ltd","Asha","Line one\nLine two"\n');
  assert.equal(parsed.rows[0].notes, "Line one\nLine two");
});

test("rejects malformed CSV and enforces file and row limits", async () => {
  const { parseProspectCsv } = await import("../../.test-build/lib/prospecting/import-validation.js");
  assert.throws(() => parseProspectCsv('company,contact\n"Unclosed,Asha'), /unclosed quoted field/);
  assert.throws(() => parseProspectCsv("company,company\nA,A\n"), /duplicate column headings/);
  assert.throws(() => parseProspectCsv("company,contact\nA,A,extra\n"), /expected 2/);
  assert.throws(() => parseProspectCsv("company,contact\nA,A\nB,B\n", { maxRows: 1 }), /row import limit/);
  assert.throws(() => parseProspectCsv("company,contact\nA,A\n", { maxBytes: 5 }), /5 MB import limit/);
});


test("maps common spreadsheet headings into the prospect import schema", async () => {
  const { mapProspectCsvRows, parseProspectCsv } = await import("../../.test-build/lib/prospecting/import-validation.js");
  const parsed = parseProspectCsv("Company,Contact,Mobile Number,Email Address,Source Name,Collection Purpose\nExample Ltd,Asha,9876543210,asha@example.com,Referral,Respond to requested business enquiry\n");
  const [row] = mapProspectCsvRows(parsed);
  assert.equal(row.companyName, "Example Ltd");
  assert.equal(row.contactName, "Asha");
  assert.equal(row.phone, "9876543210");
  assert.equal(row.email, "asha@example.com");
  assert.equal(row.sourceName, "Referral");
  assert.equal(row.purpose, "Respond to requested business enquiry");
});
