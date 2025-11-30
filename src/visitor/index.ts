import { type Node } from "../ast";

interface Visitor {
    visitLiteral(node: Node): void;
    visitNilLiteral(node: Node): void;
    visitVarargLiteral(node: Node): void;
    visitStringLiteral(node: Node): void;
    visitNumericLiteral(node: Node): void;
    visitBooleanLiteral(node: Node): void;
    visitCommentLiteral(node: Node): void;
    visitIdentifier(node: Node): void;
    visitFunctionExpression(node: Node): void;
    visitGroupingExpression(node: Node): void;
    visitGotoStatement(node: Node): void;
    visitUnaryExpression(node: Node): void;
    visitBinaryExpression(node: Node): void;
    visitMemberExpression(node: Node): void;
    visitLocalStatement(node: Node): void;
    visitForNumericStatement(node: Node): void;
    visitForGenericStatement(node: Node): void;
    visitReturnStatement(node: Node): void;
    visitLabelStatement(node: Node): void;
    visitDoStatement(node: Node): void;
    visitFunctionCallExpression(node: Node): void;
    visitFunctionCallStatement(node: Node): void;
    visitBreakStatement(node: Node): void;
    visitRepeatStatement(node: Node): void;
    visitIndexExpression(node: Node): void;
    visitWhileStatement(node: Node): void;
    visitIfStatement(node: Node): void;
    visitAssignmentStatement(node: Node): void;
    visitFunctionLocalStatement(node: Node): void;
    visitFunctionDeclarationStatement(node: Node): void;
    visitTableKey(node: Node): void;
    visitTableValue(node: Node): void;
    visitTableKeyString(node: Node): void;
    visitTableConstructor(node: Node): void;
    visitBlock(node: Node): void;
    visitChunk(node: Node): void;
    visit(node: Node): void;
}

export type { Visitor };