import SwiftSyntax

final class ViewBodyDeclarationVisitor: SyntaxVisitor {
    private(set) var violations: [LintViolation] = []

    override func visit(_ node: VariableDeclSyntax) -> SyntaxVisitorContinueKind {
        guard node.parent?.is(MemberBlockItemSyntax.self) == true else { return .visitChildren }
        for binding in node.bindings {
            guard binding.pattern.as(IdentifierPatternSyntax.self)?.identifier.text == "body",
                binding.declaresOpaqueView,
                let accessors = binding.accessorBlock
            else { continue }
            let locals = BodyLocalDeclarationVisitor(viewMode: .sourceAccurate)
            locals.walk(accessors)
            violations += locals.violations
        }
        return .visitChildren
    }
}

private final class BodyLocalDeclarationVisitor: SyntaxVisitor {
    private(set) var violations: [LintViolation] = []

    override func visit(_ node: VariableDeclSyntax) -> SyntaxVisitorContinueKind {
        guard node.parent?.is(MemberBlockItemSyntax.self) != true else { return .skipChildren }
        violations.append(
            LintViolation(
                position: node.bindingSpecifier.positionAfterSkippingLeadingTrivia,
                rule: .viewBodyDeclarations,
                message: """
                Move derived values into private computed properties on the enclosing view and keep the view markup in body. \
                Inline simple expressions that depend on a builder closure's parameters.
                """
            )
        )
        return .visitChildren
    }
}
