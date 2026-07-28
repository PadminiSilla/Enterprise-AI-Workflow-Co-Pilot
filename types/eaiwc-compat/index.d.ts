/// <reference path="./ambient.d.ts" />

import '@prisma/client';

declare module '@prisma/client' {
  interface PrismaClient {
    [model: string]: any;
  }
}
