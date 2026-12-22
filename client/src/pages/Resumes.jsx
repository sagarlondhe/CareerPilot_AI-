import { useEffect, useRef, useState } from 'react';
import { FileText, Download, RefreshCw, Trash2, Upload } from 'lucide-react';
import {
  useDeleteResumeMutation,
  useGetResumeQuery,
  useGetResumesQuery,
  useRetryResumeMutation,
  useUploadResumeMutation
} from '../features/resume/resumeApi';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), 2);
  return `${(bytes / (1024 ** index)).toFixed(index ? 1 : 0)} ${units[index]}`;
}

export default function Resumes() {
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);
  const [message, setMessage] = useState('');
  const inputRef = useRef(null);
  const { data, isLoading, isError, refetch: refetchResumes } = useGetResumesQuery({ page, limit: 20 });
  const {
    data: detailData,
    isFetching: detailLoading,
    refetch: refetchDetails
  } = useGetResumeQuery(selectedId, { skip: !selectedId });
  const [uploadResume, { isLoading: uploading }] = useUploadResumeMutation();
  const [retryResume, { isLoading: retrying }] = useRetryResumeMutation();
  const [deleteResume, { isLoading: deleting }] = useDeleteResumeMutation();

  async function handleUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setMessage('');
    try {
      const result = await uploadResume(file).unwrap();
      setSelectedId(result.data.resume._id);
      setMessage(result.data.processingQueued
        ? 'Resume uploaded and queued for processing.'
        : 'Resume saved securely. Processing will start when the queue is available.');
    } catch (error) {
      setMessage(error?.data?.error?.message || 'Could not upload the resume.');
    } finally {
      event.target.value = '';
    }
  }

  async function handleRetry(id) {
    try {
      await retryResume(id).unwrap();
      setMessage('Resume processing retried.');
    } catch (error) {
      setMessage(error?.data?.error?.message || 'Could not retry processing.');
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this resume and its stored file?')) return;
    try {
      await deleteResume(id).unwrap();
      setSelectedId(null);
      setMessage('Resume deleted.');
    } catch (error) {
      setMessage(error?.data?.error?.message || 'Could not delete the resume.');
    }
  }

  const resumes = data?.data?.resumes || [];
  const meta = data?.meta || {};
  const resume = detailData?.data?.resume;
  const hasPendingListItems = resumes.some((item) => (
    ['pending', 'uploaded', 'processing'].includes(item.status)
  ));
  const selectedResumePending = Boolean(
    resume && ['pending', 'uploaded', 'processing'].includes(resume.status)
  );

  useEffect(() => {
    if (!hasPendingListItems && !selectedResumePending) return undefined;
    const timer = setInterval(() => {
      refetchResumes();
      if (selectedResumePending) refetchDetails();
    }, 5000);
    return () => clearInterval(timer);
  }, [hasPendingListItems, selectedResumePending, refetchDetails, refetchResumes]);

  return (
    <section aria-labelledby="resumes-title" className="space-y-6">
      <div>
        <h1 id="resumes-title" className="text-2xl font-semibold text-slate-900">Resume Management</h1>
        <p className="mt-1 text-sm text-slate-600">Upload PDF or DOCX resumes for private processing and review.</p>
      </div>

      {message && <p role="status" className="rounded-md border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">{message}</p>}

      <article className="rounded-lg border border-slate-200 bg-white p-5">
        <input ref={inputRef} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={handleUpload} className="hidden" />
        <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading} className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
          <Upload size={16} /> {uploading ? 'Uploading...' : 'Upload resume'}
        </button>
        <p className="mt-2 text-xs text-slate-500">PDF or DOCX, maximum 10 MB.</p>
      </article>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <article className="rounded-lg border border-slate-200 bg-white">
          {isLoading ? (
            <p className="p-5 text-sm text-slate-500" role="status">Loading resumes...</p>
          ) : isError ? (
            <p className="p-5 text-sm text-red-700" role="alert">Could not load resumes.</p>
          ) : resumes.length === 0 ? (
            <div className="p-8 text-center text-slate-600">
              <FileText className="mx-auto mb-3 text-slate-400" />
              <p>No resumes uploaded yet.</p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {resumes.map((item) => (
                <li key={item._id}>
                  <button type="button" onClick={() => setSelectedId(item._id)} className={`w-full px-5 py-4 text-left hover:bg-slate-50 ${selectedId === item._id ? 'bg-slate-50' : ''}`}>
                    <span className="flex items-start justify-between gap-4">
                      <span>
                        <span className="block font-medium text-slate-900">{item.originalName}</span>
                        <span className="mt-1 block text-xs text-slate-500">{item.extension.toUpperCase()} · {formatBytes(item.size)} · {new Date(item.createdAt).toLocaleString()}</span>
                      </span>
                      <span className="text-xs font-medium text-slate-600">{item.status}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {meta.totalPages > 1 && (
            <div className="flex justify-between border-t border-slate-200 p-3 text-sm">
              <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span>Page {page} of {meta.totalPages}</span>
              <button type="button" disabled={page >= meta.totalPages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          )}
        </article>

        <article className="rounded-lg border border-slate-200 bg-white p-5">
          {!selectedId ? (
            <p className="text-sm text-slate-500">Select a resume to view details.</p>
          ) : detailLoading ? (
            <p className="text-sm text-slate-500" role="status">Loading details...</p>
          ) : resume ? (
            <div className="space-y-4">
              <h2 className="font-semibold text-slate-900">{resume.originalName}</h2>
              <dl className="grid grid-cols-2 gap-2 text-sm">
                <dt className="text-slate-500">Status</dt><dd>{resume.status}</dd>
                <dt className="text-slate-500">Extraction</dt><dd>{resume.extractionStatus}</dd>
                <dt className="text-slate-500">Parsing</dt><dd>{resume.parsingStatus}</dd>
              </dl>
              {resume.error?.message && (
                <p
                  role={resume.error.code === 'QUEUE_UNAVAILABLE' ? 'status' : 'alert'}
                  className={`rounded-md p-3 text-sm ${resume.error.code === 'QUEUE_UNAVAILABLE' ? 'bg-amber-50 text-amber-800' : 'bg-red-50 text-red-700'}`}
                >
                  {resume.error.message}
                </p>
              )}
              {resume.extractedText && <details><summary className="cursor-pointer text-sm font-medium">Extracted text preview</summary><p className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap text-xs text-slate-600">{resume.extractedText.slice(0, 3000)}</p></details>}
              {resume.parsedData && <pre className="max-h-64 overflow-auto rounded-md bg-slate-50 p-3 text-xs">{JSON.stringify(resume.parsedData, null, 2)}</pre>}
              <div className="flex flex-wrap gap-2">
                <a href={`/api/v1/resumes/${resume._id}/download`} download className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-2 text-sm"><Download size={15} /> Download</a>
                {resume.status === 'failed' && resume.error?.retryable && <button type="button" disabled={retrying} onClick={() => handleRetry(resume._id)} className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-2 text-sm"><RefreshCw size={15} /> Retry</button>}
                <button type="button" disabled={deleting} onClick={() => handleDelete(resume._id)} className="inline-flex items-center gap-1 rounded-md border border-red-200 px-3 py-2 text-sm text-red-700"><Trash2 size={15} /> Delete</button>
              </div>
            </div>
          ) : (
            <p role="alert" className="text-sm text-red-700">Could not load resume details.</p>
          )}
        </article>
      </div>
    </section>
  );
}
