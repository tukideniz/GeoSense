import { Kafka } from 'kafkajs';
import dotenv from 'dotenv';

dotenv.config();

// Türkiye'nin coğrafi sınırları
const TURKEY_BOUNDS = {
  minLat: 35.8,   // Güney sınır
  maxLat: 42.1,   // Kuzey sınır
  minLng: 25.6,   // Batı sınır
  maxLng: 45.0    // Doğu sınır
};

// Kafka yapılandırması
const kafka = new Kafka({
  clientId: 'geosense-sensor-simulator',
  brokers: [process.env.KAFKA_BROKERS || 'localhost:9092'],
});

const producer = kafka.producer();
const TOPIC = 'sensor-data';

// 500 sensör için rastgele konumlar oluştur
function generateSensorLocations(count = 500) {
  const sensors = [];
  for (let i = 1; i <= count; i++) {
    sensors.push({
      sensor_id: `SENSOR-${String(i).padStart(3, '0')}`,
      lat: TURKEY_BOUNDS.minLat + 
           Math.random() * (TURKEY_BOUNDS.maxLat - TURKEY_BOUNDS.minLat),
      lng: TURKEY_BOUNDS.minLng + 
           Math.random() * (TURKEY_BOUNDS.maxLng - TURKEY_BOUNDS.minLng),
    });
  }
  return sensors;
}

// Gerçekçi titreşim seviyesi skalası
// Büyük olaylar nadir, küçük olaylar sık olmalı
function generateVibrationLevel() {
  const random = Math.random();
  
  // Düşük titreşim (0.1 - 3.0): %85 ihtimal - Normal günlük titreşimler
  if (random < 0.85) {
    return 0.1 + Math.random() * 2.9; // 0.1 - 3.0
  }
  
  // Orta titreşim (3.0 - 6.0): %12 ihtimal - Orta seviye olaylar
  if (random < 0.97) {
    return 3.0 + Math.random() * 3.0; // 3.0 - 6.0
  }
  
  // Yüksek titreşim (6.0 - 8.0): %2.5 ihtimal - Ciddi olaylar
  if (random < 0.995) {
    return 6.0 + Math.random() * 2.0; // 6.0 - 8.0
  }
  
  // Çok yüksek titreşim (8.0 - 10.0): %0.5 ihtimal - Çok nadir, büyük depremler
  return 8.0 + Math.random() * 2.0; // 8.0 - 10.0
}

// Titreşim seviyesini kategoriye çevir (log için)
function getVibrationCategory(level) {
  if (level < 3.0) return 'Düşük';
  if (level < 6.0) return 'Orta';
  if (level < 8.0) return 'Yüksek';
  return 'Çok Yüksek';
}

// Sensör verisi oluştur
function createSensorData(sensor) {
  return {
    sensor_id: sensor.sensor_id,
    lat: sensor.lat,
    lng: sensor.lng,
    vibration_level: generateVibrationLevel(),
    timestamp: new Date().toISOString()
  };
}

// Ana simülasyon fonksiyonu
async function startSimulation() {
    console.log('🚀 GeoSense Sensor Simulator başlatılıyor...');
    console.log('\n📊 Titreşim Seviyesi Dağılımı:');
    console.log('   • Düşük (0.1 - 3.0): %85 - Normal günlük titreşimler');
    console.log('   • Orta (3.0 - 6.0): %12 - Orta seviye olaylar');
    console.log('   • Yüksek (6.0 - 8.0): %2.5 - Ciddi olaylar');
    console.log('   • Çok Yüksek (8.0 - 10.0): %0.5 - Çok nadir, büyük depremler\n');
    
    try {
      // Kafka producer'ı bağla
      await producer.connect();
      console.log('✅ Kafka broker\'a bağlandı');

      // 500 sensör konumu oluştur
      const sensors = generateSensorLocations(500);
      console.log(`📍 ${sensors.length} sensör konumu oluşturuldu`);
      console.log(`📡 Topic: ${TOPIC}`);
      console.log('🔄 Her saniye bir sensör verisi gönderiliyor...\n');

    let messageCount = 0;

    // Her saniye bir sensör verisi gönder
    const interval = setInterval(async () => {
      // Rastgele bir sensör seç
      const randomSensor = sensors[Math.floor(Math.random() * sensors.length)];
      const sensorData = createSensorData(randomSensor);

      try {
        await producer.send({
          topic: TOPIC,
          messages: [
            {
              key: sensorData.sensor_id,
              value: JSON.stringify(sensorData),
            },
          ],
        });

        messageCount++;
        const category = getVibrationCategory(sensorData.vibration_level);
        
        // Yüksek titreşim durumunda uyarı göster
        if (sensorData.vibration_level >= 8.0) {
          // Çok yüksek - Her zaman göster
          console.log(
            `🚨🚨🚨 [${messageCount}] KRİTİK ALARM! ${sensorData.sensor_id} - ` +
            `Titreşim: ${sensorData.vibration_level.toFixed(2)} (${category}) - ` +
            `Konum: (${sensorData.lat.toFixed(4)}, ${sensorData.lng.toFixed(4)})`
          );
        } else if (sensorData.vibration_level >= 6.0) {
          // Yüksek - Her zaman göster
          console.log(
            `⚠️⚠️ [${messageCount}] YÜKSEK ALARM! ${sensorData.sensor_id} - ` +
            `Titreşim: ${sensorData.vibration_level.toFixed(2)} (${category}) - ` +
            `Konum: (${sensorData.lat.toFixed(4)}, ${sensorData.lng.toFixed(4)})`
          );
        } else if (sensorData.vibration_level >= 3.0) {
          // Orta - Her 5 mesajda bir göster
          if (messageCount % 5 === 0) {
            console.log(
              `📊 [${messageCount}] ${sensorData.sensor_id} - ` +
              `Titreşim: ${sensorData.vibration_level.toFixed(2)} (${category}) - ` +
              `Konum: (${sensorData.lat.toFixed(4)}, ${sensorData.lng.toFixed(4)})`
            );
          }
        } else {
          // Düşük - Her 20 mesajda bir göster
          if (messageCount % 20 === 0) {
            console.log(
              `📊 [${messageCount}] ${sensorData.sensor_id} - ` +
              `Titreşim: ${sensorData.vibration_level.toFixed(2)} (${category}) - ` +
              `Konum: (${sensorData.lat.toFixed(4)}, ${sensorData.lng.toFixed(4)})`
            );
          }
        }
      } catch (error) {
        console.error('❌ Mesaj gönderme hatası:', error.message);
      }
    }, 1000); // 1 saniye = 1000ms

    // Graceful shutdown
    process.on('SIGINT', async () => {
      console.log('\n\n🛑 Simülatör durduruluyor...');
      clearInterval(interval);
      await producer.disconnect();
      console.log('✅ Kafka bağlantısı kapatıldı');
      process.exit(0);
    });

  } catch (error) {
    console.error('❌ Başlatma hatası:', error);
    process.exit(1);
  }
}

// Simülasyonu başlat
startSimulation();


