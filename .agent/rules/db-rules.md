---
trigger: always_on
---

🏛️ MASTER RULE SET: Enterprise Frontend Architecture (Next.js & CRM)
Bu dosya, projenin frontend katmanındaki mimari bütünlüğü korumak için yazılmıştır. AI Agent, her kod üretiminde bu standartlara uymak zorundadır.

1. Architectural Principles (Mimari Prensipler)
   Next.js App Router (Strict): Tüm bileşenler aksi belirtilmedikçe React Server Components (RSC) olarak yazılacaktır. "Client Side" etkileşim gerektiren yerlerde 'use client' direktifi en üstte kullanılacaktır.

Modular Design: Proje /features bazlı bir klasörleme yapısına sahip olmalıdır. (Örn: features/auth, features/users, features/companies).

Zero Logic in Components: UI bileşenleri iş mantığı (business logic) içermez. Tüm mantık; hooks, services veya utils içine taşınmalıdır.

Strict Typing: any kullanımı kesinlikle yasaktır. Tüm tipler Backend'den üretilen (Orval/Swagger) tiplerden türetilmelidir.

2. API Communication & TanStack Query
   Orval Entegrasyonu: Manuel API isteği yazmak yasaktır. Tüm veri çekme ve mutasyon işlemleri, Backend'deki Swagger (/api/docs-json) üzerinden üretilen useQuery ve useMutation hook'ları ile yapılacaktır.

Axios Client (Traceability): \* Tüm isteklere Backend log takibi için bir x-correlation-id header'ı (UUID v4) eklenmelidir.

Backend'den gelen 401 hataları merkezi bir Interceptor ile yönetilmeli ve kullanıcı login sayfasına yönlendirilmelidir.

Caching Strategy: TanStack Query staleTime ve gcTime değerleri CRM verisinin hassasiyetine göre (genellikle 5 dakika) set edilmelidir.

3. Form Management & Validation (Zod)
   React Hook Form & Zod: Tüm formlar Shadcn/UI Form bileşenleri, react-hook-form ve zod şemaları ile oluşturulacaktır.

Schema Synchronization: Zod şemaları, Backend'deki DTO yapısı ile (minimum/maximum karakter, email formatı vb.) birebir uyumlu olmalıdır.

Server Error Mapping: Backend'deki AllExceptionsFilter'dan gelen errors dizisi (array), form.setError fonksiyonu ile ilgili input alanlarına otomatik olarak eşlenmelidir.

4. UI/UX Standards (Shadcn & Tailwind)
   Shadcn/UI First: Yeni bir bileşen gerekirse önce Shadcn/UI kütüphanesinden eklenmelidir (npx shadcn add ...).

Tailwind Consistency: Inline stiller yasaktır. Sadece Tailwind sınıfları kullanılmalıdır. Renkler ve spacing değerleri tailwind.config.ts içindeki CRM temasına sadık kalmalıdır.

Loading & Error States: Her veri çeken sayfa için mutlaka bir loading.tsx (Skeleton) ve error.tsx dosyası bulunmalıdır.

Accessibility (A11y): Tüm bileşenler ARIA etiketlerine uygun ve klavye ile yönetilebilir olmalıdır.

5. Performance & Resource Management
   Image Optimization: Dış kaynaklı veya avatar gibi kullanıcı görselleri Next.js Image bileşeni ile (lazy loading ve blur placeholder dahil) işlenmelidir.

Data Grid (Tables): Büyük veri setleri için (Personel listesi vb.) mutlaka TanStack Table (React Table) kullanılmalı; server-side pagination, sorting ve searching zorunlu tutulmalıdır.

Bundle Size: Üçüncü parti kütüphane eklenmeden önce ağaç sallama (tree-shaking) desteği kontrol edilmelidir.

6. Error Handling & Logging
   Global Error Boundary: Beklenmedik hatalar için Next.js error boundary yapısı kullanılmalıdır.

Frontend Logging: Hata durumlarında konsola sadece geliştirme ortamında detaylı log basılmalı, production ortamında ise bu hatalar merkezi bir hata takip sistemine (örn: Sentry) gönderilmelidir.

User Feedback: Her başarılı veya hatalı işlemden sonra kullanıcıya Shadcn/UI Toast veya Sonner bileşeni ile geri bildirim verilmelidir.

7. Folder Structure
   Plaintext
   src/
   ├── api/ # Orval tarafından üretilen tipler ve hooklar
   ├── app/ # Next.js App Router (Routes)
   ├── components/ # Global ortak UI bileşenleri (Shadcn)
   ├── features/ # Domain-based özellikler (Auth, Users, Sales)
   │ ├── components/ # O özelliğe özel bileşenler
   │ ├── hooks/ # O özelliğe özel business logic
   │ └── services/ # API transform logic
   ├── hooks/ # Global shared hooks
   ├── lib/ # Axios, QueryClient config
   └── utils/ # Helper functions
