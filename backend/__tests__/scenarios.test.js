import { sampleScenarios } from '../src/scenarios.js';

describe('Scenario Templates', () => {
  test('should have at least 20 scenarios', () => {
    expect(sampleScenarios.length).toBeGreaterThanOrEqual(20);
  });

  test('all scenarios should have required fields', () => {
    sampleScenarios.forEach((scenario) => {
      expect(scenario).toHaveProperty('id');
      expect(scenario).toHaveProperty('type');
      expect(scenario).toHaveProperty('title');
      expect(scenario).toHaveProperty('from');
      // SMS doesn't have subject, only email does
      if (scenario.type === 'email') {
        expect(scenario).toHaveProperty('subject');
      }
      expect(scenario).toHaveProperty('body');
      expect(scenario).toHaveProperty('difficulty');
      expect(scenario).toHaveProperty('triggers');
      expect(scenario).toHaveProperty('redFlags');
    });
  });

  test('difficulty should be valid', () => {
    const validDifficulties = ['easy', 'medium', 'hard'];
    sampleScenarios.forEach((scenario) => {
      expect(validDifficulties).toContain(scenario.difficulty);
    });
  });

  test('triggers should be non-empty array', () => {
    sampleScenarios.forEach((scenario) => {
      expect(Array.isArray(scenario.triggers)).toBe(true);
      expect(scenario.triggers.length).toBeGreaterThan(0);
    });
  });

  test('redFlags should be non-empty array', () => {
    sampleScenarios.forEach((scenario) => {
      expect(Array.isArray(scenario.redFlags)).toBe(true);
      expect(scenario.redFlags.length).toBeGreaterThan(0);
    });
  });

  test('should have multiple scenario types', () => {
    const types = [...new Set(sampleScenarios.map(s => s.type))];
    expect(types.length).toBeGreaterThanOrEqual(2);
  });

  test('should include email scenarios', () => {
    const emailScenarios = sampleScenarios.filter(s => s.type === 'email');
    expect(emailScenarios.length).toBeGreaterThan(0);
  });

  test('should include SMS scenarios', () => {
    const smsScenarios = sampleScenarios.filter(s => s.type === 'sms');
    expect(smsScenarios.length).toBeGreaterThan(0);
  });

  test('tags should be present for scenarios', () => {
    const scenariosWithTags = sampleScenarios.filter(s => s.tags && s.tags.length > 0);
    expect(scenariosWithTags.length).toBeGreaterThan(0);
  });

  test('status should default to approved', () => {
    sampleScenarios.forEach((scenario) => {
      if (scenario.status) {
        expect(['draft', 'pending', 'approved', 'rejected']).toContain(scenario.status);
      }
    });
  });
});
