<script setup lang="ts">
	import { useTranslate } from '@/composables/useTranslate'


	// USE
	const { t } = useTranslate()
</script>

<template>
	<main class="app">
		<h1 class="app__title">{{ t('AppTitle') }}</h1>
	</main>
</template>

<style scoped>
	.app {
		max-width: 760px;
		margin: 0 auto;
		padding: 24px 16px;
	}

	.app__title {
		font: var(--Font-H1);
	}
</style>