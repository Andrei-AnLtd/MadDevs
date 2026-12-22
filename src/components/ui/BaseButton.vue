<script setup lang="ts">
	import { computed } from 'vue'


	const props = withDefaults(defineProps<{
		variant?: 'primary' | 'secondary' | 'danger' | 'icon'
		type?: 'button' | 'submit'
		loading?: boolean
		disabled?: boolean
	}>(), {
		variant: 'secondary',
		type: 'button'
	})


	// METHODS
	const onClick = (event: MouseEvent) => {
		if (!isDisabled.value) return

		// Neither the parent nor the form must know about this click
		event.preventDefault()
		event.stopImmediatePropagation()
	}


	// COMPUTED
	/** Goes to aria-disabled: the native attribute takes the focus away, and a keyboard user starts from the top */
	const isDisabled = computed(() => props.disabled || props.loading)
</script>

<template>
	<button
		:type="props.type"
		class="button"
		:class="[`-${props.variant}`, { '-loading': props.loading }]"
		:aria-disabled="isDisabled || undefined"
		:aria-busy="props.loading || undefined"
		@click="onClick"
	>
		<slot />
	</button>
</template>

<style scoped>
	.button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		min-height: 44px;
		padding: 0 16px;
		border: 1px solid var(--Color-Control);
		border-radius: var(--Radius);
		font: var(--Font-TextBold);
		color: var(--Color-Text);
		background: var(--Color-Surface);
		cursor: pointer;
		transition: background 0.15s, border-color 0.15s;

		&:hover:not([aria-disabled]) {
			background: var(--Color-Page);
		}

		&[aria-disabled] {
			opacity: 0.55;
			cursor: not-allowed;
		}

		&.-primary {
			border-color: var(--Color-Accent);
			color: var(--Color-Surface);
			background: var(--Color-Accent);

			&:hover:not([aria-disabled]) {
				border-color: var(--Color-AccentDark);
				background: var(--Color-AccentDark);
			}
		}

		&.-danger {
			border-color: var(--Color-Danger);
			color: var(--Color-Surface);
			background: var(--Color-Danger);

			&:hover:not([aria-disabled]) {
				border-color: var(--Color-DangerDark);
				background: var(--Color-DangerDark);
			}
		}

		&.-icon {
			flex-shrink: 0;
			width: 44px;
			padding: 0;
		}

		&.-loading {
			cursor: progress;
		}
	}
</style>