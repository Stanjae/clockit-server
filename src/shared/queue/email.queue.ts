import { defaultQueue } from "./index.js";
import type { JobsOptions } from "bullmq";
import { TEmailJob } from "../types/queue.types.js";

export const EMAIL_QUEUE_NAME = "email";

export const emailQueue = defaultQueue(EMAIL_QUEUE_NAME);

export async function enqueueEmailJob(
  action: string,
  data: TEmailJob,
  options?: JobsOptions,
) {
  await emailQueue.add(action, data, options);
}
