import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  useAddProfileEntryMutation,
  useGetProfileQuery,
  usePatchProfileSectionMutation,
  useRemoveProfileEntryMutation,
  useUpdateProfileDetailsMutation
} from '../features/profile/profileApi';

const basicSchema = z.object({
  headline: z.string().trim().max(300).optional(),
  professionalSummary: z.string().trim().max(5000).optional(),
  currentJobTitle: z.string().trim().max(200).optional(),
  currentCompany: z.string().trim().max(200).optional(),
  totalExperienceMonths: z.preprocess(
    (value) => value === '' || value == null ? undefined : Number(value),
    z.number().int().min(0).max(1000).optional()
  )
});

const emptyProfile = {
  headline: '',
  professionalSummary: '',
  currentJobTitle: '',
  currentCompany: '',
  totalExperienceMonths: '',
  personalInformation: { location: '', phoneNumber: '' },
  careerPreferences: {
    desiredJobTitles: [],
    preferredIndustries: [],
    preferredEmploymentTypes: [],
    preferredWorkModes: [],
    willingToRelocate: false,
    noticePeriod: '',
    careerObjective: ''
  },
  education: [],
  workExperience: [],
  technicalSkills: [],
  softSkills: [],
  projects: [],
  certifications: [],
  achievements: [],
  links: {
    preferredLocations: [],
    portfolioUrl: '',
    linkedinUrl: '',
    githubUrl: '',
    personalWebsite: ''
  }
};

function CollectionCard({ title, entries, section, labelField, remove, edit }) {
  return (
    <article className="rounded-lg border border-slate-200 bg-white p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold text-slate-900">{title}</h2>
        <span className="text-sm text-slate-500">{entries?.length || 0} entries</span>
      </div>
      {!entries?.length ? (
        <p className="text-sm text-slate-500">No entries added yet.</p>
      ) : (
        <ul className="space-y-2">
          {entries.map((entry) => (
            <li key={entry._id} className="flex items-start justify-between gap-4 rounded-md bg-slate-50 p-3">
              <div>
                <p className="font-medium text-slate-800">{entry[labelField] || entry.name || 'Untitled'}</p>
                {entry.institution && <p className="text-sm text-slate-600">{entry.institution}</p>}
                {entry.company && <p className="text-sm text-slate-600">{entry.company}</p>}
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => edit(section, entry)} className="text-sm font-medium text-slate-700 hover:text-slate-950">
                  Edit
                </button>
                <button type="button" onClick={() => remove({ section, entryId: entry._id })} className="text-sm font-medium text-red-700 hover:text-red-900">
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

function textInput(draft, setDraft, field, label, options = {}) {
  return (
    <label className="text-sm font-medium text-slate-700">{label}
      <input
        type={options.type || 'text'}
        value={draft[field] ?? ''}
        onChange={(event) => setDraft({ ...draft, [field]: event.target.value })}
        className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
        placeholder={options.placeholder}
      />
    </label>
  );
}

function EntryEditor({ section, draft, setDraft, onSave, onCancel, isSaving, error }) {
  if (!draft) return null;

  const checkbox = (field, label) => (
    <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
      <input
        type="checkbox"
        checked={Boolean(draft[field])}
        onChange={(event) => setDraft({ ...draft, [field]: event.target.checked })}
        className="h-4 w-4"
      />
      {label}
    </label>
  );

  return (
    <article className="rounded-lg border border-slate-300 bg-white p-5">
      <h2 className="mb-4 font-semibold text-slate-900">Edit profile entry</h2>
      {error && <p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {section === 'education' && (
          <>
            {textInput(draft, setDraft, 'institution', 'Institution', { placeholder: 'University name' })}
            {textInput(draft, setDraft, 'degree', 'Degree')}
            {textInput(draft, setDraft, 'fieldOfStudy', 'Field of study')}
            {textInput(draft, setDraft, 'location', 'Location')}
            {textInput(draft, setDraft, 'startDate', 'Start date', { type: 'date' })}
            {textInput(draft, setDraft, 'endDate', 'End date', { type: 'date' })}
            {textInput(draft, setDraft, 'grade', 'Grade')}
            {textInput(draft, setDraft, 'gradeType', 'Grade type')}
            {checkbox('isCurrentlyStudying', 'Currently studying')}
          </>
        )}
        {section === 'experience' && (
          <>
            {textInput(draft, setDraft, 'company', 'Company')}
            {textInput(draft, setDraft, 'jobTitle', 'Job title')}
            {textInput(draft, setDraft, 'employmentType', 'Employment type')}
            {textInput(draft, setDraft, 'location', 'Location')}
            {textInput(draft, setDraft, 'workMode', 'Work mode')}
            {textInput(draft, setDraft, 'startDate', 'Start date', { type: 'date' })}
            {textInput(draft, setDraft, 'endDate', 'End date', { type: 'date' })}
            {checkbox('isCurrentlyWorking', 'Currently working')}
            {textInput(draft, setDraft, 'responsibilities', 'Responsibilities (comma separated)')}
            {textInput(draft, setDraft, 'achievements', 'Achievements (comma separated)')}
            {textInput(draft, setDraft, 'technologiesUsed', 'Technologies (comma separated)')}
          </>
        )}
        {(section === 'technical-skills' || section === 'soft-skills') && (
          <>
            {textInput(draft, setDraft, 'name', 'Skill name')}
            {textInput(draft, setDraft, 'category', 'Category')}
            <label className="text-sm font-medium text-slate-700">Proficiency level
              <select value={draft.proficiencyLevel || ''} onChange={(event) => setDraft({ ...draft, proficiencyLevel: event.target.value })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2">
                <option value="">Not specified</option>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
                <option value="expert">Expert</option>
              </select>
            </label>
            {textInput(draft, setDraft, 'yearsOfExperience', 'Years of experience', { type: 'number' })}
            {textInput(draft, setDraft, 'lastUsed', 'Last used', { type: 'date' })}
          </>
        )}
        {section === 'projects' && (
          <>
            {textInput(draft, setDraft, 'name', 'Project name')}
            {textInput(draft, setDraft, 'role', 'Role')}
            {textInput(draft, setDraft, 'startDate', 'Start date', { type: 'date' })}
            {textInput(draft, setDraft, 'endDate', 'End date', { type: 'date' })}
            {textInput(draft, setDraft, 'technologiesUsed', 'Technologies (comma separated)')}
            {textInput(draft, setDraft, 'projectUrl', 'Project URL', { type: 'url' })}
            {textInput(draft, setDraft, 'repositoryUrl', 'Repository URL', { type: 'url' })}
            {textInput(draft, setDraft, 'achievements', 'Achievements (comma separated)')}
            {checkbox('isCurrentlyWorking', 'Currently working')}
          </>
        )}
        {section === 'certifications' && (
          <>
            {textInput(draft, setDraft, 'name', 'Certification name')}
            {textInput(draft, setDraft, 'issuingOrganization', 'Issuing organization')}
            {textInput(draft, setDraft, 'issueDate', 'Issue date', { type: 'date' })}
            {textInput(draft, setDraft, 'expirationDate', 'Expiration date', { type: 'date' })}
            {textInput(draft, setDraft, 'credentialId', 'Credential ID')}
            {textInput(draft, setDraft, 'credentialUrl', 'Credential URL', { type: 'url' })}
            {checkbox('doesNotExpire', 'Does not expire')}
          </>
        )}
        {section === 'achievements' && (
          <>
            {textInput(draft, setDraft, 'title', 'Achievement title')}
            {textInput(draft, setDraft, 'issuer', 'Issuer')}
            {textInput(draft, setDraft, 'date', 'Date', { type: 'date' })}
          </>
        )}
      </div>
      <label className="mt-4 block text-sm font-medium text-slate-700">Description
        <textarea value={draft.description || ''} onChange={(event) => setDraft({ ...draft, description: event.target.value })} rows={4} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" />
      </label>
      <div className="mt-4 flex gap-2">
        <button type="button" onClick={onSave} disabled={isSaving} className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
          {isSaving ? 'Saving...' : 'Save changes'}
        </button>
        <button type="button" onClick={onCancel} disabled={isSaving} className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">
          Cancel
        </button>
      </div>
    </article>
  );
}

export default function Profile() {
  const { data, isLoading, isError } = useGetProfileQuery();
  const [patchSection, { isLoading: isPatching }] = usePatchProfileSectionMutation();
  const [updateDetails, { isLoading: isSavingDetails }] = useUpdateProfileDetailsMutation();
  const [addEntry] = useAddProfileEntryMutation();
  const [removeEntry] = useRemoveProfileEntryMutation();
  const [newSkill, setNewSkill] = useState({
    name: '',
    category: 'Technical',
    proficiencyLevel: 'intermediate',
    yearsOfExperience: '',
    lastUsed: '',
    description: ''
  });
  const [newExperience, setNewExperience] = useState({ company: '', jobTitle: '', startDate: '', isCurrentlyWorking: true });
  const [newCollection, setNewCollection] = useState({
    section: 'education',
    primary: '',
    secondary: ''
  });
  const [saveError, setSaveError] = useState('');
  const [detailsError, setDetailsError] = useState('');
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const [editingEntry, setEditingEntry] = useState(null);
  const [entryDraft, setEntryDraft] = useState(null);
  const [entryError, setEntryError] = useState('');
  const [isEntrySaving, setIsEntrySaving] = useState(false);
  const [details, setDetails] = useState({
    location: '',
    careerObjective: '',
    desiredJobTitles: '',
    preferredIndustries: '',
    preferredEmploymentTypes: '',
    preferredWorkModes: '',
    salaryMinimum: '',
    salaryMaximum: '',
    salaryCurrency: '',
    willingToRelocate: false,
    noticePeriod: '',
    preferredLocations: '',
    portfolioUrl: '',
    linkedinUrl: '',
    githubUrl: '',
    personalWebsite: ''
  });
  const profile = data?.data?.profile;

  function showToast(message, type = 'success') {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, type });
    toastTimer.current = setTimeout(() => setToast(null), 5000);
  }

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  const form = useForm({
    defaultValues: emptyProfile,
    resolver: async (values) => {
      const result = basicSchema.safeParse(values);
      if (result.success) return { values: result.data, errors: {} };
      return {
        values: {},
        errors: Object.fromEntries(result.error.issues.map((issue) => [issue.path.join('.'), { type: issue.code, message: issue.message }]))
      };
    }
  });

  useEffect(() => {
    if (profile) {
      form.reset({ ...emptyProfile, ...profile });
      setDetails({
        location: profile.personalInformation?.location || '',
        careerObjective: profile.careerPreferences?.careerObjective || '',
        desiredJobTitles: (profile.careerPreferences?.desiredJobTitles || []).join(', '),
        preferredIndustries: (profile.careerPreferences?.preferredIndustries || []).join(', '),
        preferredEmploymentTypes: (profile.careerPreferences?.preferredEmploymentTypes || []).join(', '),
        preferredWorkModes: (profile.careerPreferences?.preferredWorkModes || []).join(', '),
        salaryMinimum: profile.careerPreferences?.preferredSalaryRange?.minimum ?? '',
        salaryMaximum: profile.careerPreferences?.preferredSalaryRange?.maximum ?? '',
        salaryCurrency: profile.careerPreferences?.preferredSalaryRange?.currency || '',
        willingToRelocate: Boolean(profile.careerPreferences?.willingToRelocate),
        noticePeriod: profile.careerPreferences?.noticePeriod || '',
        preferredLocations: (profile.links?.preferredLocations || []).join(', '),
        portfolioUrl: profile.links?.portfolioUrl || '',
        linkedinUrl: profile.links?.linkedinUrl || '',
        githubUrl: profile.links?.githubUrl || '',
        personalWebsite: profile.links?.personalWebsite || ''
      });
    }
  }, [profile]);

  async function handleSave(values) {
    setSaveError('');
    try {
      await patchSection({ section: 'basic', body: values }).unwrap();
      showToast('Career profile saved successfully.');
    } catch (error) {
      const message = error?.data?.error?.message || 'Could not save profile. Please try again.';
      setSaveError(message);
      showToast(message, 'error');
    }
  }

  async function handleAddSkill() {
    if (!newSkill.name.trim()) return;
    const duplicate = (profile?.technicalSkills || []).some((entry) => (
      entry.name?.trim().toLowerCase() === newSkill.name.trim().toLowerCase()
    ));
    if (duplicate) {
      setSaveError('A skill with this name already exists');
      showToast('A skill with this name already exists.', 'error');
      return;
    }
    const body = {
      ...newSkill,
      yearsOfExperience: newSkill.yearsOfExperience === '' ? undefined : Number(newSkill.yearsOfExperience),
      lastUsed: newSkill.lastUsed || undefined
    };
    try {
      await addEntry({ section: 'technical-skills', body }).unwrap();
      setSaveError('');
      setNewSkill({
        name: '',
        category: 'Technical',
        proficiencyLevel: 'intermediate',
        yearsOfExperience: '',
        lastUsed: '',
        description: ''
      });
      showToast('Skill added successfully.');
    } catch (error) {
      showToast(error?.data?.error?.message || 'Could not add the skill. Please try again.', 'error');
    }
  }

  async function handleAddExperience() {
    if (!newExperience.company.trim() || !newExperience.jobTitle.trim()) return;
    try {
      await addEntry({ section: 'experience', body: newExperience }).unwrap();
      setNewExperience({ company: '', jobTitle: '', startDate: '', isCurrentlyWorking: true });
      showToast('Work experience added successfully.');
    } catch (error) {
      showToast(error?.data?.error?.message || 'Could not add work experience. Please try again.', 'error');
    }
  }

  async function handleAddCollectionEntry() {
    if (!newCollection.primary.trim()) return;
    let body;
    if (newCollection.section === 'education') {
      body = { institution: newCollection.primary, degree: newCollection.secondary };
    } else if (newCollection.section === 'projects') {
      body = { name: newCollection.primary, description: newCollection.secondary };
    } else if (newCollection.section === 'certifications') {
      body = { name: newCollection.primary, issuingOrganization: newCollection.secondary };
    } else if (newCollection.section === 'achievements') {
      body = { title: newCollection.primary, description: newCollection.secondary };
    } else {
      body = { name: newCollection.primary, category: 'Soft', proficiencyLevel: 'intermediate', description: newCollection.secondary };
    }
    try {
      await addEntry({ section: newCollection.section, body }).unwrap();
      setNewCollection({ ...newCollection, primary: '', secondary: '' });
      showToast('Profile entry added successfully.');
    } catch (error) {
      showToast(error?.data?.error?.message || 'Could not add the profile entry. Please try again.', 'error');
    }
  }

  function startEditing(section, entry) {
    const draft = { ...entry };
    for (const field of ['startDate', 'endDate', 'issueDate', 'expirationDate', 'lastUsed', 'date']) {
      if (typeof draft[field] === 'string' && draft[field].includes('T')) {
        draft[field] = draft[field].slice(0, 10);
      }
    }
    for (const field of ['responsibilities', 'achievements', 'technologiesUsed']) {
      if (Array.isArray(draft[field])) draft[field] = draft[field].join(', ');
    }
    setEditingEntry({ section, entryId: entry._id });
    setEntryDraft(draft);
    setEntryError('');
  }

  function cancelEditing() {
    setEditingEntry(null);
    setEntryDraft(null);
    setEntryError('');
  }

  function validateEntry(section, draft) {
    if (section === 'education' && !draft.institution?.trim()) return 'Institution is required';
    if (section === 'experience' && (!draft.company?.trim() || !draft.jobTitle?.trim())) return 'Company and job title are required';
    if (section === 'projects' && !draft.name?.trim()) return 'Project name is required';
    if (section === 'certifications' && !draft.name?.trim()) return 'Certification name is required';
    if (section === 'achievements' && !draft.title?.trim()) return 'Achievement title is required';
    if ((section === 'technical-skills' || section === 'soft-skills') && !draft.name?.trim()) return 'Skill name is required';
    if (draft.startDate && draft.endDate && draft.endDate < draft.startDate) return 'End date cannot be before start date';
    if ((section === 'experience' && draft.isCurrentlyWorking && draft.endDate)
      || (section === 'education' && draft.isCurrentlyStudying && draft.endDate)
      || (section === 'projects' && draft.isCurrentlyWorking && draft.endDate)) {
      return 'A current entry cannot have an end date';
    }
    if (section === 'certifications' && draft.doesNotExpire && draft.expirationDate) {
      return 'A non-expiring certification cannot have an expiration date';
    }
    if (draft.projectUrl && !/^https?:\/\//i.test(draft.projectUrl)) return 'Project URL must be an HTTP or HTTPS URL';
    if (draft.repositoryUrl && !/^https?:\/\//i.test(draft.repositoryUrl)) return 'Repository URL must be an HTTP or HTTPS URL';
    if (draft.credentialUrl && !/^https?:\/\//i.test(draft.credentialUrl)) return 'Credential URL must be an HTTP or HTTPS URL';
    return '';
  }

  function prepareEntry(section, draft) {
    const result = { ...draft };
    delete result.description;
    delete result._id;
    for (const field of ['responsibilities', 'achievements', 'technologiesUsed']) {
      if (typeof result[field] === 'string') {
        result[field] = result[field].split(',').map((value) => value.trim()).filter(Boolean);
      }
    }
    if (section === 'technical-skills' || section === 'soft-skills') {
      if (result.yearsOfExperience === '') delete result.yearsOfExperience;
      else if (result.yearsOfExperience != null) result.yearsOfExperience = Number(result.yearsOfExperience);
      if (draft.description) result.description = draft.description;
    }
    if (section === 'education') result.description = draft.description || undefined;
    if (section === 'experience') result.description = draft.description || undefined;
    if (section === 'projects') result.description = draft.description || undefined;
    if (section === 'achievements') result.description = draft.description || undefined;
    if (draft._id) result._id = draft._id;
    return Object.fromEntries(Object.entries(result).filter(([, value]) => value !== '' && value !== undefined));
  }

  async function saveEntry() {
    if (!editingEntry || !entryDraft) return;
    const validationError = validateEntry(editingEntry.section, entryDraft);
    if (validationError) {
      setEntryError(validationError);
      showToast(validationError, 'error');
      return;
    }
    const sectionMap = {
      education: ['education', 'education'],
      experience: ['experience', 'workExperience'],
      'technical-skills': ['technical-skills', 'technicalSkills'],
      'soft-skills': ['soft-skills', 'softSkills'],
      projects: ['projects', 'projects'],
      certifications: ['certifications', 'certifications'],
      achievements: ['achievements', 'achievements']
    };
    const [routeSection, profileSection] = sectionMap[editingEntry.section];
    const entries = (profile?.[profileSection] || []).map((entry) => ({ ...entry }));
    const entryIndex = entries.findIndex((entry) => entry._id === editingEntry.entryId);
    if (entryIndex < 0) {
      setEntryError('This entry is no longer available');
      showToast('This entry is no longer available.', 'error');
      return;
    }
    const updatedEntry = prepareEntry(editingEntry.section, entryDraft);
    if (editingEntry.section === 'technical-skills' || editingEntry.section === 'soft-skills') {
      const duplicate = entries.some((entry, index) => (
        index !== entryIndex
        && entry.name?.trim().toLowerCase() === updatedEntry.name?.trim().toLowerCase()
      ));
      if (duplicate) {
        setEntryError('A skill with this name already exists');
        showToast('A skill with this name already exists.', 'error');
        return;
      }
    }
    entries[entryIndex] = updatedEntry;
    setIsEntrySaving(true);
    setEntryError('');
    try {
      await patchSection({ section: routeSection, body: entries }).unwrap();
      cancelEditing();
      showToast('Profile entry updated successfully.');
    } catch (error) {
      const message = error?.data?.error?.message || 'Could not save the entry. Please try again.';
      setEntryError(message);
      showToast(message, 'error');
    } finally {
      setIsEntrySaving(false);
    }
  }

  async function handleRemove(args) {
    if (!window.confirm('Remove this entry?')) return;
    try {
      await removeEntry(args).unwrap();
      showToast('Profile entry removed successfully.');
    } catch (error) {
      showToast(error?.data?.error?.message || 'Could not remove the entry. Please try again.', 'error');
    }
  }

  async function handleSaveDetails() {
    setDetailsError('');
    const minimum = details.salaryMinimum === '' ? undefined : Number(details.salaryMinimum);
    const maximum = details.salaryMaximum === '' ? undefined : Number(details.salaryMaximum);
    const currency = details.salaryCurrency.trim();
    if (minimum != null && !Number.isFinite(minimum)) {
      setDetailsError('Salary minimum must be a valid number');
      showToast('Salary minimum must be a valid number.', 'error');
      return;
    }
    if (maximum != null && !Number.isFinite(maximum)) {
      setDetailsError('Salary maximum must be a valid number');
      showToast('Salary maximum must be a valid number.', 'error');
      return;
    }
    if (minimum != null && maximum != null && maximum < minimum) {
      setDetailsError('Salary maximum cannot be below the minimum');
      showToast('Salary maximum cannot be below the minimum.', 'error');
      return;
    }
    if (currency && !/^[A-Za-z]{3}$/.test(currency)) {
      setDetailsError('Salary currency must be a three-letter code');
      showToast('Salary currency must be a three-letter code.', 'error');
      return;
    }
    try {
      await updateDetails({
        personalInformation: { location: details.location },
        careerPreferences: {
          careerObjective: details.careerObjective,
          desiredJobTitles: details.desiredJobTitles.split(',').map((value) => value.trim()).filter(Boolean),
          preferredIndustries: details.preferredIndustries.split(',').map((value) => value.trim()).filter(Boolean),
          preferredEmploymentTypes: details.preferredEmploymentTypes.split(',').map((value) => value.trim()).filter(Boolean),
          preferredWorkModes: details.preferredWorkModes.split(',').map((value) => value.trim()).filter(Boolean),
          preferredSalaryRange: {
            minimum: minimum ?? null,
            maximum: maximum ?? null,
            currency: currency ? currency.toUpperCase() : null
          },
          willingToRelocate: details.willingToRelocate,
          noticePeriod: details.noticePeriod
        },
        links: {
          preferredLocations: details.preferredLocations.split(',').map((value) => value.trim()).filter(Boolean),
          portfolioUrl: details.portfolioUrl,
          linkedinUrl: details.linkedinUrl,
          githubUrl: details.githubUrl,
          personalWebsite: details.personalWebsite
        }
      }).unwrap();
      showToast('Career preferences and links saved successfully.');
    } catch (error) {
      const message = error?.data?.error?.message || 'Could not save profile details. Please try again.';
      setDetailsError(message);
      showToast(message, 'error');
    }
  }

  if (isLoading) return <p role="status" className="text-slate-600">Loading profile...</p>;
  if (isError) return <p role="alert" className="text-red-700">Could not load your career profile.</p>;

  return (
    <section aria-labelledby="profile-title" className="space-y-6">
      {toast && (
        <div
          role={toast.type === 'error' ? 'alert' : 'status'}
          aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
          className={`fixed right-4 top-4 z-50 flex max-w-sm items-start gap-4 rounded-lg border p-4 shadow-lg ${
            toast.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          <p className="flex-1 text-sm font-medium">{toast.message}</p>
          <button
            type="button"
            onClick={() => {
              if (toastTimer.current) clearTimeout(toastTimer.current);
              setToast(null);
            }}
            aria-label="Dismiss notification"
            className="text-sm font-semibold"
          >
            Dismiss
          </button>
        </div>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 id="profile-title" className="text-2xl font-semibold text-slate-900">Career Profile</h1>
          <p className="mt-1 text-slate-600">Manage the source of truth for your career information.</p>
        </div>
        {profile?.completion && (
          <div className="w-full max-w-xs" aria-label={`Profile ${profile.completion.percentage}% complete`}>
            <div className="mb-1 flex justify-between text-sm"><span>Profile completion</span><strong>{profile.completion.percentage}%</strong></div>
            <div className="h-2 rounded-full bg-slate-200"><div className="h-2 rounded-full bg-emerald-600" style={{ width: `${profile.completion.percentage}%` }} /></div>
          </div>
        )}
      </div>

      {saveError && <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{saveError}</p>}

      <form onSubmit={form.handleSubmit(handleSave)} className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="mb-4 font-semibold text-slate-900">Professional information</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm font-medium text-slate-700">Headline
            <input {...form.register('headline')} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" placeholder="Senior Software Engineer" />
          </label>
          <label className="text-sm font-medium text-slate-700">Current job title
            <input {...form.register('currentJobTitle')} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm font-medium text-slate-700">Current company
            <input {...form.register('currentCompany')} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm font-medium text-slate-700">Experience (months)
            <input type="number" {...form.register('totalExperienceMonths')} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" />
          </label>
        </div>
        <label className="mt-4 block text-sm font-medium text-slate-700">Professional summary
          <textarea {...form.register('professionalSummary')} rows={5} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" />
        </label>
        {Object.entries(form.formState.errors).map(([field, error]) => (
          <p key={field} className="mt-1 text-sm text-red-700">{error.message}</p>
        ))}
        <div className="mt-4 flex gap-2">
          <button type="submit" disabled={isPatching} className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
            {isPatching ? 'Saving...' : 'Save profile'}
          </button>
          <button type="button" onClick={() => form.reset(profile ? { ...emptyProfile, ...profile } : emptyProfile)} className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">
            Cancel
          </button>
        </div>
      </form>

      <article className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="mb-4 font-semibold text-slate-900">Career preferences and links</h2>
        {detailsError && <p role="alert" className="mb-3 text-sm text-red-700">{detailsError}</p>}
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm font-medium text-slate-700">Location
            <input value={details.location} onChange={(event) => setDetails({ ...details, location: event.target.value })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm font-medium text-slate-700">Desired job titles
            <input value={details.desiredJobTitles} onChange={(event) => setDetails({ ...details, desiredJobTitles: event.target.value })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" placeholder="Engineer, Analyst" />
          </label>
          <label className="text-sm font-medium text-slate-700">Preferred industries
            <input value={details.preferredIndustries} onChange={(event) => setDetails({ ...details, preferredIndustries: event.target.value })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" placeholder="Technology, Finance" />
          </label>
          <label className="text-sm font-medium text-slate-700">Employment types
            <input value={details.preferredEmploymentTypes} onChange={(event) => setDetails({ ...details, preferredEmploymentTypes: event.target.value })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" placeholder="Full-time, Contract" />
          </label>
          <label className="text-sm font-medium text-slate-700">Work modes
            <input value={details.preferredWorkModes} onChange={(event) => setDetails({ ...details, preferredWorkModes: event.target.value })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" placeholder="Remote, Hybrid, On-site" />
          </label>
          <label className="text-sm font-medium text-slate-700">Minimum salary
            <input type="number" min="0" value={details.salaryMinimum} onChange={(event) => setDetails({ ...details, salaryMinimum: event.target.value })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm font-medium text-slate-700">Maximum salary
            <input type="number" min="0" value={details.salaryMaximum} onChange={(event) => setDetails({ ...details, salaryMaximum: event.target.value })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm font-medium text-slate-700">Salary currency
            <input value={details.salaryCurrency} maxLength={3} onChange={(event) => setDetails({ ...details, salaryCurrency: event.target.value.toUpperCase() })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" placeholder="USD" />
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input type="checkbox" checked={details.willingToRelocate} onChange={(event) => setDetails({ ...details, willingToRelocate: event.target.checked })} className="h-4 w-4" />
            Willing to relocate
          </label>
          <label className="text-sm font-medium text-slate-700">Notice period
            <input value={details.noticePeriod} onChange={(event) => setDetails({ ...details, noticePeriod: event.target.value })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" placeholder="e.g. 30 days" />
          </label>
          <label className="text-sm font-medium text-slate-700">Preferred locations
            <input value={details.preferredLocations} onChange={(event) => setDetails({ ...details, preferredLocations: event.target.value })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" placeholder="Pune, Remote" />
          </label>
          <label className="text-sm font-medium text-slate-700">Portfolio URL
            <input type="url" value={details.portfolioUrl} onChange={(event) => setDetails({ ...details, portfolioUrl: event.target.value })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm font-medium text-slate-700">LinkedIn URL
            <input type="url" value={details.linkedinUrl} onChange={(event) => setDetails({ ...details, linkedinUrl: event.target.value })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm font-medium text-slate-700">GitHub URL
            <input type="url" value={details.githubUrl} onChange={(event) => setDetails({ ...details, githubUrl: event.target.value })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm font-medium text-slate-700">Personal website
            <input type="url" value={details.personalWebsite} onChange={(event) => setDetails({ ...details, personalWebsite: event.target.value })} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" />
          </label>
        </div>
        <label className="mt-4 block text-sm font-medium text-slate-700">Career objective
          <textarea value={details.careerObjective} onChange={(event) => setDetails({ ...details, careerObjective: event.target.value })} rows={4} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2" />
        </label>
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={handleSaveDetails} disabled={isSavingDetails} className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
            {isSavingDetails ? 'Saving...' : 'Save preferences and links'}
          </button>
          <button type="button" onClick={() => {
            setDetails({
              location: profile?.personalInformation?.location || '',
              careerObjective: profile?.careerPreferences?.careerObjective || '',
              desiredJobTitles: (profile?.careerPreferences?.desiredJobTitles || []).join(', '),
              preferredIndustries: (profile?.careerPreferences?.preferredIndustries || []).join(', '),
              preferredEmploymentTypes: (profile?.careerPreferences?.preferredEmploymentTypes || []).join(', '),
              preferredWorkModes: (profile?.careerPreferences?.preferredWorkModes || []).join(', '),
              salaryMinimum: profile?.careerPreferences?.preferredSalaryRange?.minimum ?? '',
              salaryMaximum: profile?.careerPreferences?.preferredSalaryRange?.maximum ?? '',
              salaryCurrency: profile?.careerPreferences?.preferredSalaryRange?.currency || '',
              willingToRelocate: Boolean(profile?.careerPreferences?.willingToRelocate),
              noticePeriod: profile?.careerPreferences?.noticePeriod || '',
              preferredLocations: (profile?.links?.preferredLocations || []).join(', '),
              portfolioUrl: profile?.links?.portfolioUrl || '',
              linkedinUrl: profile?.links?.linkedinUrl || '',
              githubUrl: profile?.links?.githubUrl || '',
              personalWebsite: profile?.links?.personalWebsite || ''
            });
            setDetailsError('');
          }} className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">
            Cancel
          </button>
        </div>
      </article>

      <div className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="mb-3 font-semibold text-slate-900">Add technical skill</h2>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input value={newSkill.name} onChange={(event) => setNewSkill({ ...newSkill, name: event.target.value })} className="flex-1 rounded-md border border-slate-300 px-3 py-2" placeholder="React" />
            <input value={newSkill.category} onChange={(event) => setNewSkill({ ...newSkill, category: event.target.value })} className="rounded-md border border-slate-300 px-3 py-2" placeholder="Category" />
            <select value={newSkill.proficiencyLevel} onChange={(event) => setNewSkill({ ...newSkill, proficiencyLevel: event.target.value })} className="rounded-md border border-slate-300 px-3 py-2">
              <option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option><option value="expert">Expert</option>
            </select>
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            <input type="number" min="0" max="80" value={newSkill.yearsOfExperience} onChange={(event) => setNewSkill({ ...newSkill, yearsOfExperience: event.target.value })} className="rounded-md border border-slate-300 px-3 py-2" placeholder="Years" />
            <input type="date" value={newSkill.lastUsed} onChange={(event) => setNewSkill({ ...newSkill, lastUsed: event.target.value })} className="rounded-md border border-slate-300 px-3 py-2" />
            <input value={newSkill.description} onChange={(event) => setNewSkill({ ...newSkill, description: event.target.value })} className="rounded-md border border-slate-300 px-3 py-2" placeholder="Description" />
          </div>
          <div className="mt-2">
            <button type="button" onClick={handleAddSkill} className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white">Add</button>
          </div>
        </article>

        <article className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="mb-3 font-semibold text-slate-900">Add work experience</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            <input value={newExperience.company} onChange={(event) => setNewExperience({ ...newExperience, company: event.target.value })} className="rounded-md border border-slate-300 px-3 py-2" placeholder="Company" />
            <input value={newExperience.jobTitle} onChange={(event) => setNewExperience({ ...newExperience, jobTitle: event.target.value })} className="rounded-md border border-slate-300 px-3 py-2" placeholder="Job title" />
            <input type="date" value={newExperience.startDate} onChange={(event) => setNewExperience({ ...newExperience, startDate: event.target.value })} className="rounded-md border border-slate-300 px-3 py-2" />
            <button type="button" onClick={handleAddExperience} className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white">Add experience</button>
          </div>
        </article>

        <article className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="mb-3 font-semibold text-slate-900">Add profile entry</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            <select value={newCollection.section} onChange={(event) => setNewCollection({ ...newCollection, section: event.target.value })} className="rounded-md border border-slate-300 px-3 py-2">
              <option value="education">Education</option>
              <option value="soft-skills">Soft skill</option>
              <option value="projects">Project</option>
              <option value="certifications">Certification</option>
              <option value="achievements">Achievement</option>
            </select>
            <input value={newCollection.primary} onChange={(event) => setNewCollection({ ...newCollection, primary: event.target.value })} className="rounded-md border border-slate-300 px-3 py-2" placeholder="Name or institution" />
            <input value={newCollection.secondary} onChange={(event) => setNewCollection({ ...newCollection, secondary: event.target.value })} className="rounded-md border border-slate-300 px-3 py-2" placeholder="Degree, organization, or description" />
            <button type="button" onClick={handleAddCollectionEntry} className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white">Add entry</button>
          </div>
        </article>
      </div>

      {editingEntry && entryDraft && (
        <EntryEditor
          section={editingEntry.section}
          draft={entryDraft}
          setDraft={setEntryDraft}
          onSave={saveEntry}
          onCancel={cancelEditing}
          isSaving={isEntrySaving}
          error={entryError}
        />
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <CollectionCard title="Work experience" entries={profile?.workExperience} section="experience" labelField="jobTitle" remove={handleRemove} edit={startEditing} />
        <CollectionCard title="Education" entries={profile?.education} section="education" labelField="degree" remove={handleRemove} edit={startEditing} />
        <CollectionCard title="Technical skills" entries={profile?.technicalSkills} section="technical-skills" labelField="name" remove={handleRemove} edit={startEditing} />
        <CollectionCard title="Soft skills" entries={profile?.softSkills} section="soft-skills" labelField="name" remove={handleRemove} edit={startEditing} />
        <CollectionCard title="Projects" entries={profile?.projects} section="projects" labelField="name" remove={handleRemove} edit={startEditing} />
        <CollectionCard title="Certifications" entries={profile?.certifications} section="certifications" labelField="name" remove={handleRemove} edit={startEditing} />
        <CollectionCard title="Achievements" entries={profile?.achievements} section="achievements" labelField="title" remove={handleRemove} edit={startEditing} />
      </div>
    </section>
  );
}
