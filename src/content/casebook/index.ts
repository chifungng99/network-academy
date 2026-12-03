import type { Case } from './types';
import { weAreSegmented } from './cases/c1-were-segmented';
import { firewallReview } from './cases/c2-firewall-review';
import { managementPlane } from './cases/c3-management-plane';
import { cloudAssessment } from './cases/c4-cloud';
import { remoteAccess } from './cases/c5-remote-access';
import { wireless } from './cases/c6-wireless';
import { pciSegmentation } from './cases/c7-pci-segmentation';
import { weakKnowledge } from './cases/c8-weak-knowledge';

export * from './types';

/** The casebook, in order (specification §11.3). */
export const cases: Case[] = [
  weAreSegmented,
  firewallReview,
  managementPlane,
  cloudAssessment,
  remoteAccess,
  wireless,
  pciSegmentation,
  weakKnowledge,
];

export const getCase = (id: string) => cases.find((c) => c.id === id);
