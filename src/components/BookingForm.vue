<script setup lang="ts">
	import { computed, nextTick, useTemplateRef, watch } from 'vue'
	import BaseAlert from '@/components/ui/BaseAlert.vue'
	import BaseButton from '@/components/ui/BaseButton.vue'
	import BaseField from '@/components/ui/BaseField.vue'
	import BaseSelect, { type TOption } from '@/components/ui/BaseSelect.vue'
	import { useBookingForm } from '@/composables/useBookingForm'
	import { useFormat } from '@/composables/useFormat'
	import { useOfficeNow } from '@/composables/useOfficeNow'
	import { useSettings } from '@/composables/useSettings'
	import { useTranslate } from '@/composables/useTranslate'
	import { MAX_TITLE_LENGTH, type TBooking, type TBookingField, type TBookingInput } from '@/domain/booking'
	import type { TTimeOption } from '@/domain/slots'
	import { isDate } from '@/domain/time'


	const translate = {
		ru: {
			Start: 'Начало',
			End: 'Конец',
			Title: 'Название (необязательно)',
			Create: 'Забронировать',
			OfficeZone: 'По часовому поясу офиса ({zone})',
			DateLocked: 'Перенос на другую дату отключён в настройках',
			past: 'прошло',
			busy: 'занято',
			ListFailed: 'Не удалось узнать, какое время занято. Сервер проверит это при сохранении.',
			StartsNow: 'Бронь начнётся сразу. Изменить или отменить её будет нельзя.',
			Conflict: 'Это время только что заняли. Расписание обновлено, ваши данные сохранены: выберите другое время.'
		}
	}


	const emit = defineEmits<{
		'update:loading': [loading: boolean]
		saved: [booking: TBooking]
		cancel: []
	}>()


	const props = defineProps<{
		initial: TBookingInput
		/** The booking to edit; without it the form creates a new one */
		original?: TBooking
		loading?: boolean
	}>()


	// USE
	const { t } = useTranslate(translate)
	const { formatError, formatLocalTime, formatTimeZone } = useFormat()
	const { settings } = useSettings()
	const now = useOfficeNow()
	const {
		fields,
		loading,
		serverError,
		listError,
		errors,
		blocker,
		isDateLocked,
		startOptions,
		endOptions,
		startsNow,
		setStart,
		submit
	} = useBookingForm(props.initial, props.original)


	// DATA
	const refForm = useTemplateRef<HTMLFormElement>('refForm')


	// METHODS
	const toOptions = (options: TTimeOption[]): TOption[] => options.map(({ time, reason }) => ({
		value: time,
		label: reason ? `${time} — ${t(reason)}` : time,
		disabled: !!reason
	}))

	const getError = (field: TBookingField): string | undefined => {
		const code = errors.value[field] ?? (serverError.value?.field === field ? serverError.value.code : undefined)

		return code && formatError(code)
	}

	const onSubmit = async () => {
		const booking = await submit()
		if (booking) {
			emit('saved', booking)
			return
		}

		await nextTick()
		refForm.value?.querySelector<HTMLElement>('[aria-invalid]')?.focus()
	}


	// COMPUTED
	/** The user's clock differs from the office one. While the date is empty, today is used */
	const isOtherZone = computed(() => !!formatLocalTime({
		...fields,
		date: isDate(fields.date) ? fields.date : now.value.date
	}))
	/** Errors of a certain field are shown next to it, the rest go here */
	const formError = computed(() => {
		if (blocker.value) return formatError(blocker.value)
		if (!serverError.value) return ''
		if (serverError.value.code === 'CONFLICT') return t('Conflict')

		return serverError.value.field ? '' : formatError(serverError.value.code)
	})


	// WATCHES
	watch(loading, value => emit('update:loading', value))
</script>

<template>
	<form ref="refForm" class="form" novalidate @submit.prevent="onSubmit">
		<BaseField v-slot="{ field }" :label="t('Date')" :error="getError('date')" :hint="isDateLocked ? t('DateLocked') : ''">
			<input
				v-bind="field"
				v-model="fields.date"
				type="date"
				class="control"
				required
				:min="now.date"
				:disabled="isDateLocked"
			/>
		</BaseField>

		<div class="form__times">
			<BaseField v-slot="{ field }" :label="t('Start')" :error="getError('start')">
				<BaseSelect
					v-bind="field"
					:model-value="fields.start"
					:options="toOptions(startOptions)"
					@update:model-value="setStart"
				/>
			</BaseField>
			<BaseField v-slot="{ field }" :label="t('End')" :error="getError('end')">
				<BaseSelect v-bind="field" v-model="fields.end" :options="toOptions(endOptions)" />
			</BaseField>
		</div>
		<p v-if="isOtherZone" class="form__zone">{{ t('OfficeZone', { zone: formatTimeZone(settings.timeZone) }) }}</p>

		<BaseField v-slot="{ field }" :label="t('Title')">
			<input v-bind="field" v-model="fields.title" type="text" class="control" :maxlength="MAX_TITLE_LENGTH" autocomplete="off" />
		</BaseField>

		<BaseAlert v-if="listError" variant="warning">{{ t('ListFailed') }}</BaseAlert>
		<BaseAlert v-if="startsNow" variant="warning">{{ t('StartsNow') }}</BaseAlert>
		<BaseAlert v-if="formError">{{ formError }}</BaseAlert>

		<div class="form__buttons">
			<BaseButton :disabled="loading" @click="emit('cancel')">{{ t('Cancel') }}</BaseButton>
			<BaseButton type="submit" variant="primary" :loading="loading" :disabled="!!blocker">
				{{ props.original ? t('Save') : t('Create') }}
			</BaseButton>
		</div>
	</form>
</template>

<style scoped>
	.form {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 16px;
	}

	.form__times {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
	}

	.form__zone {
		margin-top: -10px;
		font: var(--Font-Small);
		color: var(--Color-Muted);
	}

	.form__buttons {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 12px;

		@media (width < 768px) {
			& > * {
				flex: 1;
			}
		}
	}
</style>