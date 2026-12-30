export function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

export function isValidEmail(email) {
  return typeof email === 'string'
    && email.length <= 254
    && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isValidPassword(password) {
  return typeof password === 'string' && password.length >= 10 && password.length <= 128;
}

export function normalizeChatMessage(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function isValidChatMessage(message) {
  return typeof message === 'string' && message.length >= 1 && message.length <= 8000;
}
