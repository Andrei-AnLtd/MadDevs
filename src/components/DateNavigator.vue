<script setup lang="ts">
	import { computed } from 'vue'
	import BaseButton from '@/components/ui/BaseButton.vue'
	import { useFormat } from '@/composables/useFormat'
	import { useOfficeNow } from '@/composables/useOfficeNow'
	import { useTranslate } from '@/composables/useTranslate'
	import { addDays, isDate } from '@/domain/time'


	const translate = {
		ru: {
			PreviousDay: 'Предыдущий день',
			NextDay: 'Следующий день',
			Date: 'Дата',
			Today: 'Сегодня'
		}
	}


	const emit = defineEmits<{
		'update:modelValue': [date: string]
	}>()


	const props = defineProps<{
		/** YYYY-MM-DD */
		modelValue: string
	}>()


	// USE
	const { t } = useTranslate(translate)
	const { formatDate } = useFormat()
	const now = useOfficeNow()


	// METHODS
	const move = (days: number) => emit('update:modelValue', addDays(props.modelValue, days))

	const onInput = (event: Event) => {
		const { value } = event.target as HTMLInputElement
		// The browser gives an empty value while the date is being typed
		if (isDate(value)) emit('update:modelValue', value)
	}


	// COMPUTED
	const isToday = computed(() => props.modelValue === now.value.date)
</script>

<template>
	<div class="dates">
		<h2 class="dates__title" aria-live="polite">{{ formatDate(props.modelValue) }}</h2>

		<BaseButton :disabled="isToday" @click="emit('update:modelValue', now.date)">{{ t('Today') }}</BaseButton>

		<div class="dates__controls">
			<BaseButton variant="icon" :aria-label="t('PreviousDay')" @click="move(-1)">
				<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
					<path d="M12.5 4.5 7 10l5.5 5.5" />
				</svg>
			</BaseButton>
			<input
				type="date"
				class="dates__input"
				required
				:value="props.modelValue"
				:aria-label="t('Date')"
				@change="onInput"
			/>
			<BaseButton variant="icon" :aria-label="t('NextDay')" @click="move(1)">
				<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
					<path d="M7.5 4.5 13 10l-5.5 5.5" />
				</svg>
			</BaseButton>
		</div>
	</div>
</template>

<style scoped>
	.dates {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px;
	}

	.dates__title {
		flex: 1;
		font: var(--Font-H2);

		&::first-letter {
			text-transform: uppercase;
		}
	}

	.dates__controls {
		display: flex;
		gap: 8px;

		@media (width < 768px) {
			width: 100%;
		}
	}

	.dates__input {
		flex: 1;
		min-width: 130px;
		min-height: 44px;
		padding: 0 12px;
		border: 1px solid var(--Color-Control);
		border-radius: var(--Radius);
		background: var(--Color-Surface);
	}
</style>