interface ImportMetaEnv {
  readonly VITE_APP_NAME?: string
  readonly VITE_API_BASE_URL?: string
  readonly VITE_SHOW_DEVTOOLS?: string
  readonly VITE_ENABLE_ASSISTANT?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
