import { Scanner } from "./scanner";
import type { Token } from "./token";

class ScannerError extends Error {
    scanner: Scanner;

    constructor(scanner: Scanner, message: string) {
        super(`[${scanner.lnum}:${scanner.getCol()}] ${message}`);

        this.scanner = scanner;
    }
}

class TokenizerError extends ScannerError {
    constructor(scanner: Scanner, message: string) {
        super(scanner, message);
    }
}

class ParserError extends ScannerError {
    constructor(scanner: Scanner, message: string) {
        super(scanner, message);
    }
}

class Exception {
    static raiseScannerError(scanner: Scanner, message: string): never {
        throw new ScannerError(scanner, message);
    }

    static raiseTokenizerError(scanner: Scanner, message: string): never {
        throw new TokenizerError(scanner, message);
    }

    static raiseParserError(scanner: Scanner, message: string): never {
        throw new ParserError(scanner, message);
    }
}

class TokenizerException {
    static raiseMalformedNumberError(scanner: Scanner): never {
        Exception.raiseTokenizerError(
            scanner,
            `malformed number near '${scanner.text}'`,
        );
    }

    static raiseUnfinishedStringError(scanner: Scanner): never {
        Exception.raiseTokenizerError(
            scanner,
            `unfinished string near '${scanner.text}'`,
        );
    }

    static raiseUnfinishedLongStringError(scanner: Scanner): never {
        Exception.raiseTokenizerError(
            scanner,
            `unfinished long string (starting at line ${scanner.lnum}) near '${scanner.text}'`,
        );
    }

    static raiseUnexpectedCharacterError(scanner: Scanner): never {
        Exception.raiseTokenizerError(
            scanner,
            `unfinished character near '${scanner.text}'`,
        );
    }

    static raiseUnfinishedLongCommentError(scanner: Scanner): never {
        Exception.raiseTokenizerError(
            scanner,
            `unfinished long comment (starting at line ${scanner.lnum}) near '${scanner.text}'`,
        );
    }
}

class ParserException {
    static raiseExpectedError(
        scanner: Scanner,
        expected: string,
        nearToken: Token,
    ): never {
        Exception.raiseParserError(
            scanner,
            `${expected} expected near '${nearToken.value}'`,
        );
    }

    static raiseUnexpectedTokenError(
        scanner: Scanner,
        unexpectedToken: Token,
        nearToken: Token,
    ): never {
        Exception.raiseParserError(
            scanner,
            `unexpected ${unexpectedToken.type} '${unexpectedToken.value}' near '${nearToken.value}'`,
        );
    }
}

export { Exception, ParserError, ScannerError, TokenizerError, TokenizerException, ParserException };