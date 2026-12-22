<script setup lang="ts">
	import BookingPage from '@/components/BookingPage.vue'
	import BaseAlert from '@/components/ui/BaseAlert.vue'
	import BaseButton from '@/components/ui/BaseButton.vue'
	import { useFormat } from '@/composables/useFormat'
	import { useSettings } from '@/composables/useSettings'
	import { useTranslate } from '@/composables/useTranslate'


	// USE
	const { t } = useTranslate()
	const { formatError } = useFormat()
	const { isLoaded, loading, error, load } = useSettings()


	// INIT
	load()
</script>

<template>
	<div class="app">
		<!-- Without the settings even today's date is unknown: it depends on the office time zone -->
		<BookingPage v-if="isLoaded" />
		<main v-else class="app__start">
			<h1 class="app__title">{{ t('AppTitle') }}</h1>
			<BaseAlert v-if="error">
				{{ formatError(error.code) }}
				<template #action>
					<BaseButton @click="load">{{ t('Retry') }}</BaseButton>
				</template>
			</BaseAlert>
			<p v-else-if="loading" role="status">{{ t('Loading') }}</p>
		</main>
	</div>
</template>

<style scoped>
	.app {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 20px;
		max-width: 800px;
		margin: 0 auto;
		padding: 32px 16px;

		@media (width < 768px) {
			padding: 16px 12px;
		}
	}

	.app__start {
		display: grid;
		gap: 16px;
	}

	.app__title {
		font: var(--Font-H1);
	}
</style>