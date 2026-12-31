import SwiftSyntax

final class TopLevelDeclarationVisitor: SyntaxVisitor {
    private(set) var violations: [LintViolation] = []

    override func visit(_ node: CodeBlockItemSyntax) -> SyntaxVisitorContinueKind {
        // Only conditional compilation can contain more file-scope items.
        if node.item.is(IfConfigDeclSyntax.self) { return .visitChildren }
        let position = node.positionAfterSkippingLeadingTrivia
        if node.item.is(FunctionDeclSyntax.self) {
            violations.append(
                LintViolation(
                    position: position,
                    rule: .topLevelDeclaration,
                    message: "Move this function into an owning type."
                )
            )
        } else if let alias = node.item.as(TypeAliasDeclSyntax.self),
            alias.modifiers.contains(where: { ["public", "package"].contains($0.name.text) })
        {
            violations.append(
                LintViolation(
                    position: position, rule: .topLevelDeclaration,
                    message: "Use the original type directly instead of exposing a top-level type alias."
                ))
        }
        return .skipChildren
    }
}
