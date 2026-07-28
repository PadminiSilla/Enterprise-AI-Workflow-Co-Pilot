import prisma from '../db/prismaClient';

export async function auditEvent(event: string, payload: any) {
  try {
    await (prisma as any).auditLog.create({ data: { event, payload } });
  } catch (err) {
    console.warn('audit write failed', err);
  }
}
