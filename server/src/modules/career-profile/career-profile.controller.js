import { asyncHandler } from '../../shared/asyncHandler.js';
import { careerProfileService } from './career-profile.service.js';

export function createCareerProfileController(service = careerProfileService) {
  return {
    get: asyncHandler(async (req, res) => {
      const profile = await service.get(req.auth.user.id);
      res.json({ success: true, data: { profile }, meta: {} });
    }),

    create: asyncHandler(async (req, res) => {
      const profile = await service.create(req.auth.user.id, req.validatedBody);
      res.status(201).json({ success: true, data: { profile }, meta: {} });
    }),

    replace: asyncHandler(async (req, res) => {
      const profile = await service.replace(req.auth.user.id, req.validatedBody);
      res.json({ success: true, data: { profile }, meta: {} });
    }),

    updateSection: (section) => asyncHandler(async (req, res) => {
      const profile = await service.updateSection(req.auth.user.id, section, req.validatedBody);
      res.json({ success: true, data: { profile }, meta: {} });
    }),

    updateDetails: asyncHandler(async (req, res) => {
      const profile = await service.updateDetails(req.auth.user.id, req.validatedBody);
      res.json({ success: true, data: { profile }, meta: {} });
    }),

    addEntry: (section) => asyncHandler(async (req, res) => {
      const result = await service.addEntry(req.auth.user.id, section, req.validatedBody);
      res.status(201).json({ success: true, data: result, meta: {} });
    }),

    removeEntry: (section) => asyncHandler(async (req, res) => {
      const profile = await service.removeEntry(req.auth.user.id, section, req.params.entryId);
      res.json({ success: true, data: { profile }, meta: {} });
    })
  };
}
