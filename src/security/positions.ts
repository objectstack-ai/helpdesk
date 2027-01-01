import { definePosition } from '@objectstack/spec';

export const AgentPosition = definePosition({
  name: 'svc_agent',
  label: 'Agent',
  description: 'Answers customers.',
  permissionSets: ['svc_agent'],
});

export const TeamLeadPosition = definePosition({
  name: 'svc_team_lead',
  label: 'Team Lead',
  description: 'Answers customers and looks after the work of the team.',
  permissionSets: ['svc_team_lead'],
});
