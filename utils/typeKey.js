// Firestore document IDs can't contain "/" (reserved as a path separator)
// and can't be exactly "." or "..". Type keys are auto-generated from a
// label and used directly as an itineraries/{id}/types/{typeKey} document
// id, so any characters invalid there need stripping at generation time —
// same rule the migration script applies to existing keys.
export const sanitizeTypeKey = (label) => {
  const key = (label || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/\//g, '-');
  return key === '.' || key === '..' ? `type_${key}` : key;
};
