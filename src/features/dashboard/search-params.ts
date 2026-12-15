import { createLoader, parseAsStringLiteral } from 'nuqs/server';
import { DASHBOARD_RANGES } from './queries';

export const dashboardSearchParams = {
  range: parseAsStringLiteral(DASHBOARD_RANGES).withDefault('30d'),
};

export const loadDashboardSearchParams = createLoader(dashboardSearchParams);
