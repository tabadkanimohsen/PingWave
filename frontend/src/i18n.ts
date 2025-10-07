// src/i18n.ts
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const resources = {
  en: {
    translation: {
      title: "PingWave",
      start: "Start Test",
      testing: "Testing...",
      ping: "Ping",
      download: "Download",
      upload: "Upload",
      history: "Test history",
      clearHistory: "Clear history",
      noHistory: "No history — run a test.",
      errorConnect: "Error connecting to server. Make sure backend is running.",
      location: "Location",
    }
  },
  fa: {
    translation: {
      title: "پینگ‌ویو",
      start: "شروع تست",
      testing: "در حال تست...",
      ping: "پینگ",
      download: "دانلود",
      upload: "آپلود",
      history: "تاریخچهٔ تست‌ها",
      clearHistory: "پاک کردن تاریخچه",
      noHistory: "تاریخی موجود نیست — یک تست اجرا کن.",
      errorConnect: "خطا در اتصال به سرور. لطفاً مطمئن شوید backend روشن است.",
      location: "موقعیت",
    }
  },
  de: {
    translation: {
      title: "PingWave",
      start: "Test starten",
      testing: "Teste...",
      ping: "Ping",
      download: "Download",
      upload: "Upload",
      history: "Testverlauf",
      clearHistory: "Verlauf löschen",
      noHistory: "Keine Historie – führe einen Test aus.",
      errorConnect: "Fehler bei der Verbindung zum Server. Stelle sicher, dass das Backend läuft.",
      location: "Standort",
    }
  },
  ru: {
    translation: {
      title: "PingWave",
      start: "Запустить тест",
      testing: "Тестирование...",
      ping: "Пинг",
      download: "Скачивание",
      upload: "Загрузка",
      history: "История тестов",
      clearHistory: "Очистить историю",
      noHistory: "Истории нет — запустите тест.",
      errorConnect: "Ошибка подключения к серверу. Убедитесь, что backend запущен.",
      location: "Местоположение",
    }
  }
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: 'en', // default
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    }
  });

export default i18n;
