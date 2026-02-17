# CRM Projesi — Yol Haritası & Akış Dökümanı

> Bu döküman, CRM projesinin **ne olduğunu, nereye gittiğini ve nasıl çalıştığını** tanımlar.
> Checkbox'lar ile ilerleme takip edilir. Her fazın altında teknik detaylar ve kararlar yer alır.

---

## 🎯 Proje Nedir?

**Enterprise CRM (Customer Relationship Management)** — Şirket içi personel yönetimi, müşteri ilişkileri, faturalama ve iş süreçlerinin tek merkezden yönetildiği bir platform.

### Temel Konseptler

| Kavram                | Açıklama                                                                                                        |
| --------------------- | --------------------------------------------------------------------------------------------------------------- |
| **User = Personel**   | Sistemdeki her kullanıcı aynı zamanda bir çalışandır. `User` entity'si hem auth hem personel bilgilerini taşır. |
| **Company**           | Şirket/organizasyon. Her user bir company'ye aittir. Multi-tenant yapıda çalışır.                               |
| **Role & Permission** | CASL tabanlı yetkilendirme. Her kullanıcının rolüne göre erişim hakları belirlenir.                             |
| **JSONB Attributes**  | Şirkete özel dinamik alanlar. Her company farklı metadata tanımlayabilir (departman, unvan, vb.).               |

### Kullanıcı Tipleri

```
┌─────────────────────────────────────────────────────────────────┐
│                        KULLANICI TİPLERİ                        │
├──────────────┬──────────────────────────────────────────────────┤
│ Yetkili User │ Sisteme login olabilir. Email + password'ü var.  │
│              │ Rollere göre CASL yetkileri atanır.               │
├──────────────┼──────────────────────────────────────────────────┤
│ Pasif User   │ Yetkili birisi tarafından eklenir.               │
│ (Personel)   │ Password'ü OLMAK ZORUNDA DEĞİL.                 │
│              │ Login yapamaz veya çok kısıtlı erişime sahiptir. │
│              │ Örn: Saha çalışanı, stajyer, dış kaynak.         │
└──────────────┴──────────────────────────────────────────────────┘
```

> [!IMPORTANT]
> **User = Personel** ayrımı yoktur. Aynı entity üzerinden yönetilir.
> `passwordHash` alanı nullable olacak şekilde güncellenmeli.
> `role` değeri personal ise ve password hash yoksa login yapamaz. ama password atanabilir ve deafault olarak kimlik nuamrasıdır (tr'de TC) veya pasaport numarasıdır. eğer password varsa kendi bilgilerine ulaşabilir (ileride bilgiler tanımlanınca eklenecektir.)

---

## 🏗️ Mimari Katmanlar

Her modül aşağıdaki katman yapısına uymalıdır. **Fat Service, Skinny Controller** prensibi geçerlidir.

```
┌──────────────────────────────────────────────────┐
│                   Controller                      │
│  HTTP request → validate → Service'e ilet         │
│  İş mantığı YASAK                                 │
├──────────────────────────────────────────────────┤
│                    Service                        │
│  İş mantığı (Business Logic) burada yaşar         │
│  Repository'ye erişir, event fırlatır              │
├──────────────────────────────────────────────────┤
│                   Repository                      │
│  Veritabanı erişimi (TypeORM queries)             │
│  Sadece data access, iş mantığı YASAK             │
├──────────────────────────────────────────────────┤
│                    Entity                         │
│  Veritabanı tablosu tanımı                        │
├──────────────────────────────────────────────────┤
│                   DTO Layer                       │
│  Input DTOs  → class-validator ile validation     │
│  Output DTOs → class-transformer ile filtreleme   │
└──────────────────────────────────────────────────┘
```

> [!WARNING]
> Şu anda `UserService` hem iş mantığı hem de doğrudan `Repository<User>` kullanıyor.
> Bu ayrılmalı: `UserRepository` (custom) + `UserService` (business logic).

---

## 📋 Faz 1 — Temel Altyapı ✅

> **Durum: TAMAMLANDI**

- [x] NestJS proje iskeleti
- [x] Docker Compose (PostgreSQL)
- [x] `.env` + ConfigModule (Joi validation)
- [x] TypeORM + PostgreSQL (connection pooling, SnakeNamingStrategy)
- [x] Pino Logger (nestjs-pino, structured logging)
- [x] Swagger UI (`/api/docs`)
- [x] Helmet + CORS
- [x] Global ValidationPipe (whitelist, transform)
- [x] Global AllExceptionsFilter
- [x] Global TransformInterceptor (ApiResponseDto wrapper)
- [x] BaseEntity (UUID, timestamps, soft delete)
- [x] `tsconfig.json` strict mode
- [x] `eslint.config.mjs` no-explicit-any: error

---

## 📋 Faz 2 — Auth & JWT ✅

> **Durum: TAMAMLANDI**

- [x] JWT Strategy (Passport)
- [x] Access Token (15m) + Refresh Token (7d)
- [x] bcrypt password hashing (12 rounds)
- [x] Refresh token DB'de hash'li saklanır
- [x] `POST /api/auth/register` — Yeni kullanıcı kaydı
- [x] `POST /api/auth/login` — JWT token pair
- [x] `POST /api/auth/refresh` — Token yenileme
- [x] `GET /api/auth/me` — Mevcut kullanıcı bilgisi
- [x] `@Public()` decorator — AuthGuard bypass
- [x] `@CurrentUser()` decorator — req.user extraction
- [x] JwtAuthGuard — Global APP_GUARD

---

## 📋 Faz 3 — CASL Yetkilendirme ✅ (Temel)

> **Durum: TEMEL YAPI TAMAMLANDI — Geliştirilecek**

- [x] `CaslAbilityFactory` — Role-based ability matrix
- [x] `CaslCacheService` — In-memory cache (TTL 5dk, event invalidation)
- [x] `PermissionsGuard` — `@CheckPolicies()` decorator ile çalışır
- [x] Role enum: `SUPER_ADMIN`, `ADMIN`, `MANAGER`, `USER`
- [x] Action enum: `Manage`, `Create`, `Read`, `Update`, `Delete`
- [x] Subject enum: `All`, `User`, `Company`, `Contact`, `Invoice`, `Task`, `Report`, `Notification`, `Dashboard`, `File`
- [x] Company-scoped permissions (Tenant Isolation: SUPER_ADMIN hariç herkes kısıtlı)
- [ ] Field-level security (hassas alanlar role'e göre filtreleme)
- [x] Permission assignment API (dinamik yetki atama)
- [x] `permissions.changed` event'i fırlatma mekanizması

---

## ✅ Faz 4 — User/Personel Yönetimi

> **Durum: TAMAMLANDI**

### Mimari Refactoring

- [x] `UserRepository` (custom) — data access layer ayrıldı
- [x] `UserService` sadece business logic
- [x] `UserController` — 7 CRUD endpoint

### Entity & Enum Güncellemeleri

- [x] `PERSONAL` rolü eklendi (`role.enum.ts`)
- [x] `UserStatus` enum: `ACTIVE`, `ON_LEAVE`, `TERMINATED`, `SUSPENDED`
- [x] `passwordHash` → **nullable** (PERSONAL rol)
- [x] `identityNumber` — TC/Pasaport (default şifre)
- [x] Personnel: `phone`, `birthDate`, `department`, `title`, `hireDate`, `avatar`, `managerId`

### Pasif Kullanıcı (Passwordless) Akışı

```
Yetkili Kullanıcı (Admin/Manager)
        │
        ▼
  POST /api/users  ← password alanı OPSİYONEL
        │
        ├── password varsa → login yapabilir role e göre erişim belirlenir
        │
        └── password yoksa → pasif personel kaydı
                              role = personal
                              Sadece yetkililer görebilir
                              Login yapamaz
```

- [x] Password opsiyonel, `identityNumber` default şifre
- [x] Login guard: `passwordHash === null` → 401 özel mesaj
- [x] Admin → personele şifre atama (`PATCH /set-password`)
- [x] CASL: `PERSONAL` rolü sadece `Read, User`

### User CRUD Endpoint'leri

- [x] `GET /api/users` — Listeleme (pagination + filtreleme)
- [x] `GET /api/users/:id` — Detay
- [x] `POST /api/users` — Yeni kullanıcı/personel
- [x] `PATCH /api/users/:id` — Güncelleme
- [x] `DELETE /api/users/:id` — Soft delete
- [x] `PATCH /api/users/:id/role` — Rol değiştirme + CASL cache invalidation
- [x] `PATCH /api/users/:id/set-password` — Şifre atama

### Filtreleme & Arama

- [x] Email, isim ile arama (ILIKE)
- [x] Role, status, department, isActive filtreleme
- [x] Sıralama (createdAt, firstName, lastName, email, department, hireDate)

### Company & Data Isolation

- [x] **Standart Kullanıcılar:** Yeni kullanıcı oluştururken `companyId` gönderilse bile yoksayılır, işlem yapan kullanıcının kendi şirketine eklenir.
- [x] **Super Admin:**
  - Body içinde `companyId` gönderirse o şirkete ekler.
  - Header'da `x-company-id` gönderirse o şirkete ekler.
  - Hiçbiri yoksa kendi şirketine ekler.
- [x] Öncelik Sırası: `DTO > Header > CurrentUser.companyId`

---

## 📋 Faz 5 — Gelişmiş Yetkilendirme ✅ (Kısmi)

> **Durum: MODÜL BAZLI YETKİ SİSTEMİ TAMAMLANDI**

- [x] Dinamik permission assignment (role'e değil user'a özel yetkiler)
  - [x] User entity üzerinde JSONB `permissions` kolonu
  - [x] `UserPermissionRule` interface (subject, action, granted, grantedBy, grantedAt)
  - [x] `PermissionModule` (Service + Controller + DTOs)
  - [x] `CaslAbilityFactory` role + user-override birleştirme
  - [x] `CaslCacheService` async DB lookup (cache miss → permissions çekme)
  - [x] `PermissionsGuard` async güncelleme
- [ ] Permission groups / templates
- [ ] Company-scoped CASL rules (her şirketin kendi yetki matrisi)
- [ ] Field-level security interceptor (salary, personal_phone gizleme)
- [ ] Audit log (kim, ne zaman, ne yaptı)
- [ ] Redis cache entegrasyonu (in-memory → Redis geçişi)

---

## 📋 Faz 6 — Company (Şirket) Modülü 📌

> **Durum: PLANLANACAK**

- [ ] `Company` entity (isim, adres, vergi no, sektör, logo)
- [ ] Company CRUD
- [ ] User ↔ Company ilişkisi (1 user → 1 company)
- [ ] Company-specific JSONB schema tanımlama (her şirket kendi alanlarını belirler)
- [ ] GIN Index on JSONB attributes
- [ ] Multi-tenant data isolation

---

## 📋 Faz 7+ — İleri Modüller 📌

> Aşağıdaki modüller Faz 4-6 tamamlandıktan sonra sırayla ele alınacak.

- [ ] **Contact Modülü** — Müşteri/tedarikçi/partner iletişim bilgileri
- [ ] **Invoice Modülü** — Fatura oluşturma, takip, ödeme durumu
- [ ] **Task/Activity Modülü** — Görev atama, takip, hatırlatıcılar
- [ ] **Reporting Modülü** — Raporlama (Stream API ile büyük data export)
- [ ] **Notification Modülü** — Email, SMS, in-app bildirimler (EventEmitter2)
- [ ] **File/Document Modülü** — Dosya yükleme, S3 entegrasyonu
- [ ] **Dashboard Modülü** — Özet istatistikler, grafikler

---

## 🧪 Test Stratejisi

| Katman      | Araç                             | Kapsam                                  |
| ----------- | -------------------------------- | --------------------------------------- |
| Unit Test   | Jest                             | Service, Repository, Guard, Interceptor |
| E2E Test    | Supertest                        | Auth flow, CRUD, permission checks      |
| Manual Test | Swagger UI + `app.controller.ts` | Geçici playground (sonra silinecek)     |

> `app.controller.ts` sadece geliştirme sürecinde test playground'u olarak kullanılıyor.
> Swagger'da `🧪 Test Playground` tag'i ile işaretli. Production'a gitmeden silinecek.

---

## 📁 Hedef Folder Structure

```
src/
├── main.ts
├── app.module.ts
├── app.controller.ts              # 🧪 Geçici test playground
├── app.service.ts
│
├── config/
│   ├── app.config.ts              # Joi env validation
│   └── typeorm.config.ts          # TypeORM async config
│
├── shared/
│   ├── shared.module.ts
│   ├── entities/base.entity.ts
│   ├── dto/
│   ├── filters/
│   ├── interceptors/
│   ├── decorators/
│   └── constants/
│
├── database/
│   └── database.module.ts
│
├── auth/
│   ├── auth.module.ts
│   ├── auth.controller.ts
│   ├── auth.service.ts
│   ├── strategies/
│   ├── guards/
│   ├── decorators/
│   └── dto/
│
├── casl/
│   ├── casl.module.ts
│   ├── casl-ability.factory.ts
│   ├── casl-cache.service.ts
│   ├── enums/
│   └── interfaces/
│
├── user/                          # 👈 Faz 4'te genişleyecek
│   ├── user.module.ts
│   ├── user.controller.ts         # 🔜 Eklenecek
│   ├── user.service.ts            # Refactor: business logic only
│   ├── user.repository.ts         # 🔜 Eklenecek (data access)
│   ├── entities/user.entity.ts    # Güncellenecek (nullable password, vb.)
│   ├── dto/
│   │   ├── create-user.dto.ts
│   │   ├── update-user.dto.ts     # 🔜 Eklenecek
│   │   ├── user-filter.dto.ts     # 🔜 Eklenecek (query params)
│   │   └── user-response.dto.ts
│   └── enums/
│       ├── role.enum.ts
│       └── user-status.enum.ts    # 🔜 Eklenecek
│
├── company/                       # 📌 Faz 6
│   └── ...
│
└── [diğer modüller]               # 📌 Faz 7+
```

---

## 🔧 Teknik Kurallar (Hatırlatma)

1. **`any` yasaktır** — TypeScript strict mode aktif
2. **`console.log` yasaktır** — Sadece Pino logger
3. **`new ClassName()` yasaktır** — Her şey DI üzerinden
4. **Circular dependency yasaktır** — `forwardRef()` sadece zorunlu hallerde
5. **N+1 query yasaktır** — DataLoader veya LeftJoin kullanılacak
6. **Fat Service, Skinny Controller** — İş mantığı controller'da olamaz
7. **Her endpoint için DTO zorunlu** — Input ve Output ayrı
8. **Event-Driven** — Uzun işlemler EventEmitter2 ile async
9. **Stateless Services** — Service'ler state tutmayacak
10. **Stream Processing** — Büyük data setleri belleğe yüklenmeyecek
