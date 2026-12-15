import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { createApp } from '../../app.js';
import { CareerProfile } from './models/CareerProfile.js';
import { RefreshSession } from '../auth/models/RefreshSession.js';
import { User } from '../auth/models/User.js';
import { hashPassword } from '../auth/password.js';
import { resolveDisposableMongoUri } from '../../test/testDatabase.js';

const mongoUri = resolveDisposableMongoUri('MONGO_URI_PROFILE_TEST', 'careerpilot_profile_test');
const describeMongo = mongoUri ? describe : describe.skip;
const origin = process.env.CLIENT_URL || 'http://localhost:5173';

describeMongo('MongoDB-backed career profile integration', () => {
  let app;

  beforeAll(async () => {
    await mongoose.connect(mongoUri);
    await Promise.all([
      User.init(),
      RefreshSession.init(),
      CareerProfile.init()
    ]);
  });

  beforeEach(async () => {
    await Promise.all([
      CareerProfile.deleteMany({}),
      RefreshSession.deleteMany({}),
      User.deleteMany({})
    ]);
    app = createApp();
  });

  afterAll(async () => {
    try {
      if (mongoose.connection.readyState === 1) {
        await Promise.all([
          CareerProfile.deleteMany({}),
          RefreshSession.deleteMany({}),
          User.deleteMany({})
        ]);
      }
    } finally {
      await mongoose.disconnect();
    }
  });

  async function loginAs(email) {
    const agent = request.agent(app);
    await User.create({
      name: 'Profile User',
      email,
      passwordHash: await hashPassword('secure testing password'),
      role: 'candidate',
      isActive: true
    });
    const csrf = await agent.get('/api/v1/auth/csrf').set('Origin', origin);
    const loggedIn = await agent.post('/api/v1/auth/login')
      .set('Origin', origin)
      .set('X-CSRF-Token', csrf.body.data.csrfToken)
      .send({ email, password: 'secure testing password' });
    if (loggedIn.status !== 200) throw new Error(`Profile test login failed: ${loggedIn.status}`);
    return { agent, csrfToken: csrf.body.data.csrfToken };
  }

  function mutation(agent, csrfToken, method, path, body) {
    let call = agent[method](path).set('Origin', origin).set('X-CSRF-Token', csrfToken);
    if (body !== undefined) call = call.send(body);
    return call;
  }

  test('creates, retrieves, and updates an owned profile', async () => {
    const { agent, csrfToken } = await loginAs('owner-profile@example.com');
    const created = await mutation(agent, csrfToken, 'post', '/api/v1/profile', {
      headline: 'Backend Engineer',
      professionalSummary: 'Builds reliable APIs.',
      technicalSkills: [{ name: 'Node.js', proficiencyLevel: 'advanced' }],
      workExperience: [{
        company: 'Freelance',
        jobTitle: 'Developer',
        startDate: '2026-05-01T00:00:00.000Z',
        isCurrentlyWorking: true
      }]
    });
    const retrieved = await agent.get('/api/v1/profile');
    const updated = await mutation(agent, csrfToken, 'patch', '/api/v1/profile/basic', {
      headline: 'Senior Backend Engineer'
    });

    expect(created.status).toBe(201);
    expect(created.body.data.profile.headline).toBe('Backend Engineer');
    expect(retrieved.status).toBe(200);
    expect(retrieved.body.data.profile.technicalSkills).toHaveLength(1);
    expect(retrieved.body.data.profile.workExperience[0].startDate)
      .toBe('2026-05-01T00:00:00.000Z');
    expect(updated.status).toBe(200);
    expect(updated.body.data.profile.headline).toBe('Senior Backend Engineer');
  });

  test('updates nested sections without overwriting unrelated fields', async () => {
    const { agent, csrfToken } = await loginAs('partial-profile@example.com');
    await mutation(agent, csrfToken, 'post', '/api/v1/profile', {
      headline: 'Engineer',
      professionalSummary: 'Original summary',
      workExperience: [{
        company: 'Example',
        jobTitle: 'Developer',
        isCurrentlyWorking: true
      }]
    });
    const updated = await mutation(agent, csrfToken, 'patch', '/api/v1/profile/preferences', {
      careerObjective: 'Grow into an architect role'
    });
    const stored = await CareerProfile.findOne({ userId: (await User.findOne({ email: 'partial-profile@example.com' }))._id });

    expect(updated.status).toBe(200);
    expect(updated.body.data.profile.professionalSummary).toBe('Original summary');
    expect(updated.body.data.profile.workExperience).toHaveLength(1);
    expect(updated.body.data.profile.careerPreferences.careerObjective).toBe('Grow into an architect role');
    expect(stored.workExperience).toHaveLength(1);
  });

  test('rejects duplicate profile creation and conflicting nested dates', async () => {
    const { agent, csrfToken } = await loginAs('duplicate-profile@example.com');
    const first = await mutation(agent, csrfToken, 'post', '/api/v1/profile', { headline: 'Engineer' });
    const duplicate = await mutation(agent, csrfToken, 'post', '/api/v1/profile', { headline: 'Another Engineer' });
    const invalidExperience = await mutation(agent, csrfToken, 'post', '/api/v1/profile/experience', {
      company: 'Example',
      jobTitle: 'Developer',
      isCurrentlyWorking: true,
      endDate: '2026-12-12'
    });

    expect(first.status).toBe(201);
    expect(duplicate.status).toBe(409);
    expect(invalidExperience.status).toBe(400);
  });

  test('cannot retrieve or mutate another user profile', async () => {
    const owner = await loginAs('owner-isolation@example.com');
    await mutation(owner.agent, owner.csrfToken, 'post', '/api/v1/profile', {
      headline: 'Private Headline',
      professionalSummary: 'Private Summary',
      education: [{ institution: 'Private University' }]
    });
    const ownerProfile = await CareerProfile.findOne({
      userId: (await User.findOne({ email: 'owner-isolation@example.com' }))._id
    });
    const intruder = await loginAs('intruder-isolation@example.com');
    await mutation(intruder.agent, intruder.csrfToken, 'post', '/api/v1/profile', {
      headline: 'Intruder Profile'
    });

    const intruderRead = await intruder.agent.get('/api/v1/profile');
    const intruderUpdate = await mutation(intruder.agent, intruder.csrfToken, 'patch', '/api/v1/profile/basic', {
      headline: 'Changed by intruder',
      userId: '507f1f77bcf86cd799439099',
      role: 'admin'
    });
    const intruderDelete = await mutation(
      intruder.agent,
      intruder.csrfToken,
      'delete',
      `/api/v1/profile/education/${ownerProfile.education[0]._id}`
    );

    expect(intruderRead.body.data.profile.headline).toBe('Intruder Profile');
    expect(intruderRead.body.data.profile.headline).not.toBe('Private Headline');
    expect(intruderUpdate.status).toBe(400);
    expect(intruderDelete.status).toBe(404);
    expect((await CareerProfile.findById(ownerProfile._id)).education).toHaveLength(1);
  });

  test('rejects mass assignment and invalid nested objects', async () => {
    const { agent, csrfToken } = await loginAs('security-profile@example.com');
    const massAssignment = await mutation(agent, csrfToken, 'post', '/api/v1/profile', {
      headline: 'Engineer',
      userId: '507f1f77bcf86cd799439099',
      role: 'admin',
      isActive: false
    });
    const invalidNested = await mutation(agent, csrfToken, 'post', '/api/v1/profile', {
      workExperience: [{ company: 'Example', jobTitle: 'Developer', unexpected: true }]
    });
    const invalidDetails = await mutation(agent, csrfToken, 'patch', '/api/v1/profile/details', {
      personalInformation: { location: 'Toronto', userId: '507f1f77bcf86cd799439099' }
    });

    expect(massAssignment.status).toBe(400);
    expect(invalidNested.status).toBe(400);
    expect(invalidDetails.status).toBe(400);
  });

  test('enforces unique userId index and concurrent profile creation', async () => {
    const { agent, csrfToken } = await loginAs('concurrent-profile@example.com');
    const results = await Promise.all([
      mutation(agent, csrfToken, 'put', '/api/v1/profile', { headline: 'First' }),
      mutation(agent, csrfToken, 'put', '/api/v1/profile', { headline: 'Second' })
    ]);
    const statuses = results.map((result) => result.status).sort();
    const user = await User.findOne({ email: 'concurrent-profile@example.com' });
    const count = await CareerProfile.countDocuments({ userId: user._id });
    const indexes = await CareerProfile.collection.indexes();

    expect(statuses).toEqual([200, 200]);
    expect(count).toBe(1);
    expect(indexes.some((index) => index.name === 'career_profile_user_unique' && index.unique)).toBe(true);
  });

  test('edits repeated entries and preserves unrelated entries', async () => {
    const { agent, csrfToken } = await loginAs('edit-profile@example.com');
    await mutation(agent, csrfToken, 'post', '/api/v1/profile', {
      education: [
        { institution: 'University A', degree: 'BSc' },
        { institution: 'University B', degree: 'MSc' }
      ],
      workExperience: [{ company: 'Example', jobTitle: 'Developer' }]
    });
    const storedBefore = await CareerProfile.findOne({ userId: (await User.findOne({ email: 'edit-profile@example.com' }))._id });
    const education = storedBefore.education.map((entry) => entry.toObject());
    education[0].degree = 'BTech';
    const updated = await mutation(agent, csrfToken, 'patch', '/api/v1/profile/education', education);
    const storedAfter = await CareerProfile.findOne({ userId: storedBefore.userId });

    expect(updated.status).toBe(200);
    expect(updated.body.data.profile.education).toHaveLength(2);
    expect(updated.body.data.profile.education[0].degree).toBe('BTech');
    expect(updated.body.data.profile.education[1].institution).toBe('University B');
    expect(storedAfter.workExperience).toHaveLength(1);
  });

  test('updates career preferences and rejects invalid salary ranges', async () => {
    const { agent, csrfToken } = await loginAs('preferences-profile@example.com');
    await mutation(agent, csrfToken, 'post', '/api/v1/profile', {
      careerPreferences: {
        desiredJobTitles: ['Engineer'],
        noticePeriod: '30 days'
      }
    });
    const updated = await mutation(agent, csrfToken, 'patch', '/api/v1/profile/preferences', {
      preferredIndustries: ['Technology'],
      preferredEmploymentTypes: ['Full-time'],
      preferredWorkModes: ['Remote'],
      preferredSalaryRange: { minimum: 50000, maximum: 90000, currency: 'USD' },
      willingToRelocate: true
    });
    const invalid = await mutation(agent, csrfToken, 'patch', '/api/v1/profile/preferences', {
      preferredSalaryRange: { minimum: 100000, maximum: 80000, currency: 'USD' }
    });
    const invalidPartial = await mutation(agent, csrfToken, 'patch', '/api/v1/profile/preferences', {
      preferredSalaryRange: { minimum: 100000 }
    });
    const partial = await mutation(agent, csrfToken, 'patch', '/api/v1/profile/preferences', {
      preferredSalaryRange: { minimum: 60000 }
    });
    const clearedMinimum = await mutation(agent, csrfToken, 'patch', '/api/v1/profile/preferences', {
      preferredSalaryRange: { minimum: null }
    });
    const stored = await CareerProfile.findOne({ userId: (await User.findOne({ email: 'preferences-profile@example.com' }))._id });

    expect(updated.status).toBe(200);
    expect(updated.body.data.profile.careerPreferences.noticePeriod).toBe('30 days');
    expect(updated.body.data.profile.careerPreferences.desiredJobTitles).toEqual(['Engineer']);
    expect(updated.body.data.profile.careerPreferences.preferredSalaryRange.currency).toBe('USD');
    expect(invalid.status).toBe(400);
    expect(invalidPartial.status).toBe(400);
    expect(partial.body.data.profile.careerPreferences.preferredSalaryRange).toMatchObject({
      minimum: 60000,
      maximum: 90000,
      currency: 'USD'
    });
    expect(clearedMinimum.status).toBe(200);
    expect(clearedMinimum.body.data.profile.careerPreferences.preferredSalaryRange).toMatchObject({
      maximum: 90000,
      currency: 'USD'
    });
    expect(clearedMinimum.body.data.profile.careerPreferences.preferredSalaryRange).not.toHaveProperty('minimum');
    expect(stored.careerPreferences.noticePeriod).toBe('30 days');
  });

  test('updates and prevents duplicate technical skills', async () => {
    const { agent, csrfToken } = await loginAs('skills-profile@example.com');
    await mutation(agent, csrfToken, 'post', '/api/v1/profile', {
      technicalSkills: [
        { name: 'JavaScript', proficiencyLevel: 'advanced', yearsOfExperience: 5 },
        { name: 'React', proficiencyLevel: 'intermediate' }
      ]
    });
    const storedBefore = await CareerProfile.findOne({ userId: (await User.findOne({ email: 'skills-profile@example.com' }))._id });
    const skills = storedBefore.technicalSkills.map((entry) => entry.toObject());
    skills[0].proficiencyLevel = 'expert';
    skills[0].description = 'Frontend development';
    const updated = await mutation(agent, csrfToken, 'patch', '/api/v1/profile/technical-skills', skills);
    const duplicateAttempt = await mutation(agent, csrfToken, 'patch', '/api/v1/profile/technical-skills', [
      { name: 'Node.js', proficiencyLevel: 'advanced' },
      { name: 'node.js', proficiencyLevel: 'advanced' }
    ]);

    expect(updated.status).toBe(200);
    expect(updated.body.data.profile.technicalSkills).toHaveLength(2);
    expect(updated.body.data.profile.technicalSkills[0].proficiencyLevel).toBe('expert');
    expect(duplicateAttempt.status).toBe(409);
  });

  test('rejects duplicate skills across profile writes and concurrent additions', async () => {
    const { agent, csrfToken } = await loginAs('concurrent-skills@example.com');
    const duplicateCreate = await mutation(agent, csrfToken, 'post', '/api/v1/profile', {
      technicalSkills: [{ name: 'React' }, { name: ' react ' }]
    });
    const created = await mutation(agent, csrfToken, 'post', '/api/v1/profile', {
      technicalSkills: [{ name: 'React' }]
    });
    const duplicateReplace = await mutation(agent, csrfToken, 'put', '/api/v1/profile', {
      technicalSkills: [{ name: 'JavaScript' }, { name: ' javascript ' }]
    });
    const additions = await Promise.all([
      mutation(agent, csrfToken, 'post', '/api/v1/profile/technical-skills', { name: 'Node.js' }),
      mutation(agent, csrfToken, 'post', '/api/v1/profile/technical-skills', { name: ' node.js ' })
    ]);
    const stored = await CareerProfile.findOne({
      userId: (await User.findOne({ email: 'concurrent-skills@example.com' }))._id
    });

    expect(duplicateCreate.status).toBe(409);
    expect(created.status).toBe(201);
    expect(duplicateReplace.status).toBe(409);
    expect(additions.map((result) => result.status).sort()).toEqual([201, 409]);
    expect(stored.technicalSkills.filter((skill) => skill.name.toLowerCase() === 'node.js')).toHaveLength(1);
    expect(stored.technicalSkills).toHaveLength(2);
  });

  test('updates profile details atomically and reports absent entries', async () => {
    const { agent, csrfToken } = await loginAs('details-profile@example.com');
    const created = await mutation(agent, csrfToken, 'post', '/api/v1/profile', {
      professionalSummary: 'Keep this summary.',
      careerPreferences: {
        preferredSalaryRange: { minimum: 50000, maximum: 80000, currency: 'USD' }
      }
    });
    const details = await mutation(agent, csrfToken, 'patch', '/api/v1/profile/details', {
      personalInformation: { location: 'Toronto' },
      careerPreferences: { desiredJobTitles: ['Engineer'] },
      links: { linkedinUrl: 'https://linkedin.com/in/example' }
    });
    const missingEntry = await mutation(
      agent,
      csrfToken,
      'delete',
      '/api/v1/profile/education/507f1f77bcf86cd799439099'
    );

    expect(created.status).toBe(201);
    expect(details.status).toBe(200);
    expect(details.body.data.profile.professionalSummary).toBe('Keep this summary.');
    expect(details.body.data.profile.personalInformation.location).toBe('Toronto');
    expect(details.body.data.profile.careerPreferences.desiredJobTitles).toEqual(['Engineer']);
    expect(details.body.data.profile.careerPreferences.preferredSalaryRange).toMatchObject({
      minimum: 50000,
      maximum: 80000,
      currency: 'USD'
    });
    expect(details.body.data.profile.links.linkedinUrl).toBe('https://linkedin.com/in/example');
    expect(missingEntry.status).toBe(404);
    expect(missingEntry.body.error.code).toBe('ENTRY_NOT_FOUND');
  });
});
