export type ProspectImportRow = {
  companyName?: string | null;
  contactName?: string | null;
  designation?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  industry?: string | null;
  sourceName?: string | null;
  sourceUrl?: string | null;
  purpose?: string | null;
};

export type ProspectImportIssue = {
  rowNumber: number;
  code: "missing_company" | "missing_contact" | "missing_contact_channel" | "invalid_phone" | "invalid_email" | "missing_source" | "missing_purpose" | "duplicate_phone" | "duplicate_email";
  message: string;
  severity: "error" | "warning";
  duplicateOfRow?: number;
};

export type ReviewedProspectImportRow = {
  rowNumber: number;
  original: ProspectImportRow;
  normalized: {
    companyName: string;
    contactName: string;
    phone: string | null;
    email: string | null;
    website: string | null;
    sourceName: string;
    sourceUrl: string | null;
    purpose: string;
  };
  issues: ProspectImportIssue[];
  stagingEligible: boolean;
  communicationPermission: "unknown";
};

const clean = (value: string | null | undefined) => (value ?? "").trim();

export function normalizeProspectPhone(value: string | null | undefined): string | null {
  const raw = clean(value);
  if (!raw) return null;
  const hasExplicitInternationalPrefix = raw.startsWith("+") || raw.startsWith("00");
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);

  // India-first defaults: accept 10-digit mobile numbers and common 0/91 prefixes.
  if (digits.length === 10 && /^[6-9]/.test(digits)) digits = `91${digits}`;
  else if (digits.length === 11 && digits.startsWith("0") && /^[6-9]/.test(digits.slice(1))) digits = `91${digits.slice(1)}`;
  else if (digits.length === 12 && digits.startsWith("91") && /^[6-9]/.test(digits.slice(2))) {
    // Already in India country-code form.
  } else if (hasExplicitInternationalPrefix && digits.length >= 8 && digits.length <= 15) {
    // Preserve explicitly international numbers in E.164 form.
  } else {
    return null;
  }

  return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : null;
}

export function normalizeProspectEmail(value: string | null | undefined): string | null {
  const email = clean(value).toLowerCase();
  if (!email) return null;
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

export function reviewProspectImportRows(rows: readonly ProspectImportRow[]): ReviewedProspectImportRow[] {
  const seenPhones = new Map<string, number>();
  const seenEmails = new Map<string, number>();

  return rows.map((row, index) => {
    const rowNumber = index + 2; // Header is row 1 in CSV/XLSX imports.
    const companyName = clean(row.companyName);
    const contactName = clean(row.contactName);
    const phoneInput = clean(row.phone);
    const emailInput = clean(row.email);
    const phone = normalizeProspectPhone(phoneInput);
    const email = normalizeProspectEmail(emailInput);
    const sourceName = clean(row.sourceName);
    const purpose = clean(row.purpose);
    const issues: ProspectImportIssue[] = [];

    if (!companyName) issues.push({ rowNumber, code: "missing_company", message: "Company name is required.", severity: "error" });
    if (!contactName) issues.push({ rowNumber, code: "missing_contact", message: "Contact name is required.", severity: "error" });
    if (!phoneInput && !emailInput) issues.push({ rowNumber, code: "missing_contact_channel", message: "Add a phone number or email address.", severity: "error" });
    if (phoneInput && !phone) issues.push({ rowNumber, code: "invalid_phone", message: "Phone number is not a supported valid format.", severity: "error" });
    if (emailInput && !email) issues.push({ rowNumber, code: "invalid_email", message: "Email address is not valid.", severity: "error" });
    if (!sourceName) issues.push({ rowNumber, code: "missing_source", message: "Record the source of this contact before import.", severity: "error" });
    if (!purpose) issues.push({ rowNumber, code: "missing_purpose", message: "Record the intended collection purpose before import.", severity: "error" });

    if (phone) {
      const previous = seenPhones.get(phone);
      if (previous !== undefined) issues.push({ rowNumber, code: "duplicate_phone", message: `Phone number duplicates row ${previous} in this batch.`, severity: "warning", duplicateOfRow: previous });
      else seenPhones.set(phone, rowNumber);
    }
    if (email) {
      const previous = seenEmails.get(email);
      if (previous !== undefined) issues.push({ rowNumber, code: "duplicate_email", message: `Email address duplicates row ${previous} in this batch.`, severity: "warning", duplicateOfRow: previous });
      else seenEmails.set(email, rowNumber);
    }

    const hasErrors = issues.some((issue) => issue.severity === "error");
    return {
      rowNumber,
      original: row,
      normalized: {
        companyName,
        contactName,
        phone,
        email,
        website: clean(row.website) || null,
        sourceName,
        sourceUrl: clean(row.sourceUrl) || null,
        purpose,
      },
      issues,
      stagingEligible: !hasErrors,
      // Importing or verifying a number never implies permission to contact it.
      communicationPermission: "unknown",
    };
  });
}
