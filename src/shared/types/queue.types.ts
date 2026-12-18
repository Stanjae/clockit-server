export type TDispatchJob = {
  dispatchId: string;
  dispatchAttemptId?: string;
};

export type TEmailJob = {
  to: string;
  name: string;
  meta?: Record<string, string | number>;
};

export type TNotificationJob = {
  dispatchId?: string;
  dispatchAttemptId?: string;
  riderId?: string;
};
