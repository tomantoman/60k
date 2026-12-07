import type { RequestStatus } from "./db";

export const requestTransitions: Record<RequestStatus, readonly RequestStatus[]> = {
  pending: ["accepted", "declined"],
  accepted: ["completed"],
  completed: [],
  declined: [],
};
