import { createApp } from 'vue'
import { IS_MOCK_ENABLED } from '@/api/mockApi'
import App from '@/App.vue'
import StartupError from '@/components/StartupError.vue'
import { i18n } from '@/i18n'
import '@/styles/main.css'


// The app must not send requests before the mock API is ready to answer them
const prepareApi = async (): Promise<void> => {
	if (!IS_MOCK_ENABLED) return

	const { startMocks } = await import('@/mocks/browser')
	await startMocks()
}


prepareApi()
	.then(() => App)
	.catch(error => {
		console.error(error)
		return StartupError
	})
	.then(root => createApp(root).use(i18n).mount('#app'))