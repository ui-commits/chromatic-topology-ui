import type {
  BranchId,
  ExecutionId,
} from "../types/domain";
import type {
  ProjectionProvenance,
  RuntimeFacet,
} from "../types/projection";

export function createEmptyProvenance(): ProjectionProvenance {
  return {
    sourceIds: [],
    executionIds: [],
    branchIds: [],
    details: [],
  };
}

export function buildProvenanceFromFacets(
  facets: readonly RuntimeFacet[],
  extraDetails?: readonly string[]
): ProjectionProvenance {
  const sourceIdSet = new Set<string>();
  const executionIdSet = new Set<ExecutionId>();
  const branchIdSet = new Set<BranchId>();
  const detailsList: string[] = extraDetails ? [...extraDetails] : [];

  // Sort facets deterministically by sourceId + sequence
  const sorted = [...facets].sort((a, b) => {
    if (a.sourceId !== b.sourceId) return a.sourceId.localeCompare(b.sourceId);
    return a.sequence - b.sequence;
  });

  for (const f of sorted) {
    if (f.sourceId) sourceIdSet.add(f.sourceId);
    if (f.executionId) executionIdSet.add(f.executionId);
    if (f.branchId) branchIdSet.add(f.branchId);
    if (f.reason) {
      detailsList.push(`${f.sourceId || "actor"}: ${f.reason}`);
    }
  }

  return {
    sourceIds: Array.from(sourceIdSet).sort(),
    executionIds: Array.from(executionIdSet).sort(),
    branchIds: Array.from(branchIdSet).sort(),
    details: detailsList,
  };
}

export function mergeProvenances(
  provenances: readonly ProjectionProvenance[]
): ProjectionProvenance {
  const sourceIdSet = new Set<string>();
  const executionIdSet = new Set<ExecutionId>();
  const branchIdSet = new Set<BranchId>();
  const detailsList: string[] = [];

  for (const p of provenances) {
    p.sourceIds.forEach((s) => sourceIdSet.add(s));
    p.executionIds.forEach((e) => executionIdSet.add(e));
    p.branchIds.forEach((b) => branchIdSet.add(b));
    if (p.details) {
      p.details.forEach((d) => detailsList.push(d));
    }
  }

  return {
    sourceIds: Array.from(sourceIdSet).sort(),
    executionIds: Array.from(executionIdSet).sort(),
    branchIds: Array.from(branchIdSet).sort(),
    details: Array.from(new Set(detailsList)),
  };
}
