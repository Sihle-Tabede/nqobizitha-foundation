// `npm run dev` in the project folder: starts the API (backend/) and the website (frontend/)
// together, with each line marked by where it came from. Ctrl+C stops both.
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const parts = [
  { name: 'backend ', folder: 'backend', colour: 35 },
  { name: 'frontend', folder: 'frontend', colour: 36 },
]
const running = []
let stopping = false

function stopAll(code = 0) {
  if (stopping) return
  stopping = true
  for (const child of running) {
    if (child.exitCode === null) {
      // npm on Windows runs through a shell, so end the whole tree there.
      if (process.platform === 'win32') {
        spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore' })
      } else child.kill('SIGTERM')
    }
  }
  setTimeout(() => process.exit(code), 500)
}

for (const part of parts) {
  const label = `\x1b[${part.colour}m[${part.name}]\x1b[0m `
  // Windows starts npm through a shell (npm.cmd), so it gets the command as one line there.
  const options = { cwd: `${root}${part.folder}`, env: { ...process.env, FORCE_COLOR: '1' } }
  const child =
    process.platform === 'win32'
      ? spawn('npm run dev', { ...options, shell: true })
      : spawn('npm', ['run', 'dev'], options)
  const print = stream => {
    let rest = ''
    return chunk => {
      const lines = (rest + chunk.toString()).split(/\r?\n/)
      rest = lines.pop()
      for (const line of lines) stream.write(label + line + '\n')
    }
  }
  child.stdout.on('data', print(process.stdout))
  child.stderr.on('data', print(process.stderr))
  child.on('exit', code => {
    if (stopping) return
    console.log(`${label}stopped (exit code ${code}). Stopping the other one too.`)
    stopAll(code ?? 1)
  })
  running.push(child)
}

process.on('SIGINT', () => stopAll(0))
process.on('SIGTERM', () => stopAll(0))
