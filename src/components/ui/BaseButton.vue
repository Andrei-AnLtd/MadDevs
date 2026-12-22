<script setup lang="ts">
	const props = withDefaults(defineProps<{
		variant?: 'primary' | 'secondary' | 'danger' | 'icon'
		type?: 'button' | 'submit'
		loading?: boolean
		disabled?: boolean
	}>(), {
		variant: 'secondary',
		type: 'button'
	})
</script>

<template>
	<button
		:type="props.type"
		class="button"
		:class="[`-${props.variant}`, { '-loading': props.loading }]"
		:disabled="props.disabled || props.loading"
		:aria-busy="props.loading || undefined"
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

		&:hover {
			background: var(--Color-Page);
		}

		&:disabled {
			opacity: 0.55;
			cursor: not-allowed;
		}

		&.-primary {
			border-color: var(--Color-Accent);
			color: var(--Color-Surface);
			background: var(--Color-Accent);

			&:hover:not(:disabled) {
				border-color: var(--Color-AccentDark);
				background: var(--Color-AccentDark);
			}
		}

		&.-danger {
			border-color: var(--Color-Danger);
			color: var(--Color-Surface);
			background: var(--Color-Danger);

			&:hover:not(:disabled) {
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