<script setup lang="ts">
	import { computed } from 'vue'
	import { useFormat } from '@/composables/useFormat'
	import { useOfficeNow } from '@/composables/useOfficeNow'
	import { useSettings } from '@/composables/useSettings'
	import { useTranslate } from '@/composables/useTranslate'
	import { toTime } from '@/domain/time'


	const translate = {
		ru: {
			OfficeTime: 'В офисе {time}, {zone}'
		}
	}


	// USE
	const { t } = useTranslate(translate)
	const { formatLocalRange, formatTimeZone } = useFormat()
	const { settings } = useSettings()
	const now = useOfficeNow()


	// COMPUTED
	const time = computed(() => toTime(now.value.minutes))
	const localTime = computed(() => formatLocalRange({ date: now.value.date, start: time.value, end: time.value }))
</script>

<template>
	<header class="header">
		<div>
			<h1 class="header__title">{{ t('AppTitle') }}</h1>
			<p class="header__time">
				{{ t('OfficeTime', { time, zone: formatTimeZone(settings.timeZone) }) }}
				<span v-if="localTime" class="header__local">{{ localTime }}</span>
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
		display: flex;
		flex-wrap: wrap;
		gap: 0 12px;
		margin-top: 4px;
		font-variant-numeric: tabular-nums;
	}

	.header__local {
		color: var(--Color-Muted);
	}
</style>