export function createResumeProcessor({ Resume, env, extractText, parseWithAI, logger }) {
  return async (job) => {
    if (job.name !== 'resume.process' || job.data?.type !== 'resume.process') {
      throw new Error('Unsupported resume job type');
    }
    const resume = await Resume.findOneAndUpdate({
      _id: job.data.resumeId,
      userId: job.data.userId,
      processingAttemptId: job.data.processingAttemptId,
      processingVersion: job.data.processingVersion,
      status: { $in: ['pending', 'uploaded', 'failed'] }
    }, {
      $set: {
        status: 'processing',
        extractionStatus: 'processing',
        processingStartedAt: new Date()
      },
      $unset: { error: 1 }
    }, { returnDocument: 'after' }).exec();
    if (!resume) {
      logger.info({ jobId: job.id }, 'Resume job ignored because it is stale or deleted');
      return { ignored: true };
    }

    let stage = 'extraction';
    try {
      const text = await extractText(resume);
      const savedExtraction = await Resume.findOneAndUpdate(
        {
          _id: resume._id,
          processingAttemptId: job.data.processingAttemptId,
          processingVersion: job.data.processingVersion,
          status: 'processing'
        },
        { $set: { extractionStatus: 'completed', extractedText: text } }
      ).exec();
      if (!savedExtraction) return { ignored: true };

      if (env.AI_PROVIDER === 'disabled' || !env.AI_API_KEY) {
        const markedComplete = await Resume.findOneAndUpdate(
          {
            _id: resume._id,
            processingAttemptId: job.data.processingAttemptId,
            processingVersion: job.data.processingVersion,
            status: 'processing'
          },
          {
            $set: {
              status: 'completed',
              parsingStatus: 'unavailable',
              processingCompletedAt: new Date()
            }
          }
        ).exec();
        if (!markedComplete) return { ignored: true };
        return { processed: true, ai: 'unavailable' };
      }

      const parsingStarted = await Resume.findOneAndUpdate(
        {
          _id: resume._id,
          processingAttemptId: job.data.processingAttemptId,
          processingVersion: job.data.processingVersion,
          status: 'processing'
        },
        { $set: { parsingStatus: 'processing' } }
      ).exec();
      if (!parsingStarted) return { ignored: true };
      stage = 'parsing';
      const parsed = await parseWithAI(text);
      const completed = await Resume.findOneAndUpdate(
        {
          _id: resume._id,
          processingAttemptId: job.data.processingAttemptId,
          processingVersion: job.data.processingVersion,
          status: 'processing'
        },
        {
          $set: {
            status: 'completed',
            parsingStatus: 'completed',
            parsedData: parsed,
            processingCompletedAt: new Date()
          }
        }
      ).exec();
      if (!completed) return { ignored: true };
      return { processed: true, ai: 'completed' };
    } catch (error) {
      const terminalDocumentOutcome = error.code === 'OCR_REQUIRED'
        || error.code === 'EMPTY_DOCUMENT'
        || error.code === 'UNSUPPORTED_FORMAT';
      const permanent = terminalDocumentOutcome || error.retryable === false;
      const failureSaved = await Resume.findOneAndUpdate(
        {
          _id: resume._id,
          processingAttemptId: job.data.processingAttemptId,
          processingVersion: job.data.processingVersion,
          status: 'processing'
        },
        {
          $set: {
            status: terminalDocumentOutcome ? 'completed' : 'failed',
            extractionStatus: stage === 'extraction'
              ? (error.code === 'OCR_REQUIRED' || error.code === 'EMPTY_DOCUMENT' ? 'unsupported' : 'failed')
              : 'completed',
            parsingStatus: stage === 'parsing' ? 'failed' : 'unavailable',
            processingFailedAt: new Date(),
            error: {
              code: error.code || 'RESUME_PROCESSING_FAILED',
              message: permanent ? error.message : 'Resume processing could not be completed',
              retryable: permanent ? false : error.retryable !== false
            }
          }
        }
      ).exec();
      if (!failureSaved) return { ignored: true };
      if (permanent) return { processed: false, permanent: true };
      throw error;
    }
  };
}
