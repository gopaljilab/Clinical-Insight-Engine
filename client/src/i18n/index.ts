import i18n, { type BackendModule } from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import en from "../locales/en/translation.json";

const localeLoaders = {
  es: () => import("../locales/es/translation.json"),
  fr: () => import("../locales/fr/translation.json"),
  hi: () => import("../locales/hi/translation.json"),
  zh: () => import("../locales/zh/translation.json"),
  ar: () => import("../locales/ar/translation.json"),
};

const localeBackend: BackendModule = {
  type: "backend",
  init() {},
  read(language, _namespace, callback) {
    const load = localeLoaders[language as keyof typeof localeLoaders];
    if (!load) {
      callback(null, {});
      return;
    }
    load().then(({ default: messages }) => callback(null, messages), (error) => callback(error, false));
  },
};

i18n
  .use(LanguageDetector)
  .use(localeBackend)
  .use(initReactI18next)
  .init({
    resources: { en: { translation: en } },
    partialBundledLanguages: true,
    supportedLngs: ["en", ...Object.keys(localeLoaders)],
    load: "languageOnly",
    fallbackLng: "en",
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ["localStorage", "navigator"],
      caches: ["localStorage"],
      lookupLocalStorage: "clinical-insight-language",
    },
  });

export default i18n;
