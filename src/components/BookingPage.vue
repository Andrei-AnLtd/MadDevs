<script setup lang="ts">
	import { ref, watch } from 'vue'
	import AppHeader from '@/components/AppHeader.vue'
	import DateNavigator from '@/components/DateNavigator.vue'
	import DaySchedule from '@/components/DaySchedule.vue'
	import { useOfficeNow } from '@/composables/useOfficeNow'


	// USE
	const now = useOfficeNow()


	// DATA
	const date = ref(now.value.date)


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
		<DaySchedule :date="date" />
	</main>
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