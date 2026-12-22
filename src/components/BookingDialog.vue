<script setup lang="ts">
	import { ref } from 'vue'
	import BookingForm from '@/components/BookingForm.vue'
	import BaseDialog from '@/components/ui/BaseDialog.vue'
	import { useTranslate } from '@/composables/useTranslate'
	import type { TBooking, TBookingInput } from '@/domain/booking'


	const translate = {
		ru: {
			Create: 'Новая бронь',
			Edit: 'Изменение брони'
		}
	}


	const emit = defineEmits<{
		saved: [booking: TBooking]
		close: []
	}>()


	const props = defineProps<{
		initial: TBookingInput
		original?: TBooking
	}>()


	// USE
	const { t } = useTranslate(translate)


	// DATA
	const loading = ref(false)
</script>

<template>
	<BaseDialog :title="props.original ? t('Edit') : t('Create')" :loading="loading" @close="emit('close')">
		<BookingForm
			v-model:loading="loading"
			:initial="props.initial"
			:original="props.original"
			@saved="emit('saved', $event)"
			@cancel="emit('close')"
		/>
	</BaseDialog>
</template>