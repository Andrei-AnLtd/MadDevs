<script setup lang="ts">
	import { onBeforeUnmount, onMounted, onUnmounted, useId, useTemplateRef } from 'vue'


	const emit = defineEmits<{
		close: []
	}>()


	const props = defineProps<{
		title: string
		/** The dialog cannot be closed while something is being saved */
		loading?: boolean
	}>()


	// DATA
	const titleId = useId()
	const refDialog = useTemplateRef<HTMLDialogElement>('refDialog')


	// METHODS
	const close = () => {
		if (!props.loading) emit('close')
	}

	// Browsers let the second Esc close a dialog even when `cancel` is prevented
	const onNativeClose = () => {
		if (props.loading) refDialog.value?.showModal()
		else emit('close')
	}


	// EVENTS
	onMounted(() => refDialog.value?.showModal())
	// An explicit close returns the focus to the button that opened the dialog
	onBeforeUnmount(() => refDialog.value?.close())
	// That button may be gone by now, then the focus goes to the page content instead of its very beginning
	onUnmounted(() => {
		if (document.activeElement === document.body) document.querySelector('main')?.focus()
	})
</script>

<template>
	<dialog
		ref="refDialog"
		class="dialog"
		:aria-labelledby="titleId"
		@cancel.prevent="close"
		@close="onNativeClose"
	>
		<h2 :id="titleId" class="dialog__title">{{ props.title }}</h2>
		<slot />
	</dialog>
</template>

<style scoped>
	.dialog {
		width: min(460px, calc(100vw - 24px));
		max-height: calc(100dvh - 24px);
		padding: 24px;
		border: 0;
		border-radius: var(--Radius-Large);
		color: inherit;
		background: var(--Color-Surface);
		overflow-y: auto;

		&::backdrop {
			background: rgb(20 30 28 / 0.5);
		}

		@media (width < 768px) {
			padding: 16px;
		}
	}

	.dialog__title {
		margin-bottom: 16px;
		font: var(--Font-H2);
	}
</style>