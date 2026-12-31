import SwiftSyntax

final class PrivateSetterAccessVisitor: SyntaxVisitor {
    private(set) var violations: [LintViolation] = []

    override func visit(_ node: DeclModifierSyntax) -> SyntaxVisitorContinueKind {
        if node.detail?.detail.text == "set", node.name.tokenKind != .keyword(.private) {
            violations.append(
                LintViolation(
                    position: node.name.positionAfterSkippingLeadingTrivia,
                    rule: .privateSetterAccess,
                    message: "Use private(set) for explicit setter access."
                )
            )
        }
        return .visitChildren
    }
}
