import SwiftSyntax

final class NoAnyViewVisitor: SyntaxVisitor {
    private(set) var violations: [LintViolation] = []

    override func visit(_ node: IdentifierTypeSyntax) -> SyntaxVisitorContinueKind {
        check(node.name)
        return .visitChildren
    }

    override func visit(_ node: MemberTypeSyntax) -> SyntaxVisitorContinueKind {
        check(node.name)
        return .visitChildren
    }

    override func visit(_ node: DeclReferenceExprSyntax) -> SyntaxVisitorContinueKind {
        check(node.baseName)
        return .visitChildren
    }

    private func check(_ name: TokenSyntax) {
        guard name.text == "AnyView" || name.text == "`AnyView`" else { return }
        violations.append(
            LintViolation(
                position: name.positionAfterSkippingLeadingTrivia,
                rule: .noAnyView,
                message: "Use generics, some View, or @ViewBuilder instead of AnyView."
            )
        )
    }
}
