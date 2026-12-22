<script setup lang="ts">
	import { onClickOutside, useScrollLock } from '@vueuse/core'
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
	// A click on the backdrop belongs to the dialog element itself, so only its content counts as inside
	const refContent = useTemplateRef<HTMLElement>('refContent')


	// USE
	const isPageLocked = useScrollLock(document.documentElement)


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
	onClickOutside(refContent, close)
	onMounted(() => {
		refDialog.value?.showModal()
		isPageLocked.value = true
	})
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
		<div ref="refContent" class="dialog__content">
			<h2 :id="titleId" class="dialog__title">{{ props.title }}</h2>
			<slot />
		</div>
	</dialog>
</template>

<style scoped>
	.dialog {
		width: min(460px, calc(100vw - 24px));
		max-height: none;
		padding: 0;
		border: 0;
		border-radius: var(--Radius-Large);
		color: inherit;
		background: var(--Color-Surface);
		overflow: hidden;

		&::backdrop {
			background: rgb(20 30 28 / 0.5);
		}
	}

	.dialog__content {
		max-height: calc(100dvh - 24px);
		padding: 24px;
		overflow-y: auto;

		@media (width < 768px) {
			padding: 16px;
		}
	}

	.dialog__title {
		margin-bottom: 16px;
		font: var(--Font-H2);
	}
</style>