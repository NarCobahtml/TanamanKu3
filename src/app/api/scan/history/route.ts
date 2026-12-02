import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { prisma } from '@/lib/prisma';
import { formatScanRecord } from '@/lib/scan';

export async function GET() {
  try {
    let authUser: { id: string; email?: string } | null = null;
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        authUser = user;
      }
    } catch {
      // Unauthenticated / guest mode
    }

    if (!authUser) {
      return NextResponse.json({
        success: true,
        data: [],
      });
    }

    const dbUser = await prisma.user.findFirst({
      where: {
        OR: [
          { id: authUser.id },
          ...(authUser.email ? [{ email: authUser.email.toLowerCase() }] : []),
        ],
      },
      select: { id: true },
    });

    const targetUserId = dbUser?.id || authUser.id;

    // Ambil riwayat scan pengguna dari database
    const records = await prisma.scanRecord.findMany({
      where: { userId: targetUserId },
      include: {
        disease: true,
        plant: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    const formatted = records.map(formatScanRecord);

    return NextResponse.json({
      success: true,
      data: formatted,
    });
  } catch (error) {
    console.error('Error fetching scan history:', error);
    return NextResponse.json(
      { success: false, error: 'Gagal mengambil riwayat scan dari database' },
      { status: 500 }
    );
  }
}
