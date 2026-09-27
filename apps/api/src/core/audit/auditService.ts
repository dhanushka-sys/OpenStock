import { Database, auditLogs } from '@openstock/database';

export interface AuditParams {
  organizationId: string;
  actorId?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  metadata?: Record<string, unknown>;
}

const REDACTED_KEYS = new Set([
  'password',
  'password_hash',
  'passwordhash',
  'token',
  'secret',
  'jwt',
  'authorization',
  'apikey',
  'api_key',
]);

export function sanitizeAuditMetadata(meta: Record<string, unknown> = {}): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(meta)) {
    if (REDACTED_KEYS.has(key.toLowerCase())) {
      sanitized[key] = '[REDACTED]';
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      sanitized[key] = sanitizeAuditMetadata(value as Record<string, unknown>);
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
}

export async function recordAuditLog(db: Database, params: AuditParams): Promise<void> {
  try {
    const cleanMetadata = sanitizeAuditMetadata(params.metadata);

    await db.insert(auditLogs).values({
      organizationId: params.organizationId,
      actorId: params.actorId,
      action: params.action,
      resourceType: params.resourceType,
      resourceId: params.resourceId,
      metadata: cleanMetadata,
    });
  } catch (error) {
    // Non-blocking fallback: never fail domain operations due to secondary audit log failure
    console.error('Failed to write audit log:', error);
  }
}
