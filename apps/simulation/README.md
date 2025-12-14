# GeoSense Sensor Simulator

Türkiye haritası üzerinde 500 IoT sensörünü simüle eden ve Kafka'ya gerçek zamanlı veri gönderen Node.js uygulaması.

## 🎯 Özellikler

- **500 Rastgele Sensör**: Türkiye sınırları içinde 500 farklı konum
- **Gerçek Zamanlı Veri**: Saniyede bir sensör verisi Kafka'ya gönderilir
- **Anomali Simülasyonu**: %5 ihtimalle yüksek titreşim değerleri (7.0 - 9.5) üretir
- **Normal Veri**: Normal durumda 0.1 - 3.0 arası titreşim değerleri

## 📋 Gereksinimler

- Node.js 18+
- Kafka broker çalışıyor olmalı (docker-compose ile başlatılmış)

## 🚀 Kurulum

```bash
cd sensor-simulator
npm install
```

## ⚙️ Yapılandırma

`.env` dosyası oluşturun:

```env
KAFKA_BROKERS=localhost:9092
```

## 🏃 Kullanım

```bash
npm start
```

Simülatör başladığında:
- Her saniye bir sensör verisi Kafka'ya gönderilir
- Yüksek titreşim (> 5.0) durumlarında uyarı mesajı gösterilir
- Her 10 mesajda bir normal durum özeti gösterilir

## 📊 Veri Formatı

Kafka'ya gönderilen mesaj formatı:

```json
{
  "sensor_id": "SENSOR-001",
  "lat": 39.9334,
  "lng": 32.8597,
  "vibration_level": 2.45,
  "timestamp": "2025-12-09T21:15:30.123Z"
}
```

## 🛑 Durdurma

`Ctrl+C` ile simülatörü durdurabilirsiniz. Graceful shutdown ile Kafka bağlantısı düzgün şekilde kapatılır.


