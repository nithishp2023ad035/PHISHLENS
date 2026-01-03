export const swaggerSpec = {
  openapi: '3.0.0',
  info: {
    title: 'PhishLens API',
    version: '1.0.0',
    description: 'Phishing Awareness Training Platform API',
    contact: {
      name: 'PhishLens Support',
      email: 'support@phishlens.local'
    }
  },
  servers: [
    {
      url: 'http://localhost:4000',
      description: 'Development server'
    },
    {
      url: 'http://localhost/api',
      description: 'Docker deployment'
    }
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT'
      }
    },
    schemas: {
      User: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          email: { type: 'string', format: 'email' },
          name: { type: 'string' },
          organization: { type: 'string' },
          team: { type: 'string' },
          role: { type: 'string', enum: ['user', 'admin'] },
          awarenessScore: { type: 'number' }
        }
      },
      Scenario: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          type: { type: 'string' },
          title: { type: 'string' },
          from: { type: 'string' },
          subject: { type: 'string' },
          body: { type: 'string' },
          difficulty: { type: 'string', enum: ['easy', 'medium', 'hard'] },
          triggers: { type: 'array', items: { type: 'string' } },
          redFlags: { type: 'array', items: { type: 'string' } },
          tags: { type: 'array', items: { type: 'string' } },
          roleFocus: { type: 'array', items: { type: 'string' } },
          status: { type: 'string', enum: ['draft', 'pending', 'approved', 'rejected'] },
          enabled: { type: 'boolean' }
        }
      },
      Attempt: {
        type: 'object',
        properties: {
          userId: { type: 'string' },
          scenarioId: { type: 'string' },
          action: { type: 'string', enum: ['clicked', 'reported', 'ignored', 'downloaded'] },
          timestamp: { type: 'string', format: 'date-time' },
          score: { type: 'number' },
          timeTaken: { type: 'number' }
        }
      },
      Stats: {
        type: 'object',
        properties: {
          awarenessScore: { type: 'number' },
          totalAttempts: { type: 'number' },
          successRate: { type: 'number' },
          avgOrgScore: { type: 'number' },
          avgTeamScore: { type: 'number' },
          avgGlobalScore: { type: 'number' },
          scoreHistory: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                date: { type: 'string' },
                score: { type: 'number' }
              }
            }
          },
          performanceByType: { type: 'object' },
          weakTriggers: { type: 'array', items: { type: 'string' } }
        }
      }
    }
  },
  paths: {
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new user',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password', 'name', 'organization', 'team'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 6 },
                  name: { type: 'string' },
                  organization: { type: 'string' },
                  team: { type: 'string' },
                  role: { type: 'string', enum: ['user', 'admin'], default: 'user' }
                }
              }
            }
          }
        },
        responses: {
          '201': {
            description: 'User registered successfully',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    token: { type: 'string' },
                    user: { $ref: '#/components/schemas/User' }
                  }
                }
              }
            }
          },
          '400': { description: 'User already exists or validation failed' }
        }
      }
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login user',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string' }
                }
              }
            }
          }
        },
        responses: {
          '200': {
            description: 'Login successful',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    token: { type: 'string' },
                    user: { $ref: '#/components/schemas/User' }
                  }
                }
              }
            }
          },
          '400': { description: 'Invalid credentials' }
        }
      }
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get current user',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': {
            description: 'Current user',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/User' }
              }
            }
          },
          '401': { description: 'Unauthorized' }
        }
      }
    },
    '/scenarios': {
      get: {
        tags: ['Scenarios'],
        summary: 'List all scenarios',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'includeAll',
            in: 'query',
            schema: { type: 'boolean' },
            description: 'Admin only: include drafts and pending'
          }
        ],
        responses: {
          '200': {
            description: 'List of scenarios',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/Scenario' }
                }
              }
            }
          }
        }
      },
      post: {
        tags: ['Scenarios'],
        summary: 'Create new scenario (admin only)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/Scenario' }
            }
          }
        },
        responses: {
          '201': { description: 'Scenario created' },
          '403': { description: 'Admin access required' }
        }
      }
    },
    '/scenarios/random': {
      get: {
        tags: ['Scenarios'],
        summary: 'Get random scenario for training',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': {
            description: 'Random scenario',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Scenario' }
              }
            }
          }
        }
      }
    },
    '/scenarios/{id}': {
      get: {
        tags: ['Scenarios'],
        summary: 'Get scenario by ID',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string' }
          }
        ],
        responses: {
          '200': {
            description: 'Scenario details',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Scenario' }
              }
            }
          },
          '404': { description: 'Scenario not found' }
        }
      },
      put: {
        tags: ['Scenarios'],
        summary: 'Update scenario (admin only)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string' }
          }
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/Scenario' }
            }
          }
        },
        responses: {
          '200': { description: 'Scenario updated' },
          '403': { description: 'Admin access required' }
        }
      }
    },
    '/attempts': {
      post: {
        tags: ['Attempts'],
        summary: 'Submit training attempt',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['scenarioId', 'action', 'timeTaken'],
                properties: {
                  scenarioId: { type: 'string' },
                  action: { type: 'string', enum: ['clicked', 'reported', 'ignored', 'downloaded'] },
                  timeTaken: { type: 'number' }
                }
              }
            }
          }
        },
        responses: {
          '201': {
            description: 'Attempt submitted',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    score: { type: 'number' },
                    updatedAwarenessScore: { type: 'number' }
                  }
                }
              }
            }
          }
        }
      },
      get: {
        tags: ['Attempts'],
        summary: 'List user attempts',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': {
            description: 'List of attempts',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/Attempt' }
                }
              }
            }
          }
        }
      }
    },
    '/stats': {
      get: {
        tags: ['Stats'],
        summary: 'Get user statistics',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': {
            description: 'User statistics',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Stats' }
              }
            }
          }
        }
      }
    },
    '/stats/leaderboard': {
      get: {
        tags: ['Stats'],
        summary: 'Get leaderboard',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'scope',
            in: 'query',
            schema: { type: 'string', enum: ['global', 'organization', 'team'] },
            default: 'global'
          },
          {
            name: 'limit',
            in: 'query',
            schema: { type: 'integer', default: 10 }
          }
        ],
        responses: {
          '200': {
            description: 'Leaderboard data',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      name: { type: 'string' },
                      organization: { type: 'string' },
                      team: { type: 'string' },
                      awarenessScore: { type: 'number' },
                      totalAttempts: { type: 'number' }
                    }
                  }
                }
              }
            }
          }
        }
      }
    },
    '/ml/score': {
      post: {
        tags: ['ML'],
        summary: 'Score email for phishing risk',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['emailBody'],
                properties: {
                  emailBody: { type: 'string' }
                }
              }
            }
          }
        },
        responses: {
          '200': {
            description: 'Risk score',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    label: { type: 'string', enum: ['phishing', 'safe'] },
                    probabilities: {
                      type: 'object',
                      properties: {
                        phishing: { type: 'number' },
                        safe: { type: 'number' }
                      }
                    },
                    topPhishingCues: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          token: { type: 'string' },
                          weight: { type: 'number' }
                        }
                      }
                    },
                    topSafeCues: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          token: { type: 'string' },
                          weight: { type: 'number' }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    },
    '/admin/audit-logs': {
      get: {
        tags: ['Admin'],
        summary: 'Get audit logs (admin only)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'limit',
            in: 'query',
            schema: { type: 'integer', default: 100 }
          }
        ],
        responses: {
          '200': {
            description: 'Audit logs',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      timestamp: { type: 'string', format: 'date-time' },
                      userId: { type: 'string' },
                      userEmail: { type: 'string' },
                      action: { type: 'string' },
                      details: { type: 'object' }
                    }
                  }
                }
              }
            }
          },
          '403': { description: 'Admin access required' }
        }
      }
    },
    '/admin/scenarios/{id}/approve': {
      post: {
        tags: ['Admin'],
        summary: 'Approve scenario (admin only)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string' }
          }
        ],
        responses: {
          '200': { description: 'Scenario approved' },
          '403': { description: 'Admin access required' }
        }
      }
    },
    '/health': {
      get: {
        tags: ['System'],
        summary: 'Health check endpoint',
        responses: {
          '200': {
            description: 'Service healthy',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: { type: 'string', example: 'ok' },
                    timestamp: { type: 'string', format: 'date-time' },
                    uptime: { type: 'number' }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
};
