<script setup lang="ts">
	import { computed, reactive } from 'vue'
	import { IS_MOCK_ENABLED } from '@/api/mockApi'
	import FailureSimulator from '@/components/FailureSimulator.vue'
	import BaseAlert from '@/components/ui/BaseAlert.vue'
	import BaseButton from '@/components/ui/BaseButton.vue'
	import BaseDialog from '@/components/ui/BaseDialog.vue'
	import BaseField from '@/components/ui/BaseField.vue'
	import BaseSelect from '@/components/ui/BaseSelect.vue'
	import { useFormat } from '@/composables/useFormat'
	import { useSettings } from '@/composables/useSettings'
	import { useTranslate } from '@/composables/useTranslate'
	import { SLOT_STEPS, TIME_ZONES, type TTimeZone } from '@/domain/settings'


	const translate = {
		ru: {
			Title: 'Настройки офиса',
			SlotStep: 'Шаг времени',
			Minutes: '{count} минут',
			TimeZone: 'Часовой пояс офиса',
			TimeZoneHint: 'Существующие брони не сдвигаются: 10:00 останется 10:00 по времени офиса.',
			AllowDateChange: 'Разрешить перенос брони на другую дату'
		}
	}


	const emit = defineEmits<{
		close: []
	}>()


	// USE
	const { t } = useTranslate(translate)
	const { formatError, formatTimeZone } = useFormat()
	const { settings, loading, error, save } = useSettings()


	// DATA
	const fields = reactive({ ...settings.value })


	// METHODS
	const setStep = (value: string) => {
		fields.slotStep = SLOT_STEPS.find(step => String(step) === value) ?? fields.slotStep
	}

	const setTimeZone = (value: string) => {
		fields.timeZone = TIME_ZONES.find(zone => zone === value) ?? fields.timeZone
	}

	/** 'UTC+6'. The current offset is enough here: it only helps to find the city */
	const getOffset = (timeZone: TTimeZone): string => {
		const parts = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'shortOffset' }).formatToParts(new Date())

		return (parts.find(part => part.type === 'timeZoneName')?.value ?? '').replace('GMT', 'UTC')
	}

	const onSubmit = async () => {
		if (await save({ ...fields })) emit('close')
	}


	// COMPUTED
	const stepOptions = computed(() => SLOT_STEPS.map(step => ({
		value: String(step),
		label: t('Minutes', { count: step })
	})))
	const zoneOptions = computed(() => TIME_ZONES.map(zone => ({
		value: zone,
		label: `${formatTimeZone(zone)} (${getOffset(zone)})`
	})))


	// INIT
	// An error of the previous attempt has nothing to do with the newly opened form
	error.value = null
</script>

<template>
	<BaseDialog :title="t('Title')" :loading="loading" @close="emit('close')">
		<form class="settings" @submit.prevent="onSubmit">
			<BaseField v-slot="{ field }" :label="t('SlotStep')">
				<BaseSelect
					v-bind="field"
					:model-value="String(fields.slotStep)"
					:options="stepOptions"
					@update:model-value="setStep"
				/>
			</BaseField>

			<BaseField v-slot="{ field }" :label="t('TimeZone')" :hint="t('TimeZoneHint')">
				<BaseSelect
					v-bind="field"
					:model-value="fields.timeZone"
					:options="zoneOptions"
					@update:model-value="setTimeZone"
				/>
			</BaseField>

			<label class="settings__checkbox">
				<input v-model="fields.allowDateChange" type="checkbox" class="settings__box" />
				{{ t('AllowDateChange') }}
			</label>

			<BaseAlert v-if="error">{{ formatError(error.code) }}</BaseAlert>

			<div class="settings__buttons">
				<BaseButton :disabled="loading" @click="emit('close')">{{ t('Cancel') }}</BaseButton>
				<BaseButton type="submit" variant="primary" :loading="loading">{{ t('Save') }}</BaseButton>
			</div>
		</form>

		<FailureSimulator v-if="IS_MOCK_ENABLED" class="settings__simulator" />
	</BaseDialog>
</template>

<style scoped>
	.settings {
		display: grid;
		gap: 16px;
	}

	.settings__checkbox {
		display: flex;
		align-items: center;
		gap: 12px;
		min-height: 44px;
		cursor: pointer;
	}

	.settings__box {
		flex-shrink: 0;
		width: 20px;
		height: 20px;
		margin: 0;
		accent-color: var(--Color-Accent);
	}

	.settings__buttons {
		display: flex;
		justify-content: flex-end;
		gap: 12px;

		@media (width < 768px) {
			& > * {
				flex: 1;
			}
		}
	}

	.settings__simulator {
		margin-top: 24px;
	}
</style>