import { HttpResponse } from 'msw';

import { getMockUserType } from '@/src/framework/helpers/mock_user_type';

export const operatorOnlyForbiddenResponse = (): Response | null => {
  if (getMockUserType() === 'admin') return null;

  return HttpResponse.json(
    { error: 'insufficient permissions' },
    { status: 403 }
  );
};
