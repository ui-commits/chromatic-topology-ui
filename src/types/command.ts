import type { AcceptedCommand, Capability, EntityId } from "./domain";

export interface CommandParseResult {
  raw: string;
  intent: string;
  capability: Capability;
  targetIds: readonly EntityId[];
  parameters: Record<string, unknown>;
  confidence: number;
}

export type CommandValidationStage =
  | "schema"
  | "semantic"
  | "authorization"
  | "preconditions"
  | "materialization";

export interface CommandValidationFailure {
  stage: CommandValidationStage;
  code: string;
  message: string;
}

export type CommandPipelineResult =
  | {
      success: true;
      command: AcceptedCommand;
      executionPlan: readonly string[];
    }
  | {
      success: false;
      failure: CommandValidationFailure;
    };
