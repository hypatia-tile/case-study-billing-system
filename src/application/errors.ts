import { DomainError } from "@/domain/errors";

export class ApplicationError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "ApplicationError";
    this.code = code;
  }
}

export function toUserMessage(error: unknown): string {
  if (error instanceof DomainError || error instanceof ApplicationError) {
    return error.message;
  }
  if (error instanceof Error && error.message.includes("UNIQUE")) {
    return "The record conflicts with an existing unique value.";
  }
  return "The operation could not be completed.";
}
