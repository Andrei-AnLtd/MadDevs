<script setup lang="ts">
	import { computed } from 'vue'
	import { useFormat } from '@/composables/useFormat'
	import { useTranslate } from '@/composables/useTranslate'
	import type { TBooking, TBookingStatus } from '@/domain/booking'


	const translate = {
		ru: {
			upcoming: 'Предстоит',
			active: 'Идёт',
			finished: 'Завершена'
		}
	}


	const props = defineProps<{
		booking: TBooking
		status: TBookingStatus
	}>()


	// USE
	const { t } = useTranslate(translate)
	const { formatLocalRange } = useFormat()


	// COMPUTED
	const localTime = computed(() => formatLocalRange(props.booking))
</script>

<template>
	<article class="card" :class="`-${props.status}`">
		<div class="card__content">
			<h3 class="card__title">{{ props.booking.title || t('Untitled') }}</h3>
			<p class="card__info">
				<span class="card__status">{{ t(props.status) }}</span>
				<span v-if="localTime">{{ localTime }}</span>
			</p>
		</div>
		<slot />
	</article>
</template>

<style scoped>
	.card {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		justify-content: space-between;
		gap: 8px 16px;
		height: 100%;
		padding: 10px 14px;
		border-radius: var(--Radius);
		background: var(--Color-AccentLight);

		&.-active {
			box-shadow: inset 0 0 0 2px var(--Color-Accent);
		}

		&.-finished {
			color: var(--Color-Muted);
			background: var(--Color-Page);
		}
	}

	.card__content {
		flex: 1 1 180px;
		min-width: 0;
	}

	.card__title {
		margin: 0;
		font: var(--Font-TextBold);
		overflow-wrap: anywhere;
	}

	.card__info {
		display: flex;
		flex-wrap: wrap;
		gap: 0 12px;
		font: var(--Font-Small);
		font-variant-numeric: tabular-nums;
	}

	.card__status {
		font-weight: 600;
	}
</style>