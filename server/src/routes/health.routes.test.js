import request from 'supertest';
import { describe, expect, test } from 'vitest';
import { createApp } from '../app.js';

describe('GET /api/v1/health', () => {
  test('reports degraded state when MongoDB is disconnected', async () => {
    const response = await request(createApp()).get('/api/v1/health');
    expect(response.status).toBe(503);
    expect(response.body.data.status).toBe('degraded');
  });
});
