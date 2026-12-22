<script setup lang="ts">
	import { computed, nextTick, ref, shallowRef, useTemplateRef } from 'vue'
	import { toApiError, type ApiError } from '@/api/httpClient'
	import BaseAlert from '@/components/ui/BaseAlert.vue'
	import BaseButton from '@/components/ui/BaseButton.vue'
	import BaseDialog from '@/components/ui/BaseDialog.vue'
	import { useBookingActions } from '@/composables/useBookings'
	import { useFormat } from '@/composables/useFormat'
	import { useTranslate } from '@/composables/useTranslate'
	import type { TBooking } from '@/domain/booking'


	const translate = {
		ru: {
			Title: 'Удалить бронь?',
			Text: '{date}, {time}. Отменить удаление нельзя.'
		}
	}


	const emit = defineEmits<{
		close: []
	}>()


	const props = defineProps<{
		booking: TBooking
	}>()


	// USE
	const { t } = useTranslate(translate)
	const { formatDate, formatError, formatRange } = useFormat()
	const { remove } = useBookingActions()


	// DATA
	const loading = ref(false)
	const error = shallowRef<ApiError | null>(null)
	const refClose = useTemplateRef('refClose')


	// METHODS
	const confirm = async () => {
		loading.value = true
		error.value = null

		try {
			await remove(props.booking.id)
			emit('close')
		} catch (cause) {
			error.value = toApiError(cause)
		} finally {
			loading.value = false
		}

		// The focused button has just gone away
		await nextTick()
		if (isFinal.value) refClose.value?.$el.focus()
	}


	// COMPUTED
	const range = computed(() => formatRange(props.booking))
	/** The booking is already deleted or has started: trying again makes no sense */
	const isFinal = computed(() => ['NOT_FOUND', 'BOOKING_LOCKED'].includes(error.value?.code ?? ''))
</script>

<template>
	<BaseDialog :title="t('Title')" :loading="loading" @close="emit('close')">
		<div class="delete">
			<div>
				<p class="delete__name">{{ props.booking.title || t('Untitled') }}</p>
				<p>{{ t('Text', { date: formatDate(range.date), time: range.time }) }}</p>
			</div>

			<BaseAlert v-if="error">{{ formatError(error.code) }}</BaseAlert>

			<div class="delete__buttons">
				<BaseButton ref="refClose" :disabled="loading" @click="emit('close')">{{ isFinal ? t('Close') : t('Cancel') }}</BaseButton>
				<BaseButton v-if="!isFinal" variant="danger" :loading="loading" @click="confirm">{{ t('Delete') }}</BaseButton>
			</div>
		</div>
	</BaseDialog>
</template>

<style scoped>
	.delete {
		display: grid;
		gap: 16px;
	}

	.delete__name {
		font: var(--Font-TextBold);
		overflow-wrap: anywhere;
	}

	.delete__buttons {
		display: flex;
		justify-content: flex-end;
		gap: 12px;

		@media (width < 768px) {
			& > * {
				flex: 1;
			}
		}
	}
</style>