// Characters forbidden in itinerary names and type labels — "/" specifically
// because it's what broke a type key becoming a Firestore document id (see
// sanitizeTypeKey in utils/typeKey.js). That fix sanitizes the key so it can
// no longer crash anything, but this stops the character being typed in at
// all — checked at every point a name/label is created or edited, so the
// same class of problem can't quietly resurface through a new field later.
const FORBIDDEN_CHARS = ["/"];

export const nameValidationError = (value, fieldLabel = "Name") => {
  const trimmed = (value || "").trim();
  for (const char of FORBIDDEN_CHARS) {
    if (trimmed.includes(char)) {
      return `${fieldLabel} can't contain "${char}"`;
    }
  }
  return null;
};
