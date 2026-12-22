<script setup lang="ts">
	import { ref, shallowRef, watch } from 'vue'
	import AppHeader from '@/components/AppHeader.vue'
	import BookingDialog from '@/components/BookingDialog.vue'
	import DateNavigator from '@/components/DateNavigator.vue'
	import DaySchedule from '@/components/DaySchedule.vue'
	import DeleteBookingDialog from '@/components/DeleteBookingDialog.vue'
	import SettingsDialog from '@/components/SettingsDialog.vue'
	import BaseButton from '@/components/ui/BaseButton.vue'
	import { useOfficeNow } from '@/composables/useOfficeNow'
	import { useTranslate } from '@/composables/useTranslate'
	import type { TBooking, TBookingInput } from '@/domain/booking'


	const translate = {
		ru: {
			Settings: 'Настройки'
		}
	}


	// USE
	const { t } = useTranslate(translate)
	const now = useOfficeNow()


	// DATA
	const date = ref(now.value.date)
	/** What the open form shows. `original` is set when a booking is being edited */
	const draft = shallowRef<{ initial: TBookingInput, original?: TBooking } | null>(null)
	const deleted = shallowRef<TBooking | null>(null)
	const isSettingsOpen = ref(false)


	// METHODS
	const onSaved = (booking: TBooking) => {
		draft.value = null
		date.value = booking.date
	}


	// WATCHES
	// Whoever looks at today keeps looking at it after midnight or a change of the office time zone
	watch(() => now.value.date, (today, previous) => {
		if (date.value === previous) date.value = today
	})
</script>

<template>
	<AppHeader>
		<BaseButton @click="isSettingsOpen = true">{{ t('Settings') }}</BaseButton>
	</AppHeader>
	<main class="page" tabindex="-1">
		<DateNavigator v-model="date" />
		<DaySchedule
			:date="date"
			@book="draft = { initial: { date, ...$event } }"
			@edit="draft = { initial: $event, original: $event }"
			@delete="deleted = $event"
		/>
	</main>

	<BookingDialog v-if="draft" v-bind="draft" @saved="onSaved" @close="draft = null" />
	<DeleteBookingDialog v-if="deleted" :booking="deleted" @close="deleted = null" />
	<SettingsDialog v-if="isSettingsOpen" @close="isSettingsOpen = false" />
</template>

<style scoped>
	.page {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 20px;
		padding: 20px;
		border-radius: var(--Radius-Large);
		background: var(--Color-Surface);
		outline: none;

		@media (width < 768px) {
			padding: 16px;
		}
	}
</style>