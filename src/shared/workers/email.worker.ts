import { Job, Worker } from "bullmq";
import { logger } from "../utils/logger.js";
import { EMAIL_QUEUE_NAME } from "../queue/email.queue.js";
import { workerConnection } from "../../config/queue-connection.js";
import { TEmailJob } from "../types/queue.types.js";
import { QUEUE_ACTIONS } from "../constants/queue-actions.js";
import { sendSubscriptionPaymentReceiptEmail } from "../email-templates/index.js";

let emailWorker: Worker<TEmailJob> | null = null;

async function processEmailJob(job: Job<TEmailJob>) {
  switch (job.name) {
    case QUEUE_ACTIONS.SEND_SUBSCRIPTION_PAYMENT_RECEIPT: {
      const { to, name, meta } = job.data;
      await sendSubscriptionPaymentReceiptEmail(to, name, meta);
      break;
    }
    default:
      logger.warn(`Unhandled email job type: ${job.name}`);
  }
}

export function startEmailWorker() {
  if (emailWorker) {
    return emailWorker;
  }

  emailWorker = new Worker<TEmailJob>(EMAIL_QUEUE_NAME, processEmailJob, {
    connection: workerConnection,
    concurrency: 5,
  });

  emailWorker.on("ready", () => logger.info("Email worker ready"));
  emailWorker.on("failed", (job, err) => {
    logger.error(`Email job failed: ${job?.id}`, err);
  });
  emailWorker.on("error", (err) => {
    logger.error("Email worker error", err);
  });

  return emailWorker;
}

export async function stopEmailWorker() {
  if (!emailWorker) {
    return;
  }
  await emailWorker.close();
  emailWorker = null;
}
