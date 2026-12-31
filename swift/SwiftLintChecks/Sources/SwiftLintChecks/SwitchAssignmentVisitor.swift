import SwiftSyntax

final class SwitchAssignmentVisitor: SyntaxVisitor {
    private(set) var violations: [LintViolation] = []

    override func visit(_ node: SwitchExprSyntax) -> SyntaxVisitorContinueKind {
        guard node.parent?.is(ExpressionStmtSyntax.self) == true,
            let firstCase = node.cases.first,
            let target = Self.assignmentTarget(in: firstCase),
            node.cases.dropFirst().allSatisfy({ Self.assignmentTarget(in: $0) == target })
        else { return .visitChildren }

        violations.append(
            LintViolation(
                position: node.switchKeyword.positionAfterSkippingLeadingTrivia,
                rule: .preferSwitchExpression,
                message: "Assign the result of the switch expression once."
            )
        )
        return .visitChildren
    }

    private static func assignmentTarget(in element: SwitchCaseListSyntax.Element) -> String? {
        guard let branch = element.as(SwitchCaseSyntax.self),
            branch.statements.count == 1,
            let expression = branch.statements.first?.item.as(SequenceExprSyntax.self)
        else { return nil }

        let operands = expression.elements
        guard operands.count >= 3,
            let target = operands.first,
            operands.dropFirst().first?.is(AssignmentExprSyntax.self) == true,
            !operands.dropFirst(2).contains(where: { $0.is(AssignmentExprSyntax.self) })
        else { return nil }

        if let reference = target.as(DeclReferenceExprSyntax.self) {
            let name = reference.baseName.text
            let bindings = CaseBindingVisitor(targetName: name)
            bindings.walk(branch.label)
            return bindings.shadowsTarget ? nil : name
        }

        guard let member = target.as(MemberAccessExprSyntax.self),
            member.base?.as(DeclReferenceExprSyntax.self)?.baseName.tokenKind == .keyword(.self)
        else { return nil }
        return "self.\(member.declName.baseName.text)"
    }
}

private final class CaseBindingVisitor: SyntaxVisitor {
    private let targetName: String
    private(set) var shadowsTarget = false

    init(targetName: String) {
        self.targetName = targetName
        super.init(viewMode: .sourceAccurate)
    }

    override func visit(_ node: IdentifierPatternSyntax) -> SyntaxVisitorContinueKind {
        if node.identifier.text == targetName {
            shadowsTarget = true
        }
        return .skipChildren
    }
}
