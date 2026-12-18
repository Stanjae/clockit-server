import { Queue } from "bullmq";
import { queueConnection } from "../../config/queue-connection.js";

export const defaultQueue = (name: string) =>
  new Queue(name, {
    connection: queueConnection,
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 1500,
      },
      removeOnComplete: 100,
      removeOnFail: 200,
    },
  });
