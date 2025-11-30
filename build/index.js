// src/scanner.ts
class Scanner {
  #source = "";
  #index = 0;
  lnum = 1;
  lnumStartIndex = 0;
  #markedIndex = 0;
  #options = {
    extendedIdentifiers: true
  };
  constructor(source, options) {
    this.#source = source;
    this.#options = {
      ...this.#options,
      ...options ?? {}
    };
  }
  get pos() {
    return this.#index;
  }
  get char() {
    return this.#source[this.#index];
  }
  get charCode() {
    return this.#source.charCodeAt(this.#index);
  }
  get text() {
    return this.#source.slice(this.#markedIndex, this.pos);
  }
  get range() {
    return [this.#markedIndex, this.pos];
  }
  mark() {
    this.#markedIndex = this.#index;
    return this;
  }
  charCodeAt(index) {
    return this.#source.charCodeAt(index);
  }
  isCharCodeAt(index, charCode) {
    if (this.isOutOfBoundsAt(index))
      return false;
    return this.#source.charCodeAt(index) === charCode;
  }
  isLineFeedAt(index) {
    return this.isCharCodeAt(index, 10);
  }
  isCarriageReturnAt(index) {
    return this.isCharCodeAt(index, 13);
  }
  isWhitespace(index) {
    const charCode = this.#source.charCodeAt(index);
    switch (charCode) {
      case 9:
      case 32:
      case 11:
      case 12:
        return true;
      default:
        return false;
    }
  }
  isLineTerminatorAt(index) {
    return this.isLineFeedAt(index) || this.isCarriageReturnAt(index);
  }
  isNewLineAt(index) {
    if (this.isOutOfBoundsAt(index))
      return false;
    return this.isLineFeedAt(index) && this.isCarriageReturnAt(index + 1) || this.isCarriageReturnAt(index) && this.isLineFeedAt(index + 1);
  }
  isDigitAt(index) {
    const charCode = this.#source.charCodeAt(index);
    return charCode >= 48 && charCode <= 57;
  }
  isExtendedAlphabetsAt(index) {
    if (!this.#options.extendedIdentifiers)
      return false;
    const charCode = this.#source.charCodeAt(index);
    return charCode >= 128;
  }
  isAlphabetAt(index) {
    const charCode = this.#source.charCodeAt(index);
    return charCode >= 65 && charCode <= 90 || charCode >= 97 && charCode <= 122 || charCode === 95;
  }
  isHexDigitAt(index) {
    const charCode = this.#source.charCodeAt(index);
    return this.isDigitAt(index) || charCode >= 65 && charCode <= 70 || charCode >= 97 && charCode <= 102;
  }
  isAlphanumericAt(index) {
    if (this.isOutOfBoundsAt(index))
      return false;
    return this.isDigitAt(index) || this.isAlphabetAt(index) || this.isExtendedAlphabetsAt(index);
  }
  isOutOfBoundsAt(index) {
    return index < 0 || index >= this.#source.length;
  }
  getCol() {
    return this.#index - this.lnumStartIndex + 1;
  }
  match(chars) {
    for (let i = 0;i < chars.length; ++i) {
      if (chars[i] !== this.#source[this.#index + i]) {
        return false;
      }
    }
    return true;
  }
  consumeEOL() {
    if (this.isLineTerminatorAt(this.#index)) {
      ++this.lnum;
      if (this.isNewLineAt(this.#index)) {
        this.scan().scan();
        this.lnumStartIndex = this.#index;
      } else {
        this.scan();
        this.lnumStartIndex = this.#index;
      }
      return true;
    }
    return false;
  }
  someChar(chars) {
    if (this.isOutOfBoundsAt(this.pos))
      return false;
    for (const char of chars) {
      if (char === this.#source[this.pos]) {
        return true;
      }
    }
    return false;
  }
  someCharCode(charCodes) {
    if (this.isOutOfBoundsAt(this.pos))
      return false;
    for (const charCode of charCodes) {
      if (this.isCharCodeAt(this.pos, charCode)) {
        return true;
      }
    }
    return false;
  }
  scan(by) {
    this.#index += by || 1;
    return this;
  }
  scanWhile(cond) {
    while (cond.call(this) && !this.isOutOfBoundsAt(this.pos)) {
      this.scan();
    }
    return this;
  }
  scanUntil(cond) {
    while (!cond.call(this) && !this.isOutOfBoundsAt(this.pos)) {
      this.scan();
    }
    return this;
  }
}
// src/exception.ts
class ScannerError extends Error {
  scanner;
  constructor(scanner, message) {
    super(`[${scanner.lnum}:${scanner.getCol()}] ${message}`);
    this.scanner = scanner;
  }
}

class TokenizerError extends ScannerError {
  constructor(scanner, message) {
    super(scanner, message);
  }
}

class ParserError extends ScannerError {
  constructor(scanner, message) {
    super(scanner, message);
  }
}

class Exception {
  static raiseScannerError(scanner, message) {
    throw new ScannerError(scanner, message);
  }
  static raiseTokenizerError(scanner, message) {
    throw new TokenizerError(scanner, message);
  }
  static raiseParserError(scanner, message) {
    throw new ParserError(scanner, message);
  }
}

class TokenizerException {
  static raiseMalformedNumberError(scanner) {
    Exception.raiseTokenizerError(scanner, `malformed number near '${scanner.text}'`);
  }
  static raiseUnfinishedStringError(scanner) {
    Exception.raiseTokenizerError(scanner, `unfinished string near '${scanner.text}'`);
  }
  static raiseUnfinishedLongStringError(scanner) {
    Exception.raiseTokenizerError(scanner, `unfinished long string (starting at line ${scanner.lnum}) near '${scanner.text}'`);
  }
  static raiseUnexpectedCharacterError(scanner) {
    Exception.raiseTokenizerError(scanner, `unfinished character near '${scanner.text}'`);
  }
  static raiseUnfinishedLongCommentError(scanner) {
    Exception.raiseTokenizerError(scanner, `unfinished long comment (starting at line ${scanner.lnum}) near '${scanner.text}'`);
  }
}

class ParserException {
  static raiseExpectedError(scanner, expected, nearToken) {
    Exception.raiseParserError(scanner, `${expected} expected near '${nearToken.value}'`);
  }
  static raiseUnexpectedTokenError(scanner, unexpectedToken, nearToken) {
    Exception.raiseParserError(scanner, `unexpected ${unexpectedToken.type} '${unexpectedToken.value}' near '${nearToken.value}'`);
  }
}
// src/token.ts
var TokenType;
((TokenType2) => {
  TokenType2["Identifier"] = "Identifier";
  TokenType2["StringLiteral"] = "StringLiteral";
  TokenType2["NumericLiteral"] = "NumericLiteral";
  TokenType2["BooleanLiteral"] = "BooleanLiteral";
  TokenType2["NilLiteral"] = "NilLiteral";
  TokenType2["VarargLiteral"] = "VarargLiteral";
  TokenType2["CommentLiteral"] = "CommentLiteral";
  TokenType2["Do"] = "Do";
  TokenType2["If"] = "If";
  TokenType2["In"] = "In";
  TokenType2["End"] = "End";
  TokenType2["For"] = "For";
  TokenType2["Else"] = "Else";
  TokenType2["Then"] = "Then";
  TokenType2["Break"] = "Break";
  TokenType2["Local"] = "Local";
  TokenType2["Until"] = "Until";
  TokenType2["While"] = "While";
  TokenType2["Elseif"] = "Elseif";
  TokenType2["Repeat"] = "Repeat";
  TokenType2["Return"] = "Return";
  TokenType2["Function"] = "Function";
  TokenType2["Goto"] = "Goto";
  TokenType2["Or"] = "Or";
  TokenType2["And"] = "And";
  TokenType2["Not"] = "Not";
  TokenType2["Dot"] = "Dot";
  TokenType2["Comma"] = "Comma";
  TokenType2["Equal"] = "Equal";
  TokenType2["GreaterThan"] = "GreaterThan";
  TokenType2["LessThan"] = "LessThan";
  TokenType2["Divide"] = "Divide";
  TokenType2["Colon"] = "Colon";
  TokenType2["Tilda"] = "Tilda";
  TokenType2["Ampersand"] = "Ampersand";
  TokenType2["Pipe"] = "Pipe";
  TokenType2["Star"] = "Star";
  TokenType2["Carrot"] = "Carrot";
  TokenType2["Percentage"] = "Percentage";
  TokenType2["OpenBrace"] = "OpenBrace";
  TokenType2["ClosedBrace"] = "ClosedBrace";
  TokenType2["OpenParenthesis"] = "OpenParenthesis";
  TokenType2["ClosedParenthesis"] = "ClosedParenthesis";
  TokenType2["OpenBracket"] = "OpenBracket";
  TokenType2["ClosedBracket"] = "ClosedBracket";
  TokenType2["SemiColon"] = "SemiColon";
  TokenType2["HashTag"] = "HashTag";
  TokenType2["Minus"] = "Minus";
  TokenType2["Plus"] = "Plus";
  TokenType2["DoubleDot"] = "DoubleDot";
  TokenType2["DoubleEqual"] = "DoubleEqual";
  TokenType2["TildaEqual"] = "TildaEqual";
  TokenType2["GreaterThanEqual"] = "GreaterThanEqual";
  TokenType2["LessThanEqual"] = "LessThanEqual";
  TokenType2["DoubleDivide"] = "DoubleDivide";
  TokenType2["DoubleColon"] = "DoubleColon";
  TokenType2["DoubleGreaterThan"] = "DoubleGreaterThan";
  TokenType2["DoubleLessThan"] = "DoubleLessThan";
  TokenType2["EOF"] = "EOF";
})(TokenType ||= {});
// src/tokenizer.ts
var {
  Not,
  Do,
  Identifier,
  EOF,
  NilLiteral,
  BooleanLiteral,
  StringLiteral,
  CommentLiteral,
  NumericLiteral,
  Equal,
  Or,
  And,
  VarargLiteral,
  DoubleColon,
  Star,
  Comma,
  Colon,
  DoubleDivide,
  LessThan,
  GreaterThan,
  DoubleDot,
  TildaEqual,
  DoubleLessThan,
  DoubleGreaterThan,
  DoubleEqual,
  Divide,
  Tilda,
  Carrot,
  Ampersand,
  Percentage,
  OpenBrace,
  Dot,
  LessThanEqual,
  ClosedBrace,
  ClosedBracket,
  OpenBracket,
  OpenParenthesis,
  Pipe,
  Plus,
  Minus,
  ClosedParenthesis,
  HashTag,
  SemiColon,
  Return,
  If,
  In,
  For,
  Goto,
  Else,
  Then,
  Local,
  Break,
  Until,
  While,
  Elseif,
  Repeat,
  End,
  Function,
  GreaterThanEqual
} = TokenType;

class Tokenizer {
  scanner;
  #isStarted = false;
  #tokens = [];
  #options = {
    labels: true,
    contextualGoto: true,
    integerDivision: true,
    bitwiseOperators: true,
    imaginaryNumbers: true,
    integerSuffixes: true,
    extendedIdentifiers: true
  };
  constructor(scanner, options) {
    this.#options = {
      ...this.#options,
      ...options ?? {}
    };
    this.scanner = scanner;
  }
  #consumeWhitespace() {
    while (!this.scanner.isOutOfBoundsAt(this.scanner.pos)) {
      if (this.scanner.isWhitespace(this.scanner.pos)) {
        this.scanner.scan();
      } else if (!this.scanner.consumeEOL()) {
        return true;
      }
    }
    return false;
  }
  #consumeShebangLine() {
    if (this.scanner.match("#!")) {
      this.scanner.scanUntil(() => this.scanner.isLineFeedAt(this.scanner.pos));
      this.#consumeWhitespace();
      return true;
    }
    return false;
  }
  #consumeExponent({ isBinary }) {
    let charCode = this.scanner.charCode;
    if (isBinary ? charCode === 69 || charCode === 101 : charCode === 80 || charCode === 112) {
      this.scanner.scan();
      charCode = this.scanner.charCode;
      if (charCode === 43 || charCode === 45) {
        this.scanner.scan();
        charCode = this.scanner.charCode;
      }
      if (!(charCode >= 48 && charCode <= 57)) {
        TokenizerException.raiseMalformedNumberError(this.scanner);
      }
      this.scanner.scanWhile(() => this.scanner.isDigitAt(this.scanner.pos));
      return true;
    }
    return false;
  }
  #consumeBackslash() {
    if (this.scanner.match("\\")) {
      this.scanner.scan();
      return true;
    }
    return false;
  }
  #consumeImaginaryUnitSuffix() {
    if (!this.#options.imaginaryNumbers) {
      return false;
    }
    const charCode = this.scanner.charCode;
    if (charCode === 73 || charCode === 105) {
      this.scanner.scan();
      return true;
    }
    return false;
  }
  #consumeInt64Suffix() {
    if (!this.#options.integerSuffixes) {
      return false;
    }
    let charCode = this.scanner.charCode;
    if (charCode === 85 || charCode === 117) {
      this.scanner.scan();
      charCode = this.scanner.charCode;
      if (charCode === 76 || charCode === 108) {
        this.scanner.scan();
        charCode = this.scanner.charCode;
        if (charCode === 76 || charCode === 108) {
          this.scanner.scan();
          return true;
        }
        TokenizerException.raiseMalformedNumberError(this.scanner);
      }
      TokenizerException.raiseMalformedNumberError(this.scanner);
    } else if (charCode === 76 || charCode === 108) {
      this.scanner.scan();
      charCode = this.scanner.charCode;
      if (charCode === 76 || charCode === 108) {
        this.scanner.scan();
        return true;
      }
      TokenizerException.raiseMalformedNumberError(this.scanner);
    }
    return false;
  }
  #consumeDotNotation() {
    if (this.scanner.match(".")) {
      this.scanner.scan();
      return true;
    }
    return false;
  }
  #scanLongString(isComment) {
    let depth = 0;
    let encounteredDelimeter = false;
    const raiseError = () => isComment ? TokenizerException.raiseUnfinishedLongCommentError(this.scanner) : TokenizerException.raiseUnfinishedLongStringError(this.scanner);
    while (this.scanner.match("=")) {
      this.scanner.scan();
      ++depth;
    }
    if (!this.scanner.match("[")) {
      return isComment ? false : raiseError();
    }
    while (!encounteredDelimeter) {
      let runningDepth = 0;
      if (this.scanner.isOutOfBoundsAt(this.scanner.pos)) {
        raiseError();
      }
      while (this.scanner.match("=")) {
        if (++runningDepth === depth && this.scanner.match("=]")) {
          encounteredDelimeter = true;
          depth = 0;
          this.scanner.scan();
          break;
        }
        this.scanner.scan();
      }
      if (depth === 0) {
        if (this.scanner.match("]]")) {
          encounteredDelimeter = true;
          this.scanner.scan();
        }
      }
      if (!this.scanner.consumeEOL()) {
        this.scanner.scan();
      }
    }
    return true;
  }
  #tokenizeEOF() {
    this.scanner.mark();
    return {
      type: EOF,
      value: "<eof>",
      lnum: this.scanner.lnum,
      lnumStartIndex: this.scanner.lnumStartIndex,
      range: this.scanner.range,
      isKeyword: false
    };
  }
  #tokenizeComment() {
    const { lnum, lnumStartIndex } = this.scanner;
    this.scanner.mark();
    this.scanner.scan().scan();
    while (!this.scanner.isLineTerminatorAt(this.scanner.pos) && !this.scanner.isOutOfBoundsAt(this.scanner.pos)) {
      this.scanner.scan();
    }
    return {
      type: CommentLiteral,
      value: this.scanner.text,
      lnum,
      lnumStartIndex,
      range: this.scanner.range,
      isKeyword: false
    };
  }
  #tokenizeLongComment() {
    const { lnum, lnumStartIndex } = this.scanner;
    this.scanner.mark();
    this.scanner.scan("--[".length);
    this.#scanLongString(true);
    return {
      type: CommentLiteral,
      value: this.scanner.text,
      lnum,
      lnumStartIndex,
      range: this.scanner.range,
      isKeyword: false
    };
  }
  #tokenizeStringLiteral() {
    const { lnum, lnumStartIndex } = this.scanner;
    const delimeterCharCode = this.scanner.charCode;
    this.scanner.mark();
    this.scanner.scan();
    while (!this.scanner.isCharCodeAt(this.scanner.pos, delimeterCharCode)) {
      if (this.scanner.isOutOfBoundsAt(this.scanner.pos)) {
        TokenizerException.raiseUnfinishedStringError(this.scanner);
      }
      this.#consumeBackslash();
      if (!this.scanner.consumeEOL()) {
        this.scanner.scan();
      }
    }
    this.scanner.scan();
    return {
      type: StringLiteral,
      value: this.scanner.text,
      lnum,
      lnumStartIndex,
      range: this.scanner.range,
      isKeyword: false
    };
  }
  #tokenizeLongStringLiteral() {
    const { lnum, lnumStartIndex } = this.scanner;
    this.scanner.mark();
    this.scanner.scan();
    this.#scanLongString(false);
    return {
      type: StringLiteral,
      value: this.scanner.text,
      lnum,
      lnumStartIndex,
      range: this.scanner.range,
      isKeyword: false
    };
  }
  #tokenizeIdentifier() {
    this.scanner.mark();
    this.scanner.scanWhile(() => this.scanner.isAlphanumericAt(this.scanner.pos));
    let type;
    const value = this.scanner.text;
    switch (value) {
      case "or":
        type = Or;
        break;
      case "and":
        type = And;
        break;
      case "not":
        type = Not;
        break;
      case "true":
        type = BooleanLiteral;
        break;
      case "false":
        type = BooleanLiteral;
        break;
      case "nil":
        type = NilLiteral;
        break;
      case "do":
        type = Do;
        break;
      case "if":
        type = If;
        break;
      case "in":
        type = In;
        break;
      case "end":
        type = End;
        break;
      case "for":
        type = For;
        break;
      case "else":
        type = Else;
        break;
      case "then":
        type = Then;
        break;
      case "break":
        type = Break;
        break;
      case "local":
        type = Local;
        break;
      case "while":
        type = While;
        break;
      case "elseif":
        type = Elseif;
        break;
      case "until":
        type = Until;
        break;
      case "repeat":
        type = Repeat;
        break;
      case "return":
        type = Return;
        break;
      case "function":
        type = Function;
        break;
      case "goto":
        type = Goto;
        break;
    }
    return {
      type: type != null ? type : Identifier,
      value,
      lnum: this.scanner.lnum,
      lnumStartIndex: this.scanner.lnumStartIndex,
      range: this.scanner.range,
      isKeyword: !!type
    };
  }
  #tokenizeHexadecimalNumericLiteral() {
    this.scanner.mark();
    this.scanner.scan().scan();
    if (!this.scanner.match(".") && !this.scanner.isHexDigitAt(this.scanner.pos)) {
      TokenizerException.raiseMalformedNumberError(this.scanner);
    }
    let isDecimal = this.#consumeDotNotation();
    this.scanner.scanWhile(() => this.scanner.isHexDigitAt(this.scanner.pos));
    if (!isDecimal) {
      isDecimal = this.#consumeDotNotation();
    }
    this.scanner.scanWhile(() => this.scanner.isHexDigitAt(this.scanner.pos));
    if (isDecimal && this.scanner.match(".")) {
      TokenizerException.raiseMalformedNumberError(this.scanner);
    }
    const hasExponent = this.#consumeExponent({ isBinary: false });
    const hasImaginaryUnitSuffix = this.#consumeImaginaryUnitSuffix();
    const hasInt64Suffix = this.#consumeInt64Suffix();
    if ((isDecimal || hasExponent || hasImaginaryUnitSuffix) && hasInt64Suffix) {
      TokenizerException.raiseMalformedNumberError(this.scanner);
    }
    return {
      type: NumericLiteral,
      value: this.scanner.text,
      lnum: this.scanner.lnum,
      lnumStartIndex: this.scanner.lnumStartIndex,
      range: this.scanner.range,
      isKeyword: false
    };
  }
  #tokenizeDecimalNumericLiteral() {
    this.scanner.mark().scanWhile(() => this.scanner.isDigitAt(this.scanner.pos));
    const isDecimal = this.#consumeDotNotation();
    this.scanner.scanWhile(() => this.scanner.isDigitAt(this.scanner.pos));
    if (isDecimal && this.scanner.match(".")) {
      TokenizerException.raiseMalformedNumberError(this.scanner);
    }
    const hasExponent = this.#consumeExponent({ isBinary: true });
    const hasImaginaryUnitSuffix = this.#consumeImaginaryUnitSuffix();
    const hasInt64Suffix = this.#consumeInt64Suffix();
    if ((isDecimal || hasExponent || hasImaginaryUnitSuffix) && hasInt64Suffix) {
      TokenizerException.raiseMalformedNumberError(this.scanner);
    }
    return {
      type: NumericLiteral,
      value: this.scanner.text,
      lnum: this.scanner.lnum,
      lnumStartIndex: this.scanner.lnumStartIndex,
      range: this.scanner.range,
      isKeyword: false
    };
  }
  #tokenizeNumericLiteral() {
    if (this.scanner.match("0x") || this.scanner.match("0X")) {
      return this.#tokenizeHexadecimalNumericLiteral();
    }
    return this.#tokenizeDecimalNumericLiteral();
  }
  #tokenizeVarargLiteral() {
    this.scanner.mark();
    this.scanner.scan().scan().scan();
    return {
      type: VarargLiteral,
      value: this.scanner.text,
      lnum: this.scanner.lnum,
      lnumStartIndex: this.scanner.lnumStartIndex,
      range: this.scanner.range,
      isKeyword: false
    };
  }
  #tokenizePunctuator(punctuator, type) {
    this.scanner.mark();
    this.scanner.scan(punctuator.length);
    return {
      type,
      value: this.scanner.text,
      lnum: this.scanner.lnum,
      lnumStartIndex: this.scanner.lnumStartIndex,
      range: this.scanner.range,
      isKeyword: false
    };
  }
  tokenize() {
    if (!this.#isStarted) {
      this.#isStarted = true;
      this.#consumeShebangLine();
    }
    this.#consumeWhitespace();
    const pos = this.scanner.pos;
    if (this.scanner.isOutOfBoundsAt(pos)) {
      return this.#tokenizeEOF();
    }
    const charCode = this.scanner.charCode;
    if (charCode >= 65 && charCode <= 90 || charCode >= 97 && charCode <= 122 || charCode === 95) {
      return this.#tokenizeIdentifier();
    }
    if (charCode === 39 || charCode === 34) {
      return this.#tokenizeStringLiteral();
    }
    if (charCode >= 48 && charCode <= 57) {
      return this.#tokenizeNumericLiteral();
    }
    switch (charCode) {
      case 35: {
        return this.#tokenizePunctuator(this.scanner.char, HashTag);
      }
      case 37:
        return this.#tokenizePunctuator(this.scanner.char, Percentage);
      case 40:
        return this.#tokenizePunctuator(this.scanner.char, OpenParenthesis);
      case 41:
        return this.#tokenizePunctuator(this.scanner.char, ClosedParenthesis);
      case 42:
        return this.#tokenizePunctuator(this.scanner.char, Star);
      case 43:
        return this.#tokenizePunctuator(this.scanner.char, Plus);
      case 44:
        return this.#tokenizePunctuator(this.scanner.char, Comma);
      case 45: {
        const nextCharCode = this.scanner.charCodeAt(pos + 1);
        if (charCode === 45 && nextCharCode === 45) {
          const nextNextCharCode = this.scanner.charCodeAt(pos + 2);
          const nextNextNextCharCode = this.scanner.charCodeAt(pos + 3);
          if (nextNextCharCode === 91) {
            if (nextNextNextCharCode === 91 || nextNextNextCharCode === 61) {
              return this.#tokenizeLongComment();
            }
          }
          return this.#tokenizeComment();
        }
        return this.#tokenizePunctuator(this.scanner.char, Minus);
      }
      case 46: {
        const nextCharCode = this.scanner.charCodeAt(pos + 1);
        if (nextCharCode >= 48 && nextCharCode <= 57) {
          return this.#tokenizeDecimalNumericLiteral();
        }
        if (nextCharCode === 46) {
          const nextNextCharCode = this.scanner.charCodeAt(pos + 2);
          if (nextNextCharCode === 46) {
            return this.#tokenizeVarargLiteral();
          }
          return this.#tokenizePunctuator("..", DoubleDot);
        }
        return this.#tokenizePunctuator(".", Dot);
      }
      case 47: {
        const nextCharCode = this.scanner.charCodeAt(pos + 1);
        if (this.#options.integerDivision && nextCharCode === 47) {
          return this.#tokenizePunctuator("//", DoubleDivide);
        }
        return this.#tokenizePunctuator("/", Divide);
      }
      case 58: {
        const nextCharCode = this.scanner.charCodeAt(pos + 1);
        if (this.#options.labels && nextCharCode === 58) {
          return this.#tokenizePunctuator("::", DoubleColon);
        }
        return this.#tokenizePunctuator(":", Colon);
      }
      case 59:
        return this.#tokenizePunctuator(this.scanner.char, SemiColon);
      case 60: {
        const nextCharCode = this.scanner.charCodeAt(pos + 1);
        if (this.#options.bitwiseOperators && nextCharCode === 61) {
          return this.#tokenizePunctuator("<=", LessThanEqual);
        }
        if (this.#options.bitwiseOperators && nextCharCode === 60) {
          return this.#tokenizePunctuator("<<", DoubleLessThan);
        }
        return this.#tokenizePunctuator("<", LessThan);
      }
      case 61: {
        const nextCharCode = this.scanner.charCodeAt(pos + 1);
        if (nextCharCode === 61) {
          return this.#tokenizePunctuator("==", DoubleEqual);
        }
        return this.#tokenizePunctuator("=", Equal);
      }
      case 62: {
        const nextCharCode = this.scanner.charCodeAt(pos + 1);
        if (this.#options.bitwiseOperators && nextCharCode === 61) {
          return this.#tokenizePunctuator(">=", GreaterThanEqual);
        }
        if (this.#options.bitwiseOperators && nextCharCode === 62) {
          return this.#tokenizePunctuator(">>", DoubleGreaterThan);
        }
        return this.#tokenizePunctuator(">", GreaterThan);
      }
      case 91: {
        const nextCharCode = this.scanner.charCodeAt(pos + 1);
        if (nextCharCode === 91 || nextCharCode === 61) {
          return this.#tokenizeLongStringLiteral();
        }
        return this.#tokenizePunctuator("[", OpenBracket);
      }
      case 93:
        return this.#tokenizePunctuator(this.scanner.char, ClosedBracket);
      case 94:
        return this.#tokenizePunctuator(this.scanner.char, Carrot);
      case 123:
        return this.#tokenizePunctuator(this.scanner.char, OpenBrace);
      case 125:
        return this.#tokenizePunctuator(this.scanner.char, ClosedBrace);
      case 126: {
        const nextCharCode = this.scanner.charCodeAt(pos + 1);
        if (nextCharCode === 61) {
          return this.#tokenizePunctuator("~=", TildaEqual);
        }
        if (this.#options.bitwiseOperators) {
          return this.#tokenizePunctuator("~", Tilda);
        }
      }
    }
    if (this.#options.bitwiseOperators && charCode === 38) {
      return this.#tokenizePunctuator("&", Ampersand);
    }
    if (this.#options.bitwiseOperators && charCode === 124) {
      return this.#tokenizePunctuator("|", Pipe);
    }
    TokenizerException.raiseUnexpectedCharacterError(this.scanner);
  }
  getTokens() {
    while (true) {
      const token = this.tokenize();
      this.#tokens.push(token);
      if (token.type === EOF) {
        break;
      }
    }
    return this.#tokens;
  }
}
// src/token_cursor.ts
var { EOF: EOF2 } = TokenType;

class TokenCursor {
  #index = -1;
  #internalIndex = -1;
  #tokens = [];
  #tokenizer;
  #eofToken = undefined;
  get done() {
    return this.#index === this.#internalIndex && !!this.#eofToken;
  }
  constructor(tokenizer) {
    this.#tokenizer = tokenizer;
  }
  #skipComments(token) {
    while (token.type === "CommentLiteral" /* CommentLiteral */) {
      token = this.#tokenizer.tokenize();
    }
    return token;
  }
  #tokenize(moveCursor = true) {
    if (this.#eofToken) {
      if (moveCursor && this.index < this.#tokens.length - 1) {
        ++this.#index;
      }
      return this;
    }
    const token = this.#skipComments(this.#tokenizer.tokenize());
    if (token.type === EOF2) {
      this.#eofToken = token;
    }
    ++this.#internalIndex;
    if (moveCursor) {
      ++this.#index;
    }
    this.#tokens.push(token);
    return this;
  }
  at(index) {
    if (index > this.#internalIndex) {
      const times = index - this.#internalIndex;
      for (let i = 0;i < times + 1; ++i) {
        this.#tokenize(false);
        if (this.#eofToken) {
          break;
        }
      }
    }
    return this.#tokens[index > this.#internalIndex ? this.#internalIndex : index];
  }
  get index() {
    return this.#index;
  }
  get current() {
    return this.#tokens[this.index];
  }
  get currentType() {
    return this.#tokens[this.index]?.type;
  }
  get currentValue() {
    return this.#tokens[this.index]?.value;
  }
  get next() {
    return this.lookahead(1);
  }
  get nextValue() {
    return this.next.value;
  }
  get nextType() {
    return this.next.type;
  }
  get isBlockFollow() {
    const token = this.current;
    switch (token.value) {
      case "else":
        return true;
      case "elseif":
        return true;
      case "end":
        return true;
      case "until":
        return true;
      default:
        return false;
    }
  }
  lookahead(to) {
    return this.at(this.index + to);
  }
  match(query) {
    if (query in TokenType) {
      return this.current?.type === query;
    }
    return this.current?.value === query;
  }
  matchNext(query) {
    if (query in TokenType) {
      return this.next?.type === query;
    }
    return this.next?.value === query;
  }
  someMatch(...args) {
    return args.some((arg) => this.match(arg));
  }
  someMatchNext(...args) {
    return args.some((arg) => this.matchNext(arg));
  }
  advance() {
    return this.#tokenize();
  }
  consume(query) {
    const isMatchFound = this.match(query);
    if (isMatchFound) {
      this.advance();
    }
    return isMatchFound;
  }
  consumeNext(query) {
    const isMatchFound = this.matchNext(query);
    if (isMatchFound) {
      this.advance();
      this.advance();
    }
    return isMatchFound;
  }
  someConsume(...args) {
    const isMatchFound = this.someMatch(...args);
    if (isMatchFound) {
      this.advance();
    }
    return isMatchFound;
  }
  someConsumeNext(...args) {
    const isMatchFound = this.someMatchNext(...args);
    if (isMatchFound) {
      this.advance();
      this.advance();
    }
    return isMatchFound;
  }
}
// src/ast.ts
var NodeType;
((NodeType2) => {
  NodeType2["Literal"] = "Literal";
  NodeType2["NilLiteral"] = "NilLiteral";
  NodeType2["VarargLiteral"] = "VarargLiteral";
  NodeType2["StringLiteral"] = "StringLiteral";
  NodeType2["NumericLiteral"] = "NumericLiteral";
  NodeType2["BooleanLiteral"] = "BooleanLiteral";
  NodeType2["CommentLiteral"] = "CommentLiteral";
  NodeType2["Identifier"] = "Identifier";
  NodeType2["FunctionExpression"] = "FunctionExpression";
  NodeType2["GroupingExpression"] = "GroupingExpression";
  NodeType2["MemberExpression"] = "MemberExpression";
  NodeType2["IndexExpression"] = "IndexExpression";
  NodeType2["UnaryExpression"] = "UnaryExpression";
  NodeType2["BinaryExpression"] = "BinaryExpression";
  NodeType2["FunctionCallExpression"] = "FunctionCallExpression";
  NodeType2["TableFunctionCallExpression"] = "TableFunctionCallExpression";
  NodeType2["LocalStatement"] = "LocalStatement";
  NodeType2["ForNumericStatement"] = "ForNumericStatement";
  NodeType2["ForGenericStatement"] = "ForGenericStatement";
  NodeType2["ReturnStatement"] = "ReturnStatement";
  NodeType2["LabelStatement"] = "LabelStatement";
  NodeType2["GotoStatement"] = "GotoStatement";
  NodeType2["BreakStatement"] = "BreakStatement";
  NodeType2["DoStatement"] = "DoStatement";
  NodeType2["RepeatStatement"] = "RepeatStatement";
  NodeType2["WhileStatement"] = "WhileStatement";
  NodeType2["IfStatement"] = "IfStatement";
  NodeType2["FunctionLocalStatement"] = "FunctionLocalStatement";
  NodeType2["FunctionDeclarationStatement"] = "FunctionDeclarationStatement";
  NodeType2["AssignmentStatement"] = "AssignmentStatement";
  NodeType2["FunctionCallStatement"] = "FunctionCallStatement";
  NodeType2["TableKey"] = "TableKey";
  NodeType2["TableKeyString"] = "TableKeyString";
  NodeType2["TableValue"] = "TableValue";
  NodeType2["TableConstructor"] = "TableConstructor";
  NodeType2["Block"] = "Block";
  NodeType2["Chunk"] = "Chunk";
})(NodeType ||= {});

class Literal {
  token;
  constructor(token) {
    this.token = token;
  }
  accept(visitor) {
    return visitor.visitLiteral(this);
  }
}

class Identifier2 {
  token;
  constructor(token) {
    this.token = token;
  }
  accept(visitor) {
    return visitor.visitIdentifier(this);
  }
}

class NilLiteral2 extends Literal {
  accept(visitor) {
    return visitor.visitNilLiteral(this);
  }
}

class VarargLiteral2 extends Literal {
  accept(visitor) {
    return visitor.visitVarargLiteral(this);
  }
}

class StringLiteral2 extends Literal {
  accept(visitor) {
    return visitor.visitStringLiteral(this);
  }
}

class NumericLiteral2 extends Literal {
  accept(visitor) {
    return visitor.visitNumericLiteral(this);
  }
}

class BooleanLiteral2 extends Literal {
  accept(visitor) {
    return visitor.visitBooleanLiteral(this);
  }
}

class CommentLiteral2 extends Literal {
  accept(visitor) {
    return visitor.visitCommentLiteral(this);
  }
}

class FunctionExpression {
  parlist;
  block;
  constructor(parlist, block) {
    this.parlist = parlist;
    this.block = block;
  }
  accept(visitor) {
    return visitor.visitFunctionExpression(this);
  }
}

class FunctionLocalStatement {
  funcname;
  parlist;
  block;
  constructor(funcname, parlist, block) {
    this.funcname = funcname;
    this.parlist = parlist;
    this.block = block;
  }
  accept(visitor) {
    return visitor.visitFunctionLocalStatement(this);
  }
}

class FunctionDeclarationStatement {
  funcname;
  parlist;
  block;
  constructor(funcname, parlist, block) {
    this.funcname = funcname;
    this.parlist = parlist;
    this.block = block;
  }
  accept(visitor) {
    return visitor.visitFunctionDeclarationStatement(this);
  }
}

class GroupingExpression {
  expression;
  constructor(expression) {
    this.expression = expression;
  }
  accept(visitor) {
    return visitor.visitGroupingExpression(this);
  }
}

class MemberExpression {
  base;
  identifier;
  indexer;
  constructor(base, indexer, identifier) {
    this.base = base;
    this.identifier = identifier;
    this.indexer = indexer;
  }
  accept(visitor) {
    return visitor.visitMemberExpression(this);
  }
}

class IndexExpression {
  base;
  index;
  constructor(base, expression) {
    this.base = base;
    this.index = expression;
  }
  accept(visitor) {
    return visitor.visitIndexExpression(this);
  }
}

class TableKey {
  key;
  value;
  constructor(key, value) {
    this.key = key;
    this.value = value;
  }
  accept(visitor) {
    return visitor.visitTableKey(this);
  }
}

class TableKeyString {
  key;
  value;
  constructor(key, value) {
    this.key = key;
    this.value = value;
  }
  accept(visitor) {
    return visitor.visitTableKeyString(this);
  }
}

class TableValue {
  value;
  constructor(value) {
    this.value = value;
  }
  accept(visitor) {
    return visitor.visitTableValue(this);
  }
}

class TableConstructor {
  fieldlist;
  constructor(fieldlist) {
    this.fieldlist = fieldlist;
  }
  accept(visitor) {
    return visitor.visitTableConstructor(this);
  }
}

class FunctionCallExpression {
  base;
  args;
  constructor(base, args) {
    this.base = base;
    this.args = args;
  }
  accept(visitor) {
    return visitor.visitFunctionCallExpression(this);
  }
}

class UnaryExpression {
  operator;
  argument;
  constructor(operator, argument) {
    this.operator = operator;
    this.argument = argument;
  }
  accept(visitor) {
    return visitor.visitUnaryExpression(this);
  }
}

class BinaryExpression {
  left;
  operator;
  right;
  constructor(left, operator, right) {
    this.left = left;
    this.operator = operator;
    this.right = right;
  }
  accept(visitor) {
    return visitor.visitBinaryExpression(this);
  }
}

class LocalStatement {
  variables;
  init;
  constructor(variables, init) {
    this.variables = variables;
    this.init = init;
  }
  accept(visitor) {
    return visitor.visitLocalStatement(this);
  }
}

class ReturnStatement {
  arguments;
  constructor(expressions) {
    this.arguments = expressions;
  }
  accept(visitor) {
    return visitor.visitReturnStatement(this);
  }
}

class FunctionCallStatement {
  expression;
  constructor(expression) {
    this.expression = expression;
  }
  accept(visitor) {
    return visitor.visitFunctionCallStatement(this);
  }
}

class LabelStatement {
  name;
  constructor(name) {
    this.name = name;
  }
  accept(visitor) {
    return visitor.visitLabelStatement(this);
  }
}

class GotoStatement {
  label;
  constructor(label) {
    this.label = label;
  }
  accept(visitor) {
    return visitor.visitGotoStatement(this);
  }
}

class BreakStatement {
  accept(visitor) {
    return visitor.visitBreakStatement(this);
  }
}

class DoStatement {
  block;
  constructor(block) {
    this.block = block;
  }
  accept(visitor) {
    return visitor.visitDoStatement(this);
  }
}

class RepeatStatement {
  block;
  condition;
  constructor(block, condition) {
    this.block = block;
    this.condition = condition;
  }
  accept(visitor) {
    return visitor.visitRepeatStatement(this);
  }
}

class WhileStatement {
  block;
  condition;
  constructor(block, condition) {
    this.block = block;
    this.condition = condition;
  }
  accept(visitor) {
    return visitor.visitWhileStatement(this);
  }
}

class AssignmentStatement {
  variables;
  init;
  constructor(variables, init) {
    this.variables = variables;
    this.init = init;
  }
  accept(visitor) {
    return visitor.visitAssignmentStatement(this);
  }
}

class IfStatement {
  ifCondition;
  ifBlock;
  elseifConditions;
  elseifBlocks;
  elseBlock;
  constructor(ifCondition, ifBlock, elseifConditions, elseifBlocks, elseBlock) {
    this.ifCondition = ifCondition;
    this.ifBlock = ifBlock;
    this.elseifConditions = elseifConditions;
    this.elseifBlocks = elseifBlocks;
    this.elseBlock = elseBlock;
  }
  accept(visitor) {
    return visitor.visitIfStatement(this);
  }
}

class ForNumericStatement {
  variable;
  start;
  end;
  step;
  block;
  constructor(variable, start, end, step, block) {
    this.variable = variable;
    this.start = start;
    this.end = end;
    this.step = step;
    this.block = block;
  }
  accept(visitor) {
    return visitor.visitForNumericStatement(this);
  }
}

class ForGenericStatement {
  variables;
  iterators;
  block;
  constructor(variables, iterators, block) {
    this.variables = variables;
    this.iterators = iterators;
    this.block = block;
  }
  accept(visitor) {
    return visitor.visitForGenericStatement(this);
  }
}

class Block {
  statements;
  constructor(statements) {
    this.statements = statements;
  }
  accept(visitor) {
    return visitor.visitBlock(this);
  }
}

class Chunk {
  block;
  constructor(block) {
    this.block = block;
  }
  accept(visitor) {
    return visitor.visitChunk(this);
  }
}
// src/precedence.ts
class Precedence {
  static Lowest = 1;
  static Or = 2;
  static And = 3;
  static Comparison = 4;
  static BitwiseOr = 5;
  static BitwiseExclusiveOr = 6;
  static BitwiseAnd = 7;
  static BitwiseShift = 8;
  static StringConcat = 9;
  static Term = 10;
  static Factor = 11;
  static Unary = 12;
  static Exponent = 13;
  static getPrecedence(operatorToken) {
    switch (operatorToken.type) {
      default:
        return Precedence.Lowest;
      case "Or" /* Or */:
        return Precedence.Or;
      case "And" /* And */:
        return Precedence.And;
      case "GreaterThan" /* GreaterThan */:
        return Precedence.Comparison;
      case "LessThan" /* LessThan */:
        return Precedence.Comparison;
      case "GreaterThanEqual" /* GreaterThanEqual */:
        return Precedence.Comparison;
      case "LessThanEqual" /* LessThanEqual */:
        return Precedence.Comparison;
      case "DoubleEqual" /* DoubleEqual */:
        return Precedence.Comparison;
      case "TildaEqual" /* TildaEqual */:
        return Precedence.Comparison;
      case "Pipe" /* Pipe */:
        return Precedence.BitwiseOr;
      case "Tilda" /* Tilda */:
        return Precedence.BitwiseExclusiveOr;
      case "Ampersand" /* Ampersand */:
        return Precedence.BitwiseAnd;
      case "DoubleGreaterThan" /* DoubleGreaterThan */:
        return Precedence.BitwiseShift;
      case "DoubleLessThan" /* DoubleLessThan */:
        return Precedence.BitwiseShift;
      case "DoubleDot" /* DoubleDot */:
        return Precedence.StringConcat;
      case "Plus" /* Plus */:
        return Precedence.Term;
      case "Minus" /* Minus */:
        return Precedence.Term;
      case "Percentage" /* Percentage */:
        return Precedence.Factor;
      case "Star" /* Star */:
        return Precedence.Factor;
      case "Divide" /* Divide */:
        return Precedence.Factor;
      case "DoubleDivide" /* DoubleDivide */:
        return Precedence.Factor;
      case "Carrot" /* Carrot */:
        return Precedence.Exponent;
    }
  }
  static getUnaryPrecedence(_operatorToken) {
    return Precedence.Unary;
  }
  static getBinaryPrecedence(operatorToken) {
    return this.getPrecedence(operatorToken);
  }
}

// src/parser.ts
var {
  Not: Not2,
  Dot: Dot2,
  Colon: Colon2,
  Percentage: Percentage2,
  Equal: Equal2,
  Do: Do2,
  Identifier: Identifier3,
  ClosedBrace: ClosedBrace2,
  OpenBracket: OpenBracket2,
  ClosedBracket: ClosedBracket2,
  OpenBrace: OpenBrace2,
  EOF: EOF3,
  NilLiteral: NilLiteral3,
  BooleanLiteral: BooleanLiteral3,
  ClosedParenthesis: ClosedParenthesis2,
  StringLiteral: StringLiteral3,
  NumericLiteral: NumericLiteral3,
  Or: Or2,
  Comma: Comma2,
  And: And2,
  VarargLiteral: VarargLiteral3,
  DoubleColon: DoubleColon2,
  Star: Star2,
  DoubleDivide: DoubleDivide2,
  LessThan: LessThan2,
  GreaterThan: GreaterThan2,
  DoubleDot: DoubleDot2,
  TildaEqual: TildaEqual2,
  DoubleLessThan: DoubleLessThan2,
  DoubleGreaterThan: DoubleGreaterThan2,
  DoubleEqual: DoubleEqual2,
  Divide: Divide2,
  Tilda: Tilda2,
  Carrot: Carrot2,
  Ampersand: Ampersand2,
  LessThanEqual: LessThanEqual2,
  OpenParenthesis: OpenParenthesis2,
  Pipe: Pipe2,
  Plus: Plus2,
  Minus: Minus2,
  HashTag: HashTag2,
  SemiColon: SemiColon2,
  Return: Return2,
  If: If2,
  In: In2,
  For: For2,
  Goto: Goto2,
  Else: Else2,
  Then: Then2,
  Local: Local2,
  Break: Break2,
  Until: Until2,
  While: While2,
  Elseif: Elseif2,
  Repeat: Repeat2,
  End: End2,
  Function: Function2,
  GreaterThanEqual: GreaterThanEqual2
} = TokenType;

class Parser {
  #scanner;
  #tokenCursor;
  constructor(source) {
    const scanner = new Scanner(source);
    const tokenizer = new Tokenizer(scanner, {
      contextualGoto: false
    });
    const tokenCursor = new TokenCursor(tokenizer);
    this.#scanner = scanner;
    this.#tokenCursor = tokenCursor;
    this.#tokenCursor.advance();
  }
  #assertToken(tokenType) {
    if (!this.#tokenCursor.consume(tokenType)) {
      ParserException.raiseUnexpectedTokenError(this.#scanner, this.#tokenCursor.current, this.#tokenCursor.next);
    }
    return this;
  }
  #expect(value) {
    if (this.#tokenCursor.match(value)) {
      return this.#tokenCursor;
    }
    ParserException.raiseExpectedError(this.#scanner, value, this.#tokenCursor.next);
  }
  #createMemberExpression(base, indexer, identifier) {
    const memberExpression = new MemberExpression(base, indexer, identifier);
    if (this.#tokenCursor.consumeNext(Colon2)) {
      const identifier2 = this.#parseIdentifierExpression();
      return new MemberExpression(memberExpression, ".", identifier2);
    }
    if (this.#tokenCursor.consumeNext(Dot2)) {
      const identifier2 = this.#parseIdentifierExpression();
      return this.#createMemberExpression(memberExpression, ".", identifier2);
    }
    return memberExpression;
  }
  #parseArgs() {
    const tokenType = this.#tokenCursor.currentType;
    switch (tokenType) {
      case OpenParenthesis2: {
        this.#tokenCursor.advance();
        if (this.#tokenCursor.currentType === ClosedParenthesis2) {
          return [];
        }
        const explist = this.#parseExplist();
        this.#tokenCursor.advance();
        this.#expect(ClosedParenthesis2);
        return explist;
      }
      case OpenBrace2:
        return [this.#parseTableConstructorExpression()];
      case StringLiteral3:
        return [this.#parseStringLiteralExpression()];
      default:
        ParserException.raiseExpectedError(this.#scanner, "function arguments", this.#tokenCursor.current);
    }
  }
  #parseField() {
    const tokenType = this.#tokenCursor.currentType;
    switch (tokenType) {
      case OpenBracket2: {
        this.#tokenCursor.advance();
        const key = this.parseExpression();
        this.#tokenCursor.advance();
        this.#expect(ClosedBracket2).advance();
        this.#expect(Equal2).advance();
        const value = this.parseExpression();
        return new TableKey(key, value);
      }
      case Identifier3: {
        const key = this.#parseIdentifierExpression();
        if (this.#tokenCursor.consumeNext(Equal2)) {
          const value = this.parseExpression();
          return new TableKeyString(key, value);
        }
        return new TableValue(this.parseExpression());
      }
      default: {
        const value = this.parseExpression();
        return new TableValue(value);
      }
    }
  }
  #parseFieldlist() {
    const fieldList = [this.#parseField()];
    while (this.#tokenCursor.someMatchNext(Comma2, SemiColon2)) {
      this.#tokenCursor.advance();
      if (this.#tokenCursor.nextType === ClosedBrace2) {
        break;
      }
      this.#tokenCursor.advance();
      fieldList.push(this.#parseField());
    }
    return fieldList;
  }
  #parseVar() {
    const tokenType = this.#tokenCursor.currentType;
    switch (tokenType) {
      case OpenParenthesis2:
        return this.#chainFunctionCalls(this.#parseGroupingExpression());
      case Identifier3: {
        const base = this.#parseIdentifierExpression();
        const nextTokenType = this.#tokenCursor.nextType;
        switch (nextTokenType) {
          case OpenBracket2: {
            this.#tokenCursor.advance().advance();
            const expression = this.parseExpression();
            this.#tokenCursor.advance();
            this.#expect(ClosedBracket2);
            return this.#chainFunctionCalls(new IndexExpression(base, expression));
          }
          case Dot2: {
            this.#tokenCursor.advance().advance();
            const identifier = this.#parseIdentifierExpression();
            return this.#chainFunctionCalls(this.#createMemberExpression(base, ".", identifier));
          }
          case Colon2: {
            this.#tokenCursor.advance().advance();
            const identifier = this.#parseIdentifierExpression();
            const memberExpression = this.#createMemberExpression(base, ":", identifier);
            this.#tokenCursor.advance();
            const args = this.#parseArgs();
            return this.#createFunctionCallExpression(memberExpression, args);
          }
          case OpenParenthesis2:
          case OpenBrace2:
          case StringLiteral3: {
            this.#tokenCursor.advance();
            const args = this.#parseArgs();
            return this.#createFunctionCallExpression(base, args);
          }
        }
        return base;
      }
      default:
        ParserException.raiseExpectedError(this.#scanner, "=", this.#tokenCursor.next);
    }
  }
  #parseVarlist() {
    const varlist = [this.#parseVar()];
    while (this.#tokenCursor.consumeNext(Comma2)) {
      varlist.push(this.#parseVar());
    }
    return varlist;
  }
  #parseExplist() {
    const expressions = [this.parseExpression()];
    while (this.#tokenCursor.consumeNext(Comma2)) {
      expressions.push(this.parseExpression());
    }
    return expressions;
  }
  #parseNamelist() {
    const namelist = [this.#parseIdentifierExpression()];
    while (this.#tokenCursor.consumeNext(Comma2)) {
      namelist.push(this.#parseIdentifierExpression());
    }
    return namelist;
  }
  #parseFuncname() {
    const base = this.#parseIdentifierExpression();
    const nextTokenType = this.#tokenCursor.nextType;
    switch (nextTokenType) {
      case Dot2: {
        this.#tokenCursor.advance().advance();
        const identifier = this.#parseIdentifierExpression();
        return this.#createMemberExpression(base, ".", identifier);
      }
      case Colon2: {
        this.#tokenCursor.advance().advance();
        const identifier = this.#parseIdentifierExpression();
        return this.#createMemberExpression(base, ":", identifier);
      }
      default:
        return base;
    }
  }
  #parseParlist() {
    this.#expect(OpenParenthesis2).advance();
    const parlist = [];
    const tokenType = this.#tokenCursor.currentType;
    switch (tokenType) {
      case VarargLiteral3:
        parlist.push(this.#parseVarargLiteralExpression());
        this.#tokenCursor.advance();
        break;
      case Identifier3: {
        parlist.push(this.#parseIdentifierExpression());
        while (this.#tokenCursor.consumeNext(Comma2)) {
          if (this.#tokenCursor.currentType === VarargLiteral3) {
            parlist.push(this.#parseVarargLiteralExpression());
            break;
          }
          parlist.push(this.#parseIdentifierExpression());
        }
        this.#tokenCursor.advance();
      }
    }
    this.#expect(ClosedParenthesis2);
    return parlist;
  }
  #parseFuncbody() {
    const parlist = this.#parseParlist();
    this.#tokenCursor.advance();
    const block = this.parseBlock();
    this.#expect(End2);
    return [parlist, block];
  }
  #chainFunctionCalls(leftExpression) {
    while (this.#tokenCursor.someMatchNext(StringLiteral3, OpenParenthesis2, OpenBrace2, OpenBracket2, Dot2, Colon2)) {
      if (this.#tokenCursor.consumeNext(OpenBracket2)) {
        const expression = this.parseExpression();
        this.#tokenCursor.advance();
        this.#expect(ClosedBracket2);
        leftExpression = new IndexExpression(leftExpression, expression);
      }
      if (this.#tokenCursor.consumeNext(Dot2)) {
        const identifier = this.#parseIdentifierExpression();
        leftExpression = this.#createMemberExpression(leftExpression, ".", identifier);
      }
      if (this.#tokenCursor.consumeNext(Colon2)) {
        const identifier = this.#parseIdentifierExpression();
        leftExpression = this.#createMemberExpression(leftExpression, ":", identifier);
        this.#tokenCursor.advance();
        const args = this.#parseArgs();
        leftExpression = this.#createFunctionCallExpression(leftExpression, args);
      }
      const nextTokenType = this.#tokenCursor.nextType;
      switch (nextTokenType) {
        case StringLiteral3:
        case OpenParenthesis2:
        case OpenBrace2: {
          this.#tokenCursor.advance();
          const args = this.#parseArgs();
          leftExpression = this.#createFunctionCallExpression(leftExpression, args);
        }
      }
    }
    return leftExpression;
  }
  #createFunctionCallExpression(base, args) {
    return this.#chainFunctionCalls(new FunctionCallExpression(base, args));
  }
  #parseIdentifierExpression() {
    return new Identifier2(this.#tokenCursor.current);
  }
  #parseNumericLiteralExpression() {
    return new NumericLiteral2(this.#tokenCursor.current);
  }
  #parseStringLiteralExpression() {
    return new StringLiteral2(this.#tokenCursor.current);
  }
  #parseBooleanLiteralExpression() {
    return new BooleanLiteral2(this.#tokenCursor.current);
  }
  #parseNilLiteralExpression() {
    return new NilLiteral2(this.#tokenCursor.current);
  }
  #parseVarargLiteralExpression() {
    return new VarargLiteral2(this.#tokenCursor.current);
  }
  #parseFunctionExpression() {
    this.#expect(Function2).advance();
    const [parlist, block] = this.#parseFuncbody();
    return new FunctionExpression(parlist, block);
  }
  #parseTableConstructorExpression() {
    this.#expect(OpenBrace2).advance();
    if (this.#tokenCursor.currentType === ClosedBrace2) {
      return new TableConstructor([]);
    }
    const fieldlist = this.#parseFieldlist();
    this.#tokenCursor.advance();
    this.#expect(ClosedBrace2);
    return new TableConstructor(fieldlist);
  }
  #parseUnaryExpression() {
    const operatorToken = this.#tokenCursor.current;
    this.#tokenCursor.advance();
    const rightExpression = this.parseExpression(Precedence.getUnaryPrecedence(operatorToken));
    return new UnaryExpression(operatorToken, rightExpression);
  }
  #parseBinaryExpression(leftExpression) {
    const operatorToken = this.#tokenCursor.current;
    this.#tokenCursor.advance();
    const rightExpression = this.parseExpression(Precedence.getBinaryPrecedence(operatorToken));
    return new BinaryExpression(leftExpression, operatorToken, rightExpression);
  }
  #parseGroupingExpression() {
    this.#expect(OpenParenthesis2).advance();
    const expression = this.parseExpression();
    this.#tokenCursor.advance();
    this.#expect(ClosedParenthesis2);
    return new GroupingExpression(expression);
  }
  parseExpression(precedence = Precedence.Lowest) {
    const tokenType = this.#tokenCursor.currentType;
    let leftExpression;
    switch (tokenType) {
      case NumericLiteral3:
        leftExpression = this.#parseNumericLiteralExpression();
        break;
      case StringLiteral3:
        leftExpression = this.#parseStringLiteralExpression();
        break;
      case BooleanLiteral3:
        leftExpression = this.#parseBooleanLiteralExpression();
        break;
      case NilLiteral3:
        leftExpression = this.#parseNilLiteralExpression();
        break;
      case VarargLiteral3:
        leftExpression = this.#parseVarargLiteralExpression();
        break;
      case Not2:
        leftExpression = this.#parseUnaryExpression();
        break;
      case HashTag2:
        leftExpression = this.#parseUnaryExpression();
        break;
      case Tilda2:
        leftExpression = this.#parseUnaryExpression();
        break;
      case Minus2:
        leftExpression = this.#parseUnaryExpression();
        break;
      case Function2:
        leftExpression = this.#parseFunctionExpression();
        break;
      case OpenBrace2:
        leftExpression = this.#parseTableConstructorExpression();
        break;
      case Identifier3:
        leftExpression = this.#parseVar();
        break;
      case OpenParenthesis2:
        leftExpression = this.#parseVar();
        break;
      default:
        ParserException.raiseExpectedError(this.#scanner, "<expression>", this.#tokenCursor.next);
    }
    while (!this.#tokenCursor.done && precedence < Precedence.getPrecedence(this.#tokenCursor.next)) {
      this.#tokenCursor.advance();
      const tokenType2 = this.#tokenCursor.currentType;
      switch (tokenType2) {
        case Plus2:
          leftExpression = this.#parseBinaryExpression(leftExpression);
          break;
        case Minus2:
          leftExpression = this.#parseBinaryExpression(leftExpression);
          break;
        case Star2:
          leftExpression = this.#parseBinaryExpression(leftExpression);
          break;
        case Divide2:
          leftExpression = this.#parseBinaryExpression(leftExpression);
          break;
        case Percentage2:
          leftExpression = this.#parseBinaryExpression(leftExpression);
          break;
        case DoubleDivide2:
          leftExpression = this.#parseBinaryExpression(leftExpression);
          break;
        case And2:
          leftExpression = this.#parseBinaryExpression(leftExpression);
          break;
        case Or2:
          leftExpression = this.#parseBinaryExpression(leftExpression);
          break;
        case GreaterThan2:
          leftExpression = this.#parseBinaryExpression(leftExpression);
          break;
        case LessThan2:
          leftExpression = this.#parseBinaryExpression(leftExpression);
          break;
        case GreaterThanEqual2:
          leftExpression = this.#parseBinaryExpression(leftExpression);
          break;
        case LessThanEqual2:
          leftExpression = this.#parseBinaryExpression(leftExpression);
          break;
        case DoubleEqual2:
          leftExpression = this.#parseBinaryExpression(leftExpression);
          break;
        case TildaEqual2:
          leftExpression = this.#parseBinaryExpression(leftExpression);
          break;
        case Pipe2:
          leftExpression = this.#parseBinaryExpression(leftExpression);
          break;
        case Tilda2:
          leftExpression = this.#parseBinaryExpression(leftExpression);
          break;
        case Ampersand2:
          leftExpression = this.#parseBinaryExpression(leftExpression);
          break;
        case DoubleGreaterThan2:
          leftExpression = this.#parseBinaryExpression(leftExpression);
          break;
        case DoubleLessThan2:
          leftExpression = this.#parseBinaryExpression(leftExpression);
          break;
        case Carrot2:
          leftExpression = this.#parseBinaryExpression(leftExpression);
          break;
        case DoubleDot2:
          leftExpression = this.#parseBinaryExpression(leftExpression);
          break;
        default:
          ParserException.raiseExpectedError(this.#scanner, "<expression>", this.#tokenCursor.next);
      }
    }
    return leftExpression;
  }
  parseLocalStatement() {
    this.#expect(Local2).advance();
    const tokenType = this.#tokenCursor.currentType;
    switch (tokenType) {
      case Function2:
        return this.parseLocalFunctionStatement();
      case Identifier3: {
        const namelist = this.#parseNamelist();
        if (this.#tokenCursor.consumeNext(Equal2)) {
          const explist = this.#parseExplist();
          return new LocalStatement(namelist, explist);
        }
        return new LocalStatement(namelist, []);
      }
      default:
        ParserException.raiseExpectedError(this.#scanner, "<name>", this.#tokenCursor.next);
    }
  }
  parseLabelStatement() {
    this.#expect(DoubleColon2).advance();
    const name = this.#parseIdentifierExpression();
    this.#tokenCursor.advance();
    this.#expect(DoubleColon2);
    return new LabelStatement(name);
  }
  parseIfStatement() {
    this.#expect(If2).advance();
    const ifCondition = this.parseExpression();
    this.#tokenCursor.advance();
    this.#expect(Then2).advance();
    const ifBlock = this.parseBlock();
    const elifBlocks = [];
    const elifConditions = [];
    while (this.#tokenCursor.consume(Elseif2)) {
      elifConditions.push(this.parseExpression());
      this.#tokenCursor.advance();
      this.#tokenCursor.advance();
      elifBlocks.push(this.parseBlock());
    }
    let elseBlock = null;
    if (this.#tokenCursor.consume(Else2)) {
      elseBlock = this.parseBlock();
    }
    this.#expect(End2);
    return new IfStatement(ifCondition, ifBlock, elifConditions, elifBlocks, elseBlock);
  }
  parseReturnStatement() {
    this.#expect(Return2);
    if (this.#tokenCursor.matchNext(SemiColon2) || this.#tokenCursor.matchNext(End2) || this.#tokenCursor.matchNext(Else2) || this.#tokenCursor.matchNext(Elseif2) || this.#tokenCursor.matchNext(EOF3)) {
      return new ReturnStatement([]);
    }
    this.#tokenCursor.advance();
    const expressions = this.#parseExplist();
    this.#tokenCursor.consume(SemiColon2);
    return new ReturnStatement(expressions);
  }
  parseLocalFunctionStatement() {
    this.#expect(Function2).advance();
    const name = this.#parseIdentifierExpression();
    this.#tokenCursor.advance();
    const [parlist, block] = this.#parseFuncbody();
    return new FunctionLocalStatement(name, parlist, block);
  }
  parseFunctionDeclarationStatement() {
    this.#expect(Function2).advance();
    const funcname = this.#parseFuncname();
    this.#tokenCursor.advance();
    const [parlist, block] = this.#parseFuncbody();
    return new FunctionDeclarationStatement(funcname, parlist, block);
  }
  parseWhileStatement() {
    this.#expect(While2).advance();
    const condition = this.parseExpression();
    this.#tokenCursor.advance();
    this.#expect(Do2).advance();
    const block = this.parseBlock();
    this.#expect(End2);
    return new WhileStatement(block, condition);
  }
  parseForStatement() {
    this.#expect(For2).advance();
    this.#expect(Identifier3);
    const variable = this.#parseIdentifierExpression();
    const nextTokenType = this.#tokenCursor.nextType;
    if (nextTokenType === Comma2 || nextTokenType === In2) {
      const variables = [variable];
      while (!this.#tokenCursor.consumeNext(In2) && this.#tokenCursor.consumeNext(Comma2)) {
        variables.push(this.#parseIdentifierExpression());
      }
      const iterators = this.#parseExplist();
      this.#tokenCursor.advance();
      this.#expect(Do2).advance();
      const block2 = this.parseBlock();
      this.#expect(End2);
      return new ForGenericStatement(variables, iterators, block2);
    }
    this.#tokenCursor.advance();
    this.#expect(Equal2).advance();
    const start = this.parseExpression();
    this.#tokenCursor.advance();
    this.#expect(Comma2).advance();
    const end = this.parseExpression();
    let step;
    if (this.#tokenCursor.consumeNext(Comma2)) {
      step = this.parseExpression();
    }
    this.#tokenCursor.advance();
    this.#expect(Do2).advance();
    const block = this.parseBlock();
    this.#expect(End2);
    return new ForNumericStatement(variable, start, end, step, block);
  }
  parseRepeatStatement() {
    this.#expect(Repeat2).advance();
    const block = this.parseBlock();
    this.#expect(Until2).advance();
    const condition = this.parseExpression();
    return new RepeatStatement(block, condition);
  }
  parseBreakStatement() {
    return new BreakStatement;
  }
  parseDoStatement() {
    this.#expect(Do2).advance();
    const block = this.parseBlock();
    this.#expect(End2);
    return new DoStatement(block);
  }
  parseGotoStatement() {
    this.#expect(Goto2).advance();
    this.#expect(Identifier3);
    const identifier = this.#parseIdentifierExpression();
    return new GotoStatement(identifier);
  }
  parseAssignmentOrFunctionCallStatement() {
    const varlist = this.#parseVarlist();
    if (varlist.length === 0) {
      ParserException.raiseUnexpectedTokenError(this.#scanner, this.#tokenCursor.current, this.#tokenCursor.next);
    }
    if (this.#tokenCursor.matchNext(Equal2)) {
      this.#tokenCursor.advance();
      this.#expect(Equal2).advance();
      const explist = this.#parseExplist();
      return new AssignmentStatement(varlist, explist);
    }
    const [functionCallExpression] = varlist;
    const functionCallStatement = new FunctionCallStatement(functionCallExpression);
    return functionCallStatement;
  }
  parseStatement() {
    const token = this.#tokenCursor.current;
    switch (token.type) {
      case SemiColon2:
        return null;
      case DoubleColon2:
        return this.parseLabelStatement();
      case Break2:
        return this.parseBreakStatement();
      case Goto2:
        return this.parseGotoStatement();
      case Do2:
        return this.parseDoStatement();
      case While2:
        return this.parseWhileStatement();
      case Repeat2:
        return this.parseRepeatStatement();
      case Return2:
        return this.parseReturnStatement();
      case If2:
        return this.parseIfStatement();
      case For2:
        return this.parseForStatement();
      case Function2:
        return this.parseFunctionDeclarationStatement();
      case Local2:
        return this.parseLocalStatement();
      default:
        return this.parseAssignmentOrFunctionCallStatement();
    }
  }
  parseBlock() {
    const statements = [];
    while (!this.#tokenCursor.done && !this.#tokenCursor.isBlockFollow) {
      if (this.#tokenCursor.current.type === Return2) {
        const statement2 = this.parseStatement();
        if (statement2) {
          statements.push(statement2);
        }
        this.#tokenCursor.advance();
        this.#tokenCursor.consume(SemiColon2);
        break;
      }
      const statement = this.parseStatement();
      if (statement) {
        statements.push(statement);
      }
      this.#tokenCursor.advance();
      this.#tokenCursor.consume(SemiColon2);
    }
    return new Block(statements);
  }
  parseChunk() {
    const block = this.parseBlock();
    this.#assertToken(EOF3);
    return new Chunk(block);
  }
  parse() {
    return this.parseChunk();
  }
}
export {
  WhileStatement,
  VarargLiteral2 as VarargLiteral,
  UnaryExpression,
  TokenizerException,
  TokenizerError,
  Tokenizer,
  TokenType,
  TokenCursor,
  TableValue,
  TableKeyString,
  TableKey,
  TableConstructor,
  StringLiteral2 as StringLiteral,
  ScannerError,
  Scanner,
  ReturnStatement,
  RepeatStatement,
  ParserException,
  ParserError,
  Parser,
  NumericLiteral2 as NumericLiteral,
  NodeType,
  NilLiteral2 as NilLiteral,
  MemberExpression,
  LocalStatement,
  Literal,
  LabelStatement,
  IndexExpression,
  IfStatement,
  Identifier2 as Identifier,
  GroupingExpression,
  GotoStatement,
  FunctionLocalStatement,
  FunctionExpression,
  FunctionDeclarationStatement,
  FunctionCallStatement,
  FunctionCallExpression,
  ForNumericStatement,
  ForGenericStatement,
  Exception,
  DoStatement,
  CommentLiteral2 as CommentLiteral,
  Chunk,
  BreakStatement,
  BooleanLiteral2 as BooleanLiteral,
  Block,
  BinaryExpression,
  AssignmentStatement
};
