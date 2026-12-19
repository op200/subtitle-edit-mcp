import { AppError } from '../errors.ts'

export interface LinearRegex {
  readonly pattern: string
  readonly flags: string
  test(text: string): boolean
}

export const MAX_PATTERN_LENGTH = 200
const MAX_INSTRUCTIONS = 4096

interface CharPredicate {
  ranges: Array<[number, number]>
  negated: boolean
}

type AstNode =
  | { type: 'empty' }
  | { type: 'char'; predicate: CharPredicate }
  | { type: 'assertStart' }
  | { type: 'assertEnd' }
  | { type: 'seq'; items: AstNode[] }
  | { type: 'alt'; options: AstNode[] }
  | { type: 'repeat'; node: AstNode; min: number; max: number | null }

type Flags = { ignoreCase: boolean; multiline: boolean; dotAll: boolean }

function invalidRegex(reason: string, pattern: string): AppError {
  return new AppError('INVALID_ARGUMENT', { field: 'flags', reason, pattern })
}

function parseFlags(flags: string): Flags {
  const allowed = new Set(['i', 'm', 's'])
  const seen = new Set<string>()
  for (const flag of flags) {
    if (!allowed.has(flag)) throw invalidRegex(`unsupported regex flag "${flag}"`, '')
    if (seen.has(flag)) throw invalidRegex(`duplicate regex flag "${flag}"`, '')
    seen.add(flag)
  }
  return { ignoreCase: seen.has('i'), multiline: seen.has('m'), dotAll: seen.has('s') }
}

const DIGIT_RANGES: Array<[number, number]> = [[0x30, 0x39]]
const WORD_RANGES: Array<[number, number]> = [
  [0x30, 0x39],
  [0x41, 0x5a],
  [0x5f, 0x5f],
  [0x61, 0x7a],
]
const SPACE_RANGES: Array<[number, number]> = [
  [0x09, 0x0d],
  [0x20, 0x20],
  [0xa0, 0xa0],
  [0x1680, 0x1680],
  [0x2000, 0x200a],
  [0x2028, 0x2029],
  [0x202f, 0x202f],
  [0x205f, 0x205f],
  [0x3000, 0x3000],
  [0xfeff, 0xfeff],
]
const LINE_TERMINATOR_RANGES: Array<[number, number]> = [
  [0x0a, 0x0a],
  [0x0d, 0x0d],
  [0x2028, 0x2029],
]

class Parser {
  private readonly chars: string[]
  private pos = 0
  private readonly flags: Flags
  private readonly pattern: string

  constructor(pattern: string, flags: Flags) {
    this.pattern = pattern
    this.chars = Array.from(pattern)
    this.flags = flags
  }

  parse(): AstNode {
    const node = this.parseAlternation()
    if (this.pos < this.chars.length) {
      throw this.error('unexpected character')
    }
    return node
  }

  private error(reason: string): AppError {
    return new AppError('INVALID_ARGUMENT', {
      reason: `invalid regex: ${reason}`,
      pattern: this.pattern,
    })
  }

  private peek(): string | undefined {
    return this.chars[this.pos]
  }

  private next(): string {
    return this.chars[this.pos++] ?? ''
  }

  private parseAlternation(): AstNode {
    const options: AstNode[] = [this.parseSequence()]
    while (this.peek() === '|') {
      this.next()
      options.push(this.parseSequence())
    }
    return options.length === 1 ? options[0]! : { type: 'alt', options }
  }

  private parseSequence(): AstNode {
    const items: AstNode[] = []
    while (this.pos < this.chars.length) {
      const ch = this.peek()
      if (ch === '|' || ch === ')') break
      const atom = this.parseAtom()
      const quantified = this.parseQuantifier(atom)
      items.push(quantified)
    }
    if (items.length === 0) return { type: 'empty' }
    if (items.length === 1) return items[0]!
    return { type: 'seq', items }
  }

  private parseAtom(): AstNode {
    const ch = this.next()
    if (ch === '(') {
      if (this.peek() === '?') {
        const nextCh = this.chars[this.pos + 1]
        if (nextCh === ':') {
          this.pos += 2
        } else if (nextCh === '=' || nextCh === '!' || nextCh === '<') {
          throw this.error('lookaround and named groups are not supported')
        } else {
          throw this.error('unsupported group syntax')
        }
      }
      const inner = this.parseAlternation()
      if (this.next() !== ')') throw this.error('unclosed group')
      return inner
    }
    if (ch === '[') return { type: 'char', predicate: this.parseClass() }
    if (ch === '.') {
      if (this.flags.dotAll) return { type: 'char', predicate: { ranges: [], negated: true } }
      return { type: 'char', predicate: { ranges: LINE_TERMINATOR_RANGES, negated: true } }
    }
    if (ch === '^') return { type: 'assertStart' }
    if (ch === '$') return { type: 'assertEnd' }
    if (ch === '\\') {
      const pred = this.parseEscape(false)
      return { type: 'char', predicate: pred }
    }
    if (ch === '*' || ch === '+' || ch === '?') throw this.error('quantifier without target')
    if (ch === ')' || ch === '') throw this.error('unexpected token')
    return {
      type: 'char',
      predicate: { ranges: [[ch.codePointAt(0)!, ch.codePointAt(0)!]], negated: false },
    }
  }

  private parseEscape(inClass: boolean): CharPredicate {
    const ch = this.next()
    if (!ch) throw this.error('trailing backslash')
    switch (ch) {
      case 'd':
        return { ranges: DIGIT_RANGES, negated: false }
      case 'D':
        if (inClass) throw this.error('\\D is not supported inside character classes')
        return { ranges: DIGIT_RANGES, negated: true }
      case 'w':
        return { ranges: WORD_RANGES, negated: false }
      case 'W':
        if (inClass) throw this.error('\\W is not supported inside character classes')
        return { ranges: WORD_RANGES, negated: true }
      case 's':
        return { ranges: SPACE_RANGES, negated: false }
      case 'S':
        if (inClass) throw this.error('\\S is not supported inside character classes')
        return { ranges: SPACE_RANGES, negated: true }
      case 'n':
        return literalPredicate(0x0a)
      case 'r':
        return literalPredicate(0x0d)
      case 't':
        return literalPredicate(0x09)
      case 'f':
        return literalPredicate(0x0c)
      case 'v':
        return literalPredicate(0x0b)
      default:
        if (/[0-9A-Za-z]/.test(ch)) {
          throw this.error(`unsupported escape sequence \\${ch}`)
        }
        return literalPredicate(ch.codePointAt(0)!)
    }
  }

  private parseClass(): CharPredicate {
    let negated = false
    if (this.peek() === '^') {
      negated = true
      this.next()
    }
    type ClassToken = { kind: 'char'; cp: number } | { kind: 'set'; predicate: CharPredicate }
    const tokens: ClassToken[] = []
    let closed = false
    while (this.pos < this.chars.length) {
      const ch = this.next()
      if (ch === ']') {
        closed = true
        break
      }
      if (ch === '\\') {
        const pred = this.parseEscape(true)
        if (
          pred.ranges.length === 1 &&
          !pred.negated &&
          pred.ranges[0]![0] === pred.ranges[0]![1]
        ) {
          tokens.push({ kind: 'char', cp: pred.ranges[0]![0] })
        } else {
          tokens.push({ kind: 'set', predicate: pred })
        }
      } else {
        tokens.push({ kind: 'char', cp: ch.codePointAt(0)! })
      }
    }
    if (!closed) throw this.error('unclosed character class')
    const ranges: Array<[number, number]> = []
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i]!
      if (token.kind === 'set') {
        if (token.predicate.negated) throw this.error('negated class escape is not supported here')
        ranges.push(...token.predicate.ranges)
        continue
      }
      const dash = tokens[i + 1]
      const endToken = tokens[i + 2]
      if (
        dash &&
        dash.kind === 'char' &&
        dash.cp === 0x2d &&
        endToken &&
        endToken.kind === 'char'
      ) {
        if (endToken.cp < token.cp) throw this.error('character class range out of order')
        ranges.push([token.cp, endToken.cp])
        i += 2
      } else {
        ranges.push([token.cp, token.cp])
      }
    }
    if (ranges.length === 0) throw this.error('empty character class')
    return { ranges, negated }
  }

  private parseQuantifier(atom: AstNode): AstNode {
    const ch = this.peek()
    let min: number
    let max: number | null
    if (ch === '*') {
      this.next()
      min = 0
      max = null
    } else if (ch === '+') {
      this.next()
      min = 1
      max = null
    } else if (ch === '?') {
      this.next()
      min = 0
      max = 1
    } else if (ch === '{') {
      const rest = this.chars.slice(this.pos + 1).join('')
      const match = rest.match(/^(\d+)(?:,(\d*))?\}/)
      if (!match) {
        if (/^\d/.test(rest)) throw this.error('invalid quantifier')
        return atom
      }
      const consumed = Array.from(match[0])
      this.pos += 1 + consumed.length
      min = Number(match[1])
      if (!Number.isSafeInteger(min) || min > 1000)
        throw this.error('quantifier count is too large')
      if (match[2] === undefined) {
        max = min
      } else if (match[2] === '') {
        max = null
      } else {
        const parsedMax = Number(match[2])
        if (!Number.isSafeInteger(parsedMax) || parsedMax > 1000 || parsedMax < min) {
          throw this.error('invalid quantifier range')
        }
        max = parsedMax
      }
    } else {
      return atom
    }
    if (this.peek() === '?') this.next()
    const next = this.peek()
    if (next === '*' || next === '+' || next === '?' || next === '{') {
      throw this.error('nested quantifier')
    }
    if (atom.type === 'assertStart' || atom.type === 'assertEnd') {
      throw this.error('quantifier cannot apply to an anchor')
    }
    return { type: 'repeat', node: atom, min, max }
  }
}

function literalPredicate(cp: number): CharPredicate {
  return { ranges: [[cp, cp]], negated: false }
}

type Instruction =
  | { op: 'char'; predicate: CharPredicate }
  | { op: 'jmp'; target: number }
  | { op: 'split'; first: number; second: number }
  | { op: 'assertStart' }
  | { op: 'assertEnd' }
  | { op: 'match' }

class Compiler {
  readonly instructions: Instruction[] = []

  emit(instruction: Instruction): number {
    this.instructions.push(instruction)
    if (this.instructions.length > MAX_INSTRUCTIONS) {
      throw new AppError('QUERY_TOO_COMPLEX', {
        reason: 'regular expression is too large after expansion',
      })
    }
    return this.instructions.length - 1
  }

  compile(node: AstNode): void {
    switch (node.type) {
      case 'empty':
        return
      case 'char':
        this.emit({ op: 'char', predicate: node.predicate })
        return
      case 'assertStart':
        this.emit({ op: 'assertStart' })
        return
      case 'assertEnd':
        this.emit({ op: 'assertEnd' })
        return
      case 'seq':
        for (const item of node.items) this.compile(item)
        return
      case 'alt': {
        if (node.options.length === 0) return
        if (node.options.length === 1) {
          this.compile(node.options[0]!)
          return
        }
        // chain of splits
        const jumpTargets: number[] = []
        for (let i = 0; i < node.options.length; i++) {
          const option = node.options[i]!
          if (i < node.options.length - 1) {
            const splitIndex = this.emit({ op: 'split', first: 0, second: 0 })
            const firstStart = this.instructions.length
            this.compile(option)
            const jumpIndex = this.emit({ op: 'jmp', target: 0 })
            jumpTargets.push(jumpIndex)
            const secondStart = this.instructions.length
            this.instructions[splitIndex] = { op: 'split', first: firstStart, second: secondStart }
          } else {
            this.compile(option)
          }
        }
        const end = this.instructions.length
        for (const jumpIndex of jumpTargets) {
          this.instructions[jumpIndex] = { op: 'jmp', target: end }
        }
        return
      }
      case 'repeat': {
        if (node.max === 0) return
        for (let i = 0; i < node.min; i++) this.compile(node.node)
        if (node.max === null) {
          // star
          const splitIndex = this.emit({ op: 'split', first: 0, second: 0 })
          const bodyStart = this.instructions.length
          this.compile(node.node)
          this.emit({ op: 'jmp', target: splitIndex })
          const after = this.instructions.length
          this.instructions[splitIndex] = { op: 'split', first: bodyStart, second: after }
        } else {
          for (let i = node.min; i < node.max; i++) {
            const splitIndex = this.emit({ op: 'split', first: 0, second: 0 })
            const bodyStart = this.instructions.length
            this.compile(node.node)
            const after = this.instructions.length
            this.instructions[splitIndex] = { op: 'split', first: bodyStart, second: after }
          }
        }
        return
      }
    }
  }
}

function charMatches(predicate: CharPredicate, cp: number, flags: Flags): boolean {
  const test = (candidate: number): boolean => {
    for (const [lo, hi] of predicate.ranges) {
      if (candidate >= lo && candidate <= hi) return true
    }
    return false
  }
  let matched = test(cp)
  if (!matched && flags.ignoreCase) {
    const single = String.fromCodePoint(cp)
    const lower = single.toLowerCase()
    const upper = single.toUpperCase()
    if (lower.length === 1 && lower.codePointAt(0) !== cp) matched = test(lower.codePointAt(0)!)
    if (!matched && upper.length === 1 && upper.codePointAt(0) !== cp)
      matched = test(upper.codePointAt(0)!)
  }
  return predicate.negated ? !matched : matched
}

export function compileLinearRegex(pattern: string, flagsInput = ''): LinearRegex {
  if (typeof pattern !== 'string') {
    throw new AppError('INVALID_ARGUMENT', { field: 'pattern', reason: 'must be a string' })
  }
  if (Array.from(pattern).length > MAX_PATTERN_LENGTH) {
    throw new AppError('QUERY_TOO_COMPLEX', {
      reason: 'regex pattern is too long',
      limit: MAX_PATTERN_LENGTH,
    })
  }
  const flags = parseFlags(flagsInput)
  const ast = new Parser(pattern, flags).parse()
  const compiler = new Compiler()
  compiler.compile(ast)
  compiler.emit({ op: 'match' })
  const instructions = compiler.instructions
  const startPc = 0

  return {
    pattern,
    flags: flagsInput,
    test(text: string): boolean {
      const chars = Array.from(text)
      const len = chars.length
      const active = new Set<number>()
      const checkAssertion = (op: 'assertStart' | 'assertEnd', pos: number): boolean => {
        if (op === 'assertStart') {
          if (pos === 0) return true
          return flags.multiline && chars[pos - 1] === '\n'
        }
        if (pos === len) return true
        return flags.multiline && chars[pos] === '\n'
      }
      const addState = (set: Set<number>, pc: number, pos: number): void => {
        const stack = [pc]
        while (stack.length > 0) {
          const current = stack.pop()!
          if (current >= instructions.length || set.has(current)) continue
          const inst = instructions[current]!
          if (inst.op === 'jmp') {
            stack.push(inst.target)
          } else if (inst.op === 'split') {
            stack.push(inst.second)
            stack.push(inst.first)
          } else if (inst.op === 'assertStart' || inst.op === 'assertEnd') {
            if (checkAssertion(inst.op, pos)) stack.push(current + 1)
          } else {
            set.add(current)
          }
        }
      }
      const addStart = (set: Set<number>, pos: number): void => {
        addState(set, startPc, pos)
      }
      addStart(active, 0)
      for (let pos = 0; pos <= len; pos++) {
        if (active.has(instructions.length - 1)) return true
        if (pos === len) break
        const nextSet = new Set<number>()
        const cp = chars[pos]!.codePointAt(0)!
        for (const pc of active) {
          const inst = instructions[pc]!
          if (inst.op === 'char' && charMatches(inst.predicate, cp, flags)) {
            addState(nextSet, pc + 1, pos + 1)
          }
        }
        addStart(nextSet, pos + 1)
        active.clear()
        for (const pc of nextSet) active.add(pc)
      }
      return false
    },
  }
}
