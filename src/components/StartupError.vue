<script setup lang="ts">
	import { useTranslate } from '@/composables/useTranslate'


	const translate = {
		ru: {
			Title: 'Не удалось запустить приложение',
			Text: 'Демо работает на Service Worker, а браузер не смог его запустить. Откройте страницу по HTTPS в обычном окне, не в приватном, и обновите её.',
			Reload: 'Обновить страницу'
		}
	}


	// USE
	const { t } = useTranslate(translate)


	// METHODS
	const reload = () => window.location.reload()
</script>

<template>
	<main class="startup" role="alert">
		<h1 class="startup__title">{{ t('Title') }}</h1>
		<p>{{ t('Text') }}</p>
		<button type="button" class="startup__button" @click="reload">{{ t('Reload') }}</button>
	</main>
</template>

<style scoped>
	.startup {
		display: grid;
		gap: 16px;
		justify-items: start;
		max-width: 520px;
		margin: 0 auto;
		padding: 64px 16px;
	}

	.startup__title {
		font: var(--Font-H1);
	}

	.startup__button {
		min-height: 44px;
		padding: 0 18px;
		border: 0;
		border-radius: var(--Radius);
		font: var(--Font-TextBold);
		color: var(--Color-Surface);
		background: var(--Color-Accent);
		cursor: pointer;
	}
</style>