/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Адрес бэкенда, например /api. Если не задан, работает демо на учебных данных. */
  readonly VITE_API_URL?: string;
  readonly VITE_API_TOKEN?: string;
}
