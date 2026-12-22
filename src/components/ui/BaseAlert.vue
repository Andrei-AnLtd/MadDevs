<script setup lang="ts">
	const props = withDefaults(defineProps<{
		variant?: 'error' | 'warning'
	}>(), {
		variant: 'error'
	})
</script>

<template>
	<div class="alert" :class="`-${props.variant}`" :role="props.variant === 'error' ? 'alert' : 'status'">
		<div class="alert__text"><slot /></div>
		<slot name="action" />
	</div>
</template>

<style scoped>
	.alert {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px;
		padding: 12px 16px;
		border-radius: var(--Radius);

		&.-error {
			color: var(--Color-DangerDark);
			background: var(--Color-DangerLight);
		}

		&.-warning {
			color: var(--Color-Warning);
			background: var(--Color-WarningLight);
		}
	}

	.alert__text {
		flex: 1 1 220px;
	}
</style>