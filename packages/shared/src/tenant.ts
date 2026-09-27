export interface TenantContext {
  organizationId: string;
  userId: string;
  roles: string[];
  permissions: string[];
  enabledModules: string[];
}

export interface OrganizationSettings {
  timezone?: string;
  currency?: string;
  stockValuationMethod?: 'FEFO' | 'FIFO' | 'AVERAGE';
  customProperties?: Record<string, unknown>;
}
