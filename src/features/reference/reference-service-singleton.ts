import {
  createReferenceService,
  type ReferenceService,
} from "@/application/services/reference.service";
import { getRepositories } from "@/data/repository-provider";

let cached: ReferenceService | undefined;

export function getReferenceService(): ReferenceService {
  if (!cached) cached = createReferenceService(getRepositories().reference);
  return cached;
}
