# GeoSense: Event-Driven Mimari ile Gerçek Zamanlı Afet/Sensör Takip Sistemi

Binlerce IoT sensöründen gelen yüksek frekanslı veriyi Kafka ile işleyip, anormallik (örn: deprem/yangın) tespit edildiğinde PostGIS kullanarak coğrafi analiz yapmak ve Dashboard üzerinde görselleştirmek için geliştirilmiş bir platform.

## 🏗️ Teknoloji Stack

- **Backend**: NestJS (Microservices), TypeScript
- **Database**: PostgreSQL (PostGIS), TimescaleDB (Opsiyonel)
- **Message Broker**: Apache Kafka
- **Frontend**: Next.js 14, Tailwind CSS, Mapbox GL / Leaflet
- **DevOps**: Docker & Docker Compose

## 🚀 Hızlı Başlangıç

### Ön Gereksinimler

- Docker & Docker Compose
- Node.js 18+ (Backend ve Frontend için)
- npm veya yarn

### 1. Altyapıyı Başlatma

Proje kök dizininde aşağıdaki komutu çalıştırın:

```bash
docker-compose up -d
```

Bu komut şu servisleri başlatacaktır:
- **Zookeeper** (Port: 2181)
- **Kafka** (Port: 9092)
- **PostgreSQL + PostGIS** (Port: 5432)
- **Redis** (Port: 6379)

Servislerin durumunu kontrol etmek için:

```bash
docker-compose ps
```

### 2. Ortam Değişkenleri

Proje kök dizininde `.env` dosyası oluşturun ve aşağıdaki değişkenleri ayarlayın:

```env
# Database Configuration
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=geosense
POSTGRES_USER=geosense_user
POSTGRES_PASSWORD=geosense_password

# Kafka Configuration
KAFKA_BROKERS=localhost:9092
KAFKA_CLIENT_ID=geosense-client
KAFKA_GROUP_ID=geosense-group

# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379

# Application Configuration
NODE_ENV=development
PORT=3000
API_PORT=3001

# Mapbox (Frontend için)
NEXT_PUBLIC_MAPBOX_TOKEN=your_mapbox_token_here
```

### 3. Servisleri Durdurma

```bash
docker-compose down
```

Verileri de silmek isterseniz:

```bash
docker-compose down -v
```

## 📋 Proje Yapısı

```
GeoSense/
├── docker-compose.yml          # Docker servisleri (Kafka, ZK, Postgres/PostGIS, Redis)
├── env.example                 # Ortam değişkeni şablonu
├── apps/
│   ├── gateway/                # NestJS gateway (Kafka consumer, PostGIS)
│   ├── simulation/             # Sensör simülatörü (Kafka producer)
│   └── analysis/               # Analiz servisi (NestJS, placeholder)
└── README.md
```

## 🔄 Geliştirme Aşamaları

- [x] **Aşama 1**: Docker altyapısı (Zookeeper, Kafka, PostgreSQL+PostGIS, Redis)
- [x] **Aşama 2**: Sensör simülatörü (Türkiye haritası üzerinde 500 nokta)
- [x] **Aşama 3**: NestJS backend (Kafka consumer, PostGIS analiz)
- [ ] **Aşama 4**: Next.js dashboard (Mapbox/Leaflet görselleştirme)

## 📡 API Endpoints

Backend servisi `http://localhost:3001` üzerinde çalışır.

### Health Check
- `GET /health` - Servis durumunu kontrol eder

### Sensör Olayları
- `GET /sensors/events` - Son N dakika içindeki olayları listeler
  - Query params: `minutes` (default: 60), `limit` (default: 100)
  - Örnek: `GET /sensors/events?minutes=30&limit=50`

- `GET /sensors/events/:id` - Belirli bir olayı getirir
  - Örnek: `GET /sensors/events/123`

### Coğrafi Sorgular
- `GET /sensors/nearby` - Belirli bir noktanın yakınındaki sensör olaylarını bulur
  - Query params: `lat`, `lng`, `radiusKm` (default: 10), `limit` (default: 100)
  - Örnek: `GET /sensors/nearby?lat=39.9&lng=32.8&radiusKm=5&limit=50`

- `GET /sensors/high-vibration` - Yüksek titreşim seviyesine sahip olayları bulur
  - Query params: `threshold` (default: 5.0), `minutes` (default: 60), `limit` (default: 100)
  - Örnek: `GET /sensors/high-vibration?threshold=7.0&minutes=30`

### Analiz Endpoint'leri
- `GET /sensors/clusters` - PostGIS kullanarak clustering analizi yapar
  - Query params: `distanceKm` (default: 5), `minPoints` (default: 3), `minutes` (default: 60)
  - Örnek: `GET /sensors/clusters?distanceKm=10&minPoints=5&minutes=120`

- `GET /sensors/stats/regional` - Belirli bir bölge için istatistikler
  - Query params: `minLat`, `maxLat`, `minLng`, `maxLng`, `minutes` (default: 60)
  - Örnek: `GET /sensors/stats/regional?minLat=39.0&maxLat=40.0&minLng=32.0&maxLng=33.0`

- `GET /sensors/stats/:sensorId` - Belirli bir sensör için istatistikler
  - Query params: `hours` (default: 24)
  - Örnek: `GET /sensors/stats/SENSOR-001?hours=48`

## 📝 Lisans

Bu proje MIT lisansı altında lisanslanmıştır.
