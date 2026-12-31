import SwiftSyntax

final class NoDefaultArgumentsVisitor: SyntaxVisitor {
    private(set) var violations: [LintViolation] = []

    override func visit(_ node: FunctionParameterSyntax) -> SyntaxVisitorContinueKind {
        check(node.defaultValue)
        return .visitChildren
    }

    override func visit(_ node: EnumCaseParameterSyntax) -> SyntaxVisitorContinueKind {
        check(node.defaultValue)
        return .visitChildren
    }

    private func check(_ defaultValue: InitializerClauseSyntax?) {
        if let value = defaultValue {
            violations.append(
                LintViolation(
                    position: value.equal.positionAfterSkippingLeadingTrivia,
                    rule: .noDefaultArguments,
                    message: "Remove the default argument."
                )
            )
        }
    }
}
