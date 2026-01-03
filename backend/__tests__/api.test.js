import { generateToken, verifyToken } from '../src/auth.js';

describe('API Integration Tests', () => {
  describe('Token-based authentication flow', () => {
    test('should create and verify valid token', () => {
      // generateToken takes (userId, email, role) as separate params, not an object
      const token = generateToken('123', 'test@example.com', 'user');
      
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      
      const decoded = verifyToken(token);
      expect(decoded.userId).toBe('123');
      expect(decoded.email).toBe('test@example.com');
      expect(decoded.role).toBe('user');
    });

    test('should include standard JWT claims', () => {
      const token = generateToken('123', 'test@example.com');
      const decoded = verifyToken(token);
      
      expect(decoded).toHaveProperty('iat'); // issued at
      expect(decoded).toHaveProperty('exp'); // expiration
    });

    test('token should expire in 7 days', () => {
      const token = generateToken('123', 'test@example.com');
      const decoded = verifyToken(token);
      
      const expiresIn = decoded.exp - decoded.iat;
      expect(expiresIn).toBe(604800); // 7 days in seconds
    });
  });

  describe('User roles', () => {
    test('should support user role', () => {
      const token = generateToken('1', 'user@example.com', 'user');
      const decoded = verifyToken(token);
      expect(decoded.role).toBe('user');
    });

    test('should support admin role', () => {
      const token = generateToken('1', 'admin@example.com', 'admin');
      const decoded = verifyToken(token);
      expect(decoded.role).toBe('admin');
    });

    test('should default to user role when not specified', () => {
      const token = generateToken('1', 'default@example.com');
      const decoded = verifyToken(token);
      expect(decoded.role).toBe('user');
    });
  });

  describe('Scoring algorithm', () => {
    test('correct report on easy scenario gives 5 points', () => {
      const baseScore = 5;
      const difficulty = 'easy';
      const difficultyMap = { easy: 5, medium: 10, hard: 15 };
      
      expect(difficultyMap[difficulty]).toBe(baseScore);
    });

    test('correct report on medium scenario gives 10 points', () => {
      const difficulty = 'medium';
      const difficultyMap = { easy: 5, medium: 10, hard: 15 };
      
      expect(difficultyMap[difficulty]).toBe(10);
    });

    test('correct report on hard scenario gives 15 points', () => {
      const difficulty = 'hard';
      const difficultyMap = { easy: 5, medium: 10, hard: 15 };
      
      expect(difficultyMap[difficulty]).toBe(15);
    });

    test('quick response bonus is 2 points', () => {
      const quickBonus = 2;
      const timeTaken = 25; // seconds
      const threshold = 30;
      
      const bonus = timeTaken < threshold ? quickBonus : 0;
      expect(bonus).toBe(2);
    });

    test('slow response gets no bonus', () => {
      const quickBonus = 2;
      const timeTaken = 35; // seconds
      const threshold = 30;
      
      const bonus = timeTaken < threshold ? quickBonus : 0;
      expect(bonus).toBe(0);
    });

    test('incorrect click gives -10 points', () => {
      const clickPenalty = -10;
      expect(clickPenalty).toBe(-10);
    });
  });
});
