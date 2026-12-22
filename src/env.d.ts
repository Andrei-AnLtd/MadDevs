/// <reference types="vite/client" />

interface ImportMetaEnv {
	/** Origin of the real API. Empty means the same origin */
	readonly VITE_API_URL?: string
	/** 'false' turns the mock API off */
	readonly VITE_ENABLE_MOCKS?: string
}