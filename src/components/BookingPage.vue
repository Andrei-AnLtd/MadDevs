<script setup lang="ts">
	import { ref, shallowRef, watch } from 'vue'
	import AppHeader from '@/components/AppHeader.vue'
	import BookingDialog from '@/components/BookingDialog.vue'
	import DateNavigator from '@/components/DateNavigator.vue'
	import DaySchedule from '@/components/DaySchedule.vue'
	import { useOfficeNow } from '@/composables/useOfficeNow'
	import type { TBooking, TBookingInput } from '@/domain/booking'


	// USE
	const now = useOfficeNow()


	// DATA
	const date = ref(now.value.date)
	/** Initial values of the open form */
	const draft = shallowRef<TBookingInput | null>(null)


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
	<AppHeader />
	<main class="page">
		<DateNavigator v-model="date" />
		<DaySchedule :date="date" @book="draft = { date, ...$event }" />
	</main>

	<BookingDialog v-if="draft" :initial="draft" @saved="onSaved" @close="draft = null" />
</template>

<style scoped>
	.page {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 20px;
		padding: 20px;
		border-radius: var(--Radius-Large);
		background: var(--Color-Surface);

		@media (width < 768px) {
			padding: 16px;
		}
	}
</style>