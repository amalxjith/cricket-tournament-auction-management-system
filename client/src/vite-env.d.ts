/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_APP_NAME?: string;
  /** "api" (default) uses the backend; "preview" loads temporary sample data from src/preview. */
  readonly VITE_DATA_SOURCE?: 'api' | 'preview';
  /** Local projector background image path (e.g. /assets/backgrounds/stadium-default.jpg). */
  readonly VITE_PROJECTOR_BACKGROUND_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
