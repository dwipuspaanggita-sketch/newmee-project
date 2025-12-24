# NEWME CLASS - Admin Access Credentials

## 🔐 Admin Login

### Default Admin Account
Saya sudah membuat akun admin default untuk Anda:

**URL Admin Dashboard**: 
- Local: `http://localhost:3000/admin/login`
- Production: `https://your-domain.com/admin/login`

**Credentials**:
```
Email: admin@newmeclass.com
Password: admin123456
Role: super_admin
```

---

## 🚀 Cara Login

1. Buka browser dan akses: `/admin/login`
2. Masukkan email dan password di atas
3. Klik "Masuk"
4. Anda akan diarahkan ke Dashboard Admin

---

## 📋 Admin Dashboard Features

Setelah login, Anda dapat mengakses:

### Menu Admin:
- **Dashboard Home** - Statistics dan overview
- **Users** - Manage semua user (ban/unban, edit, delete)
- **Payments** - Monitor pembayaran
- **Products** - CRUD products
- **Questions** - Manage test questions
- **Certificates** - Manage certificates
- **Banners** - Manage banners
- **Referrals** - Referral settings dan leaderboard
- **Articles** - CRUD articles
- **Running Info** - Manage running text
- **Analytics** - Analytics dashboard
- **Settings** - Site settings

---

## 🔧 Membuat Admin Baru

### Via API:
```bash
curl -X POST http://localhost:8001/api/admin/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "nama_admin",
    "email": "email@admin.com",
    "password": "password_aman",
    "role": "admin"
  }'
```

### Via MongoDB:
```bash
# Login ke MongoDB
mongosh test_database

# Insert admin
db.admin_users.insertOne({
  username: "nama_admin",
  email: "email@admin.com",
  password: "$2b$12$...", // hashed password
  role: "admin",
  createdAt: new Date()
})
```

### Via Python Script:
Buat file `create_admin.py`:

```python
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext
from datetime import datetime

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

async def create_admin():
    client = AsyncIOMotorClient("mongodb://localhost:27017")
    db = client["test_database"]
    
    # Hash password
    hashed = pwd_context.hash("password_baru")
    
    # Create admin
    admin = {
        "username": "admin_baru",
        "email": "admin@example.com",
        "password": hashed,
        "role": "admin",
        "createdAt": datetime.utcnow()
    }
    
    result = await db.admin_users.insert_one(admin)
    print(f"Admin created with ID: {result.inserted_id}")

asyncio.run(create_admin())
```

---

## 👥 Admin Roles

### super_admin
- Full access to all features
- Can create/delete other admins
- Can modify all settings

### admin
- Access to most features
- Cannot create/delete admins
- Cannot modify critical settings

---

## 🔒 Security Notes

### Important:
1. **Ganti password default** setelah login pertama kali
2. **Jangan share credentials** dengan orang yang tidak berwenang
3. **Gunakan password yang kuat**:
   - Minimal 8 karakter
   - Kombinasi huruf besar, kecil, angka, simbol
4. **Enable HTTPS** di production
5. **Backup database** secara berkala

### Recommended Password Policy:
- Minimal length: 12 characters
- Require: uppercase, lowercase, numbers, symbols
- Expiry: 90 days
- History: Don't reuse last 5 passwords

---

## 🛠️ Troubleshooting

### "Email atau password salah"
- Pastikan email dan password benar
- Cek caps lock
- Reset password jika lupa

### "Not authenticated" di API calls
- Token expired, login ulang
- Clear browser cache dan cookies
- Check localStorage untuk admin_token

### Tidak bisa akses halaman admin
- Pastikan sudah login
- Check admin_token di localStorage
- Verify token belum expired (24 jam)

---

## 📊 Admin User Management

### Check admin users di database:
```bash
mongosh test_database --eval "db.admin_users.find().pretty()"
```

### Count admin users:
```bash
mongosh test_database --eval "db.admin_users.countDocuments({})"
```

### Delete admin user:
```bash
mongosh test_database --eval "db.admin_users.deleteOne({email: 'email@admin.com'})"
```

### Update admin password:
```python
# Via Python with password hashing
from passlib.context import CryptContext
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

new_password = "new_secure_password"
hashed = pwd_context.hash(new_password)

# Update di MongoDB
mongosh test_database --eval "db.admin_users.updateOne(
  {email: 'admin@newmeclass.com'}, 
  {$set: {password: '$hashed'}}
)"
```

---

## 🔐 JWT Token Info

- **Expiry**: 24 hours
- **Algorithm**: HS256
- **Secret Key**: Stored in .env (JWT_SECRET_KEY)
- **Storage**: localStorage (admin_token)

### Token Structure:
```json
{
  "sub": "admin@newmeclass.com",
  "role": "super_admin",
  "exp": 1234567890
}
```

---

## 📝 Change Log

- **2024-12-24**: Created default admin account
- **Role**: super_admin
- **Status**: Active

---

## 🆘 Support

Jika mengalami masalah:
1. Check backend logs: `tail -f /var/log/supervisor/backend.err.log`
2. Check frontend console untuk error messages
3. Verify admin user exists di database
4. Test API endpoint: `curl http://localhost:8001/api/admin/login`

---

**PENTING**: 
⚠️ **GANTI PASSWORD DEFAULT** setelah login pertama kali!
⚠️ Simpan credentials ini di tempat yang aman!

---

Last Updated: December 24, 2024
