<script setup lang="ts">
	import { computed } from 'vue'
	import BaseTooltip from '@/components/ui/BaseTooltip.vue'
	import { useFormat } from '@/composables/useFormat'
	import { useOfficeNow } from '@/composables/useOfficeNow'
	import { useTranslate } from '@/composables/useTranslate'
	import { toTime } from '@/domain/time'


	const translate = {
		ru: {
			Now: 'Сейчас {time}'
		}
	}


	// USE
	const { t } = useTranslate(translate)
	const { formatTime, formatOfficeTime } = useFormat()
	const now = useOfficeNow()


	// COMPUTED
	const time = computed(() => toTime(now.value.minutes))
	const officeTime = computed(() => formatOfficeTime({ date: now.value.date, start: time.value, end: time.value }))
</script>

<template>
	<header class="header">
		<div>
			<h1 class="header__title">{{ t('AppTitle') }}</h1>
			<p class="header__time">
				<BaseTooltip :text="officeTime">{{ t('Now', { time: formatTime(now.date, time) }) }}</BaseTooltip>
			</p>
		</div>
		<slot />
	</header>
</template>

<style scoped>
	.header {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
	}

	.header__title {
		font: var(--Font-H1);
	}

	.header__time {
		margin-top: 4px;
		font-variant-numeric: tabular-nums;
	}
</style>