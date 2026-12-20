import { afterEach, beforeEach, expect, test } from 'vitest'
import { constants } from 'node:os'
import { filterKeys, getExitCode, replaceArgv } from './cross-conf-env.js'

const ENV_APP_NAME = 'MyApp'
const ENV_APP_MODE = 'test'
const ENV_APP_LANG = 'en-us'

const IS_WINDOWS = process.platform === 'win32'

/**
 * Environment variable names are case-insensitive on Windows.
 * @param key Name of the environment variable.
 * @returns Name to compare.
 */
const normalize = (key: string) => (IS_WINDOWS ? key.toLowerCase() : key)

beforeEach(() => {
  process.env['npm_package_config_app'] = ENV_APP_NAME
  process.env['npm_package_config_appMode'] = ENV_APP_MODE
  process.env['npm_package_config_app_mode'] = ENV_APP_MODE
  process.env['npm_package_config_lang'] = ENV_APP_LANG
  process.env['npm_config_app'] = ENV_APP_NAME
  process.env['npm_config_lang'] = ENV_APP_LANG
})

test('npm_package_config_app', () => {
  const keys = filterKeys()
  const actual = keys.some((key) => normalize(key) === 'npm_package_config_app')
  expect(actual).toBe(true)
})

test('npm_package_version', () => {
  const keys = filterKeys()
  const actual = keys.some((key) => normalize(key) === 'npm_package_version')
  expect(actual).toBe(true)
})

test('npm_package_config_app, npm_package_version', () => {
  const keys = filterKeys()
  const actual = replaceArgv(
    ['test', 'npm_package_config_app', 'npm_package_version'],
    keys
  )
  const expected = ['test', ENV_APP_NAME, process.env.npm_package_version]
  expect(actual).toEqual(expected)
})

test('$npm_package_config_app, $npm_package_version', () => {
  const keys = filterKeys()
  const actual = replaceArgv(
    ['test', '$npm_package_config_app', '$npm_package_version'],
    keys
  )
  const expected = ['test', ENV_APP_NAME, process.env.npm_package_version]
  expect(actual).toEqual(expected)
})

test('%npm_package_config_app%, %npm_package_version%', () => {
  const keys = filterKeys()
  const actual = replaceArgv(
    ['test', '%npm_package_config_app%', '%npm_package_version%'],
    keys
  )
  const expected = ['test', ENV_APP_NAME, process.env.npm_package_version]
  expect(actual).toEqual(expected)
})

test('param=var,other', () => {
  const keys = filterKeys()
  const actual = replaceArgv(
    [
      'test',
      'param=npm_package_config_app,other',
      'param=npm_package_version,other',
    ],
    keys
  )
  const expected = [
    'test',
    'param=' + ENV_APP_NAME + ',other',
    'param=' + process.env.npm_package_version + ',other',
  ]

  expect(actual).toEqual(expected)
})

test('param=$var,other', () => {
  const keys = filterKeys()
  const actual = replaceArgv(
    [
      'test',
      'param=$npm_package_config_app,other',
      'param=$npm_package_version,other',
    ],
    keys
  )
  const expected = [
    'test',
    'param=' + ENV_APP_NAME + ',other',
    'param=' + process.env.npm_package_version + ',other',
  ]

  expect(actual).toEqual(expected)
})

test('param=%var%,other', () => {
  const keys = filterKeys()
  const actual = replaceArgv(
    [
      'test',
      'param=%npm_package_config_app%,other',
      'param=%npm_package_version%,other',
    ],
    keys
  )
  const expected = [
    'test',
    'param=' + ENV_APP_NAME + ',other',
    'param=' + process.env.npm_package_version + ',other',
  ]

  expect(actual).toEqual(expected)
})

test('var:var', () => {
  const keys = filterKeys()
  const actual = replaceArgv(
    ['npm_package_config_app:npm_package_version'],
    keys
  )
  const expected = [`${ENV_APP_NAME}:${process.env.npm_package_version}`]

  expect(actual).toEqual(expected)
})

test('$var:$var', () => {
  const keys = filterKeys()
  const actual = replaceArgv(
    ['$npm_package_config_app:$npm_package_version'],
    keys
  )
  const expected = [`${ENV_APP_NAME}:${process.env.npm_package_version}`]

  expect(actual).toEqual(expected)
})

test('%var%:%var%', () => {
  const keys = filterKeys()
  const actual = replaceArgv(
    ['%npm_package_config_app%:%npm_package_version%'],
    keys
  )
  const expected = [`${ENV_APP_NAME}:${process.env.npm_package_version}`]

  expect(actual).toEqual(expected)
})

test('two variables', () => {
  const keys = filterKeys()
  const actual = replaceArgv(['npm_package_version:npm_package_version'], keys)
  const expected = [
    `${process.env.npm_package_version}:${process.env.npm_package_version}`,
  ]
  expect(actual).toEqual(expected)
})

test('two $variables', () => {
  const keys = filterKeys()
  const actual = replaceArgv(
    ['$npm_package_version:$npm_package_version'],
    keys
  )
  const expected = [
    `${process.env.npm_package_version}:${process.env.npm_package_version}`,
  ]

  expect(actual).toEqual(expected)
})

test('two %variables%', () => {
  const keys = filterKeys()
  const actual = replaceArgv(
    ['%npm_package_version%:%npm_package_version%'],
    keys
  )
  const expected = [
    `${process.env.npm_package_version}:${process.env.npm_package_version}`,
  ]
  expect(actual).toEqual(expected)
})

test('Overlapping prefix: var', () => {
  const keys = filterKeys()
  const actual = replaceArgv(
    [
      'npm_package_config_app',
      'npm_package_config_app_mode',
      'npm_package_config_appMode',
    ],
    keys
  )
  const expected = [ENV_APP_NAME, ENV_APP_MODE, ENV_APP_MODE]

  expect(actual).toEqual(expected)
})

test('Overlapping prefix: $var', () => {
  const keys = filterKeys()
  const actual = replaceArgv(
    [
      '$npm_package_config_app',
      '$npm_package_config_app_mode',
      '$npm_package_config_appMode',
    ],
    keys
  )
  const expected = [ENV_APP_NAME, ENV_APP_MODE, ENV_APP_MODE]

  expect(actual).toEqual(expected)
})

test('Overlapping prefix: %var%', () => {
  const keys = filterKeys()
  const actual = replaceArgv(
    [
      '%npm_package_config_app%',
      '%npm_package_config_app_mode%',
      '%npm_package_config_appMode%',
    ],
    keys
  )
  const expected = [ENV_APP_NAME, ENV_APP_MODE, ENV_APP_MODE]

  expect(actual).toEqual(expected)
})

test('Maltiple variables in an one paramter: "var1-var2", "$var1-$var2", "%var1%-%var2%"', () => {
  const keys = filterKeys()
  const actual = replaceArgv(
    [
      'npm_package_config_app-npm_package_version',
      '$npm_package_config_app-$npm_package_version',
      '%npm_package_config_app%-%npm_package_version%',
    ],
    keys
  )
  const expected = ENV_APP_NAME + '-' + process.env.npm_package_version

  expect(actual).toEqual([expected, expected, expected])
})

test('npm_config: var', () => {
  const keys = filterKeys()
  const actual = replaceArgv(
    ['test', 'param=npm_config_app,other', 'param=npm_package_version,other'],
    keys
  )
  const expected = [
    'test',
    'param=' + ENV_APP_NAME + ',other',
    'param=' + process.env.npm_package_version + ',other',
  ]

  expect(actual).toEqual(expected)
})

test('npm_config: $var', () => {
  const keys = filterKeys()
  const actual = replaceArgv(
    ['test', 'param=$npm_config_app,other', 'param=$npm_package_version,other'],
    keys
  )
  const expected = [
    'test',
    'param=' + ENV_APP_NAME + ',other',
    'param=' + process.env.npm_package_version + ',other',
  ]

  expect(actual).toEqual(expected)
})

test('npm_config: %var%', () => {
  const keys = filterKeys()
  const actual = replaceArgv(
    [
      'test',
      'param=%npm_config_app%,other',
      'param=%npm_package_version%,other',
    ],
    keys
  )
  const expected = [
    'test',
    'param=' + ENV_APP_NAME + ',other',
    'param=' + process.env.npm_package_version + ',other',
  ]

  expect(actual).toEqual(expected)
})

const EXTRA_KEYS = [
  'npm_package_config_special',
  'npm_package_config_nested',
  'npm_config_a+b(c)',
]

afterEach(() => {
  for (const key of EXTRA_KEYS) {
    delete process.env[key]
  }
})

test('Special replacement patterns in the value are kept as is', () => {
  process.env['npm_package_config_special'] = "a$&b$$c$1d$'e"
  const actual = replaceArgv(['$npm_package_config_special'], filterKeys())

  expect(actual).toEqual(["a$&b$$c$1d$'e"])
})

test('The replaced value is not replaced again', () => {
  process.env['npm_package_config_nested'] = 'npm_config_lang'
  const actual = replaceArgv(['npm_package_config_nested'], filterKeys())

  expect(actual).toEqual(['npm_config_lang'])
})

test('Key with RegExp special characters', () => {
  process.env['npm_config_a+b(c)'] = 'special'
  const actual = replaceArgv(
    ['npm_config_a+b(c)', 'npm_config_aab(c)'],
    filterKeys()
  )

  expect(actual).toEqual(['special', 'npm_config_aab(c)'])
})

test('getExitCode: exit code of the child process', () => {
  expect(getExitCode(0, null)).toBe(0)
  expect(getExitCode(3, null)).toBe(3)
})

test('getExitCode: terminated by a signal', () => {
  expect(getExitCode(null, 'SIGTERM')).toBe(128 + constants.signals.SIGTERM)
  expect(getExitCode(null, null)).toBe(1)
})

test.runIf(IS_WINDOWS)('Windows: keys are case-insensitive', () => {
  const actual = replaceArgv(
    ['NPM_PACKAGE_CONFIG_APP', '$Npm_Config_Lang', '%NPM_config_lang%'],
    filterKeys()
  )

  expect(actual).toEqual([ENV_APP_NAME, ENV_APP_LANG, ENV_APP_LANG])
})

test.skipIf(IS_WINDOWS)('POSIX: keys are case-sensitive', () => {
  const actual = replaceArgv(['NPM_PACKAGE_CONFIG_APP'], filterKeys())

  expect(actual).toEqual(['NPM_PACKAGE_CONFIG_APP'])
})
