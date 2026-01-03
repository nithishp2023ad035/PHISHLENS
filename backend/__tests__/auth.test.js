import { hashPassword, comparePassword, generateToken, verifyToken } from '../src/auth.js';

describe('Auth utilities', () => {
  test('hashPassword creates valid hash', async () => {
    const hash = await hashPassword('test123');
    expect(hash).toBeTruthy();
    expect(hash).not.toBe('test123');
  });

  test('comparePassword validates correctly', async () => {
    const hash = await hashPassword('test123');
    const valid = await comparePassword('test123', hash);
    const invalid = await comparePassword('wrong', hash);
    expect(valid).toBe(true);
    expect(invalid).toBe(false);
  });

  test('generateToken creates valid JWT', () => {
    const token = generateToken('user123', 'test@example.com', 'user');
    expect(token).toBeTruthy();
    expect(typeof token).toBe('string');
  });

  test('verifyToken decodes valid token', () => {
    const token = generateToken('user123', 'test@example.com', 'user');
    const decoded = verifyToken(token);
    expect(decoded).toBeTruthy();
    expect(decoded.userId).toBe('user123');
    expect(decoded.email).toBe('test@example.com');
    expect(decoded.role).toBe('user');
  });

  test('verifyToken rejects invalid token', () => {
    const decoded = verifyToken('invalid.token.here');
    expect(decoded).toBeNull();
  });
});
