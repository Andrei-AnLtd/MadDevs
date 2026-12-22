<script setup lang="ts">
	import { computed, useId } from 'vue'


	const props = defineProps<{
		label: string
		error?: string
		hint?: string
	}>()


	defineSlots<{
		/** Bind `field` to the control: it links the label and the messages */
		default(props: { field: typeof field.value }): unknown
	}>()


	// DATA
	const id = useId()


	// COMPUTED
	const field = computed(() => ({
		id,
		'aria-invalid': props.error ? true : undefined,
		'aria-describedby': [
			props.error && `${id}-error`,
			props.hint && `${id}-hint`
		].filter(Boolean).join(' ') || undefined
	}))
</script>

<template>
	<div class="field">
		<label class="field__label" :for="id">{{ props.label }}</label>
		<slot :field="field" />
		<p v-if="props.error" :id="`${id}-error`" class="field__error">{{ props.error }}</p>
		<p v-if="props.hint" :id="`${id}-hint`" class="field__hint">{{ props.hint }}</p>
	</div>
</template>

<style scoped>
	.field {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-content: start;
		gap: 4px;
	}

	.field__label {
		font: var(--Font-TextBold);
	}

	.field__error {
		font: var(--Font-Small);
		color: var(--Color-Danger);
	}

	.field__hint {
		font: var(--Font-Small);
		color: var(--Color-Muted);
	}
</style>