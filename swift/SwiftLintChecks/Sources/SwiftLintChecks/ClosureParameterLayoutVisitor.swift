import SwiftSyntax

final class ClosureParameterLayoutVisitor: SyntaxVisitor {
    private(set) var violations: [LintViolation] = []

    private let converter: SourceLocationConverter

    init(converter: SourceLocationConverter) {
        self.converter = converter
        super.init(viewMode: .sourceAccurate)
    }

    override func visit(_ node: ClosureSignatureSyntax) -> SyntaxVisitorContinueKind {
        switch node.parameterClause {
        case .simpleInput(let parameters):
            check(parameters)
        case .parameterClause(let clause):
            check(clause.parameters)
        case nil:
            break
        }
        return .visitChildren
    }

    private func check(_ parameters: some SyntaxCollection) {
        guard !parameters.isEmpty else { return }
        let start = parameters.positionAfterSkippingLeadingTrivia
        let end = parameters.endPositionBeforeTrailingTrivia
        guard converter.location(for: start).line != converter.location(for: end).line else { return }
        violations.append(
            LintViolation(
                position: start,
                rule: .closureParameterLayout,
                message: "Keep closure parameters on a single line."
            )
        )
    }
}
