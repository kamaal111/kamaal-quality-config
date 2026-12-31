import SwiftSyntax

final class TestNameBackticksVisitor: SyntaxVisitor {
    private(set) var violations: [LintViolation] = []

    override func visit(_ node: FunctionDeclSyntax) -> SyntaxVisitorContinueKind {
        guard !node.name.text.hasPrefix("`"),
            node.attributes.contains(where: { attribute in
                attribute.as(AttributeSyntax.self)?.attributeName.lastToken(viewMode: .sourceAccurate)?.text == "Test"
            })
        else { return .visitChildren }
        violations.append(
            LintViolation(
                position: node.name.positionAfterSkippingLeadingTrivia,
                rule: .testNameBackticks,
                message: "Enclose Swift Testing function names in backticks."
            )
        )
        return .visitChildren
    }
}
