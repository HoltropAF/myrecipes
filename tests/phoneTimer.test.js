import test from 'node:test'
import assert from 'node:assert/strict'
import { isAndroid, durationWords, timerSentence, androidTimerLink } from '../src/lib/phoneTimer.js'

test('only Android user agents get the clock-app link', () => {
  assert.equal(isAndroid('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126 Mobile Safari/537.36'), true)
  assert.equal(isAndroid('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1'), false)
  assert.equal(isAndroid('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126'), false)
  assert.equal(isAndroid(''), false)
})

test('durations in words, English and Dutch', () => {
  assert.equal(durationWords(480), '8 minutes')
  assert.equal(durationWords(60), '1 minute')
  assert.equal(durationWords(4200), '1 hour 10 minutes')
  assert.equal(durationWords(45), '45 seconds')
  assert.equal(durationWords(125), '2 minutes 5 seconds')
  assert.equal(durationWords(480, 'nl'), '8 minuten')
  assert.equal(durationWords(3600, 'nl'), '1 uur')
  assert.equal(timerSentence('Pasta', 480), 'Set this timer in your clock app: 8 minutes')
  assert.equal(timerSentence('Pasta', 480, 'nl'), 'Zet deze timer in je klok-app: 8 minuten')
})

test('the Android intent carries the length and name and stays within a day', () => {
  const link = androidTimerLink('Pasta & rijst', 600)
  assert.ok(link.startsWith('intent:#Intent;action=android.intent.action.SET_TIMER;'))
  assert.ok(link.includes('i.android.intent.extra.alarm.LENGTH=600;'))
  assert.ok(link.includes('S.android.intent.extra.alarm.MESSAGE=Pasta%20%26%20rijst;'))
  assert.ok(link.endsWith(';end'))
  assert.ok(androidTimerLink('x', 999999).includes('LENGTH=86400;'))
  assert.ok(androidTimerLink('x', 0).includes('LENGTH=1;'))
})
