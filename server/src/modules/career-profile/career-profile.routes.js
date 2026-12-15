import { Router } from 'express';
import { createAuthenticate } from '../../middleware/authenticate.js';
import { AppError } from '../../middleware/errorHandler.js';
import { requireCsrf } from '../../middleware/csrf.js';
import { validateBody } from '../auth/validateRequest.js';
import { createCareerProfileController } from './career-profile.controller.js';
import {
  achievementSchema,
  certificationSchema,
  createProfileSchema,
  educationSchema,
  entryIdSchema,
  experienceSchema,
  profileDetailsSchema,
  projectSchema,
  sectionSchemas,
  skillSchema
} from './career-profile.validation.js';

function validateParams(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      next(new AppError(
        400,
        'VALIDATION_ERROR',
        'Route parameter is invalid',
        result.error.issues
      ));
      return;
    }
    req.params = result.data;
    next();
  };
}

export function createCareerProfileRouter(authenticationService, service) {
  const router = Router();
  const authenticate = createAuthenticate(authenticationService);
  const controller = createCareerProfileController(service);

  router.use(authenticate);
  router.get('/', controller.get);
  router.post('/', requireCsrf, validateBody(createProfileSchema), controller.create);
  router.put('/', requireCsrf, validateBody(createProfileSchema), controller.replace);

  router.patch('/basic', requireCsrf, validateBody(sectionSchemas.basic), controller.updateSection('basic'));
  router.patch('/preferences', requireCsrf, validateBody(sectionSchemas.preferences), controller.updateSection('careerPreferences'));
  router.patch('/personal', requireCsrf, validateBody(sectionSchemas.personal), controller.updateSection('personalInformation'));
  router.patch('/links', requireCsrf, validateBody(sectionSchemas.links), controller.updateSection('links'));
  router.patch('/details', requireCsrf, validateBody(profileDetailsSchema), controller.updateDetails);

  router.patch('/education', requireCsrf, validateBody(sectionSchemas.education), controller.updateSection('education'));
  router.patch('/experience', requireCsrf, validateBody(sectionSchemas.experience), controller.updateSection('workExperience'));
  router.patch('/technical-skills', requireCsrf, validateBody(sectionSchemas.technicalSkills), controller.updateSection('technicalSkills'));
  router.patch('/soft-skills', requireCsrf, validateBody(sectionSchemas.softSkills), controller.updateSection('softSkills'));
  router.patch('/projects', requireCsrf, validateBody(sectionSchemas.projects), controller.updateSection('projects'));
  router.patch('/certifications', requireCsrf, validateBody(sectionSchemas.certifications), controller.updateSection('certifications'));
  router.patch('/achievements', requireCsrf, validateBody(sectionSchemas.achievements), controller.updateSection('achievements'));

  router.post('/education', requireCsrf, validateBody(educationSchema), controller.addEntry('education'));
  router.post('/experience', requireCsrf, validateBody(experienceSchema), controller.addEntry('workExperience'));
  router.post('/technical-skills', requireCsrf, validateBody(skillSchema), controller.addEntry('technicalSkills'));
  router.post('/soft-skills', requireCsrf, validateBody(skillSchema), controller.addEntry('softSkills'));
  router.post('/projects', requireCsrf, validateBody(projectSchema), controller.addEntry('projects'));
  router.post('/certifications', requireCsrf, validateBody(certificationSchema), controller.addEntry('certifications'));
  router.post('/achievements', requireCsrf, validateBody(achievementSchema), controller.addEntry('achievements'));

  router.delete('/education/:entryId', requireCsrf, validateParams(entryIdSchema), controller.removeEntry('education'));
  router.delete('/experience/:entryId', requireCsrf, validateParams(entryIdSchema), controller.removeEntry('workExperience'));
  router.delete('/technical-skills/:entryId', requireCsrf, validateParams(entryIdSchema), controller.removeEntry('technicalSkills'));
  router.delete('/soft-skills/:entryId', requireCsrf, validateParams(entryIdSchema), controller.removeEntry('softSkills'));
  router.delete('/projects/:entryId', requireCsrf, validateParams(entryIdSchema), controller.removeEntry('projects'));
  router.delete('/certifications/:entryId', requireCsrf, validateParams(entryIdSchema), controller.removeEntry('certifications'));
  router.delete('/achievements/:entryId', requireCsrf, validateParams(entryIdSchema), controller.removeEntry('achievements'));
  return router;
}
