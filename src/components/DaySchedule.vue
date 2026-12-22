<script setup lang="ts">
	import { computed, toRef } from 'vue'
	import BookingCard from '@/components/BookingCard.vue'
	import BaseAlert from '@/components/ui/BaseAlert.vue'
	import BaseButton from '@/components/ui/BaseButton.vue'
	import { useBookings } from '@/composables/useBookings'
	import { useFormat } from '@/composables/useFormat'
	import { useOfficeNow } from '@/composables/useOfficeNow'
	import { useSettings } from '@/composables/useSettings'
	import { useTranslate } from '@/composables/useTranslate'
	import { buildDayIntervals, type TDayInterval, type TTimeRange } from '@/domain/slots'
	import { toMinutes } from '@/domain/time'


	const translate = {
		ru: {
			Schedule: 'Расписание',
			Empty: 'На этот день броней нет',
			Free: 'Свободно',
			Book: 'Забронировать',
			BookRange: 'Забронировать, свободно {start}–{end}',
			Past: 'Прошло'
		}
	}


	const emit = defineEmits<{
		book: [range: TTimeRange]
	}>()


	const props = defineProps<{
		/** YYYY-MM-DD */
		date: string
	}>()


	// USE
	const { t } = useTranslate(translate)
	const { formatError } = useFormat()
	const { settings } = useSettings()
	const now = useOfficeNow()
	const { items, loading, error, refresh } = useBookings(toRef(props, 'date'))


	// METHODS
	const getDuration = (interval: TDayInterval) => toMinutes(interval.end) - toMinutes(interval.start)


	// COMPUTED
	const intervals = computed(() => buildDayIntervals({
		date: props.date,
		bookings: items.value ?? [],
		step: settings.value.slotStep,
		now: now.value
	}))
</script>

<template>
	<section class="schedule" :aria-label="t('Schedule')" :aria-busy="loading">
		<BaseAlert v-if="error">
			{{ formatError(error.code) }}
			<template #action>
				<BaseButton :loading="loading" @click="refresh">{{ t('Retry') }}</BaseButton>
			</template>
		</BaseAlert>

		<p v-if="!items && loading" class="schedule__message" role="status">{{ t('Loading') }}</p>

		<template v-if="items">
			<p v-if="!items.length" class="schedule__message">{{ t('Empty') }}</p>

			<ol class="schedule__list" :class="{ '-loading': loading }">
				<li
					v-for="interval of intervals"
					:key="`${interval.type}${interval.start}`"
					class="schedule__item"
					:style="{ '--duration': getDuration(interval) }"
				>
					<p class="schedule__time">{{ interval.start }}–{{ interval.end }}</p>

					<BookingCard v-if="interval.type === 'booking'" :booking="interval.booking" :status="interval.status" />
					<div v-else class="schedule__gap" :class="`-${interval.type}`">
						<p>{{ interval.type === 'free' ? t('Free') : t('Past') }}</p>
						<BaseButton
							v-if="interval.type === 'free' && interval.suggestion"
							:aria-label="t('BookRange', { start: interval.start, end: interval.end })"
							@click="emit('book', interval.suggestion)"
						>{{ t('Book') }}</BaseButton>
					</div>
				</li>
			</ol>
		</template>
	</section>
</template>

<style scoped>
	.schedule {
		display: grid;
		gap: 12px;
	}

	.schedule__message {
		color: var(--Color-Muted);
	}

	.schedule__list {
		display: grid;
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
		transition: opacity 0.15s;

		&.-loading {
			opacity: 0.6;
		}
	}

	.schedule__item {
		display: grid;
		gap: 4px 16px;

		@media (width >= 768px) {
			grid-template-columns: 104px minmax(0, 1fr);
			min-height: max(56px, calc(var(--duration) * 0.9px));
		}
	}

	.schedule__time {
		font: var(--Font-TextBold);
		font-variant-numeric: tabular-nums;

		@media (width >= 768px) {
			padding-top: 10px;
		}
	}

	.schedule__gap {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		justify-content: space-between;
		gap: 8px 16px;
		padding: 10px 14px;
		border: 1px dashed var(--Color-Control);
		border-radius: var(--Radius);

		&.-past {
			border-color: var(--Color-Line);
			color: var(--Color-Muted);
		}
	}
</style>