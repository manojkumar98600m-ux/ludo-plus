import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeEmail,
  isValidEmail,
  isValidPassword,
  normalizeChatMessage,
  isValidChatMessage
} from '../validation.js';

test('email normalization trims and lowercases', () => {
  assert.equal(normalizeEmail('  USER@Example.COM '), 'user@example.com');
  assert.equal(normalizeEmail(null), '');
});

test('email validation accepts a normal address', () => {
  assert.equal(isValidEmail('user@example.com'), true);
});

test('email validation rejects malformed and oversized values', () => {
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(isValidEmail('user@localhost'), false);
  assert.equal(isValidEmail('x'.repeat(250) + '@a.com'), false);
});

test('password length is bounded to 10–128 characters', () => {
  assert.equal(isValidPassword('1234567890'), true);
  assert.equal(isValidPassword('short'), false);
  assert.equal(isValidPassword('x'.repeat(129)), false);
  assert.equal(isValidPassword(null), false);
});

test('chat message normalization trims whitespace', () => {
  assert.equal(normalizeChatMessage('  नमस्ते  '), 'नमस्ते');
  assert.equal(normalizeChatMessage(42), '');
});

test('chat message validation enforces 1–8000 characters', () => {
  assert.equal(isValidChatMessage('नमस्ते'), true);
  assert.equal(isValidChatMessage(''), false);
  assert.equal(isValidChatMessage('x'.repeat(8001)), false);
});
