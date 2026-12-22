<script setup lang="ts">
	import { ref, shallowRef } from 'vue'
	import { toApiError, type ApiError } from '@/api/httpClient'
	import { mockApi, type TFailure } from '@/api/mockApi'
	import BaseAlert from '@/components/ui/BaseAlert.vue'
	import BaseButton from '@/components/ui/BaseButton.vue'
	import { useFormat } from '@/composables/useFormat'
	import { useTranslate } from '@/composables/useTranslate'


	const translate = {
		ru: {
			Title: 'Для проверки',
			Text: 'Сбой сработает один раз, при следующем подходящем запросе.',
			'conflict': 'Конфликт при сохранении (409)',
			'save-error': 'Ошибка при сохранении (500)',
			'load-error': 'Ошибка при загрузке (500)',
			'conflict-done': 'Включено. Создайте бронь или перенесите существующую в другой свободный промежуток: сервер ответит, что время занято.',
			'save-error-done': 'Включено. Создайте, измените или удалите бронь: сервер ответит ошибкой.',
			'load-error-done': 'Включено. Выберите другую дату: расписание не загрузится.'
		}
	}


	// CONST
	const FAILURES: TFailure[] = ['conflict', 'save-error', 'load-error']


	// USE
	const { t } = useTranslate(translate)
	const { formatError } = useFormat()


	// DATA
	const loading = ref(false)
	const error = shallowRef<ApiError | null>(null)
	const enabled = ref<TFailure | null>(null)


	// METHODS
	const enable = async (type: TFailure) => {
		loading.value = true
		error.value = null

		try {
			await mockApi.failNext(type)
			enabled.value = type
		} catch (cause) {
			error.value = toApiError(cause)
		} finally {
			loading.value = false
		}
	}
</script>

<template>
	<section class="simulator" :aria-label="t('Title')">
		<h3 class="simulator__title">{{ t('Title') }}</h3>
		<p class="simulator__text">{{ t('Text') }}</p>
		<BaseButton v-for="type of FAILURES" :key="type" :disabled="loading" @click="enable(type)">{{ t(type) }}</BaseButton>
		<p v-if="enabled" class="simulator__text" role="status">{{ t(`${enabled}-done`) }}</p>
		<BaseAlert v-if="error">{{ formatError(error.code) }}</BaseAlert>
	</section>
</template>

<style scoped>
	.simulator {
		display: grid;
		gap: 8px;
		padding-top: 16px;
		border-top: 1px solid var(--Color-Line);
	}

	.simulator__title {
		margin: 0;
		font: var(--Font-TextBold);
	}

	.simulator__text {
		font: var(--Font-Small);
		color: var(--Color-Muted);
	}
</style>