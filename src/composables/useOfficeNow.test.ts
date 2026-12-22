import { effectScope, watch } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useOfficeNow } from './useOfficeNow'


beforeEach(() => vi.useFakeTimers({ now: new Date('2026-12-22T04:07:30Z') }))
afterEach(() => vi.useRealTimers())


describe('useOfficeNow', () => {
	it('shows office time and changes once a minute', () => {
		const scope = effectScope()
		const onChange = vi.fn()

		scope.run(() => {
			const now = useOfficeNow()
			watch(now, onChange, { flush: 'sync' })
			expect(now.value).toEqual({ date: '2026-12-22', minutes: 10 * 60 + 7 })

			vi.advanceTimersByTime(29_000)
			expect(onChange).not.toHaveBeenCalled()

			vi.advanceTimersByTime(2_000)
			expect(onChange).toHaveBeenCalledOnce()
			expect(now.value.minutes).toBe(10 * 60 + 8)
		})
		scope.stop()
	})
})