<script setup lang="ts">
	// TYPES
	export interface TOption {
		value: string
		label: string
		disabled?: boolean
	}


	const emit = defineEmits<{
		'update:modelValue': [value: string]
	}>()


	const props = defineProps<{
		modelValue: string
		options: TOption[]
	}>()


	// METHODS
	const onChange = (event: Event) => emit('update:modelValue', (event.target as HTMLSelectElement).value)
</script>

<template>
	<select class="control" :value="props.modelValue" @change="onChange">
		<option
			v-for="option of props.options"
			:key="option.value"
			:value="option.value"
			:disabled="option.disabled"
		>{{ option.label }}</option>
	</select>
</template>