export function createPendingResumeDispatcher({
  Resume,
  queue,
  connection,
  logger,
  intervalMs = 5000,
  batchSize = 50,
  attempts,
  retryDelayMs
}) {
  let running = false;
  let warningLogged = false;
  let timer;

  async function dispatch() {
    if (running || connection.status !== 'ready') return 0;
    running = true;
    try {
      const pending = await Resume.find({ status: { $in: ['pending', 'uploaded'] } })
        .sort({ createdAt: 1 })
        .limit(batchSize)
        .select('_id userId processingAttemptId processingVersion')
        .lean()
        .exec();
      for (const resume of pending) {
        await queue.add('resume.process', {
          type: 'resume.process',
          resumeId: String(resume._id),
          userId: String(resume.userId),
          processingAttemptId: resume.processingAttemptId,
          processingVersion: resume.processingVersion
        }, {
          jobId: `resume-${resume._id}-${resume.processingAttemptId}`,
          attempts,
          backoff: { type: 'exponential', delay: retryDelayMs },
          removeOnComplete: { age: 24 * 60 * 60, count: 500 },
          removeOnFail: { age: 7 * 24 * 60 * 60, count: 1000 }
        });
      }
      warningLogged = false;
      return pending.length;
    } catch (error) {
      if (!warningLogged) {
        logger.warn({ errorCode: error?.code }, 'Pending resume dispatch is waiting for infrastructure');
        warningLogged = true;
      }
      return 0;
    } finally {
      running = false;
    }
  }

  return {
    dispatch,
    start() {
      timer = setInterval(dispatch, intervalMs);
      timer.unref();
      connection.on('ready', dispatch);
      void dispatch();
    },
    close() {
      clearInterval(timer);
      connection.removeListener('ready', dispatch);
    }
  };
}
