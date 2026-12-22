<script setup lang="ts">
	import { onKeyStroke, useElementHover, useFocus } from '@vueuse/core'
	import { ref, useId, useTemplateRef, watch } from 'vue'


	const props = defineProps<{
		/** Without a text there is nothing to show, and the content stays as it is */
		text: string
	}>()


	// DATA
	const id = useId()
	const refRoot = useTemplateRef<HTMLElement>('refRoot')
	const refTarget = useTemplateRef<HTMLElement>('refTarget')
	const isOpen = ref(false)


	// USE
	const isHovered = useElementHover(refRoot)
	// Covers the keyboard and a tap on a touch screen, where nothing can be hovered
	const { focused } = useFocus(refTarget)


	// EVENTS
	onKeyStroke('Escape', () => {
		isOpen.value = false
	})


	// WATCHES
	watch([isHovered, focused], states => {
		isOpen.value = states.some(Boolean)
	})
</script>

<template>
	<span ref="refRoot" class="tooltip">
		<span
			ref="refTarget"
			class="tooltip__target"
			:class="{ '-active': props.text }"
			:tabindex="props.text ? 0 : undefined"
			:aria-describedby="props.text ? id : undefined"
		><slot /></span>
		<span v-if="props.text" v-show="isOpen" :id="id" class="tooltip__text" role="tooltip">{{ props.text }}</span>
	</span>
</template>

<style scoped>
	.tooltip {
		position: relative;
		display: inline-block;
	}

	.tooltip__target {
		border-radius: 2px;

		&.-active {
			text-decoration: underline dotted var(--Color-Control);
			text-underline-offset: 4px;
			cursor: help;
		}
	}

	.tooltip__text {
		position: absolute;
		bottom: 100%;
		left: 0;
		z-index: 1;
		width: max-content;
		max-width: 280px;
		padding: 6px 10px;
		border-radius: var(--Radius);
		font: var(--Font-Small);
		color: var(--Color-Surface);
		background: var(--Color-Text);
	}
</style>