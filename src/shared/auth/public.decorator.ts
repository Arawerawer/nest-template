import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/** 標在 controller 或端點上：不用登入 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
