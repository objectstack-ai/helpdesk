import { definePosition } from '@objectstack/spec';

export const AgentPosition = definePosition({
  name: 'hd_agent',
  label: 'Agent',
  description: 'Answers customers.',
  permissionSets: ['hd_agent'],
});

export const TeamLeadPosition = definePosition({
  name: 'hd_team_lead',
  label: 'Team Lead',
  description: 'Answers customers and looks after the work of the team.',
  permissionSets: ['hd_team_lead'],
});
