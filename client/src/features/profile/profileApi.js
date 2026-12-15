import { api } from '../../services/api';

export const profileApi = api.injectEndpoints({
  endpoints: (build) => ({
    getProfile: build.query({
      query: () => 'profile',
      providesTags: ['CareerProfile']
    }),
    saveProfile: build.mutation({
      query: (profile) => ({
        url: 'profile',
        method: profile ? 'PUT' : 'POST',
        body: profile
      }),
      invalidatesTags: ['CareerProfile']
    }),
    patchProfileSection: build.mutation({
      query: ({ section, body }) => ({
        url: `profile/${section}`,
        method: 'PATCH',
        body
      }),
      invalidatesTags: ['CareerProfile']
    }),
    updateProfileDetails: build.mutation({
      query: (body) => ({
        url: 'profile/details',
        method: 'PATCH',
        body
      }),
      invalidatesTags: ['CareerProfile']
    }),
    addProfileEntry: build.mutation({
      query: ({ section, body }) => ({
        url: `profile/${section}`,
        method: 'POST',
        body
      }),
      invalidatesTags: ['CareerProfile']
    }),
    removeProfileEntry: build.mutation({
      query: ({ section, entryId }) => ({
        url: `profile/${section}/${entryId}`,
        method: 'DELETE'
      }),
      invalidatesTags: ['CareerProfile']
    })
  })
});

api.enhanceEndpoints({ addTagTypes: ['CareerProfile'] });

export const {
  useGetProfileQuery,
  useSaveProfileMutation,
  usePatchProfileSectionMutation,
  useUpdateProfileDetailsMutation,
  useAddProfileEntryMutation,
  useRemoveProfileEntryMutation
} = profileApi;
