/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_GOOGLE_MAPS_API_KEY: string;
  readonly VITE_GOOGLE_MAPS_MAP_ID: string;
  readonly VITE_OFF_ROUTE_METERS: string;
  readonly VITE_REROUTE_MIN_SECONDS: string;
  readonly VITE_ARRIVAL_METERS: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
