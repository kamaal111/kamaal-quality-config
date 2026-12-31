import SwiftSyntax

final class OneViewPerFileVisitor: SyntaxVisitor {
    private(set) var violations: [LintViolation] = []
    private var foundView = false

    override func visit(_ node: CodeBlockItemSyntax) -> SyntaxVisitorContinueKind {
        if node.item.is(IfConfigDeclSyntax.self) { return .visitChildren }
        if let declaration = node.item.as(StructDeclSyntax.self) {
            check(declaration.name, declaration.modifiers, declaration.inheritanceClause)
        } else if let declaration = node.item.as(ClassDeclSyntax.self) {
            check(declaration.name, declaration.modifiers, declaration.inheritanceClause)
        } else if let declaration = node.item.as(EnumDeclSyntax.self) {
            check(declaration.name, declaration.modifiers, declaration.inheritanceClause)
        }
        return .skipChildren
    }

    private func check(_ name: TokenSyntax, _ modifiers: DeclModifierListSyntax, _ inheritance: InheritanceClauseSyntax?) {
        guard !modifiers.contains(where: { ["private", "fileprivate"].contains($0.name.text) }),
            let inheritance,
            inheritance.inheritedTypes.contains(where: { inherited in
                let tokens = inherited.type.tokens(viewMode: .sourceAccurate).map(\.text)
                return tokens == ["View"] || tokens == ["SwiftUI", ".", "View"]
            })
        else { return }

        if foundView {
            violations.append(
                LintViolation(
                    position: name.positionAfterSkippingLeadingTrivia,
                    rule: .oneViewPerFile,
                    message: "Move this view into its own file."
                )
            )
        }
        foundView = true
    }
}
