// Server-side validation utilities

export const isValidTaxId = (taxId: string): boolean => {
  if (!taxId || typeof taxId !== 'string') return false;

  const cleanTaxId = taxId.replace(/[-\s]/g, '').toUpperCase();

  // EIN format: XX-XXXXXXX (9 digits, first 2 are 01-99)
  if (cleanTaxId.length === 9 && /^\d{9}$/.test(cleanTaxId)) {
    const firstTwo = parseInt(cleanTaxId.substring(0, 2));
    return firstTwo >= 1 && firstTwo <= 99;
  }

  // SSN format: XXX-XX-XXXX (9 digits)
  if (cleanTaxId.length === 9 && /^\d{9}$/.test(cleanTaxId)) {
    // Additional SSN validation could be added here
    return true;
  }

  // VAT ID format (various international formats)
  if (cleanTaxId.length >= 8 && cleanTaxId.length <= 15) {
    // Basic alphanumeric check for international VAT IDs
    return /^[A-Z0-9]+$/.test(cleanTaxId);
  }

  return false;
};

export const isValidPhoneNumber = (phone: string): boolean => {
  if (!phone || typeof phone !== 'string') return false;

  // Remove all non-digit characters except + for international codes
  const cleanPhone = phone.replace(/[^\d+]/g, '');

  // Basic phone number validation (10-15 digits, may start with +)
  const phoneRegex = /^\+?\d{10,15}$/;
  return phoneRegex.test(cleanPhone);
};

export const isValidEmail = (email: string): boolean => {
  if (!email || typeof email !== 'string') return false;

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
};
