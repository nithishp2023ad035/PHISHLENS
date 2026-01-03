import { body, validationResult } from 'express-validator';

// Validation middleware
export const validate = (validations) => {
  return async (req, res, next) => {
    await Promise.all(validations.map((validation) => validation.run(req)));

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }
    next();
  };
};

// Sanitize input to prevent XSS
export const sanitizeInput = (value) => {
  if (typeof value !== 'string') return value;
  return value
    .replace(/[<>]/g, '') // Remove < and >
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+=/gi, '') // Remove event handlers
    .trim();
};

// Common validation rules
export const emailValidation = body('email')
  .isEmail()
  .normalizeEmail()
  .withMessage('Invalid email address');

export const passwordValidation = body('password')
  .isLength({ min: 4 })
  .withMessage('Password must be at least 4 characters');

export const textValidation = (field) => 
  body(field)
    .trim()
    .notEmpty()
    .withMessage(`${field} is required`)
    .customSanitizer(sanitizeInput);

export const scenarioValidation = [
  textValidation('subject'),
  textValidation('body'),
  textValidation('from'),
  body('type').isIn(['email', 'sms']).withMessage('Type must be email or sms'),
  body('difficulty').isIn(['easy', 'medium', 'hard']).withMessage('Invalid difficulty'),
  body('triggers').isArray().withMessage('Triggers must be an array'),
  body('redFlags').isArray().withMessage('Red flags must be an array'),
];

export const loginValidation = [
  emailValidation,
  passwordValidation,
];

export const registerValidation = [
  emailValidation,
  passwordValidation,
  body('name').optional().trim().customSanitizer(sanitizeInput),
  body('org').optional().trim().customSanitizer(sanitizeInput),
  body('team').optional().trim().customSanitizer(sanitizeInput),
];
