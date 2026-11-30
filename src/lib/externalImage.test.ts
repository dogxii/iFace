import { expect, it } from 'vitest'
import { externalImageHost } from './externalImage'

const ORIGIN = 'https://iface.example'

it('flags images from other sites only', () => {
  expect(externalImageHost('https://img.tracker.io/a.png', ORIGIN)).toBe('img.tracker.io')
  expect(externalImageHost('http://x.cn:8080/a.png', ORIGIN)).toBe('x.cn:8080')
  expect(externalImageHost('/icons/a.png', ORIGIN)).toBeNull()
  expect(externalImageHost('https://iface.example/a.png', ORIGIN)).toBeNull()
  expect(externalImageHost('data:image/png;base64,AAAA', ORIGIN)).toBeNull()
  expect(externalImageHost('blob:https://iface.example/1', ORIGIN)).toBeNull()
  expect(externalImageHost('http://[bad', ORIGIN)).toBeNull()
})
