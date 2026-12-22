import { Resume } from './models/Resume.js';

export const resumeRepository = {
  create(fields) { return Resume.create(fields); },
  findByIdForUser(userId, resumeId) { return Resume.findOne({ _id: resumeId, userId }).exec(); },
  findById(resumeId) { return Resume.findById(resumeId).exec(); },
  list(userId, { skip, limit }) {
    return Resume.find({ userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('-extractedText -storageKey')
      .lean()
      .exec();
  },
  count(userId) { return Resume.countDocuments({ userId }).exec(); },
  updateByIdForUser(userId, resumeId, update) {
    return Resume.findOneAndUpdate({ _id: resumeId, userId }, update, { returnDocument: 'after', runValidators: true }).exec();
  },
  deleteByIdForUser(userId, resumeId) { return Resume.findOneAndDelete({ _id: resumeId, userId }).exec(); },
  findByAttempt(resumeId, attemptId) { return Resume.findOne({ _id: resumeId, processingAttemptId: attemptId }).exec(); },
  findUploaded(limit = 50) {
    return Resume.find({ status: { $in: ['pending', 'uploaded'] } })
      .sort({ createdAt: 1 })
      .limit(limit)
      .select('_id userId processingAttemptId processingVersion')
      .lean()
      .exec();
  },
  updateAttempt(resumeId, attemptId, update, allowedStatuses) {
    const filter = { _id: resumeId, processingAttemptId: attemptId };
    if (allowedStatuses) filter.status = { $in: allowedStatuses };
    return Resume.findOneAndUpdate(
      filter,
      update,
      { returnDocument: 'after', runValidators: true }
    ).exec();
  }
};
