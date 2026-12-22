import { setupWorker } from 'msw/browser'
import { createHandlers } from './handlers'


// CONST
/** Long enough to see loading states */
const DELAY_MS = 400


export const startMocks = async (): Promise<void> => {
	if (!('serviceWorker' in navigator)) throw new Error('Service Worker is not available')

	await setupWorker(...createHandlers({ delayMs: DELAY_MS })).start({
		onUnhandledFrame: 'bypass',
		quiet: true
	})
}