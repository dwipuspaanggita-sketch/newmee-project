# Midtrans QRIS Integration Guide - NEWME CLASS

## Overview
Aplikasi NEWME CLASS sudah terintegrasi dengan Midtrans untuk pembayaran QRIS. User dapat melakukan pembayaran test premium melalui QRIS yang di-generate secara real-time.

## Status Implementasi ✅

### Backend
- ✅ Midtrans utility service (`/app/backend/utils/midtrans.py`)
- ✅ Payment endpoints di `/app/backend/routes/user_payments.py`:
  - `POST /api/user-payments/create-qris` - Generate QRIS code
  - `GET /api/user-payments/check-payment/{order_id}` - Check payment status
  - `POST /api/user-payments/midtrans-notification` - Webhook untuk notifikasi Midtrans
- ✅ Auto-update user payment status setelah pembayaran berhasil
- ✅ Auto-credit referral bonus setelah pembayaran settlement

### Frontend
- ✅ UserDashboard dengan QRIS payment interface
- ✅ Real-time QR code display dari Midtrans
- ✅ Auto-check payment status
- ✅ Support untuk bank transfer dan QRIS

## Cara Setup Midtrans

### 1. Daftar Midtrans Account

**Untuk Testing (Sandbox):**
1. Daftar di: https://dashboard.sandbox.midtrans.com/
2. Login dan verify email
3. Gratis untuk testing

**Untuk Production:**
1. Daftar di: https://dashboard.midtrans.com/
2. Submit business information
3. Tunggu approval (1-2 hari kerja)

### 2. Dapatkan API Keys

1. Login ke dashboard Midtrans
2. Menu **Settings > Access Keys**
3. Copy:
   - **Server Key** (dimulai dengan "SB-" untuk sandbox atau "Mid-" untuk production)
   - **Client Key** (untuk frontend jika diperlukan)

### 3. Update Environment Variables

Edit file `/app/backend/.env`:

```bash
# Midtrans Payment Gateway Configuration
MIDTRANS_SERVER_KEY=SB-Mid-server-xxxxxxxxxxxxx  # Ganti dengan key Anda
MIDTRANS_CLIENT_KEY=SB-Mid-client-xxxxxxxxxxxxx  # Ganti dengan key Anda
MIDTRANS_IS_PRODUCTION=false                      # true untuk production
```

### 4. Restart Backend

```bash
sudo supervisorctl restart backend
```

### 5. Setup Webhook URL (Production)

Setelah deploy ke production, setup webhook di Midtrans dashboard:

1. Menu **Settings > Configuration**
2. **Payment Notification URL**: `https://your-domain.com/api/user-payments/midtrans-notification`
3. **Finish Redirect URL**: `https://your-domain.com/dashboard`
4. **Unfinish Redirect URL**: `https://your-domain.com/dashboard`
5. **Error Redirect URL**: `https://your-domain.com/dashboard`

## Flow Pembayaran QRIS

### 1. User Generate QRIS
```
User Dashboard > Tab Pembayaran > Pilih QRIS > Generate QRIS Code
```

### 2. Backend Creates Transaction
- Order ID: `TEST-{userId}-{random}`
- Amount: Dari settings (default Rp 50.000)
- Expiry: 1 jam

### 3. Display QR Code
- QR code URL dari Midtrans ditampilkan
- User scan dengan aplikasi e-wallet (GoPay, OVO, Dana, dll)

### 4. Payment Notification
- User melakukan pembayaran
- Midtrans send webhook ke backend
- Backend update payment status
- User payment status updated ke "approved"
- Referral bonus di-credit (jika ada)

### 5. Auto-Check Status
- Frontend auto-check payment status every 5 seconds
- Jika settlement, user dapat langsung akses paid test

## Testing Payment

### Sandbox Test
Untuk testing di sandbox, gunakan simulator:
1. Generate QRIS code
2. Buka: https://simulator.sandbox.midtrans.com/
3. Pilih QRIS payment
4. Masukkan order ID
5. Klik "Pay" untuk simulate successful payment

### Test Cards & Numbers
- **GoPay**: 08123456789
- **Success**: 085234567890
- **Failed**: 081234567891

## Monitoring Payment

### Admin Dashboard
Admin dapat monitor payment di:
```
Admin > Payments
```

### Database
Collection: `payment_proofs`
```javascript
{
  userId: string,
  orderId: string,
  transactionId: string,
  paymentType: "qris",
  grossAmount: number,
  status: "pending" | "settlement" | "failed",
  qrisUrl: string,
  expiryTime: datetime,
  createdAt: datetime
}
```

## Error Handling

### Common Issues

**1. "Payment service not configured"**
- Solusi: Tambahkan MIDTRANS_SERVER_KEY di .env

**2. QRIS tidak ter-generate**
- Check: Server key valid?
- Check: Sandbox/Production mode sesuai?
- Check: Backend logs: `tail -f /var/log/supervisor/backend.err.log`

**3. Payment tidak terupdate**
- Check: Webhook URL configured?
- Check: Order ID correct?
- Manual check: `curl http://localhost:8001/api/user-payments/check-payment/{orderId}`

### Debug Mode

Enable debug logging di `backend/routes/user_payments.py`:
```python
logger.setLevel(logging.DEBUG)
```

## Security Notes

⚠️ **PENTING:**
1. **Jangan commit** API keys ke git
2. **Gunakan HTTPS** untuk production webhook
3. **Verify signature** dari Midtrans notification (already implemented)
4. **Store keys** di environment variables, bukan di code

## API Endpoints Documentation

### Create QRIS
```http
POST /api/user-payments/create-qris
Authorization: Bearer {user_token}

Response:
{
  "success": true,
  "orderId": "TEST-12345678-ABCD1234",
  "transactionId": "xxxx-xxxx-xxxx",
  "qrisUrl": "https://api.sandbox.midtrans.com/v2/qris/...",
  "qrisString": "00020101...",
  "grossAmount": 50000,
  "expiryTime": "2024-12-24T01:00:00",
  "message": "QRIS berhasil dibuat. Scan untuk membayar."
}
```

### Check Payment Status
```http
GET /api/user-payments/check-payment/{orderId}
Authorization: Bearer {user_token}

Response:
{
  "orderId": "TEST-12345678-ABCD1234",
  "status": "settlement",
  "grossAmount": "50000.00",
  "paymentType": "qris"
}
```

### Midtrans Notification (Webhook)
```http
POST /api/user-payments/midtrans-notification
Content-Type: application/json

Body:
{
  "order_id": "TEST-12345678-ABCD1234",
  "transaction_status": "settlement",
  "fraud_status": "accept",
  ...
}

Response:
{
  "success": true,
  "order_id": "TEST-12345678-ABCD1234",
  "status": "settlement",
  "message": "Notification processed"
}
```

## Support

Untuk bantuan Midtrans:
- Docs: https://docs.midtrans.com/
- Support: https://midtrans.com/contact-us
- API Reference: https://api-docs.midtrans.com/

## Next Steps

Setelah mendapatkan Midtrans keys:
1. ✅ Update `.env` dengan API keys
2. ✅ Restart backend
3. ✅ Test di sandbox
4. ✅ Setup webhook URL
5. ✅ Test full flow
6. ✅ Monitor di admin dashboard
7. ✅ Go to production

---

**Status**: ✅ Ready to use (tinggal add API keys)
**Version**: 1.0.0
**Last Updated**: December 24, 2024
