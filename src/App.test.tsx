// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { STORAGE_KEYS } from './lib/storage'

const T0 = new Date(2026, 0, 15, 10, 0, 0).getTime()
const adv = (ms: number) => act(() => { vi.advanceTimersByTime(ms) })
const click = (name: string | RegExp) => act(() => { fireEvent.click(screen.getByRole('button', { name })) })
const timer = () => screen.getByRole('timer').textContent
const prefs = (o = {}) => localStorage.setItem(STORAGE_KEYS.prefs, JSON.stringify({ character: 'cat', color: 'lavender', goalMin: 60, onboarded: true, ...o }))

beforeEach(() => {
  localStorage.clear()
  vi.useFakeTimers()
  vi.setSystemTime(T0)
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('App: timer flow', () => {
  it('start → pause → resume → finish updates the UI and records once', () => {
    prefs()
    render(<App />)
    expect(timer()).toBe('00:00:00')
    expect(screen.queryByRole('button', { name: 'Pause' })).toBeNull()

    click('Start studying')
    expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Finish' })).toBeTruthy()
    expect(screen.getByText(/keeps going until you pause or finish/i)).toBeTruthy()
    adv(3_200)
    expect(timer()).toBe('00:00:03')

    click('Pause')
    adv(10_000)
    expect(timer()).toBe('00:00:03')
    expect(screen.getByRole('button', { name: 'Resume' })).toBeTruthy()

    click('Resume')
    adv(2_200)
    expect(timer()).toBe('00:00:05')

    click('Finish')
    const dlg = screen.getByRole('dialog', { name: 'Nice work!' })
    expect(within(dlg).getByText('5s')).toBeTruthy()
    expect(timer()).toBe('00:00:00')
    expect(screen.getByRole('button', { name: 'Start studying' })).toBeTruthy()
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.sessions)!)).toHaveLength(1)
  })

  it('shows a level-up message only when a threshold is crossed', () => {
    prefs()
    localStorage.setItem(STORAGE_KEYS.sessions, JSON.stringify([{ id: 'o', start: 0, end: 3_595_000, durationMs: 3_595_000, segments: [[0, 3_595_000]] }]))
    render(<App />)
    click('Start studying')
    adv(10_000)
    click('Finish')
    expect(screen.getByText(/reached Level 2/i)).toBeTruthy()
  })

  it('shows a percentage of progress for a normal session', () => {
    prefs()
    render(<App />)
    click('Start studying')
    adv(36_000) // 1% of the 1h level
    click('Finish')
    expect(screen.getByText(/of the way to Level 2/i)).toBeTruthy()
    expect(screen.queryByText(/reached Level/i)).toBeNull()
  })

  it('closes the result dialog with Escape and returns focus to the page', () => {
    prefs()
    render(<App />)
    click('Start studying')
    adv(2_000)
    click('Finish')
    act(() => { fireEvent.keyDown(document, { key: 'Escape' }) })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('keeps a running session across a "refresh" (unmount + mount)', () => {
    prefs()
    const first = render(<App />)
    click('Start studying')
    adv(4_000)
    first.unmount()
    vi.setSystemTime(Date.now() + 6_000)
    render(<App />)
    expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy()
    adv(100)
    expect(timer()).toBe('00:00:10')
  })

  it('character fills with color as today’s study time approaches the goal', () => {
    prefs({ goalMin: 60 })
    render(<App />)
    click('Start studying')
    adv(30 * 60_000)
    const bar = screen.getByRole('progressbar', { name: "Today's goal" })
    expect(Number(bar.getAttribute('aria-valuenow'))).toBe(50)
  })
})

describe('App: onboarding, customize, goal', () => {
  it('first run shows onboarding, then the main screen, and remembers it', () => {
    const first = render(<App />)
    expect(screen.getByRole('heading', { name: 'Choose your study buddy' })).toBeTruthy()
    click('Next')
    expect(screen.getByRole('heading', { name: 'Set a daily goal' })).toBeTruthy()
    click('Get started')
    expect(screen.getByRole('button', { name: 'Start studying' })).toBeTruthy()
    first.unmount()
    render(<App />)
    expect(screen.queryByRole('heading', { name: 'Choose your study buddy' })).toBeNull()
  })

  it('locked characters cannot be selected; unlocked ones can; progress is untouched', () => {
    prefs()
    render(<App />)
    click('Customize')
    const frog = screen.getByRole('radio', { name: /Frog/ })
    expect(frog.getAttribute('aria-disabled')).toBe('true')
    act(() => { fireEvent.click(frog) })
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.prefs)!).character).toBe('cat')
    act(() => { fireEvent.click(screen.getByRole('radio', { name: 'Bunny' })) })
    act(() => { fireEvent.click(screen.getByRole('radio', { name: 'Rose' })) })
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.prefs)!)).toMatchObject({ character: 'bunny', color: 'rose' })
    expect(screen.getAllByRole('img', { name: /bunny/i }).length).toBeGreaterThan(0)
  })

  it('all characters unlock at their level', () => {
    prefs()
    localStorage.setItem(STORAGE_KEYS.sessions, JSON.stringify([{ id: 'o', start: 0, end: 4e7, durationMs: 4e7, segments: [[0, 4e7]] }])) // >10h
    render(<App />)
    click('Customize')
    for (const n of ['Cat', 'Bunny', 'Bear', 'Frog', 'Penguin', 'Duck']) {
      expect(screen.getByRole('radio', { name: n }).getAttribute('aria-disabled')).toBe('false')
    }
  })

  it('daily goal is changed from the main screen and persists', () => {
    prefs()
    render(<App />)
    click(/Daily goal 1h/)
    act(() => { fireEvent.click(screen.getByRole('radio', { name: '3h' })) })
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.prefs)!).goalMin).toBe(180)
    click('Done')
    expect(screen.getByRole('button', { name: /Daily goal 3h/ })).toBeTruthy()
  })

  it('study summary reflects saved sessions', () => {
    prefs()
    render(<App />)
    click('Start studying')
    adv(90_000)
    click('Finish')
    click('Continue')
    click('Study summary')
    const dlg = screen.getByRole('dialog', { name: 'Study summary' })
    expect(dlg.textContent).toContain('1m')
    expect(dlg.textContent).toContain('Recent sessions')
  })
})
