import { NextResponse } from 'next/server';
import { adminDb, adminMessaging } from '../../../lib/firebase-admin';
import firebaseConfig from '../../../firebase-applet-config.json';

export async function POST(req: Request) {
  try {
    const { sekolah, totalOmpreng, status } = await req.json();

    const targetStatuses = ['PEMORSIAN_SELESAI', 'LOADING_SELESAI', 'RETUR_SELESAI'];
    if (!targetStatuses.includes(status)) {
      return NextResponse.json({ message: 'Status not target' }, { status: 200 });
    }

    // Determine notification content based on status
    let title = '';
    let body = '';

    if (status === 'PEMORSIAN_SELESAI') {
      title = '📦 Pesanan Siap Di-Loading!';
      body = `Lokasi: ${sekolah} (${totalOmpreng} Box). Silakan menuju area pemorsian.`;
    } else if (status === 'LOADING_SELESAI') {
      title = '🚚 Kendaraan Berangkat!';
      body = `Lokasi: ${sekolah}. Pesanan telah selesai di-loading dan sedang dalam perjalanan.`;
    } else if (status === 'RETUR_SELESAI') {
      title = '✅ Retur Selesai!';
      body = `Lokasi: ${sekolah}. Proses pengembalian foodtray telah selesai diverifikasi.`;
    }

    // Find all drivers with tokens
    const currentProjectId = firebaseConfig.projectId;
    const currentDbId = (firebaseConfig as any).firestoreDatabaseId || '(default)';
    console.log(`Querying drivers from db: ${currentDbId} in project: ${currentProjectId}`);
    
    let driversSnapshot;
    try {
      driversSnapshot = await adminDb.collection('users')
        .where('role', '==', 'distribusi')
        .get();
      console.log(`Query successful, found ${driversSnapshot.size} potential drivers`);
    } catch (dbError: any) {
      console.error('Firestore query failed with error:', {
        message: dbError.message,
        code: dbError.code,
        details: dbError.details,
        project: currentProjectId,
        database: currentDbId
      });
      throw new Error(`Database query failed (Check IAM permissions for Service Account): ${dbError.message}`);
    }

    const tokens: string[] = [];
    driversSnapshot.forEach(doc => {
      const data = doc.data();
      if (data.fcmToken) {
        tokens.push(data.fcmToken);
      }
    });

    console.log(`Found ${tokens.length} tokens for notification:`, tokens);

    if (tokens.length === 0) {
      console.log('No registered driver tokens found');
      return NextResponse.json({ message: 'No tokens found' }, { status: 200 });
    }

    const message = {
      notification: {
        title,
        body,
      },
      data: {
        sekolah: String(sekolah),
        click_action: 'FLUTTER_NOTIFICATION_CLICK', 
      },
      tokens: tokens,
    };
    let response;
    try {
      response = await adminMessaging.sendEachForMulticast(message);
    } catch (msgError: any) {
      console.error('FCM messaging failed:', msgError);
      throw new Error(`FCM multicast failed: ${msgError.message}`);
    }
    
    console.log('FCM response:', response);

    return NextResponse.json({ 
      success: true, 
      successCount: response.successCount, 
      failureCount: response.failureCount 
    });

  } catch (error: any) {
    console.error('Error sending notification:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
