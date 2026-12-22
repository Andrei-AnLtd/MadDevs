<script setup lang="ts">
	import { ref } from 'vue'
	import BookingForm from '@/components/BookingForm.vue'
	import BaseDialog from '@/components/ui/BaseDialog.vue'
	import { useTranslate } from '@/composables/useTranslate'
	import type { TBooking, TBookingInput } from '@/domain/booking'


	const translate = {
		ru: {
			Create: 'Новая бронь'
		}
	}


	const emit = defineEmits<{
		saved: [booking: TBooking]
		close: []
	}>()


	const props = defineProps<{
		initial: TBookingInput
	}>()


	// USE
	const { t } = useTranslate(translate)


	// DATA
	const loading = ref(false)
</script>

<template>
	<BaseDialog :title="t('Create')" :loading="loading" @close="emit('close')">
		<BookingForm
			v-model:loading="loading"
			:initial="props.initial"
			@saved="emit('saved', $event)"
			@cancel="emit('close')"
		/>
	</BaseDialog>
</template>