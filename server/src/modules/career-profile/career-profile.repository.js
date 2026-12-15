import { CareerProfile } from './models/CareerProfile.js';

export const careerProfileRepository = {
  findByUserId(userId) {
    return CareerProfile.findOne({ userId }).exec();
  },

  create(userId, fields) {
    return CareerProfile.create({ userId, ...fields });
  },

  replace(userId, fields) {
    return CareerProfile.findOneAndUpdate(
      { userId },
      { $set: fields },
      { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true }
    ).exec();
  },

  updateSection(userId, section, fields) {
    let update;
    if (section === 'basic') {
      update = { $set: fields };
    } else if (['personalInformation', 'careerPreferences', 'links'].includes(section)) {
      update = nestedFieldUpdate(fields, section);
    } else {
      update = { $set: { [section]: fields } };
    }
    return CareerProfile.findOneAndUpdate(
      { userId },
      update,
      { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true }
    ).exec();
  },

  updateDetails(userId, fields) {
    const update = { $set: {}, $unset: {} };
    for (const section of ['personalInformation', 'careerPreferences', 'links']) {
      if (fields[section]) {
        const sectionUpdate = nestedFieldUpdate(fields[section], section);
        Object.assign(update.$set, sectionUpdate.$set);
        Object.assign(update.$unset, sectionUpdate.$unset || {});
      }
    }
    if (!Object.keys(update.$unset).length) delete update.$unset;
    return CareerProfile.findOneAndUpdate(
      { userId },
      update,
      { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true }
    ).exec();
  },

  addSkill(userId, section, skill) {
    const entry = { ...skill, name: skill.name.trim() };
    const namePattern = new RegExp(`^\\s*${escapeRegExp(entry.name)}\\s*$`, 'i');
    const filter = {
      userId,
      [section]: {
        $not: {
          $elemMatch: { name: namePattern }
        }
      }
    };
    const addToExistingProfile = () => CareerProfile.findOneAndUpdate(
      filter,
      { $push: { [section]: entry } },
      { returnDocument: 'after', runValidators: true }
    ).exec();

    return addToExistingProfile().then(async (profile) => {
      if (profile) return profile;
      if (await CareerProfile.exists({ userId })) {
        return addToExistingProfile();
      }
      try {
        return await CareerProfile.create({ userId, [section]: [entry] });
      } catch (error) {
        if (error?.code !== 11000) throw error;
        return addToExistingProfile();
      }
    });
  },

  addEntry(userId, section, entry) {
    return CareerProfile.findOneAndUpdate(
      { userId },
      { $push: { [section]: entry } },
      { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true }
    ).exec();
  },

  removeEntry(userId, section, entryId) {
    return CareerProfile.findOneAndUpdate(
      { userId, [`${section}._id`]: entryId },
      { $pull: { [section]: { _id: entryId } } },
      { returnDocument: 'after', runValidators: true }
    ).exec();
  }
};

function nestedFieldUpdate(fields, prefix) {
  const update = { $set: {}, $unset: {} };
  for (const [key, value] of Object.entries(fields)) {
    const path = `${prefix}.${key}`;
    if (value === undefined) continue;
    if (value === null) {
      update.$unset[path] = 1;
      continue;
    }
    if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
      const nested = nestedFieldUpdate(value, path);
      Object.assign(update.$set, nested.$set);
      Object.assign(update.$unset, nested.$unset);
    } else {
      update.$set[path] = value;
    }
  }
  if (!Object.keys(update.$unset).length) delete update.$unset;
  return update;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
