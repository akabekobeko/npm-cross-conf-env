import { constants } from 'node:os'
import { spawn } from 'cross-spawn'

/** Exit code used by shells when the command is not found. */
const EXIT_CODE_COMMAND_NOT_FOUND = 127

/**
 * Environment variable names are case-insensitive on Windows, and the case of
 * the names enumerated from `process.env` depends on how they were defined.
 */
const IS_CASE_INSENSITIVE = process.platform === 'win32'

/**
 * Select the key of the value to be replaced from `process.env`.
 * @returns Keys.
 */
export const filterKeys = () => {
  return Object.keys(process.env)
    .filter((key) => {
      const name = IS_CASE_INSENSITIVE ? key.toLowerCase() : key
      return name.includes('npm_package_') || name.includes('npm_config_')
    })
    .sort((a, b) => {
      // Processing the variables with the same prefix in the correct order.
      // "npm_package_config_NAME_NAME2" contained in "npm_package_config_NAME"
      // is in descending order by the length to prevent from being replace earlier.
      //
      return b.length - a.length
    })
}

/**
 * Replace the arguments in the value of "process.env".
 * @param argv Arguments of the command line.
 * @param keys The filtered key ( "npm_package_" or "npm_config_" ) of "process.env".
 * @returns Augments.
 */
export const replaceArgv = (argv: string[], keys: string[]) => {
  if (keys.length === 0) {
    return argv
  }

  // The keys come from the environment, so escape them to be matched literally.
  // All keys are replaced in a single pass, so that a replaced value is never
  // replaced again even if it contains the name of another key.
  const names = keys.map((key) => RegExp.escape(key)).join('|')
  const regexp = new RegExp(
    `%(${names})%|\\$(${names})|(${names})`,
    IS_CASE_INSENSITIVE ? 'gi' : 'g'
  )

  return argv.map((arg) => {
    // Use a replacer function, a replacement string would interpret special
    // patterns such as `$&` contained in the value.
    return arg.replace(
      regexp,
      (_match, win?: string, posix?: string, plain?: string) => {
        return process.env[win ?? posix ?? plain ?? ''] ?? ''
      }
    )
  })
}

/**
 * Get the exit code of this process from the result of the child process.
 * @param code Exit code of the child process, `null` if it was terminated by a signal.
 * @param signal Signal that terminated the child process.
 * @returns Exit code. It is `128 + signal number` when terminated by a signal, same as shells.
 */
export const getExitCode = (
  code: number | null,
  signal: NodeJS.Signals | null
) => {
  if (code !== null) {
    return code
  }

  const signalNumber = signal === null ? undefined : constants.signals[signal]
  return signalNumber === undefined ? 1 : 128 + signalNumber
}

/**
 * Replace the value of the command line arguments in process.env, and run the process with a replaced arguments.
 * @param argv Arguments of the command line.
 * @returns Process.
 */
export const crossConfEnv = (argv: string[]) => {
  const [command, ...args] = replaceArgv(argv, filterKeys())
  if (command === undefined) {
    return process.exit()
  }

  const proc = spawn(command, args, { stdio: 'inherit' })

  // e.g. The command is not found. Without this listener, it will be thrown as an uncaught exception.
  proc.on('error', (error: NodeJS.ErrnoException) => {
    console.error(`cross-conf-env: ${error.message}`)
    process.exit(error.code === 'ENOENT' ? EXIT_CODE_COMMAND_NOT_FOUND : 1)
  })

  proc.on('exit', (code, signal) => {
    process.exit(getExitCode(code, signal))
  })

  return proc
}
