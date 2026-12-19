import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import SafeImage from '@/components/ui/SafeImage'

describe('SafeImage', () => {
  it('does not force object-cover when imgClassName sets object-contain', () => {
    render(
      <div className="relative h-40 w-full">
        <SafeImage src="/test.jpg" alt="Test" fill imgClassName="object-contain" />
      </div>,
    )

    const img = screen.getByAltText('Test')
    expect(img.className).toContain('object-contain')
    expect(img.className).not.toMatch(/\bobject-cover\b/)
  })

  it('defaults fill images to object-cover when no object-fit class is provided', () => {
    render(
      <div className="relative h-40 w-full">
        <SafeImage src="/test.jpg" alt="Cover default" fill />
      </div>,
    )

    const img = screen.getByAltText('Cover default')
    expect(img.className).toContain('object-cover')
  })

  it('invokes onLoad once when the image fires load', () => {
    const onLoad = vi.fn()
    render(
      <div className="relative h-40 w-full">
        <SafeImage src="/test.jpg" alt="Loaded" fill onLoad={onLoad} />
      </div>,
    )

    const img = screen.getByAltText('Loaded')
    Object.defineProperty(img, 'complete', { value: true, configurable: true })
    Object.defineProperty(img, 'naturalWidth', { value: 100, configurable: true })

    fireEvent.load(img)

    expect(onLoad).toHaveBeenCalledTimes(1)
  })

  it('invokes onLoad once for an already-complete image after layout', () => {
    const onLoad = vi.fn()
    const originalDesc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'complete')

    Object.defineProperty(HTMLImageElement.prototype, 'complete', {
      get() {
        return true
      },
      configurable: true,
    })
    Object.defineProperty(HTMLImageElement.prototype, 'naturalWidth', {
      get() {
        return 120
      },
      configurable: true,
    })

    try {
      render(
        <div className="relative h-40 w-full">
          <SafeImage src="/cached.jpg" alt="Cached" fill onLoad={onLoad} />
        </div>,
      )
      expect(onLoad).toHaveBeenCalledTimes(1)
    } finally {
      if (originalDesc) {
        Object.defineProperty(HTMLImageElement.prototype, 'complete', originalDesc)
      }
    }
  })

  it('supports non-fill images with natural height', () => {
    render(
      <SafeImage
        src="/hero.jpg"
        alt="Hero"
        width={1200}
        height={630}
        imgClassName="h-auto w-full object-contain"
      />,
    )

    const img = screen.getByAltText('Hero')
    expect(img.className).toContain('object-contain')
    expect(img.className).not.toContain('absolute inset-0')
  })
})
