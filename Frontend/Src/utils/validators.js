export const ENGLISH_NAME_RE = /^[A-Za-z ]+$/
export const STUDENT_ID_RE = /^[A-Za-z]{2}\d+$/
export const PHONE_NUMBER_RE = /^07\d{8}$/

export function isEnglishName(value) {
  return ENGLISH_NAME_RE.test((value || '').trim())
}

export function isValidStudentId(value) {
  return STUDENT_ID_RE.test((value || '').trim())
}

export function isValidPhoneNumber(value) {
  const clean = (value || '').replace(/\s+/g, '')
  return PHONE_NUMBER_RE.test(clean)
}
