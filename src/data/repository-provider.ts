import { getFrontendEnv, type DataAdapter, type FrontendEnv } from "@/infrastructure/config/env";
import type { TrainingClassRecord } from "@/data/contracts/training-class-repository";
import type {
  AuditRepository,
  AuditAdminRepository,
  BackgroundJobRepository,
  BackgroundJobsAdminRepository,
  CertificateVerificationRepository,
  DocumentRepository,
  DocumentShareRepository,
  DocumentAuditRepository,
  IdentityAccessRepository,
  IdentityAdminRepository,
  IntegrationEventRepository,
  IntegrationOutboxAdminRepository,
  NotificationInboxWriter,
  NotificationRepository,
  NotificationsAdminRepository,
  ObjectStorage,
  OrganizationRepository,
  OrganizationAdminRepository,
  ReferenceRepository,
  ReferenceCatalogRepository,
  ProfileRepository,
  RoleAdminRepository,
  ReferralRepository,
  TrainingClassRepository,
  TrainingStudentRepository,
  TrainingAttendanceRepository,
  TrainingResultRepository,
  TrainingCertificateRepository,
  ReportsRepository,
  IdpRepository,
  PaymentMethodRepository,
} from "./contracts";
import { createMockIdpRepository } from "./adapters/mock/mock-idp.repository";
import { createSupabaseIdpRepository } from "./adapters/supabase/supabase-idp.repository";
import { createMockReportsRepository } from "./adapters/mock/mock-reports.repository";
import { createSupabaseReportsRepository } from "./adapters/supabase/supabase-reports.repository";
import { createMockTrainingCertificateRepository } from "./adapters/mock/mock-training-certificate.repository";
import { createSupabaseTrainingCertificateRepository } from "./adapters/supabase/supabase-training-certificate.repository";
import { createMockTrainingClassRepository } from "./adapters/mock/mock-training-class.repository";
import { createSupabaseTrainingClassRepository } from "./adapters/supabase/supabase-training-class.repository";
import { createMockTrainingStudentRepository } from "./adapters/mock/mock-training-student.repository";
import { createSupabaseTrainingStudentRepository } from "./adapters/supabase/supabase-training-student.repository";
import { createMockTrainingAttendanceRepository } from "./adapters/mock/mock-training-attendance.repository";
import { createSupabaseTrainingAttendanceRepository } from "./adapters/supabase/supabase-training-attendance.repository";
import { createMockTrainingResultRepository } from "./adapters/mock/mock-training-result.repository";
import { createSupabaseTrainingResultRepository } from "./adapters/supabase/supabase-training-result.repository";
import { createMockReferralRepository } from "./adapters/mock/mock-referral.repository";
import { createSupabaseReferralRepository } from "./adapters/supabase/supabase-referral.repository";
import { createMockDocumentRepository } from "./adapters/mock/mock-document.repository";
import { createSupabaseDocumentRepository } from "./adapters/supabase/supabase-document.repository";
import { createMockDocumentObjectStorage } from "./adapters/mock/mock-document-storage";
import { createSupabaseDocumentObjectStorage } from "./adapters/supabase/supabase-document-storage";
import { createMockDocumentShareRepository } from "./adapters/mock/mock-document-share.repository";
import { createSupabaseDocumentShareRepository } from "./adapters/supabase/supabase-document-share.repository";
import { createMockDocumentAuditRepository } from "./adapters/mock/mock-document-audit.repository";
import { createSupabaseDocumentAuditRepository } from "./adapters/supabase/supabase-document-audit.repository";

import { createMockCertificateVerificationRepository } from "./adapters/mock/mock-certificate-verification.repository";
import { createSupabaseCertificateVerificationRepository } from "./adapters/supabase/supabase-certificate-verification.repository";
import { createMockReferenceRepository } from "./adapters/mock/mock-reference.repository";
import { createSupabaseReferenceRepository } from "./adapters/supabase/supabase-reference.repository";
import { createMockReferenceCatalogRepository } from "./adapters/mock/mock-reference-catalog.repository";
import { createSupabaseReferenceCatalogRepository } from "./adapters/supabase/supabase-reference-catalog.repository";
import { createMockProfileRepository } from "./adapters/mock/mock-profile.repository";
import { createSupabaseProfileRepository } from "./adapters/supabase/supabase-profile.repository";
import { createMockOrganizationRepository } from "./adapters/mock/mock-organization.repository";
import { createSupabaseOrganizationRepository } from "./adapters/supabase/supabase-organization.repository";
import { createMockOrganizationAdminRepository } from "./adapters/mock/mock-organization-admin.repository";
import { createSupabaseOrganizationAdminRepository } from "./adapters/supabase/supabase-organization-admin.repository";
import { createMockIdentityAccessRepository } from "./adapters/mock/mock-identity-access.repository";
import { createSupabaseIdentityAccessRepository } from "./adapters/supabase/supabase-identity-access.repository";
import { createMockIdentityAdminRepository } from "./adapters/mock/mock-identity-admin.repository";
import { createSupabaseIdentityAdminRepository } from "./adapters/supabase/supabase-identity-admin.repository";
import { createMockRoleAdminRepository } from "./adapters/mock/mock-role-admin.repository";
import { createSupabaseRoleAdminRepository } from "./adapters/supabase/supabase-role-admin.repository";
import { createMockAuditRepository } from "./adapters/mock/mock-audit.repository";
import { createSupabaseAuditRepository } from "./adapters/supabase/supabase-audit.repository";
import { createMockAuditAdminRepository } from "./adapters/mock/mock-audit-admin.repository";
import { createSupabaseAuditAdminRepository } from "./adapters/supabase/supabase-audit-admin.repository";
import { createMockIntegrationEventRepository } from "./adapters/mock/mock-integration-event.repository";
import { createSupabaseIntegrationEventRepository } from "./adapters/supabase/supabase-integration-event.repository";
import { createMockIntegrationOutboxAdminRepository } from "./adapters/mock/mock-integration-outbox-admin.repository";
import { createSupabaseIntegrationOutboxAdminRepository } from "./adapters/supabase/supabase-integration-outbox-admin.repository";
import { createMockBackgroundJobRepository } from "./adapters/mock/mock-background-job.repository";
import { createSupabaseBackgroundJobRepository } from "./adapters/supabase/supabase-background-job.repository";
import { createMockBackgroundJobsAdminRepository } from "./adapters/mock/mock-background-jobs-admin.repository";
import { createSupabaseBackgroundJobsAdminRepository } from "./adapters/supabase/supabase-background-jobs-admin.repository";
import { createMockNotificationRepository } from "./adapters/mock/mock-notification.repository";
import { createMockNotificationInboxWriter } from "./adapters/mock/mock-notification-inbox-writer";
import { createSupabaseNotificationRepository } from "./adapters/supabase/supabase-notification.repository";
import { createSupabaseNotificationInboxWriter } from "./adapters/supabase/supabase-notification-inbox-writer";
import type { TrainingRegistrationRepository } from "./contracts/training-registration-repository";
import { createSupabaseTrainingRegistrationRepository } from "./adapters/supabase/supabase-training-registration.repository";
import { createMockTrainingRegistrationRepository } from "./adapters/mock/mock-training-registration.repository";
import { createMockNotificationsAdminRepository } from "./adapters/mock/mock-notifications-admin.repository";
import { createSupabaseNotificationsAdminRepository } from "./adapters/supabase/supabase-notifications-admin.repository";
import { createMockPaymentMethodRepository } from "./adapters/mock/mock-payment-method.repository";
import { createSupabasePaymentMethodRepository } from "./adapters/supabase/supabase-payment-method.repository";

export interface RepositoryRegistry {
  readonly reference: ReferenceRepository;
  readonly referenceCatalog: ReferenceCatalogRepository;
  readonly profile: ProfileRepository;
  readonly organization: OrganizationRepository;
  readonly organizationAdmin: OrganizationAdminRepository;
  readonly identityAccess: IdentityAccessRepository;
  readonly identityAdmin: IdentityAdminRepository;
  readonly roleAdmin: RoleAdminRepository;
  readonly audit: AuditRepository;
  readonly auditAdmin: AuditAdminRepository;
  readonly integrationEvent: IntegrationEventRepository;
  readonly integrationOutboxAdmin: IntegrationOutboxAdminRepository;
  readonly backgroundJob: BackgroundJobRepository;
  readonly backgroundJobsAdmin: BackgroundJobsAdminRepository;
  readonly notification: NotificationRepository;
  readonly notificationInboxWriter: NotificationInboxWriter;
  readonly notificationsAdmin: NotificationsAdminRepository;
  readonly certificateVerification: CertificateVerificationRepository;
  readonly trainingRegistration: TrainingRegistrationRepository;
  readonly document: DocumentRepository;
  readonly documentStorage: ObjectStorage;
  readonly documentShare: DocumentShareRepository;
  readonly documentAudit: DocumentAuditRepository;
  readonly referral: ReferralRepository;
  readonly trainingClass: TrainingClassRepository;
  readonly trainingStudent: TrainingStudentRepository;
  readonly trainingAttendance: TrainingAttendanceRepository;
  readonly trainingResult: TrainingResultRepository;
  readonly trainingCertificate: TrainingCertificateRepository;
  readonly reports: ReportsRepository;
  readonly idp: IdpRepository;
  readonly paymentMethod: PaymentMethodRepository;
}

export class RepositoryProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RepositoryProviderError";
  }
}

let cached: RepositoryRegistry | undefined;
let cachedFor: DataAdapter | undefined;

export function createRepositoryRegistry(env: FrontendEnv): RepositoryRegistry {
  if (env.appEnv === "production" && env.dataAdapter !== "supabase") {
    throw new RepositoryProviderError("Mock data adapter is not permitted in production.");
  }
  switch (env.dataAdapter) {
    case "supabase":
      return {
        reference: createSupabaseReferenceRepository(),
        referenceCatalog: createSupabaseReferenceCatalogRepository(),
        profile: createSupabaseProfileRepository(),
        organization: createSupabaseOrganizationRepository(),
        organizationAdmin: createSupabaseOrganizationAdminRepository(),
        identityAccess: createSupabaseIdentityAccessRepository(),
        identityAdmin: createSupabaseIdentityAdminRepository(),
        roleAdmin: createSupabaseRoleAdminRepository(),
        audit: createSupabaseAuditRepository(),
        auditAdmin: createSupabaseAuditAdminRepository(),
        integrationEvent: createSupabaseIntegrationEventRepository(),
        integrationOutboxAdmin: createSupabaseIntegrationOutboxAdminRepository(),
        backgroundJob: createSupabaseBackgroundJobRepository(),
        backgroundJobsAdmin: createSupabaseBackgroundJobsAdminRepository(),
        notification: createSupabaseNotificationRepository(),
        notificationInboxWriter: createSupabaseNotificationInboxWriter(),
        notificationsAdmin: createSupabaseNotificationsAdminRepository(),
        certificateVerification: createSupabaseCertificateVerificationRepository(),
        trainingRegistration: createSupabaseTrainingRegistrationRepository(),
        document: createSupabaseDocumentRepository(),
        documentStorage: createSupabaseDocumentObjectStorage(),
        documentShare: createSupabaseDocumentShareRepository(),
        documentAudit: createSupabaseDocumentAuditRepository(),
        referral: createSupabaseReferralRepository(),
        trainingClass: createSupabaseTrainingClassRepository(),
        trainingStudent: createSupabaseTrainingStudentRepository(),
        trainingAttendance: createSupabaseTrainingAttendanceRepository(),
        trainingResult: createSupabaseTrainingResultRepository(),
        trainingCertificate: createSupabaseTrainingCertificateRepository(),
        reports: createSupabaseReportsRepository(),
        idp: createSupabaseIdpRepository(),
        paymentMethod: createSupabasePaymentMethodRepository(),
      };

    case "mock": {
      const sharedClasses: TrainingClassRecord[] = [];
      return {
        reference: createMockReferenceRepository(),
        referenceCatalog: createMockReferenceCatalogRepository(),
        profile: createMockProfileRepository(),
        organization: createMockOrganizationRepository(),
        organizationAdmin: createMockOrganizationAdminRepository(),
        identityAccess: createMockIdentityAccessRepository(null),
        identityAdmin: createMockIdentityAdminRepository(),
        roleAdmin: createMockRoleAdminRepository(),
        audit: createMockAuditRepository(),
        auditAdmin: createMockAuditAdminRepository(),
        integrationEvent: createMockIntegrationEventRepository(),
        integrationOutboxAdmin: createMockIntegrationOutboxAdminRepository(),
        backgroundJob: createMockBackgroundJobRepository(),
        backgroundJobsAdmin: createMockBackgroundJobsAdminRepository(),
        notification: createMockNotificationRepository(),
        notificationInboxWriter: createMockNotificationInboxWriter(),
        notificationsAdmin: createMockNotificationsAdminRepository(),
        certificateVerification: createMockCertificateVerificationRepository(),
        trainingRegistration: createMockTrainingRegistrationRepository(),
        document: createMockDocumentRepository(),
        documentStorage: createMockDocumentObjectStorage(),
        documentShare: createMockDocumentShareRepository(),
        documentAudit: createMockDocumentAuditRepository(),
        referral: createMockReferralRepository(),
        trainingClass: createMockTrainingClassRepository(sharedClasses),
        trainingStudent: createMockTrainingStudentRepository(() => sharedClasses),
        trainingAttendance: createMockTrainingAttendanceRepository(),
        trainingResult: createMockTrainingResultRepository(),
        trainingCertificate: createMockTrainingCertificateRepository(),
        reports: createMockReportsRepository(),
        idp: createMockIdpRepository(),
        paymentMethod: createMockPaymentMethodRepository(),
      };
    }

    default: {
      const _exhaustive: never = env.dataAdapter;
      void _exhaustive;
      throw new RepositoryProviderError("Unknown data adapter.");
    }
  }
}

export function getRepositories(): RepositoryRegistry {
  const env = getFrontendEnv();
  if (cached && cachedFor === env.dataAdapter) return cached;
  cached = createRepositoryRegistry(env);
  cachedFor = env.dataAdapter;
  return cached;
}

export function __resetRepositoryProviderForTests(): void {
  cached = undefined;
  cachedFor = undefined;
}
