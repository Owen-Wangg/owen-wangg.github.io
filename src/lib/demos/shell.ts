/**
 * A browser model of crash-shell/task5/crash.c. It keeps the same job table
 * (32 slots, job numbers never reused), parses lines the same way (";" and
 * "&" end a command, "&" runs it in the background), and prints the same
 * messages. The only program it can "run" is sleep; any other name fails
 * the way execvp would, which in crash prints an error and the child exits.
 */

export const MAX_JOBS = 32;

export interface Job {
  id: number;
  pid: number;
  name: string;
  running: boolean;
  /** Wall-clock time sleep should end, like nanosleep's absolute expiry on Linux. */
  deadline: number;
  /** Set for a job whose exec failed: it exits as soon as it starts. */
  failed: boolean;
}

export type Line = { text: string; kind: 'out' | 'err' | 'cmd' | 'sys' };

export interface ShellHooks {
  print(line: Line): void;
  /** A signal the shell sent, for the "what the shell did" panel. */
  signal(text: string): void;
  changed(): void;
}

const isSignedInt = (s: string) => /^[0-9]+$/.test(s);

export class CrashShell {
  jobs: Job[] = [];
  foreground: number | null = null; // pid
  exited = false;
  private nextJob = 1;
  private nextPid: number;
  private queue: { toks: string[]; bg: boolean }[] = [];
  private timers = new Map<number, number>();

  constructor(private readonly hooks: ShellHooks) {
    this.nextPid = 40000 + Math.floor(Math.random() * 9000);
  }

  get prompt(): string {
    return 'crash> ';
  }

  /** Type a line at the prompt (only when no job is in the foreground). */
  submit(line: string): void {
    if (this.exited || this.foreground !== null) return;
    this.hooks.print({ text: this.prompt + line, kind: 'cmd' });
    this.queue.push(...parse(line));
    this.drain();
  }

  /** Run queued commands until one takes the foreground, like parse_and_eval. */
  private drain(): void {
    while (this.queue.length && this.foreground === null && !this.exited) {
      const { toks, bg } = this.queue.shift()!;
      this.eval(toks, bg);
    }
    this.hooks.changed();
  }

  private eval(toks: string[], bg: boolean): void {
    if (toks.length === 0) return;
    const [cmd, ...args] = toks;
    if (cmd === 'quit') {
      if (args.length) this.err('quit takes no arguments');
      else this.exit('quit');
    } else if (cmd === 'jobs') {
      if (args.length) this.err('jobs takes no arguments');
      else for (const j of this.jobs) this.report(j, j.running ? 'running' : 'suspended');
    } else if (cmd === 'nuke') {
      const targets = args.length ? args.map((a) => this.resolve('nuke', a)) : this.jobs;
      for (const j of targets) if (j) this.kill(j, 'SIGKILL');
    } else if (cmd === 'fg') {
      if (args.length !== 1) return this.err('fg needs exactly one argument');
      const j = this.resolve('fg', args[0]);
      if (!j) return;
      if (!j.running) this.cont(j);
      this.foreground = j.pid;
    } else if (cmd === 'bg') {
      if (!args.length) return this.err('bg needs some arguments');
      for (const a of args) {
        const j = this.resolve('bg', a);
        if (j && !j.running) this.cont(j);
      }
    } else {
      this.launch(cmd, args, bg);
    }
  }

  private launch(name: string, args: string[], bg: boolean): void {
    if (this.jobs.length >= MAX_JOBS) return this.err('too many jobs');
    const secs = name === 'sleep' && args.length === 1 && /^\d+(\.\d+)?$/.test(args[0]) ? Number(args[0]) : null;
    const job: Job = {
      id: this.nextJob++,
      pid: this.nextPid++,
      name,
      running: true,
      deadline: Date.now() + (secs ?? 0) * 1000,
      failed: name !== 'sleep',
    };
    this.jobs.push(job);
    this.hooks.signal(`fork() → pid ${job.pid}; setpgid(${job.pid}, ${job.pid}); execvp("${name}")`);
    if (bg) this.report(job, 'running');
    else this.foreground = job.pid;

    if (job.failed) {
      // the child prints the error, then exits with status 1
      queueMicrotask(() => {
        this.err(`cannot run ${name}`);
        this.finish(job, 'finished');
      });
    } else if (secs === null) {
      // sleep with a bad argument prints its own usage error and exits
      // GNU sleep's own messages, then it exits with status 1
      queueMicrotask(() => {
        const msg = args.length === 0 ? 'sleep: missing operand' : `sleep: invalid time interval ‘${args[0]}’`;
        this.hooks.print({ text: msg, kind: 'err' });
        this.hooks.print({ text: "Try 'sleep --help' for more information.", kind: 'err' });
        this.finish(job, 'finished');
      });
    } else {
      this.arm(job);
    }
  }

  /** Keyboard signals, routed like forward_handler. */
  key(sig: 'SIGINT' | 'SIGTSTP' | 'SIGQUIT'): void {
    if (this.exited) return;
    const label = sig === 'SIGINT' ? 'Ctrl+C' : sig === 'SIGTSTP' ? 'Ctrl+Z' : 'Ctrl+\\';
    const fg = this.foreground !== null ? this.find(this.foreground) : undefined;
    if (fg) {
      this.hooks.signal(`${label}: kill(-${fg.pid}, ${sig}) to the foreground job's process group`);
      if (sig === 'SIGTSTP') this.stop(fg);
      else this.finish(fg, 'killed'); // SIGQUIT only adds "(core dumped)" when core dumps are enabled
    } else if (sig === 'SIGQUIT') {
      this.hooks.signal(`${label} with no foreground job: the shell exits`);
      this.exit('Ctrl+\\');
    } else {
      this.hooks.signal(`${label} with no foreground job: ignored`);
    }
    this.hooks.changed();
  }

  /** Ctrl+D: EOF at the prompt exits; ignored while a job is in the foreground. */
  eof(): void {
    if (this.exited) return;
    if (this.foreground === null) this.exit('Ctrl+D');
  }

  private resolve(cmd: string, arg: string): Job | undefined {
    if (arg.startsWith('%')) {
      const n = arg.slice(1);
      if (!isSignedInt(n) || Number(n) <= 0) return void this.err(`bad argument for ${cmd}: ${arg}`);
      const j = this.jobs.find((x) => x.id === Number(n));
      if (!j) this.err(`no job ${Number(n)}`);
      return j;
    }
    if (!isSignedInt(arg)) return void this.err(`bad argument for ${cmd}: ${arg}`);
    const j = this.jobs.find((x) => x.pid === Number(arg));
    if (!j) this.err(`no PID ${Number(arg)}`);
    return j;
  }

  private kill(j: Job, sig: string): void {
    this.hooks.signal(`kill(${j.pid}, ${sig})`);
    this.finish(j, 'killed');
  }

  private cont(j: Job): void {
    this.hooks.signal(`kill(-${j.pid}, SIGCONT)`);
    j.running = true;
    this.report(j, 'continued');
    this.arm(j);
  }

  private stop(j: Job): void {
    j.running = false;
    this.disarm(j);
    this.report(j, 'suspended');
    if (this.foreground === j.pid) this.releaseForeground();
  }

  /** What the SIGCHLD handler does when a child exits or is killed. */
  private finish(j: Job, status: string): void {
    if (!this.jobs.includes(j)) return;
    this.disarm(j);
    this.report(j, status);
    this.jobs = this.jobs.filter((x) => x !== j);
    if (this.foreground === j.pid) this.releaseForeground();
    this.hooks.changed();
  }

  private releaseForeground(): void {
    this.foreground = null;
    queueMicrotask(() => this.drain());
  }

  private arm(j: Job): void {
    if (j.failed) return;
    this.disarm(j);
    const wait = Math.max(0, j.deadline - Date.now());
    this.timers.set(j.pid, window.setTimeout(() => this.finish(j, 'finished'), wait));
  }

  private disarm(j: Job): void {
    const t = this.timers.get(j.pid);
    if (t !== undefined) clearTimeout(t);
    this.timers.delete(j.pid);
  }

  private find(pid: number): Job | undefined {
    return this.jobs.find((j) => j.pid === pid);
  }

  private report(j: Job, status: string): void {
    this.hooks.print({ text: `[${j.id}] (${j.pid})  ${status}  ${j.name}`, kind: 'out' });
  }

  private err(msg: string): void {
    this.hooks.print({ text: `ERROR: ${msg}`, kind: 'err' });
  }

  private exit(how: string): void {
    for (const j of this.jobs) this.disarm(j);
    this.exited = true;
    this.queue = [];
    this.hooks.print({ text: `shell exited (${how})`, kind: 'sys' });
    this.hooks.changed();
  }

  /** Clear timers (used when restarting). */
  dispose(): void {
    for (const j of this.jobs) this.disarm(j);
  }
}

/** The tokenizer from parse_and_eval: whitespace splits, ";" and "&" end a command. */
export function parse(line: string): { toks: string[]; bg: boolean }[] {
  const out: { toks: string[]; bg: boolean }[] = [];
  let toks: string[] = [];
  let cur = '';
  const flushTok = () => {
    if (cur) toks.push(cur);
    cur = '';
  };
  for (const ch of line) {
    if (ch === ' ' || ch === '\t' || ch === '\n') flushTok();
    else if (ch === ';' || ch === '&') {
      flushTok();
      out.push({ toks, bg: ch === '&' });
      toks = [];
    } else cur += ch;
  }
  flushTok();
  if (toks.length) out.push({ toks, bg: false });
  return out;
}
