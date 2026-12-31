import SwiftSyntax

final class CollectionLayoutVisitor: SyntaxVisitor {
    private(set) var violations: [LintViolation] = []

    private let converter: SourceLocationConverter

    init(converter: SourceLocationConverter) {
        self.converter = converter
        super.init(viewMode: .sourceAccurate)
    }

    override func visit(_ node: ArrayExprSyntax) -> SyntaxVisitorContinueKind {
        if line(node.leftSquare.positionAfterSkippingLeadingTrivia)
            != line(node.rightSquare.positionAfterSkippingLeadingTrivia)
        {
            check(node.elements, value: \.expression)
        }
        return .visitChildren
    }

    override func visit(_ node: DictionaryExprSyntax) -> SyntaxVisitorContinueKind {
        if line(node.leftSquare.positionAfterSkippingLeadingTrivia)
            != line(node.rightSquare.positionAfterSkippingLeadingTrivia),
            case .elements(let elements) = node.content
        {
            check(elements, value: \.value)
        }
        return .visitChildren
    }

    private func line(_ position: AbsolutePosition) -> Int {
        converter.location(for: position).line
    }

    private func check<Elements: Collection>(_ elements: Elements, value: KeyPath<Elements.Element, ExprSyntax>)
    where Elements.Element: SyntaxProtocol {
        for (previous, current) in zip(elements, elements.dropFirst()) {
            let start = current.positionAfterSkippingLeadingTrivia
            if line(previous[keyPath: value].endPositionBeforeTrailingTrivia) == line(start) {
                violations.append(
                    LintViolation(
                        position: start,
                        rule: .collectionLayout,
                        message: "Place each element of a multiline collection on its own line."
                    )
                )
            }
        }
    }
}
