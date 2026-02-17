# CRM API — Frontend Entegrasyon Rehberi

> Bu döküman frontend geliştiriciler için API endpoint'lerini ve kullanım örneklerini içerir.

---

## 🔐 Auth Endpoints

### POST `/api/auth/register`

Yeni kullanıcı kaydı. Otomatik `USER` rolü atanır.

```json
// Request
{ "email": "john@example.com", "password": "StrongP@ss1", "firstName": "John", "lastName": "Doe" }

// Response 201
{ "success": true, "data": { "accessToken": "...", "refreshToken": "...", "user": { "id": "uuid", "email": "...", "role": "user", ... } } }
```

### POST `/api/auth/login`

```json
// Request
{ "email": "john@example.com", "password": "StrongP@ss1" }

// Response 200 → aynı format register ile
// 401 → "Email veya şifre hatalı" / "Şifre tanımlanmamış. Yöneticinize başvurun."
```

### POST `/api/auth/refresh`

```json
// Request
{ "refreshToken": "..." }
// Response 200 → { accessToken, refreshToken }
```

### GET `/api/auth/me`

> Header: `Authorization: Bearer {token}`
> Mevcut kullanıcı bilgilerini döner.

---

## 👤 User/Personel Endpoints

> Tüm user endpoint'leri JWT gerektirir. Header: `Authorization: Bearer {token}`

### GET `/api/users` — Listeleme (Pagination + Filtreleme)

| Query Param  | Tip     | Default     | Açıklama                                              |
| ------------ | ------- | ----------- | ----------------------------------------------------- |
| `page`       | number  | 1           | Sayfa numarası                                        |
| `limit`      | number  | 10          | Sayfa başına kayıt (max: 100)                         |
| `search`     | string  | —           | Email/ad/soyad ile arama (ILIKE)                      |
| `role`       | enum    | —           | `super_admin`, `admin`, `manager`, `user`, `personal` |
| `status`     | enum    | —           | `active`, `on_leave`, `terminated`, `suspended`       |
| `department` | string  | —           | Departman filtresi                                    |
| `isActive`   | boolean | —           | Aktiflik filtresi                                     |
| `sortBy`     | string  | `createdAt` | Sıralama alanı                                        |
| `sortOrder`  | string  | `DESC`      | `ASC` veya `DESC`                                     |

```
GET /api/users?page=1&limit=10&search=ali&department=IT&sortBy=firstName&sortOrder=ASC
```

```json
// Response 200
{
  "success": true,
  "data": [{ "id": "uuid", "email": "...", "firstName": "...", ... }],
  "meta": { "total": 42, "page": 1, "limit": 10, "totalPages": 5 },
  "timestamp": "2026-02-16T12:00:00.000Z"
}
```

### GET `/api/users/:id` — Detay

```json
// Response 200
{
  "success": true,
  "data": {
    "id": "uuid",
    "email": "ali@crm.com",
    "firstName": "Ali",
    "lastName": "Yilmaz",
    "role": "personal",
    "status": "active",
    "isActive": true,
    "identityNumber": "12345678901",
    "phone": "+905551234567",
    "department": "IT",
    "title": "Stajyer",
    "birthDate": "1990-05-20",
    "hireDate": "2026-01-15",
    "avatar": null,
    "managerId": null,
    "companyId": null,
    "attributes": {},
    "createdAt": "...",
    "updatedAt": "..."
  }
}
```

### POST `/api/users` — Yeni Kullanıcı/Personel

> Yetki: `Create, User` (Admin+)

```json
// Request — password opsiyonel!
{
  "email": "personel@crm.com",
  "firstName": "Ali", "lastName": "Yilmaz",
  "identityNumber": "12345678901",
  "department": "IT", "title": "Stajyer",
  "hireDate": "2026-01-15"
}
// password yoksa → identityNumber default şifre
// ikisi de yoksa → login yapamaz

#### Company Restriction (Data Isolation)
- **Standart Kullanıcı:** `companyId` gönderse bile yoksayılır. Kendi şirketine ekler.
- **Super Admin:**
  - Body: `{ ..., "companyId": "Target-Company-UUID" }`
  - Header: `x-company-id: Target-Company-UUID`
  - Öncelik: Body > Header > Kendi Şirketi
```

### PATCH `/api/users/:id` — Güncelleme

> Yetki: `Update, User`

```json
// Request — tüm alanlar opsiyonel
{ "department": "Backend", "title": "Junior Dev", "status": "active" }
```

### DELETE `/api/users/:id` — Soft Delete

> Yetki: `Delete, User` — Response: `204 No Content`

### PATCH `/api/users/:id/role` — Rol Değiştirme

> Yetki: `Manage, User` (SUPER_ADMIN)

```json
{ "role": "user" }
```

### PATCH `/api/users/:id/set-password` — Şifre Atama

> Yetki: `Manage, User` — Response: `204 No Content`

```json
{ "password": "NewStr0ngP@ss" }
```

---

## 🔑 Permission Endpoints (Modül Bazlı Yetki Yönetimi)

> Tüm permission endpoint'leri JWT gerektirir. Yetki: `Manage, User` (Admin+)
> Yetkiler **role default + user override** birleşimiyle çalışır.

### GET `/api/permissions/:userId` — Yetki Override'larını Getir

```json
// Response 200
{
  "success": true,
  "data": [
    {
      "subject": "Invoice",
      "action": "read",
      "granted": true,
      "grantedBy": "admin-uuid",
      "grantedAt": "2026-02-17T10:00:00.000Z"
    },
    {
      "subject": "Report",
      "action": "manage",
      "granted": true,
      "grantedBy": "admin-uuid",
      "grantedAt": "2026-02-17T10:00:00.000Z"
    }
  ]
}
```

### POST `/api/permissions/:userId` — Tek Yetki Ata

```json
// Request
{ "subject": "Invoice", "action": "read", "granted": true }

// Response 201 → güncel permissions listesi
```

### POST `/api/permissions/:userId/bulk` — Toplu Yetki Ata

```json
// Request
{
  "permissions": [
    { "subject": "Invoice", "action": "read", "granted": true },
    { "subject": "Invoice", "action": "create", "granted": true },
    { "subject": "Report", "action": "manage", "granted": true }
  ]
}
// Response 201 → güncel permissions listesi
```

### DELETE `/api/permissions/:userId/:subject/:action` — Yetki Kaldır

```
DELETE /api/permissions/user-uuid/Invoice/read
// Response 200 → kalan permissions listesi
```

### DELETE `/api/permissions/:userId` — Tüm Yetkileri Temizle

```
DELETE /api/permissions/user-uuid
// Response 204 No Content
```

### Subject (Modül) Enum Değerleri

| Değer          | Açıklama           |
| -------------- | ------------------ |
| `all`          | Tüm modüller       |
| `User`         | Kullanıcı/Personel |
| `Company`      | Şirket             |
| `Contact`      | İletişim           |
| `Invoice`      | Fatura             |
| `Task`         | Görev              |
| `Report`       | Rapor              |
| `Notification` | Bildirim           |
| `Dashboard`    | Dashboard          |
| `File`         | Dosya              |

### Action Enum Değerleri

| Değer    | Açıklama                  |
| -------- | ------------------------- |
| `manage` | Tam kontrol (CRUD + özel) |
| `create` | Oluşturma                 |
| `read`   | Okuma                     |
| `update` | Güncelleme                |
| `delete` | Silme                     |

---

## 🔓 Public Config Endpoints

> Frontend dropdown'ları ve yetki matrisi çizimi için gerekli statik veriler.
> **Auth gerektirmez.**
> **Not:** `role` parametresi küçük harf (örn: `manager`) gönderilmelidir.

### GET `/api/permissions/config`

Tüm rol tanımlarını, subject ve action enum'larını döner.

```json
{
  "roles": [
    {
      "role": "manager",
      "label": "Yönetici",
      "description": "...",
      "permissions": [...]
    }
  ],
  "subjects": { "User": "User", "Invoice": "Invoice", ... },
  "actions": { "manage": "manage", "read": "read", ... }
}
```

### GET `/api/permissions/defaults/:role`

Belirli bir rolün varsayılan yetki listesini döner.

```json
[
  { "subject": "User", "action": "read", "granted": true },
  ...
]
```

---

## 📌 Roller & Yetkiler

| Rol           | Açıklama          | Varsayılan Yetkiler                      | Override         |
| ------------- | ----------------- | ---------------------------------------- | ---------------- |
| `super_admin` | Sistem yöneticisi | Tüm kaynaklar: tam erişim                | —                |
| `admin`       | Şirket yöneticisi | Tüm kaynaklar: tam erişim (şirket scope) | ✅               |
| `manager`     | Ekip yöneticisi   | Read all + Create/Update User            | ✅               |
| `user`        | Normal kullanıcı  | Read + Update User (kendi)               | ✅               |
| `personal`    | Pasif personel    | Read User (kendi bilgisi)                | permissions null |

> **Override Mantığı**: Role varsayılan yetki setini belirler. `permissions` alanı ile:
>
> - `granted: true` → Role'de olmayan bir yetki **eklenir**
> - `granted: false` → Role'deki bir yetki **kısıtlanır**

---

## ⚠️ Hata Formatı

```json
{
  "success": false,
  "statusCode": 404,
  "message": "Kullanıcı bulunamadı",
  "error": "Not Found",
  "timestamp": "..."
}
```
