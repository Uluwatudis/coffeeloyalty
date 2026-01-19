import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (session.role !== 'OWNER') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await request.json();
  const { userId, amount } = body;

  if (!userId || !amount) {
    return NextResponse.json({ error: 'User ID and amount are required' }, { status: 400 });
  }

  // Find stamp card
  const stampCard = await prisma.stampCard.findUnique({
    where: { userId: Number(userId) }
  });

  if (!stampCard) {
    return NextResponse.json({ error: 'Stamp card not found for user' }, { status: 404 });
  }

  const newAmount = stampCard.currentStamps + amount;
  
  if (newAmount < 0) {
     return NextResponse.json({ error: 'Not enough stamps' }, { status: 400 });
  }
  
  const updatedCard = await prisma.stampCard.update({
    where: { id: stampCard.id },
    data: {
      currentStamps: newAmount
    }
  });
  
  await prisma.transaction.create({
    data: {
        stampCardId: stampCard.id,
        amount: amount
    }
  });

  return NextResponse.json({ success: true, currentStamps: updatedCard.currentStamps });
}
