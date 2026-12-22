import { api } from '../../services/api';

export const resumeApi = api.injectEndpoints({
  endpoints: (build) => ({
    getResumes: build.query({
      query: ({ page = 1, limit = 20 } = {}) => `resumes?page=${page}&limit=${limit}`,
      providesTags: (result) => [
        'Resume',
        ...(result?.data?.resumes?.map((resume) => ({ type: 'Resume', id: resume._id })) || [])
      ]
    }),
    getResume: build.query({
      query: (id) => `resumes/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'Resume', id }]
    }),
    uploadResume: build.mutation({
      query: (file) => {
        const form = new FormData();
        form.append('resume', file);
        return { url: 'resumes', method: 'POST', body: form };
      },
      invalidatesTags: ['Resume']
    }),
    retryResume: build.mutation({
      query: (id) => ({ url: `resumes/${id}/retry`, method: 'POST' }),
      invalidatesTags: (_result, _error, id) => ['Resume', { type: 'Resume', id }]
    }),
    deleteResume: build.mutation({
      query: (id) => ({ url: `resumes/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Resume']
    })
  })
});

export const {
  useGetResumesQuery,
  useGetResumeQuery,
  useUploadResumeMutation,
  useRetryResumeMutation,
  useDeleteResumeMutation
} = resumeApi;
