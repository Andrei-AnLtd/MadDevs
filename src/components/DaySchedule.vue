<script setup lang="ts">
	import { computed, onBeforeUpdate, onUpdated, toRef, useTemplateRef } from 'vue'
	import BookingCard from '@/components/BookingCard.vue'
	import BaseAlert from '@/components/ui/BaseAlert.vue'
	import BaseButton from '@/components/ui/BaseButton.vue'
	import { useBookings } from '@/composables/useBookings'
	import { useFormat } from '@/composables/useFormat'
	import { useOfficeNow } from '@/composables/useOfficeNow'
	import { useSettings } from '@/composables/useSettings'
	import { useTranslate } from '@/composables/useTranslate'
	import type { TBooking } from '@/domain/booking'
	import { buildDayIntervals, type TDayInterval, type TTimeRange } from '@/domain/slots'
	import { toMinutes } from '@/domain/time'


	const translate = {
		ru: {
			Schedule: 'Расписание',
			TimeNote: 'Жирным показано время офиса ({zone}), обычным — ваше местное.',
			Empty: 'На этот день броней нет',
			Free: 'Свободно',
			Book: 'Забронировать',
			BookRange: 'Забронировать, свободно {start}–{end}',
			Past: 'Прошло',
			Edit: 'Изменить',
			EditBooking: 'Изменить бронь {start}–{end}, {title}',
			DeleteBooking: 'Удалить бронь {start}–{end}, {title}'
		}
	}


	const emit = defineEmits<{
		book: [range: TTimeRange]
		edit: [booking: TBooking]
		delete: [booking: TBooking]
	}>()


	const props = defineProps<{
		/** YYYY-MM-DD */
		date: string
	}>()


	// USE
	const { t } = useTranslate(translate)
	const { formatError, formatLocalRange, formatTimeZone } = useFormat()
	const { settings } = useSettings()
	const now = useOfficeNow()
	const { items, loading, error, refresh } = useBookings(toRef(props, 'date'))


	// DATA
	const refRoot = useTemplateRef<HTMLElement>('refRoot')
	let hadFocus = false


	// METHODS
	const getNames = ({ start, end, title }: TBooking) => ({ start, end, title: title || t('Untitled') })

	const getDuration = (interval: TDayInterval) => toMinutes(interval.end) - toMinutes(interval.start)


	// COMPUTED
	const intervals = computed(() => buildDayIntervals({
		date: props.date,
		bookings: items.value ?? [],
		step: settings.value.slotStep,
		now: now.value
	}).map(interval => ({ ...interval, localTime: formatLocalRange({ date: props.date, ...interval }) })))
	const hasLocalTime = computed(() => intervals.value.some(interval => interval.localTime))


	// EVENTS
	// The focused button may disappear together with its interval: keep the keyboard user in the schedule
	onBeforeUpdate(() => {
		hadFocus = !!refRoot.value?.contains(document.activeElement)
	})
	onUpdated(() => {
		if (hadFocus && document.activeElement === document.body) refRoot.value?.focus()
	})
</script>

<template>
	<section ref="refRoot" class="schedule" tabindex="-1" :aria-label="t('Schedule')" :aria-busy="loading">
		<BaseAlert v-if="error">
			{{ formatError(error.code) }}
			<template #action>
				<BaseButton :loading="loading" @click="refresh">{{ t('Retry') }}</BaseButton>
			</template>
		</BaseAlert>

		<p v-if="!items && loading" class="schedule__message" role="status">{{ t('Loading') }}</p>

		<template v-if="items">
			<p v-if="!items.length" class="schedule__message">{{ t('Empty') }}</p>
			<p v-if="hasLocalTime" class="schedule__note">{{ t('TimeNote', { zone: formatTimeZone(settings.timeZone) }) }}</p>

			<ol class="schedule__list" :class="{ '-loading': loading }">
				<li
					v-for="interval of intervals"
					:key="`${interval.type}${interval.start}`"
					class="schedule__item"
					:style="{ '--duration': getDuration(interval) }"
				>
					<p class="schedule__time">
						<span class="schedule__office">{{ interval.start }}–{{ interval.end }}</span>
						<span v-if="interval.localTime" class="schedule__local">{{ interval.localTime }}</span>
					</p>

					<BookingCard v-if="interval.type === 'booking'" :booking="interval.booking" :status="interval.status">
						<div v-if="interval.status === 'upcoming'" class="schedule__actions">
							<BaseButton
								:aria-label="t('EditBooking', getNames(interval.booking))"
								@click="emit('edit', interval.booking)"
							>{{ t('Edit') }}</BaseButton>
							<BaseButton
								:aria-label="t('DeleteBooking', getNames(interval.booking))"
								@click="emit('delete', interval.booking)"
							>{{ t('Delete') }}</BaseButton>
						</div>
					</BookingCard>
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
		outline-offset: 4px;
	}

	.schedule__message {
		color: var(--Color-Muted);
	}

	.schedule__note {
		font: var(--Font-Small);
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
			grid-template-columns: 172px minmax(0, 1fr);
			min-height: max(56px, calc(var(--duration) * 0.9px));
		}
	}

	.schedule__time {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 10px;
		font-variant-numeric: tabular-nums;

		@media (width >= 768px) {
			flex-direction: column;
			padding-top: 8px;
		}
	}

	.schedule__office {
		font: var(--Font-TextBold);
	}

	.schedule__local {
		font: var(--Font-Small);
		color: var(--Color-Muted);
	}

	.schedule__actions {
		display: flex;
		gap: 8px;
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