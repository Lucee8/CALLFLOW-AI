export type AppModuleId =
  | 'landing'
  | 'auth'
  | 'onboarding'
  | 'dashboard'
  | 'call_history'
  | 'templates'
  | 'automation_settings'
  | 'business_phone_settings'
  | 'team_management'
  | 'subscription_billing'
  | 'super_admin';

export type ModuleStageStatus = 'active' | 'planned';

export interface ModuleDefinition {
  id: AppModuleId;
  order: number;
  title: string;
  routePath: string;
  description: string;
  tenantScoped: boolean;
  requiredRoles: Array<'public' | 'owner' | 'admin' | 'manager' | 'agent' | 'super_admin'>;
  status: ModuleStageStatus;
}
